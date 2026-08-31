export type Severity = "critical" | "high" | "medium" | "low";
export type CheckStatus = "pass" | "warn" | "fail";
export type Grade = "A+" | "A" | "B" | "C" | "D" | "F";

export interface CheckResult {
  id: string;
  header: string;
  severity: Severity;
  present: boolean;
  status: CheckStatus;
  /** raw header value, if present */
  value: string | null;
  /** points earned out of `max` */
  earned: number;
  max: number;
  description: string;
  /** short, actionable note explaining the status */
  note: string;
  /** copy-paste-ready fix (a header the site should send) */
  fix: string;
}

export interface Penalty {
  id: string;
  header: string;
  points: number;
  note: string;
}

export interface ScanReport {
  score: number; // 0..100
  grade: Grade;
  results: CheckResult[];
  penalties: Penalty[];
  summary: { passed: number; warned: number; failed: number };
}
