/**
 * HTC Sense-style flip clock for kiosked, ported from plasma-flipclock
 * (https://github.com/pruefsumme/plasma-flipclock). Geometry and colours are
 * that project's measured Style.js values, in its 996×566 reference space.
 *
 * A card is four clipped layers: the new value's upper half, the old value's
 * lower half, and two flaps over them. A change folds the upper flap (old
 * top) down to the crease, then unfolds the lower flap (new bottom) from it.
 * Only scaleY animates, inside one card, so a flip repaints one card's pixels.
 */
import { createEffect, createSignal, on, Show } from "solid-js";
import { Image, Text, View, type NodeMirror } from "@pocketjs/framework/components";
import { animate, jump } from "@pocketjs/framework/animation";
import { after } from "@pocketjs/framework/clock";
import type { ClockProps, Palette, Theme } from "../api.ts";

// Reference space → 960×540: height-limited, centred horizontally.
const U = 540 / 566;
const OX = (960 - 996 * U) / 2;
const s = (v: number) => Math.round(v * U);

const CARD_W = 378, CARD_H = 425, CARD_Y = 13; // card corner radius 30 ref = rounded-[29]
const CARD_L_X = 77, CARD_R_X = 541;
const FACE_X = 4, FACE_W = 370, FACE_TOP = 20, CREASE_Y = 202, FACE_BOTTOM = 406;
const TILE_W = 160, TILE1_X = 27, TILE2_X = 192;
const GLYPH_TOP = 71;
const STRIP_Y = 374; // centre of the printed strip under the digits

// Pre-rendered by tools/render-digits.py at their on-screen size (with the
// gloss): scaling baked glyphs at run time costs ~50 ms a frame on the tablet.
// Literal paths, because the build packs only `src` strings it can see.
const DIGIT_TEX = 256; // ink centred horizontally, top-aligned
const DIGIT_SRC = [
  "themes/htc/digits/0.png", "themes/htc/digits/1.png", "themes/htc/digits/2.png", "themes/htc/digits/3.png",
  "themes/htc/digits/4.png", "themes/htc/digits/5.png", "themes/htc/digits/6.png", "themes/htc/digits/7.png",
  "themes/htc/digits/8.png", "themes/htc/digits/9.png",
];

const FLIP_MS = { hours: 500, minutes: 400 }; // per half; 1000 / 800 ms total as in Style.js

const halves = {
  upper: { top: FACE_TOP, h: CREASE_Y - FACE_TOP, from: "#FFFFFF", to: "#E1E1E1", originY: 0.5 },
  lower: { top: CREASE_Y, h: FACE_BOTTOM - CREASE_Y, from: "#FEFEFE", to: "#C3C3C3", originY: -0.5 },
};

function Digit(props: { x: number; ch: string }) {
  return (
    <Show when={props.ch !== " "}>
      <Image
        class="absolute"
        src={DIGIT_SRC[Number(props.ch)]}
        style={{ insetL: s(props.x + TILE_W / 2) - DIGIT_TEX / 2, insetT: s(GLYPH_TOP), width: DIGIT_TEX, height: DIGIT_TEX }}
      />
    </Show>
  );
}

/** One half of the card face, clipped at the crease, showing `text`. */
function Half(props: { which: "upper" | "lower"; text: string; ref?: (n: NodeMirror) => void }) {
  const h = halves[props.which];
  return (
    <View
      ref={props.ref}
      class="absolute overflow-hidden"
      style={{
        insetL: s(FACE_X), insetT: s(h.top), width: s(FACE_W), height: s(h.h),
        gradFrom: h.from, gradTo: h.to, gradDir: 1, scaleY: 1, originY: h.originY,
      }}
    >
      <View class="absolute" style={{ insetL: -s(FACE_X), insetT: -s(h.top), width: s(CARD_W), height: s(CARD_H) }}>
        <Digit x={TILE1_X} ch={props.text[0]} />
        <Digit x={TILE2_X} ch={props.text[1]} />
      </View>
    </View>
  );
}

function Card(props: { x: number; value: string; halfMs: number; strip?: string; stripRight?: boolean }) {
  const [cur, setCur] = createSignal(props.value);
  const [prev, setPrev] = createSignal(props.value);
  let upperFlap: NodeMirror | undefined;
  let lowerFlap: NodeMirror | undefined;

  createEffect(
    on(
      () => props.value,
      (v) => {
        if (!upperFlap || !lowerFlap || v === cur()) return;
        jump(upperFlap, "scaleY", 1);
        jump(lowerFlap, "scaleY", 0);
        setPrev(cur());
        setCur(v);
        animate(upperFlap, "scaleY", 0, { dur: props.halfMs, easing: "in" });
        animate(lowerFlap, "scaleY", 1, { dur: props.halfMs, easing: "out", delay: props.halfMs });
        after((props.halfMs * 2) / 1000, () => setPrev(cur()));
      },
      { defer: true },
    ),
  );

  return (
    <View
      class="absolute rounded-[29]"
      style={{
        insetL: Math.round(OX + props.x * U), insetT: s(CARD_Y), width: s(CARD_W), height: s(CARD_H),
        gradFrom: "#FFFFFF", gradTo: "#D8D8D8", gradDir: 1,
      }}
    >
      <Half which="upper" text={cur()} />
      <Half which="lower" text={prev()} />
      <Half which="upper" text={prev()} ref={(n) => (upperFlap = n)} />
      <Half which="lower" text={cur()} ref={(n) => (lowerFlap = n)} />
      {/* the crease hairline */}
      <View class="absolute h-[2]" style={{ insetL: s(FACE_X), insetT: s(CREASE_Y) - 1, width: s(FACE_W), bgColor: "#767676" }} />
      <Text
        class="absolute text-[36px] font-htcroboto"
        style={{
          insetT: s(STRIP_Y) - 22,
          ...(props.stripRight ? { insetR: s(CARD_W - 353) } : { insetL: s(25) }),
          textColor: "#5C5C5C",
        }}
      >
        {props.strip ?? ""}
      </Text>
    </View>
  );
}

function HtcClock(props: ClockProps) {
  return (
    <>
      {/* the slab the cards sit on */}
      <View
        class="absolute rounded-[31]"
        style={{
          insetL: Math.round(OX), insetT: s(51), width: s(996), height: s(515),
          gradFrom: "#5A5A5A", gradVia: "#000000", gradViaPos: 0.55, gradTo: "#2A2A2A", gradDir: 1,
        }}
      />
      <Card x={CARD_L_X} value={props.hours} halfMs={FLIP_MS.hours} strip={props.date} />
      <Card
        x={CARD_R_X}
        value={props.minutes}
        halfMs={FLIP_MS.minutes}
        strip={[props.seconds, props.meridiem].filter(Boolean).join("  ")}
        stripRight
      />
    </>
  );
}

const DARK: Palette = { bg: "#000000", fg: "#FFFFFF", sec: "#9E9E9E", track: "#333333" };

const theme: Theme = { id: "htc", name: "Flip clock", phases: [{ from: 0, ...DARK }], fixed: DARK, Clock: HtcClock };
export default theme;
