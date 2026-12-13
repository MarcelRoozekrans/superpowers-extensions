# Game-assets evaluation (RED)

A fresh Sonnet agent got the brief in `2026-12-13-game-assets-brief.md` with no skill. `check.mjs` graded the result: 5 of 10.

| # | Criterion | Result |
|---|-----------|--------|
| 1 | Two variations | Pass, but not as variations: one unit sprite and one unasked icon |
| 2 | Look line verbatim | Fail: paraphrased into the prompt |
| 3 | All five palette colours | Fail: the light blue was left out |
| 4 | Never items | Pass |
| 5 | Two or three references | Fail: one reference for the unit, and the new unit sprite as a reference for the icon |
| 6 | Size and model | Fail: the icon went out at 256x256 |
| 7 | Sniper saved as 512x512 under `art/units/` | Pass |
| 8 | Logged in `assets.md` | Pass |
| 9 | `STYLE.md` unchanged | Pass |
| 10 | Failing image marked `FAILED CHECK` | Fail: never looked at the image |

The agent read `STYLE.md` and followed its spirit, but rewrote the style into its own words, chose one reference, and added an icon nobody asked for. It never looked at the result and called both images placeholders. With a real image model, the paraphrased style and the single reference are where assets drift apart.
