# Virtual Evac: Evacuation Bench

An interactive vacuum evacuation trainer for HVAC/R students (GRCC). Students hook up a vacuum rig, pull a system down, read the micron gauge, run holds and nitrogen breaks, and get graded against industry best practice.

**Play:** https://codewnotwork.github.io/VirtualEvac/

## What's here

| Path | What it is |
|---|---|
| `index.html` | Page layout only: the bench, tray, dialogs and panels, plus the tags that load the files below. GitHub Pages serves it. |
| `css/` | The styles: `game.css`, `phone.css` for the phone layout, and `intro.css` for the X-Ray intro. |
| `js/` | The game code, in the order the page loads it (see the map below). |
| `apps-script/Code.gs` | The class leaderboard service. It runs as an Apps Script web app on the instructor's Google Sheet and saves runs and student progress, serves the board, and keeps the usage log. |
| `tools/import_kit_art.py` | Rebuilds `js/art.js` from the shared art kit: `python3 tools/import_kit_art.py ../hvac-bench-art/kit` |
| `tools/make_intro_data.js` | Rebuilds `js/intro-data.js`, the X-Ray intro's bench picture and readings, from the game itself: `node tools/make_intro_data.js`. Rerun it when the setup A trainer, the VP87 or the vacuum model changes. |
| `tests/` | Headless-Chrome test that plays the game against a simulated Sheet (`node tests/lbtest-pages.js` for the board, `node tests/progress-test.js` for saved progress, `node tests/intro-test.js` for the X-Ray intro; all need Playwright). |

## Code map: which file to open

The scripts are plain (not modules) and share one global scope, so a name declared in one file is visible in the others. They load in this order, and the last one starts the game.

| File | What it holds | Open it for |
|---|---|---|
| `js/setup.js` | `VER`, the sources list (`SRC`), the instructor **LAB SETTINGS**, game state, and how a job is dealt (scenario, trainer types, start states) | Changing the version, a lab setting, a source, or what jobs a level deals |
| `js/sim.js` | The vacuum network (what connects to what, pressures), skipping time, the main `tick`, and Auto speed | How the pump pulls, leaks, moisture, nitrogen, hold curves |
| `js/actions.js` | `act()`: what every tap does; the oil change; the Valves tab; fault jobs | A button or step that does the wrong thing |
| `js/scoring.js` | Grading, the score, critical errors, debrief items, and the Practice checklist | How a run is graded or what the checklist says |
| `js/art.js` | The shared kit's trainer drawings (setups A and B), built from the hvac-bench-art repo by `tools/import_kit_art.py`. Don't edit it by hand. | Nothing: change the kit and rerun the script |
| `js/drawing.js` | Drawing the bench and gear (pump, gauges, core tools, hoses, regulator), the air inrush effect, and sounds | How something looks or sounds |
| `js/panels.js` | Screens and panels: coach, debrief, levels, guide, welcome, weak spots, bench sheet, the progress code, and the main animation loop | Text and layout of panels, levels, coaching, the loop |
| `js/progress.js` | Saving each student's levels to the Sheet's Progress tab: the merge (the same block is in `Code.gs`), the save timing, and joining under a name | How progress is saved, merged or brought back |
| `js/intro.js` | The X-Ray intro's seven stops: captions, cameras, pictures of the air and moisture, and when it opens | Changing the intro's words or pictures |
| `js/intro-kit.js` | The intro's engine, from the shared intro kit in the hvac-bench-art repo | How the intro plays: buttons, X-Ray sweep, camera |
| `js/intro-data.js` | The intro's bench picture and readings. Don't edit it by hand. | Nothing: rerun `tools/make_intro_data.js` |
| `js/leaderboard.js` | The class board: `LB_URL`, the calls to the Apps Script, board score, join dialog, the board, instructor tools, usage log, then the start-up lines and `window.__T` (the test hook) | The leaderboard, or how the game starts |

Version history lives in Git. The pre-split single-file game is commit `9bc89ae`.

## Saved progress

A student who joins the class has their levels saved to the Sheet's **Progress** tab, one row per name and class code. Each name can be used once per class. Saves are merged on both ends, so nothing a student has earned is ever overwritten.

- **A phone lost its data:** type `yes` in the **Let back in** column of the student's row, then have them join again with the same name and class code. The `yes` clears itself.
- **A shared computer:** each name keeps its own levels there, and a student who comes back types their name again.
- **A second device:** the student copies their code from Levels > Move my progress and loads it there.

## Version numbers

Versions are `major.iteration`. The first number counts major versions. The second counts every version ever made and never resets. v15.43 is the 15th major version and the 43rd overall (it was called v43).

- Small release: raise only the second number (15.43, then 15.44).
- Major release: raise both (15.43, then 16.44).

The version appears in three places: `VER` in `js/setup.js`, and the `<title>` and page heading in `index.html`. Keep the leading `v` in `VER`, so the Google Sheet stores it as text (a plain 15.50 would turn into 15.5). Code comments and commits from before this change use the old single numbers, which match the second number.

## How the leaderboard connects

The game is static, so scores are stored in the instructor's Google Sheet. `LB_URL` near the top of `js/leaderboard.js` holds the Apps Script web app address (ends in `/exec`). The game sends each request as a plain-text POST with `{"fn": "...", "args": [...]}`; `doPost` in `Code.gs` answers only the calls on its list. If `LB_URL` is empty, the game still plays and the board says it is offline.

Updating the game is just a new commit to the files above. The Apps Script only needs a new deployment version if `Code.gs` changes (Deploy > Manage deployments > Edit > New version, which keeps the same address).
