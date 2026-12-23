// A task is a GitHub issue. Its details are "Name: value" lines at the top of the body.
const FIELDS = ["Course", "Who", "Due", "Repo"];
export const REPO = /^[\w.-]+\/[\w.-]+$/;

export function realDate(text) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const d = new Date(`${text}T00:00:00Z`);
  return !Number.isNaN(+d) && d.toISOString().startsWith(text);
}

export function toBody(task) {
  return FIELDS.filter((f) => task[f.toLowerCase()]).map((f) => `${f}: ${task[f.toLowerCase()]}`).join("\n");
}

export function fromIssue(issue) {
  const task = { id: issue.number, title: issue.title, done: issue.state === "closed" ? issue.closed_at.slice(0, 10) : "" };
  for (const f of FIELDS) task[f.toLowerCase()] = (issue.body ?? "").match(new RegExp(`^${f}:[ \\t]*(.*?)[ \\t]*\\r?$`, "mi"))?.[1] ?? "";
  if (!realDate(task.due)) task.due = "";
  if (!REPO.test(task.repo)) task.repo = "";
  return task;
}

// Anyone can open an issue in a public repository, so only the team's own issues become tasks.
export const byTeam = (issue) => !issue.pull_request && ["OWNER", "MEMBER", "COLLABORATOR"].includes(issue.author_association);
