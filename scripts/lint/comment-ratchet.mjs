import { readFileSync } from "node:fs";
import { relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("../../", import.meta.url));
export const baselineFile = fileURLToPath(new URL("./comment-baseline.json", import.meta.url));

const toolDirective =
  /^\s*(?:oxlint-|eslint(?:\s|-(?:disable|enable|env)\b)|globals?\s|@ts-(?:expect-error|ignore|check|nocheck)\b|@vitest-environment\s|[#@]__PURE__|\/\s*<reference\s)/;

export const isToolDirective = (text) => toolDirective.test(text);

const projectPath = (file) => relative(root, file).split(sep).join("/");

export function readBaseline() {
  return JSON.parse(readFileSync(baselineFile, "utf8"));
}

let baseline;

export const commentRatchet = {
  create(context) {
    return {
      Program(program) {
        baseline ??= readBaseline();
        const file = projectPath(context.filename);
        const comments = context.sourceCode
          .getAllComments()
          .filter((comment) => comment.type !== "Shebang" && !isToolDirective(comment.value));
        const allowed = baseline[file] ?? 0;
        if (comments.length > allowed) {
          context.report({
            node: comments[allowed],
            message:
              `${file} has ${comments.length} comments; the comment baseline allows ${allowed}. ` +
              "Express this in names, types or structure (see the no-comments skill).",
          });
        } else if (comments.length < allowed) {
          context.report({
            node: program,
            message:
              `${file} has ${comments.length} comments; the comment baseline still allows ${allowed}. ` +
              "Run `pnpm comments:baseline` to lower it.",
          });
        }
      },
    };
  },
};
