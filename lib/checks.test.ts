import { describe, it, expect } from "vitest";
import { gradeHeaders } from "./checks";

const HARDENED: Record<string, string> = {
  "content-security-policy": "default-src 'self'; object-src 'none'; base-uri 'self'",
  "strict-transport-security": "max-age=63072000; includeSubDomains; preload",
  "x-content-type-options": "nosniff",
  "x-frame-options": "SAMEORIGIN",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "cross-origin-opener-policy": "same-origin",
};

describe("gradeHeaders", () => {
  it("gives a hardened site an A+ with everything passing", () => {
    const r = gradeHeaders(HARDENED);
    expect(r.grade).toBe("A+");
    expect(r.score).toBeGreaterThanOrEqual(95);
    expect(r.summary.failed).toBe(0);
    expect(r.summary.passed).toBe(7);
  });

  it("gives a site with no security headers an F", () => {
    const r = gradeHeaders({});
    expect(r.grade).toBe("F");
    expect(r.score).toBe(0);
    expect(r.summary.failed).toBe(7);
  });

  it("is case-insensitive about header names", () => {
    const r = gradeHeaders({ "Content-Security-Policy": HARDENED["content-security-policy"] });
    expect(r.results.find((x) => x.id === "csp")!.status).toBe("pass");
  });

  it("downgrades an unsafe-inline CSP to a warning", () => {
    const r = gradeHeaders({ ...HARDENED, "content-security-policy": "default-src 'self'; script-src 'unsafe-inline'" });
    const csp = r.results.find((x) => x.id === "csp")!;
    expect(csp.status).toBe("warn");
    expect(r.grade).not.toBe("A+");
  });

  it("warns when HSTS max-age is too short", () => {
    const r = gradeHeaders({ ...HARDENED, "strict-transport-security": "max-age=3600" });
    expect(r.results.find((x) => x.id === "hsts")!.status).toBe("warn");
  });

  it("applies a penalty for stack-disclosing headers", () => {
    const clean = gradeHeaders(HARDENED).score;
    const leaky = gradeHeaders({ ...HARDENED, "x-powered-by": "Express", server: "nginx/1.18.0" });
    expect(leaky.score).toBeLessThan(clean);
    expect(leaky.penalties.map((p) => p.id)).toContain("x-powered-by");
    expect(leaky.penalties.map((p) => p.id)).toContain("server-version");
  });

  it("does not penalise a Server header with no version", () => {
    const r = gradeHeaders({ ...HARDENED, server: "cloudflare" });
    expect(r.penalties.map((p) => p.id)).not.toContain("server-version");
  });

  it("sorts failures to the top of the report", () => {
    const r = gradeHeaders({ "strict-transport-security": HARDENED["strict-transport-security"] });
    expect(r.results[0].status).toBe("fail");
  });
});
