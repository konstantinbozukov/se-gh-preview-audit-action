import type { RedirectHop } from './types.js';

export interface FetchPageResult {
  finalUrl: string;
  status: number;
  headers: Headers;
  body: string;
  redirectChain: RedirectHop[];
  ttfbMs: number;
}

export async function fetchWithRedirects(
  url: string,
  timeoutMs: number,
  options?: { method?: string; headers?: Record<string, string> },
): Promise<FetchPageResult> {
  const redirectChain: RedirectHop[] = [];
  let currentUrl = url;
  let redirectCount = 0;
  const maxRedirects = 10;

  while (redirectCount <= maxRedirects) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const start = performance.now();

    let response: Response;
    try {
      response = await fetch(currentUrl, {
        method: options?.method ?? 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'SetupEdge-PreviewAudit/1.0 (+https://setupedge.com)',
          Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          ...options?.headers,
        },
      });
    } finally {
      clearTimeout(timer);
    }

    const ttfbMs = Math.round(performance.now() - start);

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        const body = await response.text();
        return {
          finalUrl: currentUrl,
          status: response.status,
          headers: response.headers,
          body,
          redirectChain,
          ttfbMs,
        };
      }
      redirectChain.push({ url: currentUrl, status: response.status });
      currentUrl = new URL(location, currentUrl).href;
      redirectCount += 1;
      continue;
    }

    const body = await response.text();
    return {
      finalUrl: currentUrl,
      status: response.status,
      headers: response.headers,
      body,
      redirectChain,
      ttfbMs,
    };
  }

  throw new Error(`Too many redirects while fetching ${url}`);
}

export async function headOrGetStatus(
  href: string,
  baseUrl: string,
  timeoutMs: number,
): Promise<number> {
  let absolute: string;
  try {
    absolute = new URL(href, baseUrl).href;
  } catch {
    return 0;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const head = await fetch(absolute, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'SetupEdge-PreviewAudit/1.0' },
    });
    if (head.status !== 405 && head.status !== 501) {
      return head.status;
    }
    const get = await fetch(absolute, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { 'User-Agent': 'SetupEdge-PreviewAudit/1.0' },
    });
    return get.status;
  } catch {
    return 0;
  } finally {
    clearTimeout(timer);
  }
}