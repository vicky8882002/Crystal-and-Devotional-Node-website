import crypto from 'node:crypto';
import type {AuthSecurityConfig, OAuthProviderId, PortalPathsConfig} from '../src/lib/storeTypes.ts';
import {DEFAULT_PORTAL_PATHS, OAUTH_PROVIDER_META} from '../src/lib/oauthMeta.ts';

export const OAUTH_PROVIDER_IDS: OAuthProviderId[] = OAUTH_PROVIDER_META.map((m) => m.id);

const RESERVED_PORTAL_SLUGS = new Set([
  'api',
  'auth',
  'assets',
  'src',
  'uploads',
  'php-website',
  'robots.txt',
  'sitemap.xml',
  'admin',
  'wp-admin',
]);

export function sanitizePortalPathSlug(raw: unknown, fallback: string): string {
  const cleaned = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9-_]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!cleaned || cleaned.length < 2 || cleaned.length > 48) {
    return fallback;
  }
  if (RESERVED_PORTAL_SLUGS.has(cleaned)) {
    return fallback;
  }
  return cleaned;
}

export function resolvePortalPaths(auth?: Partial<AuthSecurityConfig>): PortalPathsConfig {
  const adminLoginPath = sanitizePortalPathSlug(
    auth?.adminLoginPath,
    DEFAULT_PORTAL_PATHS.adminLoginPath,
  );
  let vendorPortalPath = sanitizePortalPathSlug(
    auth?.vendorPortalPath,
    DEFAULT_PORTAL_PATHS.vendorPortalPath,
  );
  if (vendorPortalPath === adminLoginPath) {
    vendorPortalPath = DEFAULT_PORTAL_PATHS.vendorPortalPath;
    if (vendorPortalPath === adminLoginPath) {
      vendorPortalPath = 'vendor-portal';
    }
  }
  let customerLoginPath = sanitizePortalPathSlug(
    auth?.customerLoginPath,
    DEFAULT_PORTAL_PATHS.customerLoginPath,
  );
  if (customerLoginPath === adminLoginPath || customerLoginPath === vendorPortalPath) {
    customerLoginPath = DEFAULT_PORTAL_PATHS.customerLoginPath;
    if (customerLoginPath === adminLoginPath || customerLoginPath === vendorPortalPath) {
      customerLoginPath = 'customer-account';
    }
  }
  return {
    adminLoginPath,
    vendorPortalPath,
    customerLoginPath,
  };
}

export function isValidOAuthProvider(raw: unknown): raw is OAuthProviderId {
  return typeof raw === 'string' && (OAUTH_PROVIDER_IDS as string[]).includes(raw);
}

export function isProviderEnabled(auth: AuthSecurityConfig, provider: OAuthProviderId): boolean {
  const meta = OAUTH_PROVIDER_META.find((m) => m.id === provider);
  if (!meta) return false;
  const val = auth[meta.settingKey];
  if (typeof val === 'boolean') return val;
  return true;
}

export function getProviderCredentials(provider: OAuthProviderId): {
  clientId: string;
  clientSecret: string;
  envIdKey: string;
  envSecretKey: string;
} {
  const meta = OAUTH_PROVIDER_META.find((m) => m.id === provider)!;
  const clientId = (process.env[meta.envIdKey] || '').trim();
  const clientSecret = (process.env[meta.envSecretKey] || '').trim();
  return {
    clientId,
    clientSecret,
    envIdKey: meta.envIdKey,
    envSecretKey: meta.envSecretKey,
  };
}

export function isProviderConfigured(provider: OAuthProviderId): boolean {
  const creds = getProviderCredentials(provider);
  return Boolean(creds.clientId && creds.clientSecret);
}

export function getAllProviderFlags(
  auth: AuthSecurityConfig,
  baseUrl: string,
): {
  enabled: Record<OAuthProviderId, boolean>;
  configured: Record<OAuthProviderId, boolean>;
  callbacks: Record<OAuthProviderId, string>;
} {
  const enabled = {} as Record<OAuthProviderId, boolean>;
  const configured = {} as Record<OAuthProviderId, boolean>;
  const callbacks = {} as Record<OAuthProviderId, string>;
  for (const id of OAUTH_PROVIDER_IDS) {
    enabled[id] = isProviderEnabled(auth, id);
    configured[id] = isProviderConfigured(id);
    callbacks[id] = `${baseUrl}/auth/${id}/callback`;
  }
  return {enabled, configured, callbacks};
}

export function createPkcePair(): {codeVerifier: string; codeChallenge: string} {
  const codeVerifier = crypto.randomBytes(32).toString('base64url');
  const codeChallenge = crypto.createHash('sha256').update(codeVerifier).digest('base64url');
  return {codeVerifier, codeChallenge};
}

export function buildProviderAuthorizeUrl(params: {
  provider: OAuthProviderId;
  baseUrl: string;
  state: string;
  codeChallenge?: string;
}): {url?: string; error?: string} {
  const {provider, baseUrl, state, codeChallenge} = params;
  const {clientId, clientSecret, envIdKey, envSecretKey} = getProviderCredentials(provider);
  const meta = OAUTH_PROVIDER_META.find((m) => m.id === provider)!;
  const redirectUri = `${baseUrl}/auth/${provider}/callback`;

  if (!clientId || !clientSecret) {
    return {
      error: `${meta.label} OAuth credentials are not set. Add ${envIdKey} and ${envSecretKey} in AI Studio Secrets with Redirect URI: ${redirectUri}`,
    };
  }

  switch (provider) {
    case 'google': {
      const q = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid email profile',
        access_type: 'online',
        prompt: 'select_account',
        state,
      });
      return {url: `https://accounts.google.com/o/oauth2/v2/auth?${q.toString()}`};
    }

    case 'microsoft': {
      const tenant = (process.env.MICROSOFT_TENANT_ID || 'common').trim();
      const q = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        response_mode: 'query',
        scope: 'openid profile email User.Read',
        prompt: 'select_account',
        state,
      });
      return {
        url: `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/authorize?${q.toString()}`,
      };
    }

    case 'facebook': {
      const q = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'email,public_profile',
        state,
      });
      return {url: `https://www.facebook.com/v19.0/dialog/oauth?${q.toString()}`};
    }

    case 'wordpress': {
      const q = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'auth',
        state,
      });
      return {url: `https://public-api.wordpress.com/oauth2/authorize?${q.toString()}`};
    }

    case 'github': {
      const q = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: 'read:user user:email',
        state,
      });
      return {url: `https://github.com/login/oauth/authorize?${q.toString()}`};
    }

    case 'discord': {
      const q = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'identify email',
        state,
      });
      return {url: `https://discord.com/api/oauth2/authorize?${q.toString()}`};
    }

    case 'linkedin': {
      const q = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: 'openid profile email',
        state,
      });
      return {url: `https://www.linkedin.com/oauth/v2/authorization?${q.toString()}`};
    }

    case 'twitter': {
      const q = new URLSearchParams({
        response_type: 'code',
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: 'tweet.read users.read',
        state,
        code_challenge: codeChallenge || '',
        code_challenge_method: 'S256',
      });
      return {url: `https://twitter.com/i/oauth2/authorize?${q.toString()}`};
    }
  }
}

export async function exchangeOAuthCodeForProfile(params: {
  provider: OAuthProviderId;
  code: string;
  baseUrl: string;
  codeVerifier?: string;
  isValidEmail: (email: string) => boolean;
}): Promise<{email: string; name: string}> {
  const {provider, code, baseUrl, codeVerifier, isValidEmail} = params;
  const {clientId, clientSecret} = getProviderCredentials(provider);
  const redirectUri = `${baseUrl}/auth/${provider}/callback`;

  if (!clientId || !clientSecret) {
    throw new Error(`Missing OAuth credentials for ${provider}.`);
  }

  switch (provider) {
    case 'google': {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      if (!tokenRes.ok) throw new Error('Could not exchange Google authorization code.');
      const tokenJson = (await tokenRes.json()) as {access_token?: string};
      if (!tokenJson.access_token) throw new Error('Google access token missing.');
      const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: {Authorization: `Bearer ${tokenJson.access_token}`},
      });
      const profile = (await profileRes.json()) as {
        email?: string;
        email_verified?: boolean;
        name?: string;
      };
      if (!profile.email || profile.email_verified === false) {
        throw new Error('Google email address is not verified.');
      }
      return {
        email: profile.email.trim().toLowerCase(),
        name: (profile.name || profile.email.split('@')[0]).trim(),
      };
    }

    case 'microsoft': {
      const tenant = (process.env.MICROSOFT_TENANT_ID || 'common').trim();
      const tokenRes = await fetch(
        `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`,
        {
          method: 'POST',
          headers: {'Content-Type': 'application/x-www-form-urlencoded'},
          body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            code,
            redirect_uri: redirectUri,
            grant_type: 'authorization_code',
            scope: 'openid profile email User.Read',
          }),
        },
      );
      if (!tokenRes.ok) throw new Error('Could not exchange Microsoft authorization code.');
      const tokenJson = (await tokenRes.json()) as {access_token?: string};
      if (!tokenJson.access_token) throw new Error('Microsoft access token missing.');
      const graphRes = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: {Authorization: `Bearer ${tokenJson.access_token}`},
      });
      const profile = (await graphRes.json()) as {
        mail?: string;
        userPrincipalName?: string;
        displayName?: string;
      };
      const rawEmail = profile.mail || profile.userPrincipalName || '';
      if (!isValidEmail(rawEmail)) {
        throw new Error('Microsoft account did not return a valid email address.');
      }
      return {
        email: rawEmail.trim().toLowerCase(),
        name: (profile.displayName || rawEmail.split('@')[0]).trim(),
      };
    }

    case 'facebook': {
      const q = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        client_secret: clientSecret,
        code,
      });
      const tokenRes = await fetch(`https://graph.facebook.com/v19.0/oauth/access_token?${q.toString()}`);
      if (!tokenRes.ok) throw new Error('Could not exchange Facebook authorization code.');
      const tokenJson = (await tokenRes.json()) as {access_token?: string};
      if (!tokenJson.access_token) throw new Error('Facebook access token missing.');
      const profileRes = await fetch(
        `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(tokenJson.access_token)}`,
      );
      const profile = (await profileRes.json()) as {id?: string; name?: string; email?: string};
      const rawEmail = profile.email || (profile.id ? `${profile.id}@facebook-oauth.local` : '');
      if (!rawEmail) throw new Error('Facebook did not return user identity or email.');
      return {
        email: rawEmail.trim().toLowerCase(),
        name: (profile.name || rawEmail.split('@')[0]).trim(),
      };
    }

    case 'wordpress': {
      const tokenRes = await fetch('https://public-api.wordpress.com/oauth2/token', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: new URLSearchParams({
          client_id: clientId,
          redirect_uri: redirectUri,
          client_secret: clientSecret,
          code,
          grant_type: 'authorization_code',
        }),
      });
      if (!tokenRes.ok) throw new Error('Could not exchange WordPress.com authorization code.');
      const tokenJson = (await tokenRes.json()) as {access_token?: string};
      if (!tokenJson.access_token) throw new Error('WordPress.com access token missing.');
      const profileRes = await fetch('https://public-api.wordpress.com/rest/v1.1/me', {
        headers: {Authorization: `Bearer ${tokenJson.access_token}`},
      });
      const profile = (await profileRes.json()) as {
        email?: string;
        display_name?: string;
        username?: string;
      };
      if (!profile.email || !isValidEmail(profile.email)) {
        throw new Error('WordPress.com account did not return a verified email address.');
      }
      return {
        email: profile.email.trim().toLowerCase(),
        name: (profile.display_name || profile.username || profile.email.split('@')[0]).trim(),
      };
    }

    case 'github': {
      const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Accept: 'application/json',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          code,
          redirect_uri: redirectUri,
        }),
      });
      if (!tokenRes.ok) throw new Error('Could not exchange GitHub authorization code.');
      const tokenJson = (await tokenRes.json()) as {access_token?: string};
      if (!tokenJson.access_token) throw new Error('GitHub access token missing.');

      const ghHeaders = {
        Authorization: `Bearer ${tokenJson.access_token}`,
        Accept: 'application/vnd.github+json',
        'User-Agent': 'AdvityaSanataniStore',
      };
      const userRes = await fetch('https://api.github.com/user', {headers: ghHeaders});
      const userJson = (await userRes.json()) as {name?: string; login?: string; email?: string | null};
      let email = (userJson.email || '').trim().toLowerCase();
      if (!isValidEmail(email)) {
        const emailsRes = await fetch('https://api.github.com/user/emails', {headers: ghHeaders});
        if (emailsRes.ok) {
          const emailList = (await emailsRes.json()) as Array<{
            email: string;
            primary?: boolean;
            verified?: boolean;
          }>;
          const preferred =
            emailList.find((e) => e.primary && e.verified) ||
            emailList.find((e) => e.verified) ||
            emailList[0];
          if (preferred?.email) {
            email = preferred.email.trim().toLowerCase();
          }
        }
      }
      if (!isValidEmail(email)) {
        throw new Error('GitHub account does not have a verified email address.');
      }
      return {
        email,
        name: (userJson.name || userJson.login || email.split('@')[0]).trim(),
      };
    }

    case 'discord': {
      const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
        }),
      });
      if (!tokenRes.ok) throw new Error('Could not exchange Discord authorization code.');
      const tokenJson = (await tokenRes.json()) as {access_token?: string};
      if (!tokenJson.access_token) throw new Error('Discord access token missing.');
      const userRes = await fetch('https://discord.com/api/users/@me', {
        headers: {Authorization: `Bearer ${tokenJson.access_token}`},
      });
      const user = (await userRes.json()) as {
        email?: string;
        verified?: boolean;
        global_name?: string;
        username?: string;
      };
      if (!user.email || !isValidEmail(user.email) || user.verified === false) {
        throw new Error('Discord account email is missing or unverified.');
      }
      return {
        email: user.email.trim().toLowerCase(),
        name: (user.global_name || user.username || user.email.split('@')[0]).trim(),
      };
    }

    case 'linkedin': {
      const tokenRes = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
        method: 'POST',
        headers: {'Content-Type': 'application/x-www-form-urlencoded'},
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
          client_id: clientId,
          client_secret: clientSecret,
        }),
      });
      if (!tokenRes.ok) throw new Error('Could not exchange LinkedIn authorization code.');
      const tokenJson = (await tokenRes.json()) as {access_token?: string};
      if (!tokenJson.access_token) throw new Error('LinkedIn access token missing.');
      const profileRes = await fetch('https://api.linkedin.com/v2/userinfo', {
        headers: {Authorization: `Bearer ${tokenJson.access_token}`},
      });
      const profile = (await profileRes.json()) as {
        email?: string;
        email_verified?: boolean;
        name?: string;
      };
      if (!profile.email || !isValidEmail(profile.email)) {
        throw new Error('LinkedIn did not return a verified email address.');
      }
      return {
        email: profile.email.trim().toLowerCase(),
        name: (profile.name || profile.email.split('@')[0]).trim(),
      };
    }

    case 'twitter': {
      const basicAuth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
      const tokenRes = await fetch('https://api.twitter.com/2/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${basicAuth}`,
        },
        body: new URLSearchParams({
          code,
          grant_type: 'authorization_code',
          client_id: clientId,
          redirect_uri: redirectUri,
          code_verifier: codeVerifier || '',
        }),
      });
      if (!tokenRes.ok) throw new Error('Could not exchange X / Twitter authorization code.');
      const tokenJson = (await tokenRes.json()) as {access_token?: string};
      if (!tokenJson.access_token) throw new Error('X / Twitter access token missing.');
      const userRes = await fetch(
        'https://api.twitter.com/2/users/me?user.fields=id,name,username',
        {headers: {Authorization: `Bearer ${tokenJson.access_token}`}},
      );
      const payload = (await userRes.json()) as {
        data?: {id?: string; name?: string; username?: string; email?: string};
      };
      const u = payload.data;
      if (!u?.username && !u?.id) {
        throw new Error('Could not read X / Twitter profile.');
      }
      const fallbackHandle = (u.username || u.id || 'user').toLowerCase();
      return {
        email: (u.email && isValidEmail(u.email) ? u.email : `${fallbackHandle}@x-oauth.local`).toLowerCase(),
        name: (u.name || u.username || fallbackHandle).trim(),
      };
    }
  }
}
