# HeaderScan

**Grade any website's HTTP security headers A–F against OWASP best practices — and get the exact fix for every gap.**

Paste a URL, and HeaderScan fetches the site's real response headers server-side, scores them with a pure, unit-tested grading engine, and returns a report that tells you not just *what's* wrong but *how* to fix it (copy-paste-ready header values).

> Live demo: _deploy in one click below_ · Built with Next.js 15 · TypeScript · Tailwind

---

## Why I built it

Most Next.js apps ship without a Content-Security-Policy, HSTS, or the handful of other headers that stop the majority of XSS and clickjacking attacks. I kept re-checking my own sites by hand, so I built the tool: a small, fast full-stack app that turns "is this site hardened?" into a single number and a to-do list.

It's deliberately a *secure* full-stack project — the interesting logic is the grading engine, and it's isolated and tested so the scoring can't silently drift.

## What it checks

| Header | Weight | Protects against |
|---|---|---|
| `Content-Security-Policy` | 30 | Cross-site scripting (XSS) — the strongest single defence |
| `Strict-Transport-Security` | 20 | HTTPS downgrade / SSL-strip |
| `X-Content-Type-Options` | 12 | MIME-sniffing attacks |
| `X-Frame-Options` | 12 | Clickjacking |
| `Referrer-Policy` | 12 | URL / data leakage to third parties |
| `Permissions-Policy` | 8 | Unwanted access to camera, mic, geolocation |
| `Cross-Origin-Opener-Policy` | 6 | Spectre-class cross-origin attacks |

It also **penalises information-disclosure headers** (`X-Powered-By`, versioned `Server`) that hand attackers your stack.

Each header is scored `pass` / `weak` / `missing`. A weak result (e.g. a CSP that still allows `unsafe-inline`, or an HSTS `max-age` under 180 days) earns half marks — because "present but wrong" is a real and common state.

## How it works

```
app/page.tsx ── fetch ──▶ app/api/scan/route.ts ── fetch(target) ──▶ lib/checks.ts (gradeHeaders)
   client UI                server route                                pure grading engine (tested)
```

- **`lib/checks.ts`** is a pure function: headers in, `{ score, grade, results, penalties }` out. No I/O, fully deterministic, covered by `lib/checks.test.ts`.
- **`app/api/scan/route.ts`** is a Node server route that fetches the target, collects its headers, and calls the engine. It normalises the URL, follows redirects, times out after 10s, and **refuses private / internal addresses** so it can't be abused for SSRF.
- **`app/page.tsx`** is the client UI — worst issues surfaced first, with a copy-paste fix under every gap.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # run the grading-engine test suite
```

## Tech

- **Next.js 15** (App Router) + **React 19**
- **TypeScript** (strict)
- **Tailwind CSS**
- **Vitest** for the engine tests

## Deploy

One-click deploy to Vercel — it's a standard Next.js app with no external services or environment variables.

## Roadmap

- [ ] Shareable report links (`/r/:id`)
- [ ] CSP directive-level linting (flag `unsafe-inline`, wildcards, missing `object-src`)
- [ ] Batch scan a list of URLs (CSV in, CSV out)
- [ ] GitHub Action to fail CI when a deploy drops below a target grade

## License

MIT © Sa'ood Williams
