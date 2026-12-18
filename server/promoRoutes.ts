import crypto from 'node:crypto';
import type {Express, NextFunction, Request, Response} from 'express';
import type {AdminRole, CmsPostPage} from '../src/lib/storeTypes.ts';
import {
  buildPromoEmailHtml,
  convertPromoTemplateToPagePayload,
  extractTemplatePrimaryCoupon,
  makeDefaultPromoTemplates,
  replacePromoTokens,
  sanitizePromoTemplate,
  sanitizeSlugSimple,
  type MatchedPromoRecipient,
  type PromoAudienceFilter,
  type PromoCampaignLog,
  type PromoChannel,
  type PromoOfferTemplate,
} from '../src/lib/promoCampaigns.ts';
import {dispatchSms} from './smsDispatcher.ts';
import type {ExtendedStoreDatabase} from './extendedRoutes.ts';

const MS_PER_DAY = 86_400_000;

export interface PromoRoutesContext {
  app: Express;
  loadDatabase: () => ExtendedStoreDatabase;
  saveDatabase: (db: ExtendedStoreDatabase) => void;
  requireRoles: (...roles: AdminRole[]) => (req: Request, res: Response, next: NextFunction) => void;
  isValidEmail: (email: string) => boolean;
  dispatchEmail: (
    db: ExtendedStoreDatabase,
    params: {
      to: string;
      subject: string;
      text: string;
      html?: string;
      type: 'product_alert' | 'custom_email' | 'test';
    },
  ) => Promise<{status: string; detail: string}>;
  getBaseAppUrl: () => string;
}

export function buildAudienceDirectory(db: ExtendedStoreDatabase): MatchedPromoRecipient[] {
  const byKey = new Map<string, MatchedPromoRecipient>();
  const productCatMap = new Map<string, string>();
  for (const p of db.products || []) {
    if (p.id && p.category) productCatMap.set(p.id, p.category);
  }

  const upsert = (seed: {
    name?: string;
    email?: string;
    phone?: string;
    seenAt?: string;
    source: string;
  }): MatchedPromoRecipient | null => {
    const email = String(seed.email || '').trim().toLowerCase();
    const phoneDigits = String(seed.phone || '').replace(/\D/g, '');
    const key = email || (phoneDigits.length >= 7 ? `phone:${phoneDigits.slice(-10)}` : '');
    if (!key) return null;

    let rec = byKey.get(key);
    if (!rec) {
      rec = {
        key,
        name: String(seed.name || '').trim() || 'Valued Devotee',
        email,
        phone: String(seed.phone || '').trim(),
        ordersCount: 0,
        totalSpent: 0,
        firstSeenAt: seed.seenAt || new Date().toISOString(),
        lastOrderAt: '',
        categories: [],
        topRating: 0,
        sources: [],
      };
      byKey.set(key, rec);
    } else {
      if ((!rec.name || rec.name === 'Valued Devotee') && seed.name?.trim()) {
        rec.name = seed.name.trim();
      }
      if (!rec.email && email) rec.email = email;
      if (!rec.phone && seed.phone?.trim()) rec.phone = seed.phone.trim();
      if (seed.seenAt && seed.seenAt < rec.firstSeenAt) rec.firstSeenAt = seed.seenAt;
    }
    if (!rec.sources.includes(seed.source)) rec.sources.push(seed.source);
    return rec;
  };

  for (const c of db.customers || []) {
    upsert({
      name: c.name,
      email: c.email,
      phone: c.phone,
      seenAt: c.createdAt,
      source: 'customer',
    });
  }

  for (const o of db.orders || []) {
    if (o.status === 'cancelled' || o.status === 'failed') continue;
    const rec = upsert({
      name: o.customerName,
      email: o.email,
      phone: o.phone,
      seenAt: o.createdAt,
      source: 'order',
    });
    if (!rec) continue;
    rec.ordersCount += 1;
    rec.totalSpent += Number(o.totalAmount || 0);
    if (!rec.lastOrderAt || o.createdAt > rec.lastOrderAt) {
      rec.lastOrderAt = o.createdAt;
    }
    for (const item of o.items || []) {
      const cat = productCatMap.get(item.productId);
      if (cat && !rec.categories.includes(cat)) rec.categories.push(cat);
    }
  }

  for (const r of db.reviews || []) {
    const rec = upsert({
      name: r.customerName,
      email: r.customerEmail,
      seenAt: r.createdAt,
      source: 'review',
    });
    if (!rec) continue;
    const rating = Number(r.rating || 0);
    if (rating > rec.topRating) rec.topRating = rating;
    const cat = productCatMap.get(r.productId);
    if (cat && !rec.categories.includes(cat)) rec.categories.push(cat);
  }

  for (const entry of db.newsletterEmails || []) {
    const emailStr = typeof entry === 'string' ? entry : entry?.email;
    const seenAt = typeof entry === 'object' && entry ? entry.createdAt : undefined;
    if (emailStr) upsert({email: emailStr, seenAt, source: 'newsletter'});
  }

  return Array.from(byKey.values());
}

export function describeAudienceFilter(filter: PromoAudienceFilter): string {
  const parts: string[] = [];
  if (filter.mode === 'all') {
    parts.push('All Customers & Subscribers');
  } else if (filter.mode === 'category') {
    parts.push(`Category: ${(filter.categories || []).join(', ') || 'Any'}`);
  } else if (filter.mode === 'customer_age') {
    parts.push(`Customer Age >= ${filter.minAccountAgeDays || 90} days`);
  } else if (filter.mode === 'inactive_since') {
    const unit = filter.inactiveDurationUnit === 'years' ? 'year(s)' : 'month(s)';
    parts.push(`Not Purchased for ${filter.inactiveDurationValue || 1}+ ${unit}`);
  } else if (filter.mode === 'five_star_review') {
    parts.push(`${filter.minRating || 5}-Star Reviewers`);
  } else if (filter.mode === 'repeat_buyers') {
    parts.push(`Repeat Buyers (${filter.minOrders || 2}+ orders)`);
  } else if (filter.mode === 'high_value') {
    parts.push(`High Value (>= ₹${filter.minTotalSpend || 5000})`);
  } else if (filter.mode === 'newsletter_subscribers') {
    parts.push('Newsletter Subscribers');
  }
  return parts.join(' · ') || 'All Customers';
}

export function filterPromoAudience(
  directory: MatchedPromoRecipient[],
  filter: PromoAudienceFilter,
  nowMs = Date.now(),
): MatchedPromoRecipient[] {
  const wantedCats = (filter.categories || []).map((c) => c.trim().toLowerCase()).filter(Boolean);
  const minAgeMs = Math.max(0, Number(filter.minAccountAgeDays || 0)) * MS_PER_DAY;
  const inactiveVal = Math.max(1, Number(filter.inactiveDurationValue || 1));
  const inactiveDays = filter.inactiveDurationUnit === 'years' ? inactiveVal * 365 : inactiveVal * 30;
  const inactiveCutoffMs = nowMs - inactiveDays * MS_PER_DAY;
  const minRating = Math.max(1, Math.min(5, Number(filter.minRating || 5)));
  const minOrders = Math.max(1, Number(filter.minOrders || 2));
  const minSpend = Math.max(0, Number(filter.minTotalSpend || 5000));

  const checkCategory = (r: MatchedPromoRecipient) =>
    wantedCats.length === 0 ||
    r.categories.some((c) => wantedCats.includes(c.trim().toLowerCase()));
  const checkAge = (r: MatchedPromoRecipient) => {
    const firstMs = Date.parse(r.firstSeenAt);
    return Number.isFinite(firstMs) && nowMs - firstMs >= minAgeMs;
  };
  const checkInactive = (r: MatchedPromoRecipient) => {
    if (!r.lastOrderAt) return false;
    const lastMs = Date.parse(r.lastOrderAt);
    return Number.isFinite(lastMs) && lastMs <= inactiveCutoffMs;
  };
  const checkRating = (r: MatchedPromoRecipient) => r.topRating >= minRating;
  const checkRepeat = (r: MatchedPromoRecipient) => r.ordersCount >= minOrders;
  const checkSpend = (r: MatchedPromoRecipient) => r.totalSpent >= minSpend;
  const checkNewsletter = (r: MatchedPromoRecipient) => r.sources.includes('newsletter');

  if (filter.combineFilters) {
    return directory.filter((r) => {
      if (wantedCats.length > 0 && !checkCategory(r)) return false;
      if (filter.minAccountAgeDays && filter.minAccountAgeDays > 0 && !checkAge(r)) return false;
      if (filter.inactiveDurationValue && filter.inactiveDurationValue > 0 && !checkInactive(r))
        return false;
      if (filter.minRating && filter.minRating > 0 && !checkRating(r)) return false;
      if (filter.minOrders && filter.minOrders > 0 && !checkRepeat(r)) return false;
      if (filter.minTotalSpend && filter.minTotalSpend > 0 && !checkSpend(r)) return false;
      return true;
    });
  }

  switch (filter.mode) {
    case 'category':
      return directory.filter((r) => r.ordersCount > 0 || r.topRating > 0).filter(checkCategory);
    case 'customer_age':
      return directory.filter(checkAge);
    case 'inactive_since':
      return directory.filter(checkInactive);
    case 'five_star_review':
      return directory.filter(checkRating);
    case 'repeat_buyers':
      return directory.filter(checkRepeat);
    case 'high_value':
      return directory.filter(checkSpend);
    case 'newsletter_subscribers':
      return directory.filter(checkNewsletter);
    case 'all':
    default:
      return directory;
  }
}

export function registerPromoRoutes(ctx: PromoRoutesContext): void {
  const {app, loadDatabase, saveDatabase, requireRoles, isValidEmail, dispatchEmail, getBaseAppUrl} =
    ctx;

  const ensureTemplates = (db: ExtendedStoreDatabase): PromoOfferTemplate[] => {
    if (!Array.isArray(db.promoTemplates)) {
      db.promoTemplates = makeDefaultPromoTemplates();
    }
    if (!Array.isArray(db.promoCampaignLogs)) {
      db.promoCampaignLogs = [];
    }
    return db.promoTemplates;
  };

  app.get('/api/admin/promo', requireRoles('super_admin', 'catalog_manager', 'support'), (_req, res) => {
    const db = loadDatabase();
    const templates = ensureTemplates(db);
    const directory = buildAudienceDirectory(db);
    const categories = Array.from(
      new Set([
        ...(db.settings.homepage?.categories || []).map((c) => c.name),
        ...(db.products || []).map((p) => p.category),
      ].filter(Boolean)),
    ).sort();

    res.json({
      templates,
      campaignLogs: db.promoCampaignLogs || [],
      categories,
      summary: {
        totalContacts: directory.length,
        withEmail: directory.filter((r) => Boolean(r.email)).length,
        withPhone: directory.filter((r) => Boolean(r.phone)).length,
        fiveStarReviewers: filterPromoAudience(directory, {mode: 'five_star_review', minRating: 5})
          .length,
        inactive1Month: filterPromoAudience(directory, {
          mode: 'inactive_since',
          inactiveDurationUnit: 'months',
          inactiveDurationValue: 1,
        }).length,
        inactive6Months: filterPromoAudience(directory, {
          mode: 'inactive_since',
          inactiveDurationUnit: 'months',
          inactiveDurationValue: 6,
        }).length,
        inactive1Year: filterPromoAudience(directory, {
          mode: 'inactive_since',
          inactiveDurationUnit: 'years',
          inactiveDurationValue: 1,
        }).length,
      },
    });
  });

  app.post(
    '/api/admin/promo/audience-preview',
    requireRoles('super_admin', 'catalog_manager', 'support'),
    (req, res) => {
      const db = loadDatabase();
      const filter = (req.body || {mode: 'all'}) as PromoAudienceFilter;
      const directory = buildAudienceDirectory(db);
      const matched = filterPromoAudience(directory, filter);
      res.json({
        audienceSummary: describeAudienceFilter(filter),
        totalMatched: matched.length,
        emailCount: matched.filter((r) => Boolean(r.email) && isValidEmail(r.email)).length,
        phoneCount: matched.filter((r) => Boolean(r.phone)).length,
        sample: matched.slice(0, 30),
      });
    },
  );

  app.post(
    '/api/admin/promo/templates',
    requireRoles('super_admin', 'catalog_manager', 'support'),
    (req, res) => {
      const db = loadDatabase();
      const templates = ensureTemplates(db);
      const sanitized = sanitizePromoTemplate(req.body);
      if (!sanitized) {
        res.status(400).json({error: 'Template name is required.'});
        return;
      }
      const existingIdx = templates.findIndex((t) => t.id === sanitized.id);
      if (existingIdx >= 0) {
        sanitized.createdAt = templates[existingIdx].createdAt || sanitized.createdAt;
        templates[existingIdx] = sanitized;
      } else {
        templates.unshift(sanitized);
      }
      saveDatabase(db);
      res.json({template: sanitized, templates});
    },
  );

  app.post(
    '/api/admin/promo/templates/:id/duplicate',
    requireRoles('super_admin', 'catalog_manager', 'support'),
    (req, res) => {
      const db = loadDatabase();
      const templates = ensureTemplates(db);
      const source = templates.find((t) => t.id === req.params.id);
      if (!source) {
        res.status(404).json({error: 'Template not found.'});
        return;
      }
      const now = new Date().toISOString();
      const copy: PromoOfferTemplate = {
        ...JSON.parse(JSON.stringify(source)),
        id: `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: `${source.name} (Copy)`,
        publishedPageId: undefined,
        publishedPageSlug: undefined,
        createdAt: now,
        updatedAt: now,
      };
      templates.unshift(copy);
      saveDatabase(db);
      res.json({template: copy, templates});
    },
  );

  app.delete(
    '/api/admin/promo/templates/:id',
    requireRoles('super_admin', 'catalog_manager', 'support'),
    (req, res) => {
      const db = loadDatabase();
      const templates = ensureTemplates(db);
      const next = templates.filter((t) => t.id !== req.params.id);
      if (next.length === templates.length) {
        res.status(404).json({error: 'Template not found.'});
        return;
      }
      db.promoTemplates = next;
      saveDatabase(db);
      res.json({templates: db.promoTemplates});
    },
  );

  app.post(
    '/api/admin/promo/templates/:id/publish-page',
    requireRoles('super_admin', 'catalog_manager', 'support'),
    (req, res) => {
      const db = loadDatabase();
      const templates = ensureTemplates(db);
      const template = templates.find((t) => t.id === req.params.id);
      if (!template) {
        res.status(404).json({error: 'Save the template before publishing it as a page.'});
        return;
      }
      const body = (req.body || {}) as {slug?: string};
      const baseSlug = sanitizeSlugSimple(body.slug || template.publishedPageSlug || template.name) || 'special-offer';
      let uniqueSlug = baseSlug;
      let counter = 2;
      while (
        db.pages.some(
          (p) =>
            p.slug === uniqueSlug &&
            (!template.publishedPageId || p.id !== template.publishedPageId),
        )
      ) {
        uniqueSlug = `${baseSlug}-${counter}`;
        counter += 1;
      }

      const payload = convertPromoTemplateToPagePayload(
        template,
        db.products || [],
        db.settings.websiteName || 'Advitya Sanatani Store',
        uniqueSlug,
      );
      const now = new Date().toISOString();
      let page: CmsPostPage;

      const existingPage = template.publishedPageId
        ? db.pages.find((p) => p.id === template.publishedPageId)
        : undefined;
      if (existingPage) {
        page = {
          ...existingPage,
          ...payload,
          id: existingPage.id,
          createdAt: existingPage.createdAt,
          updatedAt: now,
        };
        const idx = db.pages.findIndex((p) => p.id === existingPage.id);
        db.pages[idx] = page;
      } else {
        page = {
          ...payload,
          id: crypto.randomUUID(),
          createdAt: now,
          updatedAt: now,
        };
        db.pages.unshift(page);
      }

      template.publishedPageId = page.id;
      template.publishedPageSlug = page.slug;
      template.updatedAt = now;
      saveDatabase(db);

      res.json({
        page,
        url: `/page/${page.slug}`,
        template,
      });
    },
  );

  app.post(
    '/api/admin/promo/send',
    requireRoles('super_admin', 'support'),
    async (req, res) => {
      const db = loadDatabase();
      const templates = ensureTemplates(db);
      const body = (req.body || {}) as {
        title?: string;
        templateId?: string;
        channel?: PromoChannel;
        filter?: PromoAudienceFilter;
        emailSubject?: string;
        smsBody?: string;
        maxRecipients?: number;
      };

      const channel: PromoChannel =
        body.channel === 'email' || body.channel === 'sms' ? body.channel : 'both';
      const filter: PromoAudienceFilter = body.filter || {mode: 'all'};
      const template = body.templateId
        ? templates.find((t) => t.id === body.templateId)
        : undefined;
      if (!template && (channel === 'email' || channel === 'both')) {
        res.status(400).json({error: 'Select a saved offer template to send promotional emails.'});
        return;
      }

      const maxCap = Math.max(1, Math.min(200, Number(body.maxRecipients || 200)));
      const directory = buildAudienceDirectory(db);
      const matchedAll = filterPromoAudience(directory, filter);
      const targets = matchedAll.slice(0, maxCap);

      if (targets.length === 0) {
        res.status(400).json({error: 'No customers matched this filter.'});
        return;
      }

      const storeName = db.settings.websiteName || 'Advitya Sanatani Store';
      const baseUrl = (db.settings.siteUrl || getBaseAppUrl() || '').replace(/\/+$/, '');
      const offerPath = template?.publishedPageSlug ? `/page/${template.publishedPageSlug}` : '/';
      const offerUrl = baseUrl ? `${baseUrl}${offerPath}` : offerPath;
      const couponCode = template ? extractTemplatePrimaryCoupon(template) : '';
      const rawSubject = (body.emailSubject || template?.emailSubject || `Special Offer — ${storeName}`).trim();
      const rawSms = (body.smsBody || template?.smsBody || '').trim();

      let emailSentCount = 0;
      let smsSentCount = 0;
      let anyPreview = false;

      for (const recipient of targets) {
        const vars = {
          name: recipient.name || 'Valued Devotee',
          storeName,
          couponCode,
          offerUrl,
        };

        if ((channel === 'email' || channel === 'both') && template && recipient.email && isValidEmail(recipient.email)) {
          const rendered = buildPromoEmailHtml({
            template,
            products: db.products || [],
            storeName,
            baseUrl,
            recipientName: recipient.name,
            offerUrl,
          });
          const log = await dispatchEmail(db, {
            to: recipient.email,
            subject: replacePromoTokens(rawSubject, vars),
            text: rendered.text,
            html: rendered.html,
            type: 'product_alert',
          });
          if (log.status === 'sent' || log.status === 'queued_preview') {
            emailSentCount += 1;
            if (log.status === 'queued_preview') anyPreview = true;
          }
        }

        if ((channel === 'sms' || channel === 'both') && rawSms && recipient.phone) {
          const msg = replacePromoTokens(rawSms, vars);
          const log = await dispatchSms(db, {
            to: recipient.phone,
            message: msg,
            triggerKey: 'custom_broadcast',
          });
          if (log.status === 'sent' || log.status === 'queued_preview') {
            smsSentCount += 1;
            if (log.status === 'queued_preview') anyPreview = true;
          }
        }
      }

      const campaignLog: PromoCampaignLog = {
        id: crypto.randomUUID(),
        title: String(body.title || template?.name || 'Promotional Campaign').trim().slice(0, 100),
        templateId: template?.id,
        templateName: template?.name,
        channel,
        audienceSummary: describeAudienceFilter(filter),
        matchedCount: targets.length,
        emailSentCount,
        smsSentCount,
        status: anyPreview ? 'preview' : 'completed',
        createdAt: new Date().toISOString(),
      };
      if (!Array.isArray(db.promoCampaignLogs)) {
        db.promoCampaignLogs = [];
      }
      db.promoCampaignLogs.unshift(campaignLog);
      db.promoCampaignLogs = db.promoCampaignLogs.slice(0, 100);
      saveDatabase(db);

      res.json({
        campaign: campaignLog,
        campaignLogs: db.promoCampaignLogs,
      });
    },
  );
}
