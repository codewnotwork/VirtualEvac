# Virtual Evac: Evacuation Bench

An interactive vacuum evacuation trainer for HVAC/R students (GRCC). Students hook up a vacuum rig, pull a system down, read the micron gauge, run holds and nitrogen breaks, and get graded against industry best practice.

**Play:** https://codewnotwork.github.io/VirtualEvac/

## What's here

| Path | What it is |
|---|---|
| `index.html` | The whole game, one file. GitHub Pages serves it. |
| `apps-script/Code.gs` | The class leaderboard service. It runs as an Apps Script web app on the instructor's Google Sheet and saves runs, serves the board, and keeps the usage log. |
| `tests/` | Headless-Chrome test that plays the game against a simulated Sheet (`node tests/lbtest-pages.js`, needs Playwright and Chrome). |

## How the leaderboard connects

The game is static, so scores are stored in the instructor's Google Sheet. `LB_URL` near the top of the leaderboard code in `index.html` holds the Apps Script web app address (ends in `/exec`). The game sends each request as a plain-text POST with `{"fn": "...", "args": [...]}`; `doPost` in `Code.gs` answers only the calls on its list. If `LB_URL` is empty, the game still plays and the board says it is offline.

Updating the game is just a new commit to `index.html`. The Apps Script only needs a new deployment version if `Code.gs` changes (Deploy > Manage deployments > Edit > New version, which keeps the same address).
