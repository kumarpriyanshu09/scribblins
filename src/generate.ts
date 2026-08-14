import { assertNever } from "./never.ts";
import {
  chance,
  hsl,
  irange,
  mulberry32,
  pick,
  range,
  weighted,
  type Rng,
} from "./rng.ts";
import type {
  Accessory,
  Body,
  BodyType,
  Creature,
  EarStyle,
  Extras,
  Eye,
  EyeStyle,
  Eyes,
  Face,
  HairStyle,
  Harmonic,
  HatKind,
  Head,
  HornStyle,
  InkStyle,
  Mouth,
  MouthStyle,
  Nose,
  Palette,
  Personality,
  TailStyle,
} from "./types.ts";

function harmonics(rng: Rng, maxAmp: number): Harmonic[] {
  const count = irange(rng, 2, 5);
  const list: Harmonic[] = [];
  for (let i = 0; i < count; i++) {
    list.push({
      freq: irange(rng, 2, 7),
      amp: range(rng, -maxAmp, maxAmp),
      phase: range(rng, 0, Math.PI * 2),
    });
  }
  return list;
}

function generatePalette(rng: Rng): Palette {
  const loud = chance(rng, 0.08);
  const family = weighted(rng, [
    [range(rng, 18, 48), 0.28],
    [range(rng, 70, 110), 0.18],
    [range(rng, 140, 175), 0.14],
    [range(rng, 200, 230), 0.12],
    [range(rng, 330, 360), 0.16],
    [range(rng, 260, 290), 0.12],
  ]);
  const hue = family;
  const sat = loud ? range(rng, 0.32, 0.48) : range(rng, 0.12, 0.3);
  const light = range(rng, 0.42, 0.68);
  const fill = hsl(hue, sat, light);
  const fillShadow = hsl(hue, Math.min(0.45, sat * 1.2), light * 0.62);
  const blush = hsl(range(rng, 4, 18), range(rng, 0.28, 0.45), range(rng, 0.52, 0.66));
  const ink = hsl(range(rng, 22, 36), range(rng, 0.18, 0.32), range(rng, 0.08, 0.14));
  const sclera = hsl(range(rng, 36, 48), range(rng, 0.08, 0.16), range(rng, 0.88, 0.95));
  const accent = hsl((hue + range(rng, 18, 50)) % 360, range(rng, 0.22, 0.4), range(rng, 0.32, 0.48));
  const iris = hsl(range(rng, hue - 20, hue + 40), range(rng, 0.18, 0.38), range(rng, 0.2, 0.36));
  return { fill, fillShadow, blush, ink, sclera, accent, iris };
}

function generateInk(rng: Rng): InkStyle {
  return {
    roughness: range(rng, 0.9, 2.15),
    thickness: range(rng, 1.7, 3.35),
    thicknessVar: range(rng, 0.25, 0.7),
    passes: chance(rng, 0.7) ? 2 : 3,
    hatch: chance(rng, 0.78),
    watercolor: chance(rng, 0.55),
    gaps: chance(rng, 0.22) ? irange(rng, 1, 2) : 0,
  };
}

function generateBody(rng: Rng): Body {
  const type = weighted<BodyType>(rng, [
    ["blob", 0.22],
    ["pear", 0.22],
    ["squat", 0.14],
    ["bean", 0.14],
    ["lanky", 0.16],
    ["block", 0.12],
  ]);
  switch (type) {
    case "blob":
      return {
        type,
        width: range(rng, 0.4, 0.56),
        height: range(rng, 0.36, 0.5),
        superN: range(rng, 1.55, 2.2),
        harmonics: harmonics(rng, 0.14),
        lean: range(rng, -0.1, 0.1),
        belly: range(rng, 0.08, 0.22),
      };
    case "pear":
      return {
        type,
        width: range(rng, 0.2, 0.3),
        height: range(rng, 0.2, 0.3),
        superN: range(rng, 1.7, 2.4),
        harmonics: harmonics(rng, 0.1),
        lean: range(rng, -0.08, 0.08),
        belly: range(rng, 0.1, 0.24),
      };
    case "squat":
      return {
        type,
        width: range(rng, 0.52, 0.7),
        height: range(rng, 0.2, 0.3),
        superN: range(rng, 2.0, 3.2),
        harmonics: harmonics(rng, 0.12),
        lean: range(rng, -0.06, 0.06),
        belly: range(rng, 0.16, 0.3),
      };
    case "bean":
      return {
        type,
        width: range(rng, 0.26, 0.38),
        height: range(rng, 0.46, 0.62),
        superN: range(rng, 1.45, 2.05),
        harmonics: harmonics(rng, 0.16),
        lean: range(rng, -0.38, 0.38),
        belly: range(rng, 0.06, 0.16),
      };
    case "lanky":
      return {
        type,
        width: range(rng, 0.12, 0.2),
        height: range(rng, 0.46, 0.62),
        superN: range(rng, 1.8, 2.6),
        harmonics: harmonics(rng, 0.08),
        lean: range(rng, -0.16, 0.16),
        belly: range(rng, 0.0, 0.06),
      };
    case "block":
      return {
        type,
        width: range(rng, 0.32, 0.46),
        height: range(rng, 0.38, 0.54),
        superN: range(rng, 4.2, 7.2),
        harmonics: harmonics(rng, 0.035),
        lean: range(rng, -0.03, 0.03),
        belly: range(rng, 0.0, 0.06),
      };
    default:
      return assertNever(type);
  }
}

function generateHead(rng: Rng, body: Body): Head {
  switch (body.type) {
    case "blob":
      return {
        width: body.width * range(rng, 0.72, 0.92),
        height: body.height * range(rng, 0.55, 0.72),
        superN: range(rng, 1.7, 2.4),
        harmonics: harmonics(rng, 0.06),
        neck: 0,
        overlap: range(rng, 0.55, 0.78),
        offsetX: range(rng, -0.03, 0.03),
        tilt: range(rng, -0.1, 0.1),
      };
    case "pear":
      return {
        width: range(rng, 0.38, 0.54),
        height: range(rng, 0.34, 0.48),
        superN: range(rng, 1.7, 2.4),
        harmonics: harmonics(rng, 0.09),
        neck: range(rng, 0.03, 0.09),
        overlap: range(rng, 0.32, 0.5),
        offsetX: range(rng, -0.04, 0.04),
        tilt: range(rng, -0.12, 0.12),
      };
    case "squat":
      return {
        width: range(rng, 0.3, 0.42),
        height: range(rng, 0.24, 0.34),
        superN: range(rng, 1.9, 2.8),
        harmonics: harmonics(rng, 0.06),
        neck: range(rng, 0.0, 0.03),
        overlap: range(rng, 0.28, 0.5),
        offsetX: range(rng, -0.03, 0.03),
        tilt: range(rng, -0.08, 0.08),
      };
    case "bean":
      return {
        width: range(rng, 0.28, 0.4),
        height: range(rng, 0.26, 0.36),
        superN: range(rng, 1.7, 2.4),
        harmonics: harmonics(rng, 0.08),
        neck: range(rng, 0.0, 0.04),
        overlap: range(rng, 0.22, 0.4),
        offsetX: range(rng, -0.06, 0.06),
        tilt: body.lean * 0.6 + range(rng, -0.08, 0.08),
      };
    case "lanky":
      return {
        width: range(rng, 0.26, 0.38),
        height: range(rng, 0.26, 0.36),
        superN: range(rng, 1.7, 2.4),
        harmonics: harmonics(rng, 0.06),
        neck: range(rng, 0.06, 0.14),
        overlap: range(rng, 0.18, 0.32),
        offsetX: range(rng, -0.05, 0.05),
        tilt: range(rng, -0.14, 0.14),
      };
    case "block":
      return {
        width: range(rng, 0.28, 0.4),
        height: range(rng, 0.24, 0.34),
        superN: range(rng, 2.8, 4.6),
        harmonics: harmonics(rng, 0.04),
        neck: range(rng, 0.0, 0.04),
        overlap: range(rng, 0.16, 0.3),
        offsetX: range(rng, -0.03, 0.03),
        tilt: range(rng, -0.06, 0.06),
      };
    default:
      return assertNever(body.type);
  }
}

/** Isolated eye generator — layout + style only. Drawing lives in draw/eyes.ts */
export function generateEyes(rng: Rng, head: Head): Eyes {
  const count = weighted(rng, [
    [2, 0.72],
    [1, 0.16],
    [3, 0.12],
  ] as const);
  const style = weighted<EyeStyle>(rng, [
    ["pupil", 0.5],
    ["sleepy", 0.14],
    ["dot", 0.1],
    ["goat", 0.08],
    ["ring", 0.06],
    ["button", 0.05],
    ["spiral", 0.04],
    ["cross", 0.03],
  ]);

  // Head-relative. Same organ for every style: socket + sclera + pupil variant.
  const baseRx =
    count === 1 ? range(rng, 0.18, 0.28) : count === 3 ? range(rng, 0.09, 0.13) : range(rng, 0.14, 0.2);
  const aspect = style === "sleepy" ? range(rng, 0.5, 0.7) : range(rng, 0.82, 1.0);
  const closeSet = range(rng, 0.88, 1.08);
  const eyeLine = range(rng, -0.08, 0.02) + head.tilt * 0.04;

  const list: Eye[] = [];
  if (count === 1) {
    list.push(makeEye(rng, 0, eyeLine, baseRx, aspect, style));
  } else if (count === 2) {
    const span = range(rng, 0.22, 0.3) * closeSet;
    list.push(makeEye(rng, -span, eyeLine, baseRx, aspect, style));
    list.push(makeEye(rng, span, eyeLine, baseRx * range(rng, 0.98, 1.02), aspect, style));
  } else {
    const span = range(rng, 0.2, 0.26) * closeSet;
    list.push(makeEye(rng, -span, eyeLine + 0.03, baseRx, aspect, style));
    list.push(makeEye(rng, span, eyeLine + 0.03, baseRx, aspect, style));
    list.push(makeEye(rng, 0, eyeLine - 0.2, baseRx * 0.92, aspect, style));
  }

  return {
    style,
    count,
    list,
    browSpread: range(rng, 0.7, 1.15),
    browAngle: range(rng, -0.45, 0.55),
    browArc: range(rng, 0.0, 0.35),
    closeSet,
  };
}

function makeEye(
  rng: Rng,
  x: number,
  y: number,
  rx: number,
  aspect: number,
  style: EyeStyle,
): Eye {
  const sleepy = style === "sleepy";
  return {
    x,
    y,
    rx,
    ry: rx * aspect * (sleepy ? 0.72 : 1),
    lidWeight: sleepy ? range(rng, 0.35, 0.7) : range(rng, 0.08, 0.32),
    lashes: chance(rng, 0.28) ? irange(rng, 2, 4) : 0,
    bags: chance(rng, 0.4),
    highlight: range(rng, 0.18, 0.38),
  };
}

function generateMouth(rng: Rng, eyes: Eyes): Mouth {
  const style = weighted<MouthStyle>(rng, [
    ["smile", 0.22],
    ["line", 0.18],
    ["cat", 0.12],
    ["o", 0.1],
    ["frown", 0.1],
    ["w", 0.08],
    ["squiggle", 0.08],
    ["fangs", 0.07],
    ["none", 0.05],
  ]);
  const lowest = Math.max(...eyes.list.map((e) => e.y + e.ry));
  return {
    style,
    y: lowest + range(rng, 0.12, 0.22),
    width: range(rng, 0.2, 0.38),
    open: style === "o" || style === "fangs" ? range(rng, 0.35, 0.8) : range(rng, 0.05, 0.25),
  };
}

function generateNose(rng: Rng, eyes: Eyes, mouth: Mouth): Nose {
  const style = weighted<Nose["style"]>(rng, [
    ["none", 0.42],
    ["tick", 0.28],
    ["dot", 0.18],
    ["l", 0.12],
  ]);
  const eyeY = eyes.list.reduce((s, e) => s + e.y, 0) / Math.max(1, eyes.list.length);
  return { style, y: eyeY * 0.35 + mouth.y * 0.65 };
}

export function generateFace(rng: Rng, head: Head): Face {
  const eyes = generateEyes(rng, head);
  const mouth = generateMouth(rng, eyes);
  const nose = generateNose(rng, eyes, mouth);
  const lowestEye = Math.max(...eyes.list.map((e) => e.y + e.ry));
  return {
    eyes,
    mouth,
    nose,
    blush: chance(rng, 0.55) ? range(rng, 0.12, 0.4) : 0,
    featureY: (lowestEye + mouth.y) * 0.5,
  };
}

function generateExtras(rng: Rng, body: Body): Extras {
  const earStyle = weighted<EarStyle>(rng, [
    ["none", 0.28],
    ["round", 0.22],
    ["point", 0.2],
    ["droop", 0.18],
    ["nub", 0.12],
  ]);
  const hornStyle = weighted<HornStyle>(rng, [
    ["none", 0.62],
    ["short", 0.14],
    ["curve", 0.12],
    ["unicorn", 0.07],
    ["antler", 0.05],
  ]);
  const hairStyle = weighted<HairStyle>(rng, [
    ["none", 0.3],
    ["tuft", 0.22],
    ["wisps", 0.16],
    ["spikes", 0.14],
    ["scribble", 0.1],
    ["mohawk", 0.08],
  ]);
  const tailStyle = weighted<TailStyle>(rng, [
    ["none", 0.55],
    ["stub", 0.18],
    ["curve", 0.18],
    ["tufted", 0.09],
  ]);
  const arms = body.type === "pear" || body.type === "lanky" || body.type === "block"
    ? chance(rng, 0.85)
    : chance(rng, 0.28);
  const antennaeCount = chance(rng, 0.16) ? irange(rng, 1, 2) : 0;

  return {
    ears: {
      style: earStyle,
      size: range(rng, 0.08, 0.18),
      droop: range(rng, 0.2, 0.9),
      asymmetric: range(rng, 0.0, 0.25),
    },
    horns: {
      style: hornStyle,
      count: hornStyle === "unicorn" ? 1 : hornStyle === "none" ? 0 : irange(rng, 2, 3) === 3 && chance(rng, 0.25) ? 3 : 2,
      length: range(rng, 0.08, 0.22),
      curve: range(rng, 0.2, 0.85),
    },
    hair: {
      style: hairStyle,
      count: irange(rng, 4, 11),
      length: range(rng, 0.06, 0.18),
    },
    tail: { style: tailStyle, length: range(rng, 0.1, 0.28) },
    arms,
    antennae: {
      count: antennaeCount,
      length: range(rng, 0.12, 0.28),
      bulbs: chance(rng, 0.7),
    },
  };
}

function generateAccessories(rng: Rng, eyes: Eyes): Accessory[] {
  const out: Accessory[] = [];
  if (chance(rng, 0.16)) {
    const hat = pick<HatKind>(rng, ["beanie", "top", "cone", "flower"]);
    out.push({ kind: "hat", hat });
  }
  if (chance(rng, 0.12) && eyes.style !== "cross") {
    out.push({ kind: "glasses" });
  }
  if (chance(rng, 0.08) && eyes.count >= 2) {
    out.push({ kind: "patch", eyeIndex: chance(rng, 0.5) ? 0 : 1 });
  }
  if (chance(rng, 0.1)) out.push({ kind: "scarf" });
  if (chance(rng, 0.07)) out.push({ kind: "bow" });
  if (out.length === 0) out.push({ kind: "none" });
  return out;
}

function generatePersonality(rng: Rng, body: Body): Personality {
  switch (body.type) {
    case "blob":
      return {
        breathSpeed: range(rng, 1.3, 2.2),
        breathAmp: range(rng, 0.035, 0.06),
        breathPhase: range(rng, 0, Math.PI * 2),
        blinkInterval: range(rng, 2.4, 5.2),
        blinkDuration: range(rng, 0.11, 0.18),
        blinkPhase: range(rng, 0, 8),
        doubleBlink: chance(rng, 0.35),
        glanceInterval: range(rng, 1.6, 3.2),
        glancePhase: range(rng, 0, 11),
        glanceHold: range(rng, 0.72, 0.92),
        swaySpeed: range(rng, 0.6, 1.1),
        swayPhase: range(rng, 0, Math.PI * 2),
        boilSpeed: range(rng, 5.5, 8.5),
        boilPhase: range(rng, 0, 6),
      };
    case "pear":
      return {
        breathSpeed: range(rng, 1.1, 1.8),
        breathAmp: range(rng, 0.02, 0.04),
        breathPhase: range(rng, 0, Math.PI * 2),
        blinkInterval: range(rng, 2.8, 6.0),
        blinkDuration: range(rng, 0.1, 0.16),
        blinkPhase: range(rng, 0, 8),
        doubleBlink: chance(rng, 0.4),
        glanceInterval: range(rng, 1.8, 3.6),
        glancePhase: range(rng, 0, 11),
        glanceHold: range(rng, 0.75, 0.94),
        swaySpeed: range(rng, 0.4, 0.9),
        swayPhase: range(rng, 0, Math.PI * 2),
        boilSpeed: range(rng, 5.0, 8.0),
        boilPhase: range(rng, 0, 6),
      };
    case "squat":
      return {
        breathSpeed: range(rng, 0.9, 1.5),
        breathAmp: range(rng, 0.04, 0.07),
        breathPhase: range(rng, 0, Math.PI * 2),
        blinkInterval: range(rng, 3.0, 6.5),
        blinkDuration: range(rng, 0.12, 0.2),
        blinkPhase: range(rng, 0, 8),
        doubleBlink: chance(rng, 0.25),
        glanceInterval: range(rng, 2.0, 4.0),
        glancePhase: range(rng, 0, 11),
        glanceHold: range(rng, 0.8, 0.95),
        swaySpeed: range(rng, 0.3, 0.7),
        swayPhase: range(rng, 0, Math.PI * 2),
        boilSpeed: range(rng, 4.8, 7.5),
        boilPhase: range(rng, 0, 6),
      };
    case "bean":
      return {
        breathSpeed: range(rng, 1.2, 2.0),
        breathAmp: range(rng, 0.025, 0.045),
        breathPhase: range(rng, 0, Math.PI * 2),
        blinkInterval: range(rng, 2.2, 4.8),
        blinkDuration: range(rng, 0.1, 0.17),
        blinkPhase: range(rng, 0, 8),
        doubleBlink: chance(rng, 0.3),
        glanceInterval: range(rng, 1.4, 2.8),
        glancePhase: range(rng, 0, 11),
        glanceHold: range(rng, 0.65, 0.88),
        swaySpeed: range(rng, 0.8, 1.4),
        swayPhase: range(rng, 0, Math.PI * 2),
        boilSpeed: range(rng, 6.0, 9.0),
        boilPhase: range(rng, 0, 6),
      };
    case "lanky":
      return {
        breathSpeed: range(rng, 1.0, 1.7),
        breathAmp: range(rng, 0.015, 0.03),
        breathPhase: range(rng, 0, Math.PI * 2),
        blinkInterval: range(rng, 2.6, 5.5),
        blinkDuration: range(rng, 0.1, 0.16),
        blinkPhase: range(rng, 0, 8),
        doubleBlink: chance(rng, 0.45),
        glanceInterval: range(rng, 1.7, 3.4),
        glancePhase: range(rng, 0, 11),
        glanceHold: range(rng, 0.7, 0.9),
        swaySpeed: range(rng, 0.9, 1.6),
        swayPhase: range(rng, 0, Math.PI * 2),
        boilSpeed: range(rng, 5.2, 8.2),
        boilPhase: range(rng, 0, 6),
      };
    case "block":
      return {
        breathSpeed: range(rng, 0.8, 1.3),
        breathAmp: range(rng, 0.012, 0.025),
        breathPhase: range(rng, 0, Math.PI * 2),
        blinkInterval: range(rng, 3.2, 6.8),
        blinkDuration: range(rng, 0.13, 0.22),
        blinkPhase: range(rng, 0, 8),
        doubleBlink: chance(rng, 0.2),
        glanceInterval: range(rng, 2.2, 4.4),
        glancePhase: range(rng, 0, 11),
        glanceHold: range(rng, 0.82, 0.96),
        swaySpeed: range(rng, 0.2, 0.5),
        swayPhase: range(rng, 0, Math.PI * 2),
        boilSpeed: range(rng, 4.5, 7.0),
        boilPhase: range(rng, 0, 6),
      };
    default:
      return assertNever(body.type);
  }
}

const NAME_A = [
  "Nib",
  "Blot",
  "Smudge",
  "Puck",
  "Nub",
  "Scrib",
  "Wobble",
  "Grot",
  "Puddle",
  "Moth",
  "Ink",
  "Dreg",
  "Puff",
  "Nook",
  "Quill",
  "Soot",
];
const NAME_B = [
  "kin",
  "ling",
  "bert",
  "wick",
  "bean",
  "nook",
  "wisp",
  "toad",
  "mallow",
  "puff",
  "hatch",
  "drool",
  "crumb",
  "whisk",
];

function generateName(rng: Rng): string {
  return `${pick(rng, NAME_A)}${pick(rng, NAME_B)}`;
}

export function generateCreature(seed: number): Creature {
  const rng = mulberry32(seed >>> 0);
  const palette = generatePalette(rng);
  const ink = generateInk(rng);
  const body = generateBody(rng);
  const head = generateHead(rng, body);
  const face = generateFace(rng, head);
  const extras = generateExtras(rng, body);
  const accessories = generateAccessories(rng, face.eyes);
  reconcileCrown(extras, accessories);
  const personality = generatePersonality(rng, body);
  const name = generateName(rng);
  return { seed: seed >>> 0, name, palette, ink, body, head, face, extras, accessories, personality };
}

function reconcileCrown(extras: Extras, accessories: Accessory[]) {
  const hat = accessories.find((a): a is Extract<Accessory, { kind: "hat" }> => a.kind === "hat");
  if (hat) {
    extras.hair.style = "none";
    extras.antennae.count = 0;
    if (hat.hat === "top" || hat.hat === "cone" || hat.hat === "beanie") {
      extras.horns.style = "none";
      extras.horns.count = 0;
    }
  }
  const busyHair =
    extras.hair.style === "spikes" || extras.hair.style === "mohawk" || extras.hair.style === "scribble";
  if (busyHair && extras.horns.style === "short") {
    extras.horns.style = "none";
    extras.horns.count = 0;
  }
}

export function describeCreature(c: Creature): { label: string; value: string }[] {
  const hats = c.accessories
    .filter((a) => a.kind !== "none")
    .map((a) => (a.kind === "hat" ? a.hat : a.kind));
  return [
    { label: "body", value: c.body.type },
    { label: "eyes", value: `${c.face.eyes.count}× ${c.face.eyes.style}` },
    { label: "mouth", value: c.face.mouth.style },
    { label: "hair", value: c.extras.hair.style },
    { label: "horns", value: c.extras.horns.style },
    { label: "ears", value: c.extras.ears.style },
    { label: "antennae", value: c.extras.antennae.count ? String(c.extras.antennae.count) : "none" },
    { label: "kit", value: hats.length ? hats.join(", ") : "bare" },
  ];
}
