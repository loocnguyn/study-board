#!/usr/bin/env node
// The board from the terminal, through the gh command:
//   node board.mjs list [--course Web] [--who An] [--repo owner/name]
//   node board.mjs add "Draw the ERD" --course Web [--who An] [--due 2027-01-15] [--repo owner/name] [--show-private]
//   node board.mjs done 12
// add takes the repository of the current folder when --repo is left out ("--repo none" for no repository).
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { REPO, byTeam, fromIssue, realDate, toBody } from "./task.mjs";

const BOARD = "loocnguyn/study-board";
const gh = (...args) => execFileSync("gh", args, { encoding: "utf8", maxBuffer: 5e7, stdio: ["ignore", "pipe", "pipe"] }).trim();
const stop = (why) => { console.error(why); process.exit(1); };
const pick = (kind, list, name) => list.find((x) => x.toLowerCase() === name.toLowerCase()) ?? stop(`No ${kind} "${name}" in board.json. Known: ${list.join(", ")}`);

const { values: o, positionals: [command, what] } = parseArgs({
  allowPositionals: true,
  options: { course: { type: "string" }, who: { type: "string" }, due: { type: "string" }, repo: { type: "string" }, "show-private": { type: "boolean" } },
});
const { courses, people } = JSON.parse(readFileSync(new URL("board.json", import.meta.url), "utf8"));

function repoFor() {
  if (o.repo === "none") return "";
  let info;
  try { info = JSON.parse(gh("repo", "view", ...(o.repo ? [o.repo] : []), "--json", "nameWithOwner,visibility")); }
  catch { return o.repo ? stop(`Cannot find the repository "${o.repo}"`) : ""; }
  if (info.visibility === "PUBLIC" || o["show-private"]) return info.nameWithOwner;
  console.error(`${info.nameWithOwner} is private and the board is public, so its name was left out. --show-private adds it.`);
  return "";
}

if (command === "list") {
  const same = (a, b) => !b || a.toLowerCase() === b.toLowerCase();
  if (o.repo && !REPO.test(o.repo)) stop("--repo needs owner/name");
  const tasks = JSON.parse(gh("api", `repos/${BOARD}/issues?state=open&per_page=100`, "--paginate", "--slurp")).flat().filter(byTeam).map(fromIssue)
    .filter((t) => same(t.course, o.course) && same(t.who, o.who) && same(t.repo, o.repo))
    .sort((a, b) => (a.due || "9").localeCompare(b.due || "9"));
  for (const t of tasks) console.log(`#${t.id}  ${t.due || "no date   "}  ${t.course || "-"}  ${t.who || "-"}  ${t.title}${t.repo ? `  (${t.repo})` : ""}`);
  if (!tasks.length) console.log("No open tasks.");
} else if (command === "add") {
  if (!what?.trim()) stop('Usage: add "title" --course <course>');
  if (!o.course) stop(`--course is needed: ${courses.join(", ")}`);
  if (o.due && !realDate(o.due)) stop("--due needs a real date, like 2027-01-15");
  const task = { course: pick("course", courses, o.course), who: o.who ? pick("person", people, o.who) : "", due: o.due, repo: repoFor() };
  console.log(gh("issue", "create", "-R", BOARD, "--title", what.trim(), "--body", toBody(task)));
} else if (command === "done") {
  if (!/^\d+$/.test(what ?? "")) stop("Usage: done <number>");
  gh("issue", "close", what, "-R", BOARD);
  console.log(`#${what} done`);
} else stop("Commands: list, add, done");
