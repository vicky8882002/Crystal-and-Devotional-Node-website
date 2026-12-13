import {
  CheckCircle2,
  ChevronDown,
  Clock,
  Headphones,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react';
import {useMemo, useState, type FormEvent} from 'react';
import {
  DEFAULT_CONTACT_PAGE_CONFIG,
  getContactPageStylePreset,
} from '../lib/contactAndPagePresets100.ts';
import type {ContactPageConfig} from '../lib/storeTypes.ts';
import {ensureContrastText} from '../lib/themeAndBuilder.ts';

interface ContactUsPageProps {
  websiteName?: string;
  supportEmail: string;
  supportPhone?: string;
  contactPageStyleId?: number;
  contactPageConfig?: ContactPageConfig;
}

function buildWhatsappHref(raw?: string): string | null {
  const digits = String(raw || '').replace(/[^\d]/g, '');
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}`;
}

export function ContactUsPage({
  websiteName = 'Advitya Sanatani Store',
  supportEmail,
  supportPhone,
  contactPageStyleId = 1,
  contactPageConfig,
}: ContactUsPageProps) {
  const cfg = useMemo<ContactPageConfig>(() => {
    const merged = {
      ...DEFAULT_CONTACT_PAGE_CONFIG,
      ...(contactPageConfig || {}),
    };
    return {
      ...merged,
      subjectOptions:
        Array.isArray(contactPageConfig?.subjectOptions) && contactPageConfig.subjectOptions.length > 0
          ? contactPageConfig.subjectOptions
          : DEFAULT_CONTACT_PAGE_CONFIG.subjectOptions,
      faqs: Array.isArray(contactPageConfig?.faqs)
        ? contactPageConfig.faqs
        : DEFAULT_CONTACT_PAGE_CONFIG.faqs,
    };
  }, [contactPageConfig]);

  const stylePreset = useMemo(
    () => getContactPageStylePreset(contactPageStyleId),
    [contactPageStyleId],
  );

  const pal = useMemo(() => {
    const base = stylePreset.palette;
    if (!cfg.customColorsEnabled) return base;
    const accent = cfg.accentColor || base.accent;
    return {
      ...base,
      bg: cfg.bgColor || base.bg,
      surface: cfg.surfaceBgColor || base.surface,
      text: cfg.textColor || base.text,
      muted: cfg.mutedTextColor || base.muted,
      accent,
      accentText: ensureContrastText(accent, base.accentText || '#FFFFFF'),
      border: cfg.borderColor || base.border,
    };
  }, [cfg, stylePreset]);

  const archKey = stylePreset.archetype.key;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState(
    cfg.subjectOptions[0] || 'Product Consultation & Authenticity Check',
  );
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentMessage, setSentMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string>(cfg.faqs[0]?.id || '');

  const whatsappHref = buildWhatsappHref(cfg.whatsappNumber || supportPhone);
  const isMinimalHairline = archKey === 'minimal_hairline_grid';
  const radiusClass = isMinimalHairline ? 'rounded-none' : 'rounded-xl';
  const inputRadiusClass = isMinimalHairline ? 'rounded-none' : 'rounded-md';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg('');
    setSentMessage('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name, email, phone, subject, message}),
      });
      const data = (await res.json()) as {message?: string; error?: string};
      if (!res.ok) {
        setErrorMsg(data.error || 'Could not send your message.');
        return;
      }
      setSentMessage(data.message || 'Your message has been emailed to our support desk.');
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
    } catch {
      setErrorMsg('Network error sending message.');
    } finally {
      setSubmitting(false);
    }
  }

  const formNode = (
    <form
      onSubmit={handleSubmit}
      style={{
        backgroundColor: pal.surface,
        borderColor: pal.border,
        color: pal.text,
      }}
      className={`border ${radiusClass} p-5 sm:p-8 space-y-4`}
    >
      <div
        style={{borderColor: pal.border}}
        className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b"
      >
        <h2 className="font-display text-2xl font-semibold">{cfg.formHeading}</h2>
        <span style={{color: pal.muted}} className="text-[11px] font-medium">
          {stylePreset.code} · {stylePreset.archetype.name}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label style={{color: pal.text}} className="block text-xs font-semibold mb-1">
            Full Name *
          </label>
          <input
            required
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            style={{
              backgroundColor: pal.bg,
              borderColor: pal.border,
              color: pal.text,
            }}
            className={`w-full px-3 py-2.5 text-sm border ${inputRadiusClass} focus:outline-none`}
          />
        </div>
        <div>
          <label style={{color: pal.text}} className="block text-xs font-semibold mb-1">
            Email ID *
          </label>
          <input
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            style={{
              backgroundColor: pal.bg,
              borderColor: pal.border,
              color: pal.text,
            }}
            className={`w-full px-3 py-2.5 text-sm border ${inputRadiusClass} focus:outline-none`}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label style={{color: pal.text}} className="block text-xs font-semibold mb-1">
            Phone / WhatsApp
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={cfg.whatsappNumber || '+91 98765 43210'}
            style={{
              backgroundColor: pal.bg,
              borderColor: pal.border,
              color: pal.text,
            }}
            className={`w-full px-3 py-2.5 text-sm border ${inputRadiusClass} focus:outline-none`}
          />
        </div>
        <div>
          <label style={{color: pal.text}} className="block text-xs font-semibold mb-1">
            Department / Subject
          </label>
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            style={{
              backgroundColor: pal.bg,
              borderColor: pal.border,
              color: pal.text,
            }}
            className={`w-full px-3 py-2.5 text-sm border ${inputRadiusClass} focus:outline-none cursor-pointer`}
          >
            {cfg.subjectOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label style={{color: pal.text}} className="block text-xs font-semibold mb-1">
          Message *
        </label>
        <textarea
          required
          rows={archKey === 'compact_help_hub' ? 4 : 5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write your question, product inquiry, or order number here..."
          style={{
            backgroundColor: pal.bg,
            borderColor: pal.border,
            color: pal.text,
          }}
          className={`w-full px-3 py-2.5 text-sm border ${inputRadiusClass} focus:outline-none`}
        />
      </div>

      {sentMessage && (
        <div className="p-3 bg-[#2E6F40]/12 border border-[#2E6F40]/35 rounded text-xs text-[#2E6F40] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{sentMessage}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-[#991B1B]/12 border border-[#991B1B]/35 rounded text-xs text-[#991B1B] font-medium">
          {errorMsg}
        </div>
      )}

      <button
        type="submit"
        disabled={submitting}
        style={{
          backgroundColor: pal.accent,
          color: pal.accentText,
        }}
        className={`inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold transition-opacity hover:opacity-90 disabled:opacity-60 cursor-pointer ${inputRadiusClass}`}
      >
        <Send className="w-4 h-4" />
        <span>{submitting ? 'Sending Email...' : cfg.submitButtonText || 'Send Message'}</span>
      </button>
    </form>
  );

  const channelsCardNode = (cfg.showDirectChannels !== false || cfg.showMapCard !== false) && (
    <div
      style={{
        backgroundColor: pal.surface,
        borderColor: pal.border,
        color: pal.text,
      }}
      className={`border ${radiusClass} p-6 space-y-5`}
    >
      {cfg.showDirectChannels !== false && (
        <>
          <div className="flex items-start gap-3">
            <Mail style={{color: pal.accent}} className="w-5 h-5 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider">Direct Support Email</p>
              <a
                href={`mailto:${supportEmail}`}
                style={{color: pal.accent}}
                className="text-sm font-medium mt-0.5 hover:underline break-all inline-block"
              >
                {supportEmail}
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone style={{color: pal.accent}} className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider">Phone &amp; Care Hours</p>
              <p style={{color: pal.muted}} className="text-sm mt-0.5">
                {supportPhone ? `${supportPhone} · ` : ''}
                {cfg.workingHours}
              </p>
            </div>
          </div>
        </>
      )}

      {cfg.showMapCard !== false && (
        <div className="flex items-start gap-3">
          <MapPin style={{color: pal.accent}} className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider">
              {cfg.officeTitle || 'Studio & Dispatch Desk'}
            </p>
            <p style={{color: pal.muted}} className="text-sm mt-0.5 leading-relaxed">
              {cfg.officeAddress}
            </p>
            {cfg.mapEmbedNote && (
              <p style={{color: pal.accent}} className="text-[11px] font-medium mt-1">
                {cfg.mapEmbedNote}
              </p>
            )}
          </div>
        </div>
      )}

      {cfg.showDirectChannels !== false && whatsappHref && (
        <div style={{borderColor: pal.border}} className="pt-3 border-t">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              backgroundColor: pal.bg,
              borderColor: pal.border,
              color: pal.text,
            }}
            className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 border text-xs font-semibold hover:opacity-85 ${inputRadiusClass}`}
          >
            <MessageCircle className="w-4 h-4" style={{color: '#16A34A'}} />
            <span>Chat on WhatsApp ({cfg.whatsappNumber || supportPhone})</span>
          </a>
        </div>
      )}
    </div>
  );

  const faqAccordionNode = cfg.showFaqSection !== false && cfg.faqs.length > 0 && (
    <div
      style={{
        backgroundColor: pal.surface,
        borderColor: pal.border,
        color: pal.text,
      }}
      className={`border ${radiusClass} p-5 space-y-3`}
    >
      <h3 className="font-display text-lg font-semibold">Frequently Asked Questions</h3>
      <div className="divide-y" style={{borderColor: pal.border}}>
        {cfg.faqs.map((faq) => {
          const isOpen = openFaqId === faq.id;
          return (
            <div key={faq.id} className="py-2.5 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                className="w-full flex items-center justify-between gap-2 text-left text-xs sm:text-sm font-semibold py-1 cursor-pointer"
              >
                <span>{faq.question}</span>
                <ChevronDown
                  style={{color: pal.accent}}
                  className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {isOpen && (
                <p style={{color: pal.muted}} className="text-xs leading-relaxed pt-1.5 pb-1">
                  {faq.answer}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <section
      style={{backgroundColor: pal.bg, color: pal.text}}
      className="w-full py-10 sm:py-12 transition-colors"
    >
      <main className="w-full px-2 sm:px-2.5 md:px-[var(--store-page-px,15px)] min-[1501px]:max-w-[1920px] min-[1501px]:mx-auto space-y-8">
        {/* Header / Top Banner Variant */}
        {archKey === 'hero_band_3col' ? (
          <div
            style={{backgroundColor: pal.accent, color: pal.accentText}}
            className="rounded-2xl p-7 sm:p-10 text-center space-y-2.5"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] opacity-85">
              {cfg.eyebrow || `${websiteName} Concierge`}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-semibold">{cfg.heading}</h1>
            <p className="text-sm max-w-2xl mx-auto opacity-90 leading-relaxed">{cfg.subtitle}</p>
          </div>
        ) : archKey === 'showroom_map_banner' ? (
          <div
            style={{backgroundColor: pal.surface, borderColor: pal.border}}
            className="border rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
          >
            <div className="md:col-span-7 space-y-2">
              <p
                style={{color: pal.accent}}
                className="text-xs font-semibold uppercase tracking-[0.14em]"
              >
                {cfg.eyebrow}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-semibold">{cfg.heading}</h1>
              <p style={{color: pal.muted}} className="text-sm leading-relaxed">
                {cfg.subtitle}
              </p>
            </div>
            <div
              style={{backgroundColor: pal.bg, borderColor: pal.border}}
              className="md:col-span-5 border rounded-xl p-5 space-y-2"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                <MapPin className="w-4 h-4" style={{color: pal.accent}} />
                <span>Flagship Studio &amp; Dispatch</span>
              </div>
              <p className="text-sm font-medium leading-relaxed">{cfg.officeAddress}</p>
              <p style={{color: pal.muted}} className="text-xs flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span>{cfg.workingHours}</span>
              </p>
            </div>
          </div>
        ) : (
          <div
            className={`${
              archKey === 'centered_editorial_form' ? 'text-center max-w-3xl mx-auto' : ''
            } space-y-2`}
          >
            <p
              style={{color: pal.accent}}
              className="text-xs font-semibold tracking-[0.14em] uppercase"
            >
              {cfg.eyebrow || `${websiteName} Support Desk`}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold">
              {cfg.heading}
            </h1>
            <p
              style={{color: pal.muted}}
              className={`text-sm leading-relaxed ${
                archKey === 'centered_editorial_form' ? 'mx-auto max-w-2xl' : 'max-w-2xl'
              }`}
            >
              {cfg.subtitle}
            </p>
          </div>
        )}

        {/* Layout Body Matrix across 10 Archetypes */}
        {archKey === 'hero_band_3col' ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div
                style={{backgroundColor: pal.surface, borderColor: pal.border}}
                className="border rounded-xl p-5 space-y-1.5"
              >
                <Mail className="w-5 h-5" style={{color: pal.accent}} />
                <p className="text-xs font-bold uppercase tracking-wider">Email Desk</p>
                <p style={{color: pal.muted}} className="text-sm break-all">
                  {supportEmail}
                </p>
              </div>
              <div
                style={{backgroundColor: pal.surface, borderColor: pal.border}}
                className="border rounded-xl p-5 space-y-1.5"
              >
                <Phone className="w-5 h-5" style={{color: pal.accent}} />
                <p className="text-xs font-bold uppercase tracking-wider">Telephone &amp; Hours</p>
                <p style={{color: pal.muted}} className="text-sm">
                  {supportPhone || cfg.whatsappNumber || 'Support Line'} · {cfg.workingHours}
                </p>
              </div>
              <div
                style={{backgroundColor: pal.surface, borderColor: pal.border}}
                className="border rounded-xl p-5 space-y-1.5"
              >
                <MapPin className="w-5 h-5" style={{color: pal.accent}} />
                <p className="text-xs font-bold uppercase tracking-wider">Studio Address</p>
                <p style={{color: pal.muted}} className="text-sm">
                  {cfg.officeAddress}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7">{formNode}</div>
              <div className="lg:col-span-5 space-y-4">
                {whatsappHref && channelsCardNode}
                {faqAccordionNode}
              </div>
            </div>
          </div>
        ) : archKey === 'centered_editorial_form' ? (
          <div className="max-w-3xl mx-auto space-y-6">
            {formNode}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div
                style={{backgroundColor: pal.surface, borderColor: pal.border}}
                className="border rounded-lg p-4 space-y-1"
              >
                <p style={{color: pal.accent}} className="font-bold uppercase">
                  Email
                </p>
                <p className="break-all font-medium">{supportEmail}</p>
              </div>
              <div
                style={{backgroundColor: pal.surface, borderColor: pal.border}}
                className="border rounded-lg p-4 space-y-1"
              >
                <p style={{color: pal.accent}} className="font-bold uppercase">
                  Hours
                </p>
                <p style={{color: pal.muted}}>{cfg.workingHours}</p>
              </div>
              <div
                style={{backgroundColor: pal.surface, borderColor: pal.border}}
                className="border rounded-lg p-4 space-y-1"
              >
                <p style={{color: pal.accent}} className="font-bold uppercase">
                  Studio
                </p>
                <p style={{color: pal.muted}}>{cfg.officeAddress}</p>
              </div>
            </div>
            {faqAccordionNode}
          </div>
        ) : archKey === 'department_routing_cards' ? (
          <div className="space-y-8">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {cfg.subjectOptions.slice(0, 3).map((dept) => {
                const selected = subject === dept;
                return (
                  <button
                    key={dept}
                    type="button"
                    onClick={() => setSubject(dept)}
                    style={{
                      backgroundColor: selected ? pal.accent : pal.surface,
                      color: selected ? pal.accentText : pal.text,
                      borderColor: selected ? pal.accent : pal.border,
                    }}
                    className="border rounded-xl p-5 text-left transition-all cursor-pointer space-y-1.5"
                  >
                    <Headphones className="w-5 h-5" />
                    <p className="text-sm font-semibold">{dept}</p>
                    <p className="text-[11px] opacity-80">Click to route inquiry to this team</p>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-4">
                {channelsCardNode}
                {faqAccordionNode}
              </div>
              <div className="lg:col-span-7">{formNode}</div>
            </div>
          </div>
        ) : archKey === 'whatsapp_direct_desk' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              <div
                style={{backgroundColor: pal.accent, color: pal.accentText}}
                className="rounded-xl p-6 space-y-3"
              >
                <MessageCircle className="w-7 h-7" />
                <h2 className="font-display text-2xl font-semibold">Live Concierge &amp; WhatsApp</h2>
                <p className="text-xs opacity-90 leading-relaxed">
                  Need urgent assistance on courier dispatch, multi-seller orders, or certification?
                  Connect directly with our team during {cfg.workingHours}.
                </p>
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{backgroundColor: pal.surface, color: pal.text}}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md text-xs font-bold hover:opacity-90"
                  >
                    <MessageCircle className="w-4 h-4 text-[#16A34A]" />
                    <span>Open WhatsApp ({cfg.whatsappNumber || supportPhone})</span>
                  </a>
                )}
              </div>
              {channelsCardNode}
              {faqAccordionNode}
            </div>
            <div className="lg:col-span-7">{formNode}</div>
          </div>
        ) : archKey === 'boutique_atelier_card' || archKey === 'asymmetric_faq_split' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">{formNode}</div>
            <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
              {faqAccordionNode}
              {channelsCardNode}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-4">
              {channelsCardNode}
              {faqAccordionNode}
            </div>
            <div className="lg:col-span-7">{formNode}</div>
          </div>
        )}
      </main>
    </section>
  );
}
