import * as client from 'openid-client';

let _config: client.Configuration | null = null;

export async function getOIDCConfig(): Promise<client.Configuration> {
  if (_config) return _config;
  const domain = import.meta.env.AUTH0_DOMAIN;
  _config = await client.discovery(
    new URL(`https://${domain}`),
    import.meta.env.AUTH0_CLIENT_ID,
    import.meta.env.AUTH0_CLIENT_SECRET,
  );
  return _config;
}

export function generateRandomString(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function getAuthorizationUrl(state: string, nonce: string): Promise<string> {
  const config = await getOIDCConfig();
  const callbackUrl = import.meta.env.AUTH0_CALLBACK_URL;
  const url = client.buildAuthorizationUrl(config, {
    redirect_uri: callbackUrl,
    scope: 'openid email profile',
    state,
    nonce,
    response_type: 'code',
  });
  return url.href;
}

export async function handleCallback(
  callbackUrl: URL,
  expectedState: string,
  expectedNonce: string,
): Promise<{ sub: string; email: string; name: string }> {
  const config = await getOIDCConfig();
  const tokens = await client.authorizationCodeGrant(config, callbackUrl, {
    expectedState,
    expectedNonce,
    idTokenExpected: true,
  });
  const claims = tokens.claims();
  if (!claims) throw new Error('No ID token claims');
  return {
    sub: claims.sub,
    email: (claims.email as string) ?? '',
    name: (claims.name as string) ?? '',
  };
}

export async function getLogoutUrl(): Promise<string> {
  const config = await getOIDCConfig();
  const returnTo = import.meta.env.SITE_URL;
  const url = client.buildEndSessionUrl(config, {
    post_logout_redirect_uri: returnTo,
  });
  return url.href;
}
