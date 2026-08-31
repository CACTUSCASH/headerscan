import { NextResponse } from "next/server";
import { gradeHeaders } from "@/lib/checks";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Reject obviously-internal targets so the scanner can't be used for SSRF. */
function isBlockedHost(host: string): boolean {
  const h = host.toLowerCase();
  if (h === "localhost" || h.endsWith(".localhost") || h.endsWith(".internal")) return true;
  if (h === "0.0.0.0" || h === "::1") return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h)) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(h)) return true;
  if (/^169\.254\./.test(h)) return true; // link-local / cloud metadata
  return false;
}

function normalise(input: string): URL | null {
  try {
    const withScheme = /^https?:\/\//i.test(input) ? input : `https://${input}`;
    const u = new URL(withScheme);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("url");
  if (!raw) return NextResponse.json({ error: "Pass a ?url= to scan." }, { status: 400 });

  const target = normalise(raw);
  if (!target) return NextResponse.json({ error: "That doesn't look like a valid URL." }, { status: 400 });
  if (isBlockedHost(target.hostname))
    return NextResponse.json({ error: "Refusing to scan a private or internal address." }, { status: 400 });

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10_000);
  try {
    const res = await fetch(target.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: { "User-Agent": "HeaderScan/1.0 (+https://github.com/CACTUSCASH/headerscan)" },
    });
    const headers: Record<string, string> = {};
    res.headers.forEach((value, key) => (headers[key] = value));

    const report = gradeHeaders(headers);
    return NextResponse.json({
      url: res.url,
      status: res.status,
      scannedAt: new Date().toISOString(),
      ...report,
    });
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    return NextResponse.json(
      { error: aborted ? "The site took too long to respond (10s timeout)." : "Couldn't reach that site." },
      { status: 502 },
    );
  } finally {
    clearTimeout(timeout);
  }
}
