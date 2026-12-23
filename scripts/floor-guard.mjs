#!/usr/bin/env node
// Blocks changes that lower the bar in CONSTRAINTS.md. Compares the working tree with origin/main.
// Exit 0: clean. 1: the bar was lowered. 2: it couldn't check, which never counts as clean.
// It catches common shortcuts, not someone hiding a change on purpose. Review covers that.
// Adapted from floor-guard.md in the constraint-driven-development skill (addy-agent-skills).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const bail = (message) => {
  console.error(`floor-guard: ${message}`);
  process.exit(2);
};

const git = (args, { allowExit1 = false } = {}) => {
  try {
    return execFileSync("git", ["-c", "core.quotePath=false", ...args], {
      encoding: "utf8",
      maxBuffer: 256 * 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    if (allowExit1 && error.status === 1) return error.stdout;
    return bail(`git ${args[0]} failed`);
  }
};

process.chdir(git(["rev-parse", "--show-toplevel"]).trim());
const base = git(["merge-base", "origin/main", "HEAD"]).trim();

// --- Read the change ---

// --text: scan files marked as binary. --no-renames: show a renamed file as deleted and added.
// The rest keep a personal git config from changing the output.
const DIFF = [
  "diff",
  "--unified=0",
  "--text",
  "--no-renames",
  "--no-color",
  "--no-ext-diff",
  "--no-textconv",
  "--src-prefix=a/",
  "--dst-prefix=b/",
];

// `git diff` leaves out untracked files, so compare each one with nothing. That exits 1 when they differ.
const untracked = git(["ls-files", "-z", "--others", "--exclude-standard"])
  .split("\0")
  .filter(Boolean)
  .map((file) => git([...DIFF, "--no-index", "--", "/dev/null", file], { allowExit1: true }));
const diff = [git([...DIFF, base, "--"]), ...untracked].join("\n");

const pathOf = (header) => {
  const path = header.slice(4).replace(/\t$/, ""); // git ends a path with a space in a tab
  if (path.startsWith('"')) bail(`can't read the file name ${path}`);
  return path === "/dev/null" ? null : path.slice(2);
};

const added = []; // { file, line, text }
const removed = [];
const deletedFiles = [];
let inHeader = false; // Inside a hunk, a line starting with --- or +++ is content.
let oldFile = null;
let newFile = null;
let oldLine = 0;
let newLine = 0;
for (const line of diff.split("\n")) {
  if (line.startsWith("diff ")) {
    inHeader = true;
  } else if (line.startsWith("@@")) {
    inHeader = false;
    [oldLine, newLine] = /^@@ -(\d+)(?:,\d+)? \+(\d+)/.exec(line).slice(1).map(Number);
  } else if (inHeader && line.startsWith("--- ")) {
    oldFile = pathOf(line);
  } else if (inHeader && line.startsWith("+++ ")) {
    newFile = pathOf(line);
    if (!newFile) deletedFiles.push(oldFile);
  } else if (!inHeader && line.startsWith("+")) {
    added.push({ file: newFile, line: newLine++, text: line.slice(1) });
  } else if (!inHeader && line.startsWith("-")) {
    removed.push({ file: oldFile, line: oldLine++, text: line.slice(1) });
  } else if (!inHeader && line.startsWith(" ")) {
    oldLine++;
    newLine++;
  }
}

// --- Check it ---

// Findings name the place, never the text: a flagged line can hold a secret.
const findings = [];
const flag = (rule, where) => findings.push({ rule, where });

const isTest = (file) => /(^|\/)(__tests__\/|test_)|\.(test|spec)\.|_test\./.test(file);
// Docs can name a banned comment, and this file has to.
const isCode = (file) =>
  /\.([cm]?[jt]s|[jt]sx|sh|ya?ml|toml|jsonc)$/.test(file) && file !== "scripts/floor-guard.mjs";

// Added a checker? Add its suppression comment here.
const SILENCED_SECRET = /(gitleaks|betterleaks):allow/;
const SILENCED_MARKDOWN = /<!--\s*(rumdl|markdownlint)-(?!enable)/;
const SILENCED_CODE =
  /@ts-(ignore|nocheck|expect-error)|(eslint|oxlint)-disable|(oxfmt|prettier)-ignore|shellcheck disable|(istanbul|v8|c8) ignore/;
const UNFINISHED =
  /new Error\(.*not implemented|catch\s*(\([^)]*\)\s*)?\{\s*\}|(\/\/|\/\*+|#|^\s*\*)\s*(todo|fixme)\b/i;
const TO_DO = /\b(TODO|FIXME)\b/;
const EASIER_TEST =
  /\.(skip|skipIf|runIf|todo|todoIf|only|failing|fails)\b|\b[fx](it|test|describe)\(/;

for (const { file, line, text } of added) {
  const where = `${file}:${line}`;
  if (
    SILENCED_SECRET.test(text) ||
    (file.endsWith(".md") && SILENCED_MARKDOWN.test(text)) ||
    (isCode(file) && SILENCED_CODE.test(text))
  ) {
    flag("silenced-checker", where);
  }
  if (isCode(file) && (UNFINISHED.test(text) || TO_DO.test(text))) flag("unfinished-work", where);
  if (isTest(file) && EASIER_TEST.test(text)) flag("test-made-easier", where);
}

// A moved test counts as deleted too: telling them apart reliably isn't worth the code.
for (const file of deletedFiles.filter(isTest)) flag("test-deleted", file);

// Count assertions, so one can be edited but not dropped. A commented-out one doesn't count.
const ASSERTION = /^(?!\s*(\/\/|\/\*|\*|#)).*\b(expect|assert)/;
const countAssertions = (lines, path) =>
  lines.filter(({ file, text }) => file === path && ASSERTION.test(text)).length;
for (const file of new Set(removed.map((line) => line.file).filter(isTest))) {
  if (deletedFiles.includes(file)) continue; // already reported
  if (countAssertions(removed, file) > countAssertions(added, file))
    flag("assertion-removed", file);
}

// The rules themselves: nothing in Floor or Enforced may change or go. New lines are fine.
const sectionLines = (markdown, heading) => {
  const section = markdown.split(/^## /m).find((part) => part.split("\n")[0].trim() === heading);
  return (section ?? "")
    .split("\n")
    .slice(1)
    .map((line) => line.trim().replace(/\s+/g, " "))
    .filter(Boolean);
};
const RULES = "CONSTRAINTS.md";
if (git(["ls-tree", "--name-only", base, "--", RULES]).trim()) {
  const before = git(["show", `${base}:${RULES}`]);
  const after = existsSync(RULES) ? readFileSync(RULES, "utf8") : "";
  for (const heading of ["Floor", "Enforced"]) {
    const kept = new Set(sectionLines(after, heading));
    for (const line of sectionLines(before, heading)) {
      if (!kept.has(line)) flag("rule-changed", `${RULES}, ${heading}: ${line}`);
    }
  }
  const known = new Set(sectionLines(before, "Exceptions"));
  for (const line of sectionLines(after, "Exceptions")) {
    if (line.startsWith("|") && !known.has(line)) flag("new-exception", `${RULES}, Exceptions`);
  }
}

// --- Report ---

// The way through for a change the user agreed to. In a commit message, one line per rule:
// Floor-approved: <rule>: <reason>
const approvals = git([
  "log",
  "--format=%(trailers:key=Floor-approved,valueonly)",
  `${base}..HEAD`,
]);
const approved = new Set([...approvals.matchAll(/^([a-z-]+):[ \t]*\S/gm)].map((match) => match[1]));
const blocked = findings.filter(({ rule }) => !approved.has(rule));
for (const { rule, where } of findings) {
  if (approved.has(rule)) console.log(`  approved ${rule}: ${where}`);
}
if (blocked.length > 0) {
  console.error("floor-guard: this change lowers the bar in CONSTRAINTS.md:");
  for (const { rule, where } of blocked) console.error(`  [${rule}] ${where}`);
  console.error(
    '\nFix the code. If the change is right, ask the user. See "Exceptions" in CONSTRAINTS.md.',
  );
  process.exit(1);
}
console.log("floor-guard: clean");
