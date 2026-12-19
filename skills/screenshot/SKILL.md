---
name: screenshot
description: Use when taking a screenshot of a running app — page checks, view-layer verification, port/reachability checks — via the agency screenshot wrapper.
---

Screenshots go through `agency screenshot` (agency repo, `bin/screenshot`, on PATH via `agency install`), never a hand-built Chrome invocation.

## Usage

```
agency screenshot <url> [output.png] [WxH]
```

- Headless Chrome (`--headless --disable-gpu --hide-scrollbars`), window defaults to 1366,900.
- Output defaults to `tmp/shot.png` when the project has a `tmp/` (scratch files belong there anyway), else `./shot.png`.
- Creates the output directory if missing; prints the written path.

## Conventions

- Name outputs for what they check (`tmp/doop-flash-port-check.png`), not `shot2.png` — the path is the record.
- One shot per check; re-shoot over the same name when iterating on the same check.
- The wrapper swallows Chrome's stderr; a missing PNG means the URL never loaded — curl the URL before blaming the screenshot.
- If `agency` isn't on PATH, the link is missing: run `agency install opencode`, or invoke `zsh <agency-repo>/bin/agency screenshot …` directly.
