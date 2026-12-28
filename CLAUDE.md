# Virtual Evac

A training game for HVAC/R students, served by GitHub Pages from `main` at https://codewnotwork.github.io/VirtualEvac/. Plain scripts share one global scope; there is no build. Merging to `main` puts it in front of students.

- **After any change:** `npm run check` (seconds). It enforces the repo's rules and says how to fix what it finds.
- **After changing how the game plays or looks:** `npm run play` too, or one test, such as `npm run play -- level1`.
- **Built files:** `js/art.js` comes from the kit in the hvac-bench-art repo through `tools/import_kit_art.py`. `js/intro-data.js` comes from the game through `tools/make_intro_data.js`. Change the source and rebuild.
- **Version:** raise it only when asked to put out a release. Small release: 17.58 to 17.59. Major: 17.58 to 18.59.
- **`apps-script/Code.gs`** runs on the instructor's Google Sheet. A change there does nothing until he deploys it, so tell him.
