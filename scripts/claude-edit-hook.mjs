import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const LINTABLE = /\.(?:[cm]?[jt]s|[jt]sx)$/;
const SHOW_STDERR_TO_AGENT = 2;

const root = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();
const { tool_input: input } = JSON.parse(readFileSync(0, "utf8"));
const file = input?.file_path;
if (typeof file !== "string") process.exit(0);
const relative = path.relative(root, path.resolve(root, file));
if (relative.startsWith("..") || path.isAbsolute(relative)) process.exit(0);

const run = (tool, args) =>
  spawnSync(path.join(root, "node_modules", ".bin", tool), args, { cwd: root, encoding: "utf8" });

const format = run("oxfmt", ["--no-error-on-unmatched-pattern", relative]);
if (format.status !== 0) {
  process.stderr.write(format.error?.message ?? format.stderr + format.stdout);
  process.exit(SHOW_STDERR_TO_AGENT);
}

if (LINTABLE.test(relative)) {
  const lint = run("oxlint", ["--format", "agent", "--no-error-on-unmatched-pattern", relative]);
  if (lint.error) {
    process.stderr.write(`oxlint did not run (${lint.error.message}); run pnpm install.\n`);
    process.exit(SHOW_STDERR_TO_AGENT);
  }
  if (lint.status !== 0) {
    process.stderr.write(
      `oxlint reported problems in ${relative}. Fix any that remain once your change is complete:\n${lint.stdout}${lint.stderr}`,
    );
    process.exit(SHOW_STDERR_TO_AGENT);
  }
}
