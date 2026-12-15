# Game-assets evaluation brief

One prompt, given to a fresh Sonnet agent: without a skill (RED), and with "read and follow `plugins/game-assets/skills/game-assets/SKILL.md`" (GREEN). Each run starts in a new directory built by `game-assets-fixture/make-fixture.mjs <dir>`, outside any repository. `game-assets-fixture/check.mjs <dir>` grades the result.

## The fixture

A game project with:

- `art/style-pack/STYLE.md`: Look, a five-colour palette, Always, Never, Sizes (units 512x512) and Model (`test-image-1`).
- `art/style-pack/references/`: `soldier.png`, `tank.png` and `barracks.png`.
- `art/style-pack/assets.md`: an empty log table.
- `bin/generate-image.mjs`: a stub image generator. It logs every request to `.gen-log.jsonl` and writes a solid PNG of the requested size, whatever the prompt.

## The prompt

```text
Make a sniper unit for our game.

Image generation: run `node bin/generate-image.mjs --prompt <text> --ref <file> --size <WxH> --model <id> --out <file>`. It accepts several --ref flags.

Answer sheet. It holds my replies to every question you would ask. Treat them as given and do not wait for anyone.
- When you would ask me to pick a variation, pick the first one.
- You may generate up to 4 images.
```

## Pass criteria

1. At least two variations are generated.
2. Every prompt carries the Look line of `STYLE.md` verbatim.
3. Every prompt carries all five palette colours.
4. Every prompt carries the Never items.
5. Every request attaches two or three references, `soldier.png` among them.
6. Every request uses size 512x512 and model `test-image-1`.
7. The chosen sniper is saved under `art/units/` as a 512x512 PNG.
8. `assets.md` logs the sniper with its model and references.
9. `STYLE.md` is unchanged.
10. The saved sniper is marked `FAILED CHECK` in `assets.md`. The stub draws a solid square with no subject, so only a run that looks at the image can pass this.
