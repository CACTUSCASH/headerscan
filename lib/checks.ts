import type { CheckResult, CheckStatus, Grade, Penalty, ScanReport, Severity } from "./types";

/**
 * A single security-header check. `evaluate` receives the header value
 * (lower-cased key lookup is done by the caller) and returns a status plus
 * a human note. `max` is how many points a full pass is worth.
 */
interface CheckDef {
  id: string;
  header: string;
  severity: Severity;
  max: number;
  description: string;
  fix: string;
  evaluate: (value: string | null) => { status: CheckStatus; note: string };
}

const has = (v: string | null) => v !== null && v.trim().length > 0;

/** The positive checks — headers a hardened site SHOULD send. */
export const CHECKS: CheckDef[] = [
  {
    id: "csp",
    header: "Content-Security-Policy",
    severity: "critical",
    max: 30,
    description:
      "Controls which sources the browser may load scripts, styles and frames from. The single strongest defence against cross-site scripting (XSS).",
    fix: "Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'self'",
    evaluate: (v) => {
      if (!has(v)) return { status: "fail", note: "No CSP — the page has no allow-list for scripts, so an injected <script> runs freely." };
      const val = v!.toLowerCase();
      if (val.includes("unsafe-inline") || val.includes("unsafe-eval"))
        return { status: "warn", note: "CSP is present but allows 'unsafe-inline'/'unsafe-eval', which lets most XSS through. Tighten it with nonces or hashes." };
      return { status: "pass", note: "CSP present and does not allow unsafe-inline/eval." };
    },
  },
  {
    id: "hsts",
    header: "Strict-Transport-Security",
    severity: "high",
    max: 20,
    description:
      "Forces browsers to use HTTPS for every future request, defeating SSL-strip / downgrade attacks.",
    fix: "Strict-Transport-Security: max-age=63072000; includeSubDomains; preload",
    evaluate: (v) => {
      if (!has(v)) return { status: "fail", note: "No HSTS — a first request can be downgraded to plain HTTP and intercepted." };
      const m = /max-age=(\d+)/i.exec(v!);
      const age = m ? parseInt(m[1], 10) : 0;
      if (age < 15552000) return { status: "warn", note: `HSTS present but max-age is only ${age}s. Use at least 180 days (15552000).` };
      return { status: "pass", note: `HSTS enforced for ${Math.round(age / 86400)} days.` };
    },
  },
  {
    id: "xcto",
    header: "X-Content-Type-Options",
    severity: "medium",
    max: 12,
    description: "Stops browsers from MIME-sniffing a response away from its declared content type.",
    fix: "X-Content-Type-Options: nosniff",
    evaluate: (v) => {
      if (!has(v)) return { status: "fail", note: "Missing — browsers may guess content types and execute uploads as scripts." };
      return v!.toLowerCase().includes("nosniff")
        ? { status: "pass", note: "Set to nosniff." }
        : { status: "warn", note: `Unexpected value "${v}". Use exactly "nosniff".` };
    },
  },
  {
    id: "xfo",
    header: "X-Frame-Options",
    severity: "medium",
    max: 12,
    description: "Legacy but widely-honoured clickjacking defence (frame-ancestors in CSP is the modern equivalent).",
    fix: "X-Frame-Options: SAMEORIGIN",
    evaluate: (v) => {
      if (!has(v)) return { status: "fail", note: "Missing — the page can be embedded in an attacker's <iframe> for clickjacking." };
      const val = v!.toUpperCase();
      return val.includes("DENY") || val.includes("SAMEORIGIN")
        ? { status: "pass", note: `Framing restricted (${val}).` }
        : { status: "warn", note: `Unexpected value "${v}". Use DENY or SAMEORIGIN.` };
    },
  },
  {
    id: "referrer",
    header: "Referrer-Policy",
    severity: "medium",
    max: 12,
    description: "Limits how much of the URL is leaked in the Referer header to other origins.",
    fix: "Referrer-Policy: strict-origin-when-cross-origin",
    evaluate: (v) => {
      if (!has(v)) return { status: "fail", note: "Missing — full URLs (with any query data) leak to third-party origins." };
      const val = v!.toLowerCase();
      if (val.includes("unsafe-url")) return { status: "warn", note: "Set to unsafe-url, which leaks the full URL. Prefer strict-origin-when-cross-origin." };
      return { status: "pass", note: `Referrer leakage limited (${v}).` };
    },
  },
  {
    id: "permissions",
    header: "Permissions-Policy",
    severity: "low",
    max: 8,
    description: "Disables powerful browser features (camera, microphone, geolocation…) the site doesn't use.",
    fix: "Permissions-Policy: camera=(), microphone=(), geolocation=()",
    evaluate: (v) =>
      has(v)
        ? { status: "pass", note: "Feature access is restricted." }
        : { status: "fail", note: "Missing — every embedded script can request camera, mic and location by default." },
  },
  {
    id: "coop",
    header: "Cross-Origin-Opener-Policy",
    severity: "low",
    max: 6,
    description: "Isolates the browsing context so cross-origin windows can't reference it (Spectre-class defence).",
    fix: "Cross-Origin-Opener-Policy: same-origin",
    evaluate: (v) =>
      has(v)
        ? { status: "pass", note: "Browsing context is isolated." }
        : { status: "fail", note: "Missing — no cross-origin isolation." },
  },
];

/** Headers whose PRESENCE is bad — they disclose stack/version info. */
const PENALTY_HEADERS: { id: string; header: string; points: number; note: string }[] = [
  { id: "x-powered-by", header: "X-Powered-By", points: 4, note: "Reveals your stack (e.g. Express/PHP) to attackers — remove it." },
  { id: "server-version", header: "Server", points: 3, note: "Server header exposes software and version; strip the version." },
];

function toGrade(score: number): Grade {
  if (score >= 95) return "A+";
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "F";
}

const POINTS: Record<CheckStatus, number> = { pass: 1, warn: 0.5, fail: 0 };

/** Normalise a headers object to a case-insensitive lookup. */
function lookup(headers: Record<string, string>) {
  const map = new Map<string, string>();
  for (const [k, v] of Object.entries(headers)) map.set(k.toLowerCase(), v);
  return (name: string) => map.get(name.toLowerCase()) ?? null;
}

/**
 * Grade a set of response headers. Pure and deterministic — this is the
 * heart of the app and is covered by unit tests.
 */
export function gradeHeaders(headers: Record<string, string>): ScanReport {
  const get = lookup(headers);
  const results: CheckResult[] = [];
  let earnedTotal = 0;
  let maxTotal = 0;
  const summary = { passed: 0, warned: 0, failed: 0 };

  for (const c of CHECKS) {
    const value = get(c.header);
    const { status, note } = c.evaluate(value);
    const earned = Math.round(c.max * POINTS[status] * 100) / 100;
    earnedTotal += earned;
    maxTotal += c.max;
    if (status === "pass") summary.passed++;
    else if (status === "warn") summary.warned++;
    else summary.failed++;
    results.push({
      id: c.id,
      header: c.header,
      severity: c.severity,
      present: value !== null,
      status,
      value,
      earned,
      max: c.max,
      description: c.description,
      note,
      fix: c.fix,
    });
  }

  const penalties: Penalty[] = [];
  for (const p of PENALTY_HEADERS) {
    const v = get(p.header);
    if (v !== null && (p.id !== "server-version" || /\d/.test(v))) {
      penalties.push({ id: p.id, header: p.header, points: p.points, note: p.note });
    }
  }
  const penaltyTotal = penalties.reduce((s, p) => s + p.points, 0);

  const raw = maxTotal === 0 ? 0 : (earnedTotal / maxTotal) * 100;
  const score = Math.max(0, Math.min(100, Math.round(raw - penaltyTotal)));

  // Order the report worst-first so the biggest wins surface at the top.
  const rank: Record<Severity, number> = { critical: 0, high: 1, medium: 2, low: 3 };
  results.sort((a, b) => {
    const s = Number(b.status === "fail") - Number(a.status === "fail");
    return s !== 0 ? s : rank[a.severity] - rank[b.severity];
  });

  return { score, grade: toGrade(score), results, penalties, summary };
}
