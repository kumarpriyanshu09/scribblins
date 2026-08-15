export type BodyType = "blob" | "pear" | "squat" | "bean" | "lanky" | "block";

export type EyeStyle =
  | "pupil"
  | "sleepy"
  | "dot"
  | "goat"
  | "ring"
  | "button"
  | "spiral"
  | "cross";

export type MouthStyle =
  | "none"
  | "line"
  | "smile"
  | "frown"
  | "o"
  | "cat"
  | "fangs"
  | "w"
  | "squiggle";

export type EarStyle = "none" | "round" | "point" | "droop" | "nub";
export type HornStyle = "none" | "short" | "curve" | "antler" | "unicorn";
export type HairStyle = "none" | "tuft" | "spikes" | "scribble" | "mohawk" | "wisps";
export type TailStyle = "none" | "stub" | "curve" | "tufted";

export type HatKind = "beanie" | "top" | "cone" | "flower";

export type Accessory =
  | { kind: "none" }
  | { kind: "hat"; hat: HatKind }
  | { kind: "glasses" }
  | { kind: "patch"; eyeIndex: number }
  | { kind: "scarf" }
  | { kind: "bow" };

export type Harmonic = { freq: number; amp: number; phase: number };

export type Palette = {
  fill: string;
  fillShadow: string;
  blush: string;
  ink: string;
  sclera: string;
  accent: string;
  iris: string;
};

export type InkStyle = {
  roughness: number;
  thickness: number;
  thicknessVar: number;
  passes: number;
  hatch: boolean;
  watercolor: boolean;
  gaps: number;
};

export type Body = {
  type: BodyType;
  width: number;
  height: number;
  superN: number;
  harmonics: Harmonic[];
  lean: number;
  belly: number;
};

export type Head = {
  width: number;
  height: number;
  superN: number;
  harmonics: Harmonic[];
  neck: number;
  overlap: number;
  offsetX: number;
  tilt: number;
};

export type Eye = {
  x: number;
  y: number;
  rx: number;
  ry: number;
  lidWeight: number;
  lashes: number;
  bags: boolean;
  highlight: number;
};

export type Eyes = {
  style: EyeStyle;
  count: number;
  list: Eye[];
  browSpread: number;
  browAngle: number;
  browArc: number;
  closeSet: number;
};

export type Mouth = {
  style: MouthStyle;
  y: number;
  width: number;
  open: number;
};

export type Nose = {
  style: "none" | "tick" | "dot" | "l";
  y: number;
};

export type Face = {
  eyes: Eyes;
  mouth: Mouth;
  nose: Nose;
  blush: number;
  featureY: number;
};

export type Extras = {
  ears: { style: EarStyle; size: number; droop: number; asymmetric: number };
  horns: { style: HornStyle; count: number; length: number; curve: number };
  hair: { style: HairStyle; count: number; length: number };
  tail: { style: TailStyle; length: number };
  arms: boolean;
  antennae: { count: number; length: number; bulbs: boolean };
};

export type Personality = {
  breathSpeed: number;
  breathAmp: number;
  breathPhase: number;
  blinkInterval: number;
  blinkDuration: number;
  blinkPhase: number;
  doubleBlink: boolean;
  glanceInterval: number;
  glancePhase: number;
  glanceHold: number;
  swaySpeed: number;
  swayPhase: number;
  boilSpeed: number;
  boilPhase: number;
};

export type Creature = {
  seed: number;
  name: string;
  palette: Palette;
  ink: InkStyle;
  body: Body;
  head: Head;
  face: Face;
  extras: Extras;
  accessories: Accessory[];
  personality: Personality;
};

export type Point = { x: number; y: number };

export type AnimState = {
  time: number;
  breath: number;
  blinkAmount: number;
  glanceX: number;
  glanceY: number;
  sway: number;
  boilFrame: number;
  weight: number;
  headBob: number;
};

export type Anchors = {
  bodyCenter: Point;
  headCenter: Point;
  crown: Point;
  chin: Point;
  hips: [Point, Point];
  shoulders: [Point, Point];
  feet: [Point, Point];
  bodyRadiusX: number;
  bodyRadiusY: number;
  headRadiusX: number;
  headRadiusY: number;
  ground: number;
};

export type DrawOptions = {
  crop?: "full" | "face" | "eyes";
  showLabel?: boolean;
  /** Floor blob under the ink drawing. Off for 3D figures that already sit on a shelf. */
  showShadow?: boolean;
};
