import type {AuthSecurityConfig, OAuthProviderId, PortalPathsConfig} from './storeTypes.ts';

export interface OAuthProviderMeta {
  id: OAuthProviderId;
  label: string;
  shortLabel: string;
  settingKey: keyof Pick<
    AuthSecurityConfig,
    | 'googleLoginEnabled'
    | 'microsoftLoginEnabled'
    | 'facebookLoginEnabled'
    | 'wordpressLoginEnabled'
    | 'githubLoginEnabled'
    | 'discordLoginEnabled'
    | 'linkedinLoginEnabled'
    | 'twitterLoginEnabled'
  >;
  envIdKey: string;
  envSecretKey: string;
  description: string;
  brandColor: string;
}

export const OAUTH_PROVIDER_META: OAuthProviderMeta[] = [
  {
    id: 'google',
    label: 'Google',
    shortLabel: 'Google',
    settingKey: 'googleLoginEnabled',
    envIdKey: 'GOOGLE_CLIENT_ID',
    envSecretKey: 'GOOGLE_CLIENT_SECRET',
    description: 'Sign in using Gmail or Google Workspace accounts.',
    brandColor: '#EA4335',
  },
  {
    id: 'microsoft',
    label: 'Microsoft',
    shortLabel: 'Microsoft',
    settingKey: 'microsoftLoginEnabled',
    envIdKey: 'MICROSOFT_CLIENT_ID',
    envSecretKey: 'MICROSOFT_CLIENT_SECRET',
    description: 'Sign in via Microsoft personal or Entra work accounts.',
    brandColor: '#00A4EF',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    shortLabel: 'Facebook',
    settingKey: 'facebookLoginEnabled',
    envIdKey: 'FACEBOOK_CLIENT_ID',
    envSecretKey: 'FACEBOOK_CLIENT_SECRET',
    description: 'One-tap sign in with Facebook Login (Meta OAuth 2.0).',
    brandColor: '#1877F2',
  },
  {
    id: 'wordpress',
    label: 'WordPress.com',
    shortLabel: 'WordPress',
    settingKey: 'wordpressLoginEnabled',
    envIdKey: 'WORDPRESS_CLIENT_ID',
    envSecretKey: 'WORDPRESS_CLIENT_SECRET',
    description: 'Connect existing WordPress.com / Jetpack accounts.',
    brandColor: '#21759B',
  },
  {
    id: 'github',
    label: 'GitHub',
    shortLabel: 'GitHub',
    settingKey: 'githubLoginEnabled',
    envIdKey: 'GITHUB_CLIENT_ID',
    envSecretKey: 'GITHUB_CLIENT_SECRET',
    description: 'Verified developer & technical team SSO via GitHub.',
    brandColor: '#24292F',
  },
  {
    id: 'discord',
    label: 'Discord',
    shortLabel: 'Discord',
    settingKey: 'discordLoginEnabled',
    envIdKey: 'DISCORD_CLIENT_ID',
    envSecretKey: 'DISCORD_CLIENT_SECRET',
    description: 'Community & devotee circle login via Discord OAuth2.',
    brandColor: '#5865F2',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    shortLabel: 'LinkedIn',
    settingKey: 'linkedinLoginEnabled',
    envIdKey: 'LINKEDIN_CLIENT_ID',
    envSecretKey: 'LINKEDIN_CLIENT_SECRET',
    description: 'Professional identity sign in with LinkedIn OpenID.',
    brandColor: '#0A66C2',
  },
  {
    id: 'twitter',
    label: 'X (Twitter)',
    shortLabel: 'X / Twitter',
    settingKey: 'twitterLoginEnabled',
    envIdKey: 'TWITTER_CLIENT_ID',
    envSecretKey: 'TWITTER_CLIENT_SECRET',
    description: 'OAuth 2.0 PKCE login using X / Twitter accounts.',
    brandColor: '#111111',
  },
];

export const DEFAULT_PORTAL_PATHS: PortalPathsConfig = {
  adminLoginPath: 'login-admin',
  vendorPortalPath: 'seller-portal',
  customerLoginPath: 'account',
};

export function formatAuthProviderLabel(provider?: string): string {
  if (!provider || provider === 'email') return 'Email ID & Password';
  if (provider === 'guest_auto') return 'Guest Checkout (Auto Account)';
  const found = OAUTH_PROVIDER_META.find((m) => m.id === provider);
  return found ? `${found.label} SSO` : provider;
}
