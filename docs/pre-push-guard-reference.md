# Pre-Push Guard Reference

## Purpose

This repository uses a local Git `pre-push` hook to block publishing to GitHub until a basic GitHub Actions plan or marker exists.

The goal is to prevent the first push from happening without at least a minimal CI or guardrail decision in place.

## How it works

Git runs the `pre-push` hook automatically before sending commits to a remote.

In this repo, Git is configured to load hooks from:

- `.githooks/`

That means the active hook is:

- `.githooks/pre-push`

When `git push` runs, Git executes that script.

The script checks for any one of these files:

- `docs/github-actions-plan.md`
- `.github/workflows/pr-verification.yml`
- `.repo-ready-for-github`

If any of them exists, the script exits with status `0` and the push continues.

If none of them exists, the script exits with status `1` and Git blocks the push.

## Why `.githooks/` is used

Git normally reads hooks from `.git/hooks`, but that directory is local-only and not versioned.

This repo uses a versioned `.githooks/` directory so the hook script can be committed, reviewed, and shared with other clones of the repository.

## Local setup

This repo’s local Git config should contain:

- `core.hooksPath = .githooks`

The helper command in `package.json` is:

```json
"setup:hooks": "git config core.hooksPath .githooks"
```

Run it after cloning if the local Git config has not been set yet:

```bash
npm run setup:hooks
```

## Push outcomes

Allowed push:

- `docs/github-actions-plan.md` exists
- `.github/workflows/pr-verification.yml` exists
- `.repo-ready-for-github` exists

Blocked push:

- none of the above markers exists

## Bypass

Git allows bypassing local hooks with:

```bash
git push --no-verify
```

This bypass exists for emergencies, but it is not the intended default workflow.

## Maintenance notes

- Keep the enforcement logic in `.githooks/pre-push`
- Keep `package.json` responsible only for hook setup, not push enforcement
- If the readiness policy changes, update this document and the hook script together
- This is a local Git safeguard only; it does not enforce anything on GitHub by itself
