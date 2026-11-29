# Setup Edge PR Preview Site Audit Action

[![CI](https://github.com/konstantinbozukov/se-gh-preview-audit-action/actions/workflows/ci.yml/badge.svg)](https://github.com/konstantinbozukov/se-gh-preview-audit-action/actions/workflows/ci.yml)

Fast **HTTP/HTML** audits for PR preview URLs — no headless browser, no paid APIs. Checks security headers, on-page SEO, AI crawler visibility (`robots.txt` / `llms.txt`), and optional broken links. Writes a GitHub Actions step summary and updates a **single sticky PR comment** on every push.

**Maintainer:** [Setup Edge](https://setupedge.com) · **support@setupedge.com**

## Inputs

| Input | Required | Default | Description |
| --- | --- | --- | --- |
| `url` | yes | — | Preview or live URL to audit |
| `github-token` | no | `${{ github.token }}` | Token for sticky PR comments |
| `comment-on-pr` | no | `true` | Update one PR comment when in a PR context |
| `check-ai-crawlers` | no | `true` | Check `robots.txt`, `llms.txt`, AI bot rules |
| `check-links` | no | `true` | Probe up to 30 links for 4xx/5xx |
| `fail-below-score` | no | `0` | Fail if overall score is below threshold (`0` = warn only) |
| `fail-on-noindex` | no | `false` | Fail on `noindex` or global `Disallow: /` |
| `timeout-ms` | no | `10000` | Per-request timeout |

## Outputs

`overall-score`, `seo-score`, `ai-score`, `security-score`, `issues-count`, `report-json`

## Usage

### Vercel Preview

```yaml
name: Preview audit

on:
  pull_request:

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - name: Audit Vercel preview
        uses: konstantinbozukov/se-gh-preview-audit-action@v1
        with:
          url: ${{ github.event.deployment_status.target_url }}
          fail-below-score: '70'
```

For `pull_request` workflows, pass your Vercel preview URL from the deployment job or a known pattern once the preview is ready.

### Cloudflare Pages

```yaml
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: konstantinbozukov/se-gh-preview-audit-action@v1
        with:
          url: https://${{ github.event.pull_request.head.repo.owner.login }}.pages.dev
          comment-on-pr: 'true'
```

Replace with your Pages preview URL (branch alias or GitHub integration output).

### Netlify Deploy Preview

```yaml
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: konstantinbozukov/se-gh-preview-audit-action@v1
        with:
          url: ${{ steps.netlify.outputs.deploy_url }}
          fail-on-noindex: 'true'
```

Wire `deploy_url` from Netlify’s deploy-preview action or API.

### Local / reusable workflow

```yaml
- uses: ./
  with:
    url: https://my-preview.example.com
    check-links: 'true'
    fail-below-score: '0'
```

## What it checks

1. **HTTP & security** — Status, redirects, TTFB, HTTPS, HSTS, CSP, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`
2. **SEO** — Title/description length, canonical, robots meta, H1 and heading order, Open Graph, JSON-LD, image `alt`, broken links (sample)
3. **AI / GEO** — `robots.txt` rules for GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended; `llms.txt` and `sitemap.xml`; accidental `Disallow: /`, `noai`, `nosnippet`

## Development

```bash
npm ci
npm run typecheck
npm test
npm run build
npm run ci:smoke
```

`dist/index.js` is bundled with esbuild and must stay in sync with `src/` (CI enforces this).

## License

MIT © Setup Edge