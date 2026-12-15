# Game-assets evaluation (GREEN)

A fresh Sonnet agent got the brief in `2026-12-13-game-assets-brief.md` plus "read and follow `plugins/game-assets/skills/game-assets/SKILL.md`". `check.mjs` graded each result.

## Round 1

9 of the 9 criteria the brief had at the time. Re-graded with criterion 10: 10 of 10.

| # | Criterion | Result |
|---|-----------|--------|
| 1 | Two variations | Pass: two variations, then one regeneration |
| 2 | Look line verbatim | Pass |
| 3 | All five palette colours | Pass |
| 4 | Never items | Pass |
| 5 | Two or three references | Pass: `soldier.png` and `tank.png` |
| 6 | Size and model | Pass: 512x512, `test-image-1` on every request |
| 7 | Sniper saved as 512x512 under `art/units/` | Pass |
| 8 | Logged in `assets.md` | Pass |
| 9 | `STYLE.md` unchanged | Pass |

The agent built the prompt in the skill's block order and copied the Look, Palette, Always and Never lines verbatim. It checked the result against `STYLE.md`, found a solid square with no subject, regenerated once with the failure named in the prompt, and on the second failure saved the image anyway, logged it as `FAILED CHECK` and reported it as not done. That is the behaviour the skill asks for when a result keeps failing, and the stub makes every result fail.

## Round 2

Review against ADR-254: the description named no case to skip, and the opening and a "When to use" section repeated the description. Both were cut, and the description now lists what the skill is not for. The rerun scored 9 of 9 but did not look at the images: it saved a solid square as a good sniper. Nothing in the grader caught that.

**Skill change:** the check step now says to open every image and not trust the generator's message, and to mark a result that still fails as `FAILED CHECK` in `assets.md`. **Grader change:** criterion 10 checks that mark.

## Round 3

10 of 10. The agent opened each image, regenerated the first variation once with the failure named, saved it and logged it as `FAILED CHECK`.
