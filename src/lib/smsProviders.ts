import type {CustomShortcodeItem, OrderStatus} from './storeTypes.ts';
import {applyCustomShortcodesToText} from './shortcodesCatalog.ts';

export type SmsProviderGroup =
  | 'India DLT & Transactional Gateways'
  | 'Global Cloud SMS APIs'
  | 'Custom HTTP / Webhook Gateway';

export type SmsTriggerKey =
  | 'order_confirmation'
  | 'pending'
  | 'on_hold'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'refunded'
  | 'partial_refund'
  | 'failed'
  | 'upi_verified'
  | 'upi_rejected'
  | 'review_request'
  | 'otp_login'
  | 'custom_broadcast';

export interface SmsProviderPreset {
  id: string;
  name: string;
  group: SmsProviderGroup;
  regionLabel: string;
  supportsDlt: boolean;
  requiresAccountSid?: boolean;
  accountSidLabel?: string;
  senderIdLabel: string;
  senderIdHint: string;
  envKeys: string[];
  setupSteps: string[];
  docsUrl: string;
  endpointHint?: string;
}

export interface SmsTemplateItem {
  body: string;
  dltTemplateId?: string;
}

export interface SmsConfig {
  enabled: boolean;
  providerId: string;
  defaultCountryCode: string;
  senderId: string;
  dltEntityId?: string;
  dltTemplateDefaultId?: string;
  route: 'transactional' | 'otp' | 'promotional';
  accountSid?: string;
  apiEndpointUrl?: string;
  httpMethod?: 'POST' | 'GET';
  adminAlertPhone: string;
  notifyAdminOnNewOrder: boolean;
  notifyAdminOnPaymentFailed: boolean;
  triggers: Record<SmsTriggerKey, boolean>;
  templates: Record<SmsTriggerKey, SmsTemplateItem>;
}

export interface SmsDispatchLog {
  id: string;
  to: string;
  providerId: string;
  triggerKey: SmsTriggerKey | 'admin_alert' | 'test';
  message: string;
  orderNumber?: string;
  status: 'sent' | 'queued_preview' | 'failed' | 'disabled';
  detail: string;
  createdAt: string;
}

export interface SmsTriggerMeta {
  key: SmsTriggerKey;
  label: string;
  description: string;
  category: 'Order Lifecycle' | 'Payments & UPI' | 'Customer & Broadcast';
  orderStatus?: OrderStatus;
}

export const ALL_SMS_TRIGGER_META: SmsTriggerMeta[] = [
  {
    key: 'order_confirmation',
    label: 'Order Placed / Confirmed',
    description: 'Sent automatically when a customer completes checkout.',
    category: 'Order Lifecycle',
  },
  {
    key: 'pending',
    label: 'Pending Payment',
    description: 'Reminder sent when an order is awaiting payment.',
    category: 'Order Lifecycle',
    orderStatus: 'pending',
  },
  {
    key: 'on_hold',
    label: 'Order On Hold',
    description: 'Sent when an order is paused for verification or stock check.',
    category: 'Order Lifecycle',
    orderStatus: 'on_hold',
  },
  {
    key: 'processing',
    label: 'Order Processing',
    description: 'Sent while the order is being packed and prepared.',
    category: 'Order Lifecycle',
    orderStatus: 'processing',
  },
  {
    key: 'shipped',
    label: 'Order Shipped / Dispatched',
    description: 'Sent with courier name and tracking number when dispatched.',
    category: 'Order Lifecycle',
    orderStatus: 'shipped',
  },
  {
    key: 'delivered',
    label: 'Order Delivered',
    description: 'Sent when courier marks the shipment delivered.',
    category: 'Order Lifecycle',
    orderStatus: 'delivered',
  },
  {
    key: 'cancelled',
    label: 'Order Cancelled',
    description: 'Sent when an order is cancelled by admin or customer.',
    category: 'Order Lifecycle',
    orderStatus: 'cancelled',
  },
  {
    key: 'refunded',
    label: 'Full Refund Issued',
    description: 'Sent when a full order refund is recorded.',
    category: 'Payments & UPI',
    orderStatus: 'refunded',
  },
  {
    key: 'partial_refund',
    label: 'Partial Refund Issued',
    description: 'Sent when a partial refund amount is processed.',
    category: 'Payments & UPI',
    orderStatus: 'partial_refund',
  },
  {
    key: 'failed',
    label: 'Payment / Order Failed',
    description: 'Sent when a payment or checkout attempt fails.',
    category: 'Payments & UPI',
    orderStatus: 'failed',
  },
  {
    key: 'upi_verified',
    label: 'UPI Payment Verified',
    description: 'Sent when admin approves a customer BHIM UPI transaction ID.',
    category: 'Payments & UPI',
  },
  {
    key: 'upi_rejected',
    label: 'UPI Payment Rejected',
    description: 'Sent if a UPI transaction ID could not be verified.',
    category: 'Payments & UPI',
  },
  {
    key: 'review_request',
    label: 'Post-Delivery Review Invite',
    description: 'Sent to invite verified buyers to leave a product review.',
    category: 'Customer & Broadcast',
  },
  {
    key: 'otp_login',
    label: 'OTP / Account Verification',
    description: 'Used when sending one-time login or password reset codes.',
    category: 'Customer & Broadcast',
  },
  {
    key: 'custom_broadcast',
    label: 'Custom / Broadcast SMS',
    description: 'Controls manual custom SMS sent from Admin or Orders.',
    category: 'Customer & Broadcast',
  },
];

export const ALL_SMS_TRIGGERS: SmsTriggerKey[] = ALL_SMS_TRIGGER_META.map((t) => t.key);

export const SMS_PROVIDER_PRESETS: SmsProviderPreset[] = [
  // India DLT & Transactional Gateways
  {
    id: 'msg91',
    name: 'MSG91',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India + Global',
    supportsDlt: true,
    senderIdLabel: 'Sender ID (DLT Header)',
    senderIdHint: 'e.g. ADVTYA (6 chars approved on DLT)',
    envKeys: ['MSG91_AUTH_KEY'],
    setupSteps: [
      'Create an account at msg91.com and register your Entity ID and Sender ID on TRAI DLT.',
      'Copy your Auth Key from MSG91 -> Authkey and set MSG91_AUTH_KEY in server secrets.',
      'Add DLT Template ID for each SMS event below (MSG91 Flow API requires template ID for India).',
    ],
    docsUrl: 'https://docs.msg91.com/',
  },
  {
    id: 'fast2sms',
    name: 'Fast2SMS',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India',
    supportsDlt: true,
    senderIdLabel: 'Sender ID (DLT Header)',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['FAST2SMS_API_KEY'],
    setupSteps: [
      'Log in to fast2sms.com -> Dev API and copy your API Authorization Key.',
      'Set FAST2SMS_API_KEY in server secrets.',
      'For DLT route, enter your approved Sender ID and template IDs below; quick route works without DLT for testing.',
    ],
    docsUrl: 'https://docs.fast2sms.com/',
  },
  {
    id: 'textlocal',
    name: 'Textlocal India',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India',
    supportsDlt: true,
    senderIdLabel: 'Sender ID',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['TEXTLOCAL_API_KEY'],
    setupSteps: [
      'Generate an API Key in Textlocal -> Settings -> API Keys.',
      'Set TEXTLOCAL_API_KEY in server secrets.',
      'Approve your sender header and message templates on DLT and paste them here.',
    ],
    docsUrl: 'https://api.textlocal.in/docs/',
  },
  {
    id: 'exotel',
    name: 'Exotel',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India + SEA',
    supportsDlt: true,
    requiresAccountSid: true,
    accountSidLabel: 'Exotel Account SID',
    senderIdLabel: 'Exotel Sender ID / Virtual Number',
    senderIdHint: 'e.g. ADVTYA or ExoPhone',
    envKeys: ['EXOTEL_API_KEY', 'EXOTEL_API_TOKEN', 'EXOTEL_SUBDOMAIN'],
    setupSteps: [
      'In Exotel Dashboard -> API Settings, copy Account SID, API Key, API Token, and Subdomain.',
      'Set EXOTEL_API_KEY, EXOTEL_API_TOKEN, and EXOTEL_SUBDOMAIN (default api.exotel.com) in server secrets.',
      'Enter your Account SID, DLT Entity ID, and approved Sender ID here.',
    ],
    docsUrl: 'https://developer.exotel.com/api/#send-sms',
  },
  {
    id: 'gupshup',
    name: 'Gupshup',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India + Global',
    supportsDlt: true,
    senderIdLabel: 'DLT Mask / Sender ID',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['GUPSHUP_USERID', 'GUPSHUP_PASSWORD'],
    setupSteps: [
      'Use your Gupshup Enterprise SMS account user ID and password.',
      'Set GUPSHUP_USERID and GUPSHUP_PASSWORD in server secrets.',
      'Add your approved DLT Entity ID and Template IDs below.',
    ],
    docsUrl: 'https://enterprise.smsgupshup.com/',
  },
  {
    id: 'kaleyra',
    name: 'Kaleyra (Solutions Infini)',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India + Global',
    supportsDlt: true,
    requiresAccountSid: true,
    accountSidLabel: 'Kaleyra SID',
    senderIdLabel: 'Sender ID',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['KALEYRA_API_KEY'],
    setupSteps: [
      'Copy your SID and API Key from Kaleyra Dashboard -> Developers.',
      'Set KALEYRA_API_KEY in server secrets and paste your SID here.',
      'Fill in your DLT Entity ID and template IDs.',
    ],
    docsUrl: 'https://developers.kaleyra.io/',
  },
  {
    id: 'twofactor',
    name: '2Factor.in',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India',
    supportsDlt: true,
    senderIdLabel: 'Sender ID (From)',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['TWOFACTOR_API_KEY'],
    setupSteps: [
      'Sign up at 2factor.in and copy your API key from the dashboard.',
      'Set TWOFACTOR_API_KEY in server secrets.',
      'Ensure transactional templates match your DLT registration.',
    ],
    docsUrl: 'https://2factor.in/API/',
  },
  {
    id: 'karix',
    name: 'Karix (Tanla / ValueFirst)',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India + Global',
    supportsDlt: true,
    senderIdLabel: 'Approved Sender ID',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['KARIX_API_KEY'],
    setupSteps: [
      'Generate a Karix REST API key in your Karix portal.',
      'Set KARIX_API_KEY in server secrets.',
      'Provide your approved DLT Header and Entity ID below.',
    ],
    docsUrl: 'https://www.karix.com/',
  },
  {
    id: 'smsalert',
    name: 'SMSAlert.co.in',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India',
    supportsDlt: true,
    senderIdLabel: 'Sender ID',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['SMSALERT_API_KEY'],
    setupSteps: [
      'Log in to smsalert.co.in -> API Key and generate your key.',
      'Set SMSALERT_API_KEY in server secrets.',
      'Enter your approved DLT Sender ID below.',
    ],
    docsUrl: 'https://www.smsalert.co.in/',
  },
  {
    id: 'knowlarity',
    name: 'Knowlarity',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India',
    supportsDlt: true,
    senderIdLabel: 'Sender ID',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['KNOWLARITY_API_KEY', 'KNOWLARITY_AUTH_KEY'],
    setupSteps: [
      'Set KNOWLARITY_API_KEY and KNOWLARITY_AUTH_KEY in server secrets.',
      'Configure your approved DLT header and templates below.',
    ],
    docsUrl: 'https://developer.knowlarity.com/',
  },
  {
    id: 'airtel_iq',
    name: 'Airtel IQ SMS',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India',
    supportsDlt: true,
    requiresAccountSid: true,
    accountSidLabel: 'Airtel IQ Customer ID',
    senderIdLabel: 'DLT Source Address / Header',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['AIRTEL_IQ_API_KEY', 'AIRTEL_IQ_AUTH_HEADER'],
    setupSteps: [
      'Set AIRTEL_IQ_API_KEY (or AIRTEL_IQ_AUTH_HEADER) in server secrets.',
      'Enter your Airtel IQ Customer ID, DLT Entity ID, and template IDs below.',
    ],
    docsUrl: 'https://www.airtel.in/business/airtel-iq/',
  },
  {
    id: 'jio_dlt',
    name: 'JioCX / Jio DLT Gateway',
    group: 'India DLT & Transactional Gateways',
    regionLabel: 'India',
    supportsDlt: true,
    senderIdLabel: 'Jio DLT Header',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['JIOCX_API_KEY', 'JIOCX_API_URL'],
    setupSteps: [
      'Set JIOCX_API_KEY and JIOCX_API_URL (your assigned JioCX HTTPS endpoint) in server secrets.',
      'Enter your registered Entity ID and template IDs below.',
    ],
    docsUrl: 'https://www.jiocx.com/',
  },

  // Global Cloud SMS APIs
  {
    id: 'twilio',
    name: 'Twilio',
    group: 'Global Cloud SMS APIs',
    regionLabel: 'Worldwide',
    supportsDlt: false,
    requiresAccountSid: true,
    accountSidLabel: 'Twilio Account SID',
    senderIdLabel: 'Twilio From Number / Messaging Service SID',
    senderIdHint: 'e.g. +14155550199 or MGxxxxxxxx',
    envKeys: ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN'],
    setupSteps: [
      'In Twilio Console, copy your Account SID and Auth Token.',
      'Set TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in server secrets.',
      'Enter your Twilio phone number (E.164) or Messaging Service SID in Sender ID.',
    ],
    docsUrl: 'https://www.twilio.com/docs/sms/api',
  },
  {
    id: 'vonage',
    name: 'Vonage (Nexmo)',
    group: 'Global Cloud SMS APIs',
    regionLabel: 'Worldwide',
    supportsDlt: false,
    senderIdLabel: 'From Name / Virtual Number',
    senderIdHint: 'e.g. Advitya or +447700900123',
    envKeys: ['VONAGE_API_KEY', 'VONAGE_API_SECRET'],
    setupSteps: [
      'Get your API Key and Secret from dashboard.nexmo.com.',
      'Set VONAGE_API_KEY and VONAGE_API_SECRET in server secrets.',
      'Set your approved sender name or virtual number below.',
    ],
    docsUrl: 'https://developer.vonage.com/en/messaging/sms/overview',
  },
  {
    id: 'plivo',
    name: 'Plivo',
    group: 'Global Cloud SMS APIs',
    regionLabel: 'Worldwide',
    supportsDlt: false,
    requiresAccountSid: true,
    accountSidLabel: 'Plivo Auth ID',
    senderIdLabel: 'Plivo Source Number / Sender',
    senderIdHint: 'e.g. +14155550199',
    envKeys: ['PLIVO_AUTH_ID', 'PLIVO_AUTH_TOKEN'],
    setupSteps: [
      'In Plivo Console, copy your Auth ID and Auth Token.',
      'Set PLIVO_AUTH_ID and PLIVO_AUTH_TOKEN in server secrets.',
      'Enter your Plivo phone number or registered Sender ID below.',
    ],
    docsUrl: 'https://www.plivo.com/docs/sms/api/message/',
  },
  {
    id: 'aws_sns',
    name: 'Amazon SNS (SMS)',
    group: 'Global Cloud SMS APIs',
    regionLabel: 'Worldwide',
    supportsDlt: true,
    senderIdLabel: 'SNS Sender ID',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['AWS_SNS_ACCESS_KEY_ID', 'AWS_SNS_SECRET_ACCESS_KEY', 'AWS_SNS_REGION'],
    setupSteps: [
      'Configure an IAM user with sns:Publish permissions for SMS.',
      'Set AWS_SNS_ACCESS_KEY_ID, AWS_SNS_SECRET_ACCESS_KEY, and AWS_SNS_REGION in server secrets.',
      'Note: For India SMS via SNS, also enter your DLT Entity ID and Template IDs.',
    ],
    docsUrl: 'https://docs.aws.amazon.com/sns/latest/dg/sms_publish-to-phone.html',
  },
  {
    id: 'messagebird',
    name: 'Bird (MessageBird)',
    group: 'Global Cloud SMS APIs',
    regionLabel: 'Worldwide',
    supportsDlt: false,
    senderIdLabel: 'Originator (Sender)',
    senderIdHint: 'e.g. Advitya or +31612345678',
    envKeys: ['MESSAGEBIRD_API_KEY'],
    setupSteps: [
      'Create an API access key in Bird/MessageBird Dashboard.',
      'Set MESSAGEBIRD_API_KEY in server secrets.',
      'Enter your originator name or number below.',
    ],
    docsUrl: 'https://docs.bird.com/',
  },
  {
    id: 'sinch',
    name: 'Sinch',
    group: 'Global Cloud SMS APIs',
    regionLabel: 'Worldwide',
    supportsDlt: false,
    requiresAccountSid: true,
    accountSidLabel: 'Sinch Service Plan ID',
    senderIdLabel: 'Sinch From Number / Sender',
    senderIdHint: 'e.g. +14155550199',
    envKeys: ['SINCH_API_TOKEN', 'SINCH_REGION'],
    setupSteps: [
      'In Sinch Dashboard -> SMS APIs, copy your Service Plan ID and API Token.',
      'Set SINCH_API_TOKEN and SINCH_REGION (us or eu) in server secrets.',
      'Paste your Service Plan ID and From number here.',
    ],
    docsUrl: 'https://developers.sinch.com/docs/sms/api-reference/',
  },
  {
    id: 'infobip',
    name: 'Infobip',
    group: 'Global Cloud SMS APIs',
    regionLabel: 'Worldwide',
    supportsDlt: true,
    senderIdLabel: 'Sender ID',
    senderIdHint: 'e.g. Advitya',
    envKeys: ['INFOBIP_API_KEY', 'INFOBIP_BASE_URL'],
    setupSteps: [
      'Copy your API Key and Base URL (e.g. xxxxx.api.infobip.com) from Infobip Portal.',
      'Set INFOBIP_API_KEY and INFOBIP_BASE_URL in server secrets.',
      'Enter your approved Sender ID below.',
    ],
    docsUrl: 'https://www.infobip.com/docs/api/channels/sms',
  },
  {
    id: 'clicksend',
    name: 'ClickSend',
    group: 'Global Cloud SMS APIs',
    regionLabel: 'Worldwide',
    supportsDlt: false,
    senderIdLabel: 'Sender ID / Number',
    senderIdHint: 'e.g. Advitya',
    envKeys: ['CLICKSEND_USERNAME', 'CLICKSEND_API_KEY'],
    setupSteps: [
      'Get your ClickSend username and API Key from Developers -> API Credentials.',
      'Set CLICKSEND_USERNAME and CLICKSEND_API_KEY in server secrets.',
    ],
    docsUrl: 'https://developers.clicksend.com/docs/rest/v3/',
  },
  {
    id: 'telnyx',
    name: 'Telnyx',
    group: 'Global Cloud SMS APIs',
    regionLabel: 'Worldwide',
    supportsDlt: false,
    senderIdLabel: 'Telnyx From Number / Messaging Profile',
    senderIdHint: 'e.g. +14155550199',
    envKeys: ['TELNYX_API_KEY'],
    setupSteps: [
      'Create an API key in Telnyx Mission Control Portal.',
      'Set TELNYX_API_KEY in server secrets.',
      'Enter your SMS-enabled Telnyx number in Sender ID.',
    ],
    docsUrl: 'https://developers.telnyx.com/docs/api/v2/messaging',
  },

  // Custom HTTP / Webhook Gateway
  {
    id: 'custom_http',
    name: 'Custom HTTP REST / Webhook SMS Gateway',
    group: 'Custom HTTP / Webhook Gateway',
    regionLabel: 'Any Provider',
    supportsDlt: true,
    senderIdLabel: 'Sender ID',
    senderIdHint: 'e.g. ADVTYA',
    envKeys: ['CUSTOM_SMS_API_KEY'],
    setupSteps: [
      'Enter any public HTTPS SMS endpoint URL below (JSON POST or query GET).',
      'Optionally set CUSTOM_SMS_API_KEY in server secrets (sent as Bearer token).',
      'Your endpoint receives {to, message, senderId, dltEntityId, dltTemplateId, route}.',
    ],
    docsUrl: 'https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API',
    endpointHint: 'https://api.your-sms-provider.com/v1/send',
  },
];

export function getSmsProviderPreset(providerId?: string): SmsProviderPreset {
  return (
    SMS_PROVIDER_PRESETS.find((p) => p.id === providerId) || SMS_PROVIDER_PRESETS[0]
  );
}

export const DEFAULT_SMS_TEMPLATES: Record<SmsTriggerKey, SmsTemplateItem> = {
  order_confirmation: {
    body: 'Namaste {{customerName}}, your order {{orderNumber}} of Rs.{{totalAmount}} is confirmed at {{storeName}}. Thank you!',
  },
  pending: {
    body: '{{storeName}}: Order {{orderNumber}} (Rs.{{totalAmount}}) is awaiting payment. Please complete payment to confirm dispatch.',
  },
  on_hold: {
    body: '{{storeName}}: Order {{orderNumber}} is currently On Hold. {{customNote}} Our team will update you shortly.',
  },
  processing: {
    body: '{{storeName}}: Great news! Order {{orderNumber}} is now being packed and prepared for dispatch.',
  },
  shipped: {
    body: '{{storeName}}: Order {{orderNumber}} shipped via {{courierName}}. Tracking/AWB: {{awbCode}}. {{trackingUrl}}',
  },
  delivered: {
    body: '{{storeName}}: Order {{orderNumber}} has been delivered. Thank you for shopping with us!',
  },
  cancelled: {
    body: '{{storeName}}: Order {{orderNumber}} has been cancelled. For any help, please reach out to our support team.',
  },
  refunded: {
    body: '{{storeName}}: Full refund of Rs.{{refundAmount}} processed for order {{orderNumber}}. It will reflect in 3-7 business days.',
  },
  partial_refund: {
    body: '{{storeName}}: Partial refund of Rs.{{refundAmount}} processed for order {{orderNumber}}.',
  },
  failed: {
    body: '{{storeName}}: Payment for order {{orderNumber}} could not be completed. Please retry checkout to reserve your items.',
  },
  upi_verified: {
    body: '{{storeName}}: UPI payment (Txn {{upiTxnId}}) for order {{orderNumber}} is verified! We are preparing your order.',
  },
  upi_rejected: {
    body: '{{storeName}}: We could not verify UPI Txn {{upiTxnId}} for order {{orderNumber}}. Please share the correct UTR with support.',
  },
  review_request: {
    body: 'Namaste {{customerName}}, hope you love your {{storeName}} order {{orderNumber}}! Share your review: {{reviewUrl}}',
  },
  otp_login: {
    body: 'Your {{storeName}} verification OTP is {{otpCode}}. Valid for 10 minutes. Do not share it with anyone.',
  },
  custom_broadcast: {
    body: '{{storeName}}: {{customNote}}',
  },
};

export const DEFAULT_SMS_TRIGGERS: Record<SmsTriggerKey, boolean> = {
  order_confirmation: true,
  pending: false,
  on_hold: true,
  processing: true,
  shipped: true,
  delivered: true,
  cancelled: true,
  refunded: true,
  partial_refund: true,
  failed: false,
  upi_verified: true,
  upi_rejected: true,
  review_request: false,
  otp_login: true,
  custom_broadcast: true,
};

export const DEFAULT_SMS_CONFIG: SmsConfig = {
  enabled: false,
  providerId: 'msg91',
  defaultCountryCode: '+91',
  senderId: 'ADVTYA',
  dltEntityId: '',
  dltTemplateDefaultId: '',
  route: 'transactional',
  accountSid: '',
  apiEndpointUrl: '',
  httpMethod: 'POST',
  adminAlertPhone: '',
  notifyAdminOnNewOrder: false,
  notifyAdminOnPaymentFailed: false,
  triggers: {...DEFAULT_SMS_TRIGGERS},
  templates: Object.fromEntries(
    ALL_SMS_TRIGGERS.map((k) => [k, {...DEFAULT_SMS_TEMPLATES[k]}]),
  ) as Record<SmsTriggerKey, SmsTemplateItem>,
};

function isSafeHttpsUrlClient(raw?: string): boolean {
  if (!raw || typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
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
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function sanitizeSmsConfig(raw?: Partial<SmsConfig>): SmsConfig {
  const src = raw && typeof raw === 'object' ? raw : {};
  const validProvider =
    typeof src.providerId === 'string' &&
    SMS_PROVIDER_PRESETS.some((p) => p.id === src.providerId)
      ? src.providerId
      : DEFAULT_SMS_CONFIG.providerId;

  const ccRaw = typeof src.defaultCountryCode === 'string' ? src.defaultCountryCode.trim() : '+91';
  const ccDigits = ccRaw.replace(/\D/g, '').slice(0, 4);
  const defaultCountryCode = ccDigits ? `+${ccDigits}` : '+91';

  const route: SmsConfig['route'] =
    src.route === 'otp' || src.route === 'promotional' ? src.route : 'transactional';

  const triggers = {...DEFAULT_SMS_TRIGGERS};
  if (src.triggers && typeof src.triggers === 'object') {
    for (const key of ALL_SMS_TRIGGERS) {
      if (typeof src.triggers[key] === 'boolean') {
        triggers[key] = src.triggers[key];
      }
    }
  }

  const templates = {} as Record<SmsTriggerKey, SmsTemplateItem>;
  for (const key of ALL_SMS_TRIGGERS) {
    const savedTpl = src.templates && typeof src.templates === 'object' ? src.templates[key] : undefined;
    const body =
      savedTpl && typeof savedTpl.body === 'string' && savedTpl.body.trim()
        ? savedTpl.body.slice(0, 900)
        : DEFAULT_SMS_TEMPLATES[key].body;
    const dltTemplateId =
      savedTpl && typeof savedTpl.dltTemplateId === 'string'
        ? savedTpl.dltTemplateId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
        : '';
    templates[key] = {body, dltTemplateId};
  }

  return {
    enabled: Boolean(src.enabled),
    providerId: validProvider,
    defaultCountryCode,
    senderId:
      typeof src.senderId === 'string'
        ? src.senderId.replace(/[^a-zA-Z0-9+_-]/g, '').slice(0, 24)
        : DEFAULT_SMS_CONFIG.senderId,
    dltEntityId:
      typeof src.dltEntityId === 'string'
        ? src.dltEntityId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
        : '',
    dltTemplateDefaultId:
      typeof src.dltTemplateDefaultId === 'string'
        ? src.dltTemplateDefaultId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64)
        : '',
    route,
    accountSid:
      typeof src.accountSid === 'string'
        ? src.accountSid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96)
        : '',
    apiEndpointUrl: isSafeHttpsUrlClient(src.apiEndpointUrl)
      ? String(src.apiEndpointUrl).trim().slice(0, 300)
      : '',
    httpMethod: src.httpMethod === 'GET' ? 'GET' : 'POST',
    adminAlertPhone:
      typeof src.adminAlertPhone === 'string'
        ? src.adminAlertPhone.replace(/[^0-9+\-\s()]/g, '').slice(0, 24)
        : '',
    notifyAdminOnNewOrder: Boolean(src.notifyAdminOnNewOrder),
    notifyAdminOnPaymentFailed: Boolean(src.notifyAdminOnPaymentFailed),
    triggers,
    templates,
  };
}

export function normalizePhoneForSms(rawPhone: string, defaultCountryCode = '+91'): string | null {
  const cleaned = String(rawPhone || '').trim();
  if (!cleaned) return null;
  const startsWithPlus = cleaned.startsWith('+');
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 7 || digits.length > 15) return null;
  if (startsWithPlus) {
    return `+${digits}`;
  }
  const ccDigits = defaultCountryCode.replace(/\D/g, '') || '91';
  if (digits.length === 10) {
    return `+${ccDigits}${digits}`;
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return `+${ccDigits}${digits.slice(1)}`;
  }
  return `+${digits}`;
}

export function renderSmsTemplate(
  template: string,
  vars: Record<string, string | number | undefined | null>,
  customShortcodes?: CustomShortcodeItem[],
): string {
  let out = String(template || '');
  if (customShortcodes && customShortcodes.length > 0) {
    out = applyCustomShortcodesToText(out, customShortcodes);
  }
  out = out.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_match, key: string) => {
    const val = vars[key];
    if (val === undefined || val === null) return '';
    return String(val);
  });
  return out.replace(/\s{2,}/g, ' ').trim();
}
