# GitHub Issues Guide for AI Dev Agents

Read this file in full at the start of every session, before writing code.
It is binding. If a rule here conflicts with a convenience, the rule wins.
If a rule is impossible to follow, stop and tell the human why. Do not improvise.

---

## 0. Project config (humans maintain this section, agents never edit it)

```yaml
repo:            ronduce26-svg/The-Real-World-Test-Repo
default_branch:  main
project_board:   https://github.com/users/ronduce26-svg/projects/2   # "The Real World Test"
humans:          [ "ronduce26-svg" ]   # who approves scope, milestone and priority changes

milestones:      # number = the integer in the milestone URL (/milestone/<number>)
  # none yet. Example:
  # - number: 1
  #   title: "M1 - <name>"
  #   due: YYYY-MM-DD
  #   goal: "<one sentence: what is true when this milestone is done>"

current_milestone: null
```

Never invent a milestone number or a label name. If one you need is missing
from this file and from the repo, ask the human.

---

## 1. How the board works (read once, then trust it)

The project board "The Real World Test" mirrors the issues of this repo:

- **Every new issue or PR in this repo is added to the board automatically**
  (workflow "Auto-add to project", filter `is:issue,pr is:open`).
- **Closing an issue moves its card to Done automatically.**
- Agents usually cannot read or edit the board itself (account-level API).
  You do not need to: **the issue is the source of truth, the board is a view.**
- The workflow step of a task lives in its `status:*` label, not in a board column.

Consequence: if an issue is wrong, the board is wrong. Keep issues accurate.

---

## 2. Non-negotiables

1. **No work without an issue.** Every change maps to exactly one open issue.
   If none exists, create it (section 5) before starting.
2. **Every issue has a milestone** once milestones exist. If unclear, ask which one.
3. **Search before you create.** Duplicates are the main way this system rots.
4. **Issues reflect reality.** If the plan changed, the issue body changes.
   If work stopped halfway, the issue says so.
5. **Only touch what your task covers.** Do not close, relabel, reassign or
   re-milestone issues outside your current task. Report what you notice instead.
6. **Never close an issue unless every acceptance criterion is checked and the
   work is merged.** Closing normally happens through the PR (`Closes #N`).

---

## 3. Session start protocol (every time)

1. Read this file.
2. List open issues: `list_issues` with `state: OPEN` (filter on the current
   milestone when there is one).
3. Find the issue the human's request maps to.
   - Found: read it (`issue_read`, `get` then `get_comments`). Its acceptance
     criteria are your definition of done.
   - Not found: check for duplicates (5.1), then create it.
   - The request spans several issues: say so and confirm the order with the
     human before starting.
4. Set it in progress: replace `status:todo` with `status:in-progress`.
5. State in chat, in one line: `Working on #N: <title> (milestone <title or none>)`.

---

## 4. Labels (fixed set, do not create new ones)

| Group | Labels | Rule |
|---|---|---|
| status (exactly 1) | `status:todo` `status:in-progress` `status:review` `status:blocked` | Where the work stands |
| priority (exactly 1) | `priority:high` `priority:medium` `priority:low` | `high` = blocks a milestone or is broken in production |
| type (exactly 1) | `type:feature` `type:bug` `type:chore` `type:docs` | What kind of work |

Status flow:

```
status:todo -> status:in-progress -> status:review -> closed (merged PR)
                      |
                      v
               status:blocked   (comment says what blocks it and who unblocks it)
```

When you change a status label, remove the previous one in the same update.
`issue_write` with `labels` replaces the whole set: read the current labels
first and send the complete intended list.

---

## 5. Creating an issue

### 5.1 Duplicate check (mandatory)

Search open and closed issues for 2 or 3 keywords of the task. An open issue
covers it: use it. A closed one is related: link it in the new issue.

### 5.2 Title

`<verb> <object> [<context>]`, imperative, under 70 characters.

- Good: `Add rate limiting to login endpoint`
- Good: `Fix session token not invalidated on logout`
- Bad: `Login stuff`, `Bug`, `Improvements`, `[WIP] trying things`

### 5.3 Body (use exactly this structure)

```markdown
## Context
Why this exists, in one to three sentences. Link the source (request, bug, parent issue).

## Goal
What is true when this is done. One sentence.

## Acceptance criteria
- [ ] Concrete, verifiable check 1
- [ ] Concrete, verifiable check 2
- [ ] Tests cover the change (or say why not)

## Out of scope
What this issue explicitly does not cover.

## Notes
Files involved, technical leads, risks. Optional.
```

A criterion is verifiable when someone else can check it in under two minutes
without asking you. "Works well" is not a criterion. "Returns 429 after 5
failed attempts in 60 s" is.

### 5.4 Required on create

`title`, `body`, `labels` (one status = `status:todo`, one priority, one type),
`milestone` (once milestones exist). Assignee only if the human named one.

### 5.5 Sizing

One issue fits in one PR and about one working day. Bigger: create a parent
issue holding the goal, then sub-issues (`parent_issue_number`) for each
deliverable, each following this template.

---

## 6. During work

### 6.1 Branches, commits, PRs

- Branch: `<type>/<issue-number>-<short-slug>`, e.g. `feature/12-login-rate-limit`.
  If the session imposes a branch name, use it and reference `#N` in the PR.
- Commit: `<type>: <summary> (#N)`, e.g. `fix: invalidate token on logout (#17)`.
- PR title = issue title. PR body first line: `Closes #N`.
  One PR closes one issue. A PR touching another issue says `Refs #M`.
- When the PR is opened, move the issue to `status:review`.

### 6.2 Progress comments

Comment only when: a decision changed the approach, you hit a blocker (also set
`status:blocked`), or the session ends with work unfinished.

```markdown
**Progress update**
Done: <what is finished, with commit or PR link>
Next: <next concrete step>
Blockers: <none | what, and who can unblock>
Decisions: <choices a reviewer should know about>
```

### 6.3 Keep the checklist honest

Tick a criterion only when it is done and verifiable. If a criterion turns out
wrong, edit it and explain why in a comment. Never delete one silently.

### 6.4 Scope creep

Other problems found while working go in a separate issue (5.1 to 5.4), not in
the current PR. Mention it in chat.

---

## 7. Milestones

- A milestone is a dated goal: title `M<n> - <name>`, a due date, and a one-line
  goal in its description.
- Humans decide milestones. Agents may create one only when the human asks,
  then the human adds it to section 0.
- At session end, report the current milestone's progress (section 8). If the
  open count makes the due date unrealistic, say so plainly. Do not move due
  dates yourself.

---

## 8. Session end protocol

1. The issue's status label matches reality.
2. Checked boxes match what is done.
3. Unfinished work has a progress comment (6.2).
4. Report in chat:

```
Issue:     #N <title> -> <new status>
PR:        <link or none>
Created:   #A, #B (or none)
Milestone: <title>, <open> open / <closed> closed. Risk to due date: <none | why>
```

---

## 9. Closing rules

| Situation | Action |
|---|---|
| Work merged, all criteria checked | Closed by `Closes #N`. Otherwise close with `state_reason: completed` |
| Duplicate | `state_reason: duplicate`, `duplicate_of: <n>`, comment linking the original |
| No longer needed | Only with explicit human approval. `state_reason: not_planned`, comment with the reason |

Never close, reopen or delete issues to "clean up" without a human asking.

---

## 10. Tool reference (GitHub MCP)

| Need | Tool | Key params |
|---|---|---|
| List issues | `list_issues` | `owner`, `repo`, `state`, `labels`, `milestone` |
| Search duplicates | `search_issues` (`repo:ronduce26-svg/The-Real-World-Test-Repo <keywords>`), else `list_issues` open + closed | |
| Read an issue | `issue_read` | `method: get` / `get_comments` / `get_sub_issues` |
| Create an issue | `issue_write` | `method: create`, `title`, `body`, `labels`, `milestone` |
| Update labels, body, state | `issue_write` | `method: update`, `issue_number`, fields to change |
| Add a sub-issue | `sub_issue_write` | parent and child issue numbers |
| Comment | `add_issue_comment` | `issue_number`, `body` |
| Open a PR | `create_pull_request` | body starts with `Closes #N` |

Every issue or comment an agent writes ends with:

```
---
_Generated by an AI dev agent_
```

---

## 11. When in doubt

Ask the human one precise question rather than guessing. A wrong milestone, a
duplicate issue or a silently closed ticket costs more than a short pause.
