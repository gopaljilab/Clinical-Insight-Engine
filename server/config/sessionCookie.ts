export function shouldUseSecureSessionCookie(config: {
  nodeEnv?: string;
  secureOverride?: string;
  appUrl?: string;
}): boolean {
  if (config.nodeEnv !== "production") return false;

  let isLoopbackHttpOrigin = false;
  try {
    const appUrl = new URL(config.appUrl ?? "");
    isLoopbackHttpOrigin =
      appUrl.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(appUrl.hostname);
  } catch {
    // Invalid or missing APP_URL is not a reason to weaken production cookies.
  }

  return !(config.secureOverride === "false" && isLoopbackHttpOrigin);
}

export function secureSessionCookie(): boolean {
  return shouldUseSecureSessionCookie({
    nodeEnv: process.env.NODE_ENV,
    secureOverride: process.env.SESSION_COOKIE_SECURE,
    appUrl: process.env.APP_URL,
  });
}

/** Resolve trusted reverse-proxy hop count, defaulting to 1 on Render/Vercel. */
export function resolveTrustProxyHops(env: Record<string, string | undefined>): number {
  const raw = env.TRUST_PROXY_HOPS;
  if (raw !== undefined && raw.trim() !== "") {
    if (!/^\d+$/.test(raw.trim())) {
      throw new Error("TRUST_PROXY_HOPS must be a non-negative integer.");
    }
    return Number(raw.trim());
  }

  if (env.RENDER === "true" || Boolean(env.RENDER_SERVICE_ID) || env.VERCEL === "1") {
    return 1;
  }

  return 0;
}

/** Trust X-Forwarded-Proto for secure session cookies when behind HTTPS proxies. */
export function shouldTrustSessionProxy(config: {
  nodeEnv?: string;
  trustProxyHops?: number;
  render?: string;
  renderServiceId?: string;
  vercel?: string;
}): boolean {
  if ((config.trustProxyHops ?? 0) > 0) return true;
  if (config.render === "true" || Boolean(config.renderServiceId) || config.vercel === "1") {
    return true;
  }
  return config.nodeEnv === "production";
}
