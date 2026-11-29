import type { ThemeFonts } from "../api.ts";

// Digits are images (digits/*.png); the font only prints the strip text.
const fonts: ThemeFonts = {
  faces: { htcroboto: "RobotoCondensed-Variable.ttf" },
  sizes: [
    { px: 36, face: "htcroboto", lineHeight: 44 },
  ],
};
export default fonts;
