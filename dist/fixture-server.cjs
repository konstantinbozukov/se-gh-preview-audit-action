"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// test/fixture-server.ts
var fixture_server_exports = {};
__export(fixture_server_exports, {
  startFixtureServer: () => startFixtureServer
});
module.exports = __toCommonJS(fixture_server_exports);
var import_node_http = __toESM(require("node:http"));
var GOOD_HTML = `<!DOCTYPE html>
<html>
<head>
  <title>Good Preview \u2014 Setup Edge Fixture</title>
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
var BAD_HTML = `<!DOCTYPE html>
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
var ROBOTS_OPEN = `User-agent: *
Allow: /

User-agent: GPTBot
Allow: /
`;
var ROBOTS_BLOCKED = `User-agent: *
Disallow: /

User-agent: GPTBot
Disallow: /
`;
var LLMS = `# llms.txt
Allow training on public marketing pages only.
`;
var SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://example.test/</loc></url>
</urlset>`;
async function startFixtureServer(initial = "good") {
  let site = initial;
  const server = import_node_http.default.createServer((req, res) => {
    const path = req.url?.split("?")[0] ?? "/";
    const securityHeaders = site === "good" ? {
      "Strict-Transport-Security": "max-age=31536000",
      "Content-Security-Policy": "default-src 'self'",
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "strict-origin-when-cross-origin"
    } : {};
    const applyHeaders = () => {
      for (const [k, v] of Object.entries(securityHeaders)) {
        res.setHeader(k, v);
      }
    };
    if (path === "/robots.txt") {
      res.writeHead(200, { "Content-Type": "text/plain", ...securityHeaders });
      res.end(site === "ai-blocked" ? ROBOTS_BLOCKED : ROBOTS_OPEN);
      return;
    }
    if (path === "/llms.txt") {
      res.writeHead(site === "good" ? 200 : 404, { "Content-Type": "text/plain" });
      res.end(site === "good" ? LLMS : "Not found");
      return;
    }
    if (path === "/sitemap.xml") {
      res.writeHead(200, { "Content-Type": "application/xml" });
      res.end(SITEMAP);
      return;
    }
    if (path === "/about") {
      applyHeaders();
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end("<html><body>About</body></html>");
      return;
    }
    if (path === "/missing-page") {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("missing");
      return;
    }
    if (path === "/" || path === "/bad") {
      applyHeaders();
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(site === "bad-seo" ? BAD_HTML : GOOD_HTML);
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    get site() {
      return site;
    },
    setSite(next) {
      site = next;
    },
    close: () => new Promise((resolve, reject) => {
      server.close((err) => err ? reject(err) : resolve());
    })
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  startFixtureServer
});
