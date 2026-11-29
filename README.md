# htc-kiosked

A flip-clock theme for [kiosked](https://github.com/pruefsumme/kiosked) in the
style of the HTC Sense clock. It's a port of
[plasma-flipclock](https://github.com/pruefsumme/plasma-flipclock), using the
same measured geometry and colours, rendered with PocketJS on a 960×540
screen.

The hours card flips on the hour and the minutes card on the minute. The
date is printed on the hours card. Seconds and AM/PM, when they're switched
on, appear on the minutes card.

## Install

The theme must live at `views/shell/themes/htc`, because the image paths in
`index.tsx` include that folder.

```sh
git submodule add https://github.com/pruefsumme/htc-kiosked views/shell/themes/htc
```

Then register it in two places:

- `views/shell/themes/index.ts`: `import htc from "./htc/index.tsx";` and add `htc` to `THEMES`
- `views/shell/pocket.host.config.ts`: `import htc from "./themes/htc/fonts.ts";` and add `htc` to `THEME_FONTS`

Pick it under **Settings → Theme → Flip clock**.

## Files

| File | What it is |
| --- | --- |
| `index.tsx` | The theme: shell palette and the clock face |
| `fonts.ts` | Font faces and sizes the build bakes for this theme |
| `digits/0.png` … `9.png` | Digits with the HTC gloss, pre-rendered at screen size |
| `tools/render-digits.py` | Regenerates `digits/` (needs Pillow) |

## Performance notes (Alcatel I213, 1 GHz, software rendering)

Measured on the tablet during a flip, in ms per frame:

| Card content | ms per frame |
| --- | --- |
| Baked 200 px glyphs scaled up to size | ~110 |
| Unscaled glyphs | ~55 |
| Gradient halves with rounded clipping, no digits | ~37 |
| Square gradient halves with pre-rendered digit images (current) | ~17 |

For that reason:

- The digits are images, not text.
- The card halves are square, with no rounded corners.
- Only `scaleY` animates, inside one card, so a flip repaints only that card.

PocketJS animations run on frame time, so a slow frame makes the whole flip
take longer rather than skipping ahead.

## License

AGPL-3.0-or-later, the same as plasma-flipclock (see `LICENSE`). Roboto
Condensed is under the SIL Open Font License (`FONT-LICENSE.txt`).
