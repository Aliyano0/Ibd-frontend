// The npm audit gate. Reads `npm audit --json` on stdin and fails on every high or critical
// advisory, in production and dev dependencies alike, unless .github/audit-exceptions.json names it. An exception past
// its review date, or one whose advisory no longer occurs, fails too, so the list never outlives its reason.
// Usage: npm audit --json > audit.json; node .github/scripts/audit-gate.mjs < audit.json
import { readFileSync } from "node:fs";

const BLOCKING = new Set(["high", "critical"]);
const EXCEPTIONS_FILE = ".github/audit-exceptions.json";

const problems = [];
const fail = (message) => problems.push(message);

let report;
try {
  report = JSON.parse(readFileSync(0, "utf8"));
} catch {
  report = undefined;
}
// npm writes `{ "error": … }` when the registry can't be reached; no report means no proof, so the gate fails.
if (
  !report ||
  report.error ||
  typeof report.vulnerabilities !== "object" ||
  report.vulnerabilities === null
) {
  console.error("::error::npm audit produced no report, so the dependencies were not checked");
  process.exit(1);
}

const { exceptions } = JSON.parse(readFileSync(EXCEPTIONS_FILE, "utf8"));
const excepted = new Map(exceptions.map((exception) => [exception.advisory, exception]));

// Each advisory appears as an object in its vulnerable package's `via`; packages that only depend on it list a name.
const found = new Map();
for (const entry of Object.values(report.vulnerabilities)) {
  for (const via of entry.via) {
    if (typeof via !== "object" || !BLOCKING.has(via.severity)) continue;
    const advisory = String(via.url ?? via.source)
      .split("/")
      .pop();
    found.set(advisory, { ...via, advisory, effects: entry.effects });
  }
}

for (const [advisory, via] of found) {
  const summary = `${advisory} (${via.severity}) in ${via.name} ${via.range}: ${via.title}`;
  if (excepted.has(advisory))
    console.log(`Excepted until ${excepted.get(advisory).reviewBy}: ${summary}`);
  else fail(`${summary}${via.effects.length ? ` (through ${via.effects.join(", ")})` : ""}`);
}

const today = new Date().toISOString().slice(0, 10);
for (const exception of exceptions) {
  if (!found.has(exception.advisory)) {
    fail(`${exception.advisory} no longer occurs: remove it from ${EXCEPTIONS_FILE}`);
  } else if (!/^\d{4}-\d{2}-\d{2}$/.test(exception.reviewBy ?? "") || exception.reviewBy < today) {
    fail(
      `${exception.advisory}'s exception needs a review (reviewBy ${exception.reviewBy}) in ${EXCEPTIONS_FILE}`,
    );
  }
}

for (const problem of problems) console.error(`::error::${problem}`);
console.log(
  `${found.size} high or critical advisor${found.size === 1 ? "y" : "ies"}, ${problems.length} blocking`,
);
process.exit(problems.length ? 1 : 0);
