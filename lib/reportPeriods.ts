/**
 * The periods of the Reports page (spec 062 §3), as Karachi days: the backend takes a plain `YYYY-MM-DD` as that whole
 * day in Karachi (UTC+5, no daylight saving).
 */
export const REPORT_PERIODS = [
  { value: "today", label: "Today" },
  { value: "last7", label: "Last 7 days" },
  { value: "thisMonth", label: "This month" },
  { value: "lastMonth", label: "Last month" },
  { value: "thisYear", label: "This year" },
  { value: "custom", label: "Custom dates" },
] as const;

export type ReportPeriodChoice = (typeof REPORT_PERIODS)[number]["value"];

export interface ReportDates {
  startDate: string;
  endDate: string;
}

const DAY = 24 * 60 * 60 * 1000;
const label = (at: number) => new Date(at).toISOString().slice(0, 10);

/** First and last day of a period, both included. `custom` has no dates of its own. */
export function reportDates(
  period: Exclude<ReportPeriodChoice, "custom">,
  now: Date = new Date(),
): ReportDates {
  // Karachi's wall clock written as if it were UTC, so the UTC parts below are Karachi's
  const karachi = new Date(now.getTime() + 5 * 60 * 60 * 1000);
  const year = karachi.getUTCFullYear();
  const month = karachi.getUTCMonth();
  const today = label(karachi.getTime());
  switch (period) {
    case "today":
      return { startDate: today, endDate: today };
    case "last7":
      return { startDate: label(karachi.getTime() - 6 * DAY), endDate: today };
    case "thisMonth":
      return { startDate: label(Date.UTC(year, month, 1)), endDate: today };
    case "lastMonth":
      return {
        startDate: label(Date.UTC(year, month - 1, 1)),
        endDate: label(Date.UTC(year, month, 0)),
      };
    case "thisYear":
      return { startDate: label(Date.UTC(year, 0, 1)), endDate: today };
  }
}

/** What is wrong with typed dates, or null. */
export function customDatesProblem({ startDate, endDate }: ReportDates): string | null {
  if (!startDate || !endDate) return "Choose a start and an end date.";
  if (startDate > endDate) return "The start date is after the end date.";
  return null;
}
