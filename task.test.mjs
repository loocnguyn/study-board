import test from "node:test";
import assert from "node:assert/strict";
import { byTeam, fromIssue, realDate, toBody } from "./task.mjs";

const issue = (body, more) => ({ number: 3, title: "Draw the ERD", state: "open", body, ...more });

test("a task survives the trip through an issue body", () => {
  const task = { course: "Web", who: "An", due: "2027-01-15", repo: "a/b.c" };
  assert.deepEqual(fromIssue(issue(toBody(task))), { id: 3, title: "Draw the ERD", done: "", ...task });
  assert.equal(fromIssue(issue(toBody(task).replaceAll("\n", "\r\n"))).who, "An");
});
test("empty, missing and wrong details become empty", () => {
  assert.equal(fromIssue(issue(null)).course, "");
  const t = fromIssue(issue("Course:\nWho: An\nDue: 2027-02-31\nRepo: javascript:alert(1)"));
  assert.deepEqual([t.course, t.who, t.due, t.repo], ["", "An", "", ""]);
});
test("real dates only", () => assert.deepEqual(["2028-02-29", "2027-02-29", "15/01/2027"].map(realDate), [true, false, false]));
test("issues by strangers and pull requests are not tasks", () => {
  assert.ok(byTeam({ author_association: "COLLABORATOR" }));
  assert.ok(!byTeam({ author_association: "NONE" }));
  assert.ok(!byTeam({ author_association: "OWNER", pull_request: {} }));
});
