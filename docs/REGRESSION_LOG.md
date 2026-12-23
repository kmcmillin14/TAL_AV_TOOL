# Regression log

One entry per review round, 2026-12-23. Details of every fix are in `CHANGELOG.md`.

| Round | Looked at | Found and fixed | Regressions found next | Tests after |
|---|---|---|---|---|
| 1 | Home, Start, imports (`d1b20e8`) | 6 on Home, Start and import | None | Pass |
| 2 | Every step, exports, security (`1382e6a`) | Fit, sizing, saved data, typing, files, packages | Two, fixed in `8ee048d`: headings with underscores, phone vehicle count | Pass |
| 3 | Owner's decisions (`7ad32f0`) | Stacking price, stop points, exact aisles | None | Pass |
| 4 | Feature by feature (`c27f40d`) | Undo grouping, double undo, empty deck, wording | None | 855 pass |
| 5 | Whole code again, two passes | 11: see `PRE_LAUNCH_AUDIT.md` | None | 865 pass |

## Round 5 in detail

1. Each problem was reproduced or traced in the code, then fixed at its cause, with 10 new tests.
2. A re-read of the changes caught one more before release: a heading *Moves (min)* would have counted as per minute. It now
   reads as a minimum, with a test.
3. Run again on the new build: types, architecture, lint, all tests, 11 browser suites, the four retest scripts and three random-user runs. No new problem.
4. The remaining unread screens (3D viewer controls, vehicle cards, filters, address fields, navigation) were read. Nothing
   that needed a fix before launch.
