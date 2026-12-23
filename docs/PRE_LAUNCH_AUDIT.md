# Pre-launch audit

2026-12-23. What was wrong, why, and what was done. How the app is built: `LAUNCH-CHECKLIST.md` §1. What was
tested: `TEST_COVERAGE.md`. Each round: `REGRESSION_LOG.md`. Verdict: `LAUNCH_READINESS.md`.

**Severity.** Critical: work lost or the app unusable. High: a wrong fit, fleet or price with no warning. Medium: wrong or
confusing, but visible or without effect on the quote.

## Last round: 11 found, 11 fixed

| # | Severity | Problem | Root cause | Fix | Files |
|---|---|---|---|---|---|
| 1 | High | Typing 1250.75 stored 12,515 | The rounded figure was put back in the box on every key | One input that keeps what is typed until it is left | `TypedInput`, `UnitInput`, `QuestionList`, `ComplexityMatrix`, `QuestionnaireForm` |
| 2 | High | An endless transfer time or lift made an endless fleet and price | No upper limit in the schema or the boxes | Limits in the schema, the boxes, and on stored routes | `schemas.ts`, `MethodSelect`, `FlowSheet`, `storage.ts` |
| 3 | High | Two routes with one id were priced wrong | Results are looked up by id, and files were trusted to have unique ones | Repeats get their own id on import and on open | `storage.ts` |
| 4 | High | Pasted km, yards or moves per minute read as feet and per hour | Only meters were known | Units and rates convert by the heading | `flowImport.ts` |
| 5 | Medium | A pasted row over the limits arrived as zeros | The preview did not check the limits saving uses | Skipped with the reason | `flowImport.ts` |
| 6 | Medium | Cost per move too low while a route has no vehicle | Three copies of the sum, all counting every route | One function that counts sized routes | `rom.ts`, `RomKpis`, `kpiDetails.ts`, `slideContent.ts` |
| 7 | Medium | The activity chart never showed idle time | Work was spread over all available time | Work is demand ÷ fleet; the rest is idle | `romCharts.ts` |
| 8 | Medium | Ramp printed after answering No | Rows checked the stored grade, not the answer | They check the answer | `slideContent.ts`, `pdfQuestionnaire.ts`, `pdfExport.ts` |
| 9 | Medium | Slide choices lost on leaving Presentation | Kept only by the page | Kept per project while the app is open | `PresentationReview` |
| 10 | Medium | A height box showed -5 but stored nothing | Its own input, without limits | The shared box, 0–100 ft | `PickDropHeights` |
| 11 | Medium | The fleet math showed a retired charging formula | Text not updated with the engine | Current formula | `FleetMath` |

## Earlier rounds

All fixed. The full list is in `CHANGELOG.md` under 2026-12-23; the ones that mattered most:

| Severity | Problem |
|---|---|
| Critical | One damaged value stopped every page from opening |
| Critical | A second window, or the header, could undo work done on Intake |
| High | Round-trip distances were sized twice, about doubling the fleet |
| High | Metric distances on Intake grew on each visit |
| High | A second load with no weight took the first load's |
| High | Vehicles that failed to load gave a deck priced at $0 |
| High | Customer questionnaire pages loaded the price files |
| High | Known vulnerabilities in three packages |

## Remaining risks

- **Older projects.** Numbers stored wrongly by #1 can't be told from real ones, and round trips already halved by hand are
  halved again. Check both before re-quoting.
- **No server copy.** A project lives in one browser until *Save revision*.
- **Address search** sends the typed address to a public service (owner's choice).
- **Repository is public.** It holds the price files.
- What was not tested: `TEST_COVERAGE.md`.
