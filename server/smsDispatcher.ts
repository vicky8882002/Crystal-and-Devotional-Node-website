import crypto from 'node:crypto';
import {
  ORDER_STATUS_LABELS,
  type Order,
  type StoreSettings,
} from '../src/lib/storeTypes.ts';
import {
  DEFAULT_SMS_CONFIG,
  getSmsProviderPreset,
  normalizePhoneForSms,
  renderSmsTemplate,
  sanitizeSmsConfig,
  type SmsConfig,
  type SmsDispatchLog,
  type SmsTriggerKey,
} from '../src/lib/smsProviders.ts';

export interface SmsDatabaseView {
  settings: StoreSettings;
  smsLogs: SmsDispatchLog[];
}

export const SMS_PROVIDER_GROUPS = [
  'India DLT & Transactional Gateways',
  'Global Cloud SMS APIs',
  'Custom HTTP / Webhook Gateway',
] as const;

function isSafePublicHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function getSmsEnvStatusMap(smsCfg?: SmsConfig): Record<string, boolean> {
  const customUrl = smsCfg?.apiEndpointUrl || process.env.CUSTOM_SMS_API_URL || '';
  return {
    msg91: Boolean(process.env.MSG91_AUTH_KEY),
    fast2sms: Boolean(process.env.FAST2SMS_API_KEY),
    textlocal: Boolean(process.env.TEXTLOCAL_API_KEY),
    exotel: Boolean(
      process.env.EXOTEL_API_KEY &&
        process.env.EXOTEL_API_TOKEN &&
        (smsCfg?.accountSid || process.env.EXOTEL_ACCOUNT_SID),
    ),
    gupshup: Boolean(process.env.GUPSHUP_USERID && process.env.GUPSHUP_PASSWORD),
    kaleyra: Boolean(
      process.env.KALEYRA_API_KEY && (smsCfg?.accountSid || process.env.KALEYRA_SID),
    ),
    twofactor: Boolean(process.env.TWOFACTOR_API_KEY),
    karix: Boolean(process.env.KARIX_API_KEY),
    smsalert: Boolean(process.env.SMSALERT_API_KEY),
    knowlarity: Boolean(process.env.KNOWLARITY_API_KEY && process.env.KNOWLARITY_AUTH_KEY),
    airtel_iq: Boolean(
      (process.env.AIRTEL_IQ_API_KEY || process.env.AIRTEL_IQ_AUTH_HEADER) &&
        (smsCfg?.accountSid || process.env.AIRTEL_IQ_CUSTOMER_ID),
    ),
    jio_dlt: Boolean(process.env.JIOCX_API_KEY && process.env.JIOCX_API_URL),
    twilio: Boolean(
      (smsCfg?.accountSid || process.env.TWILIO_ACCOUNT_SID) && process.env.TWILIO_AUTH_TOKEN,
    ),
    vonage: Boolean(process.env.VONAGE_API_KEY && process.env.VONAGE_API_SECRET),
    plivo: Boolean(
      (smsCfg?.accountSid || process.env.PLIVO_AUTH_ID) && process.env.PLIVO_AUTH_TOKEN,
    ),
    aws_sns: Boolean(
      process.env.AWS_SNS_ACCESS_KEY_ID &&
        process.env.AWS_SNS_SECRET_ACCESS_KEY &&
        process.env.AWS_SNS_REGION,
    ),
    messagebird: Boolean(process.env.MESSAGEBIRD_API_KEY),
    sinch: Boolean(
      (smsCfg?.accountSid || process.env.SINCH_SERVICE_PLAN_ID) && process.env.SINCH_API_TOKEN,
    ),
    infobip: Boolean(process.env.INFOBIP_API_KEY && process.env.INFOBIP_BASE_URL),
    clicksend: Boolean(process.env.CLICKSEND_USERNAME && process.env.CLICKSEND_API_KEY),
    telnyx: Boolean(process.env.TELNYX_API_KEY),
    custom_http: Boolean(customUrl && isSafePublicHttpsUrl(customUrl)),
  };
}

function recordSmsLog(db: SmsDatabaseView, log: SmsDispatchLog): SmsDispatchLog {
  if (!Array.isArray(db.smsLogs)) {
    db.smsLogs = [];
  }
  db.smsLogs.unshift(log);
  db.smsLogs = db.smsLogs.slice(0, 100);
  return log;
}

async function fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 10000): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {...init, signal: controller.signal});
  } finally {
    clearTimeout(timer);
  }
}

function stripPlus(phone: string): string {
  return phone.replace(/^\+/, '');
}

async function sendViaProvider(params: {
  smsCfg: SmsConfig;
  toE164: string;
  message: string;
  dltTemplateId?: string;
}): Promise<{attempted: boolean; ok: boolean; detail: string}> {
  const {smsCfg, toE164, message, dltTemplateId} = params;
  const providerId = smsCfg.providerId || 'msg91';
  const preset = getSmsProviderPreset(providerId);
  const toDigits = stripPlus(toE164);
  const indiaLocal10 = toDigits.length === 12 && toDigits.startsWith('91') ? toDigits.slice(2) : toDigits;
  const senderId = (smsCfg.senderId || 'ADVTYA').trim();
  const entityId = (smsCfg.dltEntityId || '').trim();
  const templateId = (dltTemplateId || smsCfg.dltTemplateDefaultId || '').trim();

  try {
    switch (providerId) {
      case 'twilio': {
        const sid = (smsCfg.accountSid || process.env.TWILIO_ACCOUNT_SID || '').trim();
        const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
        if (!sid || !token) return {attempted: false, ok: false, detail: 'Missing TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN'};
        const auth = Buffer.from(`${sid}:${token}`).toString('base64');
        const body = new URLSearchParams({To: toE164, Body: message});
        if (senderId.startsWith('MG')) {
          body.set('MessagingServiceSid', senderId);
        } else {
          body.set('From', senderId);
        }
        const res = await fetchWithTimeout(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
          method: 'POST',
          headers: {Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded'},
          body: body.toString(),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Twilio sent (HTTP ${res.status})` : `Twilio failed (HTTP ${res.status})`,
        };
      }

      case 'msg91': {
        const authKey = (process.env.MSG91_AUTH_KEY || '').trim();
        if (!authKey) return {attempted: false, ok: false, detail: 'Missing MSG91_AUTH_KEY'};
        const payload = templateId
          ? {
              template_id: templateId,
              short_url: '0',
              recipients: [{mobiles: toDigits, var1: message, message}],
            }
          : {
              sender: senderId,
              route: smsCfg.route === 'promotional' ? '1' : '4',
              country: smsCfg.defaultCountryCode.replace(/\D/g, '') || '91',
              sms: [{message, to: [indiaLocal10]}],
            };
        const url = templateId
          ? 'https://control.msg91.com/api/v5/flow/'
          : 'https://api.msg91.com/api/v2/sendsms';
        const res = await fetchWithTimeout(url, {
          method: 'POST',
          headers: {authkey: authKey, 'Content-Type': 'application/json'},
          body: JSON.stringify(payload),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `MSG91 accepted (HTTP ${res.status})` : `MSG91 failed (HTTP ${res.status})`,
        };
      }

      case 'fast2sms': {
        const apiKey = (process.env.FAST2SMS_API_KEY || '').trim();
        if (!apiKey) return {attempted: false, ok: false, detail: 'Missing FAST2SMS_API_KEY'};
        const payload =
          templateId && senderId
            ? {
                route: 'dlt',
                sender_id: senderId,
                message: templateId,
                variables_values: message.slice(0, 120),
                flash: 0,
                numbers: indiaLocal10,
              }
            : {
                route: 'q',
                message,
                flash: 0,
                numbers: indiaLocal10,
              };
        const res = await fetchWithTimeout('https://www.fast2sms.com/dev/bulkV2', {
          method: 'POST',
          headers: {authorization: apiKey, 'Content-Type': 'application/json'},
          body: JSON.stringify(payload),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Fast2SMS accepted (HTTP ${res.status})` : `Fast2SMS failed (HTTP ${res.status})`,
        };
      }

      case 'textlocal': {
        const apiKey = (process.env.TEXTLOCAL_API_KEY || '').trim();
        if (!apiKey) return {attempted: false, ok: false, detail: 'Missing TEXTLOCAL_API_KEY'};
        const body = new URLSearchParams({
          apikey: apiKey,
          numbers: toDigits,
          sender: senderId,
          message,
        });
        const res = await fetchWithTimeout('https://api.textlocal.in/send/', {
          method: 'POST',
          headers: {'Content-Type': 'application/x-www-form-urlencoded'},
          body: body.toString(),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Textlocal accepted (HTTP ${res.status})` : `Textlocal failed (HTTP ${res.status})`,
        };
      }

      case 'exotel': {
        const sid = (smsCfg.accountSid || process.env.EXOTEL_ACCOUNT_SID || '').trim();
        const apiKey = (process.env.EXOTEL_API_KEY || '').trim();
        const apiToken = (process.env.EXOTEL_API_TOKEN || '').trim();
        const subdomain = (process.env.EXOTEL_SUBDOMAIN || 'api.exotel.com').replace(/[^a-zA-Z0-9.-]/g, '');
        if (!sid || !apiKey || !apiToken) {
          return {attempted: false, ok: false, detail: 'Missing EXOTEL_API_KEY / EXOTEL_API_TOKEN / Account SID'};
        }
        const url = `https://${subdomain}/v1/Accounts/${encodeURIComponent(sid)}/Sms/send.json`;
        if (!isSafePublicHttpsUrl(url)) {
          return {attempted: false, ok: false, detail: 'Invalid Exotel subdomain'};
        }
        const auth = Buffer.from(`${apiKey}:${apiToken}`).toString('base64');
        const body = new URLSearchParams({From: senderId, To: toE164, Body: message});
        if (entityId) body.set('DltEntityId', entityId);
        if (templateId) body.set('DltTemplateId', templateId);
        const res = await fetchWithTimeout(url, {
          method: 'POST',
          headers: {Authorization: `Basic ${auth}`, 'Content-Type': 'application/x-www-form-urlencoded'},
          body: body.toString(),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Exotel accepted (HTTP ${res.status})` : `Exotel failed (HTTP ${res.status})`,
        };
      }

      case 'gupshup': {
        const userid = (process.env.GUPSHUP_USERID || '').trim();
        const password = (process.env.GUPSHUP_PASSWORD || '').trim();
        if (!userid || !password) return {attempted: false, ok: false, detail: 'Missing GUPSHUP_USERID / GUPSHUP_PASSWORD'};
        const qs = new URLSearchParams({
          method: 'SendMessage',
          send_to: toDigits,
          msg: message,
          msg_type: 'TEXT',
          userid,
          auth_scheme: 'plain',
          password,
          v: '1.1',
          format: 'json',
          mask: senderId,
        });
        if (entityId) qs.set('principalEntityId', entityId);
        if (templateId) qs.set('dltTemplateId', templateId);
        const res = await fetchWithTimeout(`https://enterprise.smsgupshup.com/GatewayAPI/rest?${qs.toString()}`);
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Gupshup accepted (HTTP ${res.status})` : `Gupshup failed (HTTP ${res.status})`,
        };
      }

      case 'kaleyra': {
        const sid = (smsCfg.accountSid || process.env.KALEYRA_SID || '').trim();
        const apiKey = (process.env.KALEYRA_API_KEY || '').trim();
        if (!sid || !apiKey) return {attempted: false, ok: false, detail: 'Missing KALEYRA_API_KEY / SID'};
        const body = new URLSearchParams({
          to: toE164,
          type: smsCfg.route === 'otp' ? 'OTP' : 'TXN',
          sender: senderId,
          body: message,
        });
        if (templateId) body.set('template_id', templateId);
        const res = await fetchWithTimeout(`https://api.kaleyra.io/v1/${encodeURIComponent(sid)}/messages`, {
          method: 'POST',
          headers: {'api-key': apiKey, 'Content-Type': 'application/x-www-form-urlencoded'},
          body: body.toString(),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Kaleyra accepted (HTTP ${res.status})` : `Kaleyra failed (HTTP ${res.status})`,
        };
      }

      case 'twofactor': {
        const apiKey = (process.env.TWOFACTOR_API_KEY || '').trim();
        if (!apiKey) return {attempted: false, ok: false, detail: 'Missing TWOFACTOR_API_KEY'};
        const res = await fetchWithTimeout(`https://2factor.in/API/V1/${encodeURIComponent(apiKey)}/ADDON_SERVICES/SEND/TSMS`, {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({From: senderId, To: toDigits, Msg: message}),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `2Factor accepted (HTTP ${res.status})` : `2Factor failed (HTTP ${res.status})`,
        };
      }

      case 'karix': {
        const apiKey = (process.env.KARIX_API_KEY || '').trim();
        if (!apiKey) return {attempted: false, ok: false, detail: 'Missing KARIX_API_KEY'};
        const res = await fetchWithTimeout('https://japi.instaalerts.zone/httpapi/JsonReceiver', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            ver: '1.0',
            key: apiKey,
            messages: [
              {
                dest: [toDigits],
                text: message,
                send: senderId,
                type: 'PM',
                ...(entityId ? {dlt_entity_id: entityId} : {}),
                ...(templateId ? {dlt_template_id: templateId} : {}),
              },
            ],
          }),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Karix accepted (HTTP ${res.status})` : `Karix failed (HTTP ${res.status})`,
        };
      }

      case 'smsalert': {
        const apiKey = (process.env.SMSALERT_API_KEY || '').trim();
        if (!apiKey) return {attempted: false, ok: false, detail: 'Missing SMSALERT_API_KEY'};
        const qs = new URLSearchParams({
          apikey: apiKey,
          sender: senderId,
          mobileno: toDigits,
          text: message,
        });
        if (entityId) qs.set('pe_id', entityId);
        if (templateId) qs.set('template_id', templateId);
        const res = await fetchWithTimeout(`https://www.smsalert.co.in/api/push.json?${qs.toString()}`);
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `SMSAlert accepted (HTTP ${res.status})` : `SMSAlert failed (HTTP ${res.status})`,
        };
      }

      case 'knowlarity': {
        const apiKey = (process.env.KNOWLARITY_API_KEY || '').trim();
        const authKey = (process.env.KNOWLARITY_AUTH_KEY || '').trim();
        if (!apiKey || !authKey) return {attempted: false, ok: false, detail: 'Missing KNOWLARITY_API_KEY / KNOWLARITY_AUTH_KEY'};
        const res = await fetchWithTimeout('https://kpi.knowlarity.com/Basic/v1/account/sms/send', {
          method: 'POST',
          headers: {
            'x-api-key': apiKey,
            Authorization: authKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: toE164,
            from: senderId,
            body: message,
            ...(entityId ? {entity_id: entityId} : {}),
            ...(templateId ? {template_id: templateId} : {}),
          }),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Knowlarity accepted (HTTP ${res.status})` : `Knowlarity failed (HTTP ${res.status})`,
        };
      }

      case 'airtel_iq': {
        const customerId = (smsCfg.accountSid || process.env.AIRTEL_IQ_CUSTOMER_ID || '').trim();
        const authHeader = (process.env.AIRTEL_IQ_AUTH_HEADER || process.env.AIRTEL_IQ_API_KEY || '').trim();
        if (!customerId || !authHeader) {
          return {attempted: false, ok: false, detail: 'Missing AIRTEL_IQ_API_KEY / AIRTEL_IQ_AUTH_HEADER / Customer ID'};
        }
        const res = await fetchWithTimeout('https://iqsms.airtel.in/api/v1/send-prepaid-sms', {
          method: 'POST',
          headers: {Authorization: authHeader, 'Content-Type': 'application/json'},
          body: JSON.stringify({
            customerId,
            destinationAddress: [toDigits],
            sourceAddress: senderId,
            messageType: smsCfg.route === 'promotional' ? 'PROMOTIONAL' : 'SERVICE_IMPLICIT',
            message,
            entityId: entityId || undefined,
            dltTemplateId: templateId || undefined,
          }),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Airtel IQ accepted (HTTP ${res.status})` : `Airtel IQ failed (HTTP ${res.status})`,
        };
      }

      case 'jio_dlt': {
        const apiKey = (process.env.JIOCX_API_KEY || '').trim();
        const endpoint = (process.env.JIOCX_API_URL || '').trim();
        if (!apiKey || !endpoint || !isSafePublicHttpsUrl(endpoint)) {
          return {attempted: false, ok: false, detail: 'Missing valid JIOCX_API_KEY / JIOCX_API_URL (HTTPS)'};
        }
        const res = await fetchWithTimeout(endpoint, {
          method: 'POST',
          headers: {Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json'},
          body: JSON.stringify({
            sender_id: senderId,
            to: toDigits,
            message,
            pe_id: entityId || undefined,
            template_id: templateId || undefined,
          }),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `JioCX accepted (HTTP ${res.status})` : `JioCX failed (HTTP ${res.status})`,
        };
      }

      case 'vonage': {
        const apiKey = (process.env.VONAGE_API_KEY || '').trim();
        const apiSecret = (process.env.VONAGE_API_SECRET || '').trim();
        if (!apiKey || !apiSecret) return {attempted: false, ok: false, detail: 'Missing VONAGE_API_KEY / VONAGE_API_SECRET'};
        const res = await fetchWithTimeout('https://rest.nexmo.com/sms/json', {
          method: 'POST',
          headers: {'Content-Type': 'application/json'},
          body: JSON.stringify({
            api_key: apiKey,
            api_secret: apiSecret,
            from: senderId,
            to: toDigits,
            text: message,
          }),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Vonage accepted (HTTP ${res.status})` : `Vonage failed (HTTP ${res.status})`,
        };
      }

      case 'plivo': {
        const authId = (smsCfg.accountSid || process.env.PLIVO_AUTH_ID || '').trim();
        const authToken = (process.env.PLIVO_AUTH_TOKEN || '').trim();
        if (!authId || !authToken) return {attempted: false, ok: false, detail: 'Missing PLIVO_AUTH_ID / PLIVO_AUTH_TOKEN'};
        const auth = Buffer.from(`${authId}:${authToken}`).toString('base64');
        const res = await fetchWithTimeout(`https://api.plivo.com/v1/Account/${encodeURIComponent(authId)}/Message/`, {
          method: 'POST',
          headers: {Authorization: `Basic ${auth}`, 'Content-Type': 'application/json'},
          body: JSON.stringify({src: senderId, dst: toE164, text: message}),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Plivo accepted (HTTP ${res.status})` : `Plivo failed (HTTP ${res.status})`,
        };
      }

      case 'aws_sns': {
        const hasAws = Boolean(
          process.env.AWS_SNS_ACCESS_KEY_ID &&
            process.env.AWS_SNS_SECRET_ACCESS_KEY &&
            process.env.AWS_SNS_REGION,
        );
        return {
          attempted: false,
          ok: false,
          detail: hasAws
            ? 'Amazon SNS credentials detected — connect an HTTPS SNS relay URL or install AWS SDK signer to publish directly.'
            : 'Missing AWS_SNS_ACCESS_KEY_ID / AWS_SNS_SECRET_ACCESS_KEY / AWS_SNS_REGION',
        };
      }

      case 'messagebird': {
        const apiKey = (process.env.MESSAGEBIRD_API_KEY || '').trim();
        if (!apiKey) return {attempted: false, ok: false, detail: 'Missing MESSAGEBIRD_API_KEY'};
        const res = await fetchWithTimeout('https://rest.messagebird.com/messages', {
          method: 'POST',
          headers: {Authorization: `AccessKey ${apiKey}`, 'Content-Type': 'application/json'},
          body: JSON.stringify({originator: senderId, recipients: [toDigits], body: message}),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Bird accepted (HTTP ${res.status})` : `Bird failed (HTTP ${res.status})`,
        };
      }

      case 'sinch': {
        const planId = (smsCfg.accountSid || process.env.SINCH_SERVICE_PLAN_ID || '').trim();
        const token = (process.env.SINCH_API_TOKEN || '').trim();
        const region = (process.env.SINCH_REGION || 'us').toLowerCase() === 'eu' ? 'eu' : 'us';
        if (!planId || !token) return {attempted: false, ok: false, detail: 'Missing SINCH_SERVICE_PLAN_ID / SINCH_API_TOKEN'};
        const res = await fetchWithTimeout(`https://${region}.sms.api.sinch.com/xms/v1/${encodeURIComponent(planId)}/batches`, {
          method: 'POST',
          headers: {Authorization: `Bearer ${token}`, 'Content-Type': 'application/json'},
          body: JSON.stringify({from: senderId, to: [toDigits], body: message}),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Sinch accepted (HTTP ${res.status})` : `Sinch failed (HTTP ${res.status})`,
        };
      }

      case 'infobip': {
        const apiKey = (process.env.INFOBIP_API_KEY || '').trim();
        const rawBase = (process.env.INFOBIP_BASE_URL || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
        if (!apiKey || !rawBase) return {attempted: false, ok: false, detail: 'Missing INFOBIP_API_KEY / INFOBIP_BASE_URL'};
        const url = `https://${rawBase}/sms/2/text/advanced`;
        if (!isSafePublicHttpsUrl(url)) return {attempted: false, ok: false, detail: 'Invalid INFOBIP_BASE_URL'};
        const res = await fetchWithTimeout(url, {
          method: 'POST',
          headers: {Authorization: `App ${apiKey}`, 'Content-Type': 'application/json'},
          body: JSON.stringify({
            messages: [{from: senderId, destinations: [{to: toDigits}], text: message}],
          }),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Infobip accepted (HTTP ${res.status})` : `Infobip failed (HTTP ${res.status})`,
        };
      }

      case 'clicksend': {
        const username = (process.env.CLICKSEND_USERNAME || '').trim();
        const apiKey = (process.env.CLICKSEND_API_KEY || '').trim();
        if (!username || !apiKey) return {attempted: false, ok: false, detail: 'Missing CLICKSEND_USERNAME / CLICKSEND_API_KEY'};
        const auth = Buffer.from(`${username}:${apiKey}`).toString('base64');
        const res = await fetchWithTimeout('https://rest.clicksend.com/v3/sms/send', {
          method: 'POST',
          headers: {Authorization: `Basic ${auth}`, 'Content-Type': 'application/json'},
          body: JSON.stringify({
            messages: [{source: 'website', from: senderId, to: toE164, body: message}],
          }),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `ClickSend accepted (HTTP ${res.status})` : `ClickSend failed (HTTP ${res.status})`,
        };
      }

      case 'telnyx': {
        const apiKey = (process.env.TELNYX_API_KEY || '').trim();
        if (!apiKey) return {attempted: false, ok: false, detail: 'Missing TELNYX_API_KEY'};
        const res = await fetchWithTimeout('https://api.telnyx.com/v2/messages', {
          method: 'POST',
          headers: {Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json'},
          body: JSON.stringify({from: senderId, to: toE164, text: message}),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Telnyx accepted (HTTP ${res.status})` : `Telnyx failed (HTTP ${res.status})`,
        };
      }

      case 'custom_http': {
        const endpoint = (smsCfg.apiEndpointUrl || process.env.CUSTOM_SMS_API_URL || '').trim();
        if (!endpoint || !isSafePublicHttpsUrl(endpoint)) {
          return {attempted: false, ok: false, detail: 'Custom SMS Gateway requires a public HTTPS URL.'};
        }
        const apiKey = (process.env.CUSTOM_SMS_API_KEY || '').trim();
        const headers: Record<string, string> = {'Content-Type': 'application/json'};
        if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

        if (smsCfg.httpMethod === 'GET') {
          const url = new URL(endpoint);
          url.searchParams.set('to', toE164);
          url.searchParams.set('message', message);
          url.searchParams.set('sender', senderId);
          if (entityId) url.searchParams.set('entity_id', entityId);
          if (templateId) url.searchParams.set('template_id', templateId);
          const res = await fetchWithTimeout(url.toString(), {method: 'GET', headers});
          return {
            attempted: true,
            ok: res.ok,
            detail: res.ok ? `Custom SMS GET accepted (HTTP ${res.status})` : `Custom SMS GET failed (HTTP ${res.status})`,
          };
        }

        const res = await fetchWithTimeout(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            to: toE164,
            message,
            senderId,
            dltEntityId: entityId || undefined,
            dltTemplateId: templateId || undefined,
            route: smsCfg.route,
          }),
        });
        return {
          attempted: true,
          ok: res.ok,
          detail: res.ok ? `Custom SMS POST accepted (HTTP ${res.status})` : `Custom SMS POST failed (HTTP ${res.status})`,
        };
      }

      default:
        return {attempted: false, ok: false, detail: `Unsupported SMS provider: ${preset.name}`};
    }
  } catch (err) {
    return {
      attempted: true,
      ok: false,
      detail: `${preset.name} request error: ${err instanceof Error ? err.message : 'network error'}`,
    };
  }
}

export async function dispatchSms(
  db: SmsDatabaseView,
  params: {
    to: string;
    message: string;
    triggerKey: SmsTriggerKey | 'admin_alert' | 'test';
    orderNumber?: string;
    dltTemplateId?: string;
    forceWhenMasterOff?: boolean;
  },
): Promise<SmsDispatchLog> {
  const smsCfg = sanitizeSmsConfig(db.settings.sms || DEFAULT_SMS_CONFIG);
  const providerPreset = getSmsProviderPreset(smsCfg.providerId);
  const normalizedPhone = normalizePhoneForSms(params.to, smsCfg.defaultCountryCode);

  if (!normalizedPhone) {
    return recordSmsLog(db, {
      id: crypto.randomUUID(),
      to: String(params.to || ''),
      providerId: smsCfg.providerId,
      triggerKey: params.triggerKey,
      message: params.message.slice(0, 480),
      orderNumber: params.orderNumber,
      status: 'failed',
      detail: 'Invalid recipient phone number.',
      createdAt: new Date().toISOString(),
    });
  }

  if (!smsCfg.enabled && !params.forceWhenMasterOff) {
    return recordSmsLog(db, {
      id: crypto.randomUUID(),
      to: normalizedPhone,
      providerId: smsCfg.providerId,
      triggerKey: params.triggerKey,
      message: params.message.slice(0, 480),
      orderNumber: params.orderNumber,
      status: 'disabled',
      detail: 'Master SMS switch is OFF in Admin -> SMS Providers.',
      createdAt: new Date().toISOString(),
    });
  }

  if (
    params.triggerKey !== 'admin_alert' &&
    params.triggerKey !== 'test' &&
    !smsCfg.triggers[params.triggerKey] &&
    !params.forceWhenMasterOff
  ) {
    return recordSmsLog(db, {
      id: crypto.randomUUID(),
      to: normalizedPhone,
      providerId: smsCfg.providerId,
      triggerKey: params.triggerKey,
      message: params.message.slice(0, 480),
      orderNumber: params.orderNumber,
      status: 'disabled',
      detail: `SMS trigger "${params.triggerKey}" is turned OFF in Admin -> SMS Providers.`,
      createdAt: new Date().toISOString(),
    });
  }

  const res = await sendViaProvider({
    smsCfg,
    toE164: normalizedPhone,
    message: params.message,
    dltTemplateId: params.dltTemplateId,
  });

  if (!res.attempted) {
    return recordSmsLog(db, {
      id: crypto.randomUUID(),
      to: normalizedPhone,
      providerId: smsCfg.providerId,
      triggerKey: params.triggerKey,
      message: params.message.slice(0, 480),
      orderNumber: params.orderNumber,
      status: 'queued_preview',
      detail: `${providerPreset.name}: ${res.detail} — logged in Preview Mode.`,
      createdAt: new Date().toISOString(),
    });
  }

  return recordSmsLog(db, {
    id: crypto.randomUUID(),
    to: normalizedPhone,
    providerId: smsCfg.providerId,
    triggerKey: params.triggerKey,
    message: params.message.slice(0, 480),
    orderNumber: params.orderNumber,
    status: res.ok ? 'sent' : 'failed',
    detail: res.detail,
    createdAt: new Date().toISOString(),
  });
}

export async function sendOrderSms(
  db: SmsDatabaseView,
  params: {
    order: Order;
    triggerKey: SmsTriggerKey;
    customNote?: string;
    customMessage?: string;
    refundAmount?: number;
    overridePhone?: string;
    force?: boolean;
  },
): Promise<SmsDispatchLog | null> {
  const smsCfg = sanitizeSmsConfig(db.settings.sms || DEFAULT_SMS_CONFIG);
  const phone = (params.overridePhone || params.order.phone || '').trim();
  if (!phone) return null;

  if (!params.force && (!smsCfg.enabled || !smsCfg.triggers[params.triggerKey])) {
    return null;
  }

  const tpl = smsCfg.templates[params.triggerKey];
  const baseUrl = (db.settings.siteUrl || process.env.APP_URL || '').replace(/\/+$/, '');
  const trackingUrl =
    params.order.shipment?.trackingUrl ||
    (baseUrl ? `${baseUrl}/track-order` : '');
  const reviewUrl =
    params.order.reviewVerificationToken && baseUrl
      ? `${baseUrl}/?reviewToken=${encodeURIComponent(params.order.reviewVerificationToken)}`
      : baseUrl || '';

  const vars: Record<string, string | number | undefined> = {
    storeName: db.settings.websiteName || 'Advitya Sanatani Store',
    orderNumber: params.order.orderNumber,
    customerName: params.order.customerName,
    totalAmount: params.order.totalAmount,
    statusLabel: ORDER_STATUS_LABELS[params.order.status] || params.order.status,
    courierName: params.order.shipment?.courierName || 'Courier',
    awbCode: params.order.shipment?.awbCode || 'Pending',
    trackingUrl,
    refundAmount: params.refundAmount ?? params.order.refundedAmount ?? 0,
    upiTxnId: params.order.upiTransactionId || '',
    reviewUrl,
    customNote: params.customNote || '',
  };

  const message = params.customMessage
    ? renderSmsTemplate(params.customMessage, vars, db.settings.customShortcodes)
    : renderSmsTemplate(tpl?.body || '', vars, db.settings.customShortcodes);

  return dispatchSms(db, {
    to: phone,
    message,
    triggerKey: params.triggerKey,
    orderNumber: params.order.orderNumber,
    dltTemplateId: tpl?.dltTemplateId,
    forceWhenMasterOff: params.force,
  });
}
