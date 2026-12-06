import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseSync } from "oxc-parser";
import { baselineFile, isToolDirective, readBaseline, root } from "./comment-ratchet.mjs";

const usage = "Usage: node scripts/lint/comment-baseline.mjs [--check]";
const mode = process.argv[2] ?? "--lower";
if (!["--lower", "--check"].includes(mode)) {
  console.error(usage);
  process.exit(2);
}

function countComments(file, text) {
  return parseSync(file, text).comments.filter(
    (comment) => !(comment.start === 0 && text.startsWith("#!")) && !isToolDirective(comment.value),
  ).length;
}

const files = execFileSync(
  "git",
  ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
  {
    cwd: root,
    encoding: "utf8",
  },
)
  .split("\0")
  .filter((file) => /\.[cm]?[jt]sx?$/.test(file) && existsSync(join(root, file)));

const counts = new Map(
  files.map((file) => [file, countComments(file, readFileSync(join(root, file), "utf8"))]),
);
const baseline = readBaseline();
const problems = [];
for (const [file, count] of counts) {
  const allowed = baseline[file] ?? 0;
  if (count > allowed) problems.push(`${file}: ${count} comments, baseline allows ${allowed}`);
  else if (count < allowed && mode === "--check")
    problems.push(
      `${file}: ${count} comments, baseline still allows ${allowed}; run pnpm comments:baseline`,
    );
}
for (const file of Object.keys(baseline)) {
  if (!counts.has(file) && mode === "--check")
    problems.push(`${file}: no longer exists; run pnpm comments:baseline`);
}

if (mode !== "--check") {
  const next = Object.fromEntries(
    [...counts]
      .map(([file, count]) => [file, Math.min(count, baseline[file] ?? 0)])
      .filter(([, count]) => count > 0)
      .toSorted(([a], [b]) => (a < b ? -1 : 1)),
  );
  writeFileSync(baselineFile, `${JSON.stringify(next, null, 2)}\n`);
  const total = Object.values(next).reduce((sum, count) => sum + count, 0);
  console.log(`comment baseline: ${total} comments in ${Object.keys(next).length} files`);
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  console.error("Express new comments in code instead (see the no-comments skill).");
  process.exit(1);
}
