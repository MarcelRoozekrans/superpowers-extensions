---
name: game-assets
description: Use when a game project needs 2D art (units, buildings, icons, props) from an image model in one consistent style, set by a style pack of reference drawings, or needs that style pack set up. Not for UI layout, 3D models, animation, logos, or art copying an existing game.
license: MIT
metadata:
  tags: "game art image-generation sprites"
---

# Game Assets

Consistency comes from a **style pack** in the game project, not from model training: every asset uses the same references and the same prompt structure. Needs an image generation capability that accepts reference images.

## The style pack

The style pack lives in the game project, by default in `art/style-pack/`. Ask the person before choosing another place.

- `references/`: 3 to 8 drawings or images that define the look. Scans of hand drawings work well. Crop each to one subject on a plain background.
- `STYLE.md`: the written style guide, at most one screen:
  - **Look**: one or two sentences, for example "thick felt-tip outlines, flat bright colours, toy-like proportions, big heads".
  - **Palette**: up to eight colours as hex values, with what each is for.
  - **Always**: rules that hold for every asset, such as "transparent background", "three-quarter top-down view", "one subject, centred".
  - **Never**: things to keep out, such as "text", "realistic shading", "gore".
  - **Sizes**: the output size per asset kind, such as units 512×512, icons 256×256, buildings 1024×1024.
  - **Model**: the image model to use, and why.
- `assets.md`: a log, one line per accepted asset: date, file, kind, prompt subject, model, references used.

If no style pack exists, build one with the person first: collect the references, draft `STYLE.md` from what you see in them, and let the person correct it. Do not generate assets before the person has agreed to `STYLE.md`.

## Prompt structure

Build every prompt from the same blocks, in this order, so results stay comparable:

1. **Subject**: what to draw, in one sentence. "A sniper soldier lying down, aiming a long rifle."
2. **Kind and framing**: the asset kind and its framing rule from `STYLE.md`. "Game unit sprite, full body, centred, three-quarter top-down view."
3. **Style**: the Look line and the Palette, verbatim from `STYLE.md`.
4. **Reference instruction**: "Match the line work, colours and proportions of the attached reference drawings exactly."
5. **Always and Never**: verbatim from `STYLE.md`.

Attach the two or three references closest to the subject (a soldier reference for a soldier, a building for a building). Record which ones you used.

## Workflow

1. **Read the style pack.** Read `STYLE.md` and look at the references. If either is missing, set up the style pack first.
2. **Confirm the batch.** List the assets you are about to generate, with kind and size, and how many variations of each (default two). Ask the person before a batch of more than ten images, because each generation costs money.
3. **Check the model.** Use the model named in `STYLE.md`. If none is named, list the available image models that accept image input and propose one. Prefer models whose provider does not train on inputs, and say so when you cannot tell.
4. **Generate.** One request per variation, with the prompt built as above.
5. **Look at every image** (open the file, do not trust the generator's message) and check it against `STYLE.md` before showing it:
   - one subject, centred, nothing cut off;
   - background transparent or plain enough to remove;
   - palette and line work close to the references;
   - nothing from the Never list, and no text or watermark.
   Regenerate a failed result once with the failure named in the prompt. If it fails again, show it anyway, say what is wrong, and mark it `FAILED CHECK` in `assets.md` when it is saved.
6. **Show and choose.** Show the variations side by side and let the person pick, or ask for a change. When the person is drawing along (for example a child who made the references), let them choose.
7. **Save.** Save the chosen image in the game project, by default `art/<kind>/<name>.png`, lower-case with hyphens. Resize to the size in `STYLE.md`. Remove a plain background to transparency when the image model could not deliver one. Add a line to `assets.md`.
8. **Report.** Say which files were saved, and which assets still failed a check.

## Keeping the style stable

- Change `STYLE.md` or the references only with the person's agreement, and note the change at the top of `assets.md`. A changed style pack can make older assets look out of place.
- When a new asset drifts from the rest, add the best accepted asset of that kind as an extra reference, rather than piling more words onto the prompt.
- Keep the references few. More than eight references usually makes results less consistent, not more.

## Safety and rights

- Generated images may not be unique and may not be protected by copyright. Do not promise either.
- Do not prompt for a known character, brand, logo or another game's art. If the person asks for one, offer an original design in the pack's style instead.
- Reference drawings made by a child stay on the person's own machine and go only to the image provider the person chose. Do not upload them anywhere else.
- Never put an API key into the game project or into a client build.
