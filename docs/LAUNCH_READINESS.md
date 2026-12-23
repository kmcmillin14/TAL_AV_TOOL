# Launch readiness

2026-12-23

## Recommendation

**Ready for a beta with the team. Before customers see a quote, finish the owner's list below.**

| Check | Result |
|---|---|
| Production build | Pass |
| Types, architecture rules, lint | Pass, 0 errors |
| Automated tests | 865 pass, 1 skipped |
| Browser suites, random user | Pass |
| Known package vulnerabilities | 0 |

## Known open defects that block launch

| Critical | High | Medium |
|:-:|:-:|:-:|
| 0 | 0 | 0 |

## Security

- No secrets in the code. The questionnaire-only site sends no prices.
- Opened files are checked field by field; damaged parts are left out.
- **Open:** the repository is public and holds the price files.

## Performance

Steps open in under 1 second; Sizing with 400 routes in 1.3. Memory stays flat in the 3D viewer. The deck template is 24 MB, so the
first export depends on the connection.

## Limitations

- Projects stay in one browser. *Save revision* is the only copy.
- Tested in Chromium only: see `TEST_COVERAGE.md`.

## Owner's list

The checklist is `LAUNCH-CHECKLIST.md` §5: PowerPoint, Safari and a phone, private repository, placeholder prices, email address, older
projects.
