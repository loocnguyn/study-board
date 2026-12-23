// Writes site/: the page and tasks.json. Run by the workflow after every change to an issue.
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { byTeam, fromIssue } from "./task.mjs";

const repo = process.env.GITHUB_REPOSITORY ?? "loocnguyn/study-board";
const get = (query, ...more) => JSON.parse(execFileSync("gh", ["api", `repos/${repo}/issues?per_page=100&${query}`, ...more], { encoding: "utf8", maxBuffer: 5e7 }));
const issues = [...get("state=open", "--paginate", "--slurp").flat(), ...get("state=closed&sort=updated")];
const board = { ...JSON.parse(readFileSync("board.json", "utf8")), repo, tasks: issues.filter(byTeam).map(fromIssue) };
mkdirSync("site", { recursive: true });
copyFileSync("index.html", "site/index.html");
writeFileSync("site/tasks.json", JSON.stringify(board));
console.log(`${board.tasks.length} tasks`);
