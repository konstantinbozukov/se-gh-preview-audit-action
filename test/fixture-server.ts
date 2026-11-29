import http from 'node:http';
import type { AddressInfo } from 'node:net';

export type FixtureSite = 'good' | 'bad-seo' | 'ai-blocked';

const GOOD_HTML = `<!DOCTYPE html>
<html>
<head>
  <title>Good Preview — Setup Edge Fixture</title>
  <meta name="description" content="A healthy preview page with solid SEO basics for the audit action unit and e2e tests." />
  <link rel="canonical" href="https://example.test/" />
  <meta property="og:title" content="Good Preview" />
  <meta property="og:description" content="OG description" />
  <meta property="og:image" content="https://example.test/hero.png" />
  <script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","name":"Good"}</script>
</head>
<body>
  <h1>Welcome</h1>
  <h2>Section</h2>
  <img src="/ok.png" alt="Hero" />
  <a href="/about">About</a>
  <a href="/missing-page">Broken</a>
</body>
</html>`;

const BAD_HTML = `<!DOCTYPE html>
<html>
<head>
  <title>Hi</title>
  <meta name="robots" content="noindex, nofollow" />
</head>
<body>
  <h1>One</h1>
  <h3>Skip</h3>
  <img src="/x.png" />
</body>
</html>`;

const ROBOTS_OPEN = `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /
`;

const ROBOTS_BLOCKED = `User-agent: *
Disallow: /

User-agent: GPTBot
Disallow: /
`;

const LLMS = `# llms.txt
Allow training on public marketing pages only.
`;

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.test/</loc></url>
</urlset>`;

export interface FixtureServer {
  baseUrl: string;
  site: FixtureSite;
  setSite(site: FixtureSite): void;
  close(): Promise<void>;
}

export async function startFixtureServer(initial: FixtureSite = 'good'): Promise<FixtureServer> {
  let site: FixtureSite = initial;

  const server = http.createServer((req, res) => {
    const path = req.url?.split('?')[0] ?? '/';

    const securityHeaders =
      site === 'good'
        ? {
            'Strict-Transport-Security': 'max-age=31536000',
            'Content-Security-Policy': "default-src 'self'",
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Referrer-Policy': 'strict-origin-when-cross-origin',
          }
        : {};

    const applyHeaders = () => {
      for (const [k, v] of Object.entries(securityHeaders)) {
        res.setHeader(k, v);
      }
    };

    if (path === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain', ...securityHeaders });
      res.end(site === 'ai-blocked' ? ROBOTS_BLOCKED : ROBOTS_OPEN);
      return;
    }
    if (path === '/llms.txt') {
      res.writeHead(site === 'good' ? 200 : 404, { 'Content-Type': 'text/plain' });
      res.end(site === 'good' ? LLMS : 'Not found');
      return;
    }
    if (path === '/sitemap.xml') {
      res.writeHead(200, { 'Content-Type': 'application/xml' });
      res.end(SITEMAP);
      return;
    }
    if (path === '/about') {
      applyHeaders();
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end('<html><body>About</body></html>');
      return;
    }
    if (path === '/missing-page') {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('missing');
      return;
    }
    if (path === '/' || path === '/bad') {
      applyHeaders();
      res.writeHead(200, { 'Content-Type': 'text/html' });
      res.end(site === 'bad-seo' ? BAD_HTML : GOOD_HTML);
      return;
    }
    res.writeHead(404);
    res.end();
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as AddressInfo).port;
  const baseUrl = `http://127.0.0.1:${port}`;

  return {
    baseUrl,
    get site() {
      return site;
    },
    setSite(next: FixtureSite) {
      site = next;
    },
    close: () =>
      new Promise((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      }),
  };
}