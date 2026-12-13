const P = {
  k: "#06100d",
  d: "#0c1b17",
  n: "#24372f",
  m: "#647b70",
  M: "#aebfb2",
  l: "#162c25",
  t: "#19483c",
  T: "#378e76",
  e: "#69d7b8",
  E: "#c4ffe8",
  g: "#7d5125",
  G: "#d8a94d",
  Y: "#ffe29a",
  b: "#cfc7a9",
  B: "#f2e9ca",
  s: "#c69b72",
  S: "#896046",
  r: "#8f332f",
  R: "#d95248",
  p: "#57426c",
  P: "#927bb3",
  w: "#ede2c5",
  o: "#b96d35",
  x: "#332719",
  h: "#1e1710",
};

const cache = new Map();
const tintCache = new Map();

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function r(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function box(ctx, x, y, w, h, fill, outline = P.k) {
  r(ctx, x, y, w, h, outline);
  r(ctx, x + 1, y + 1, w - 2, h - 2, fill);
}

function pixels(ctx, color, list) {
  ctx.fillStyle = color;
  for (const [x, y] of list) ctx.fillRect(x, y, 1, 1);
}

function cachedSprite(key, width, height, draw) {
  if (cache.has(key)) return cache.get(key);
  const { canvas, ctx } = makeCanvas(width, height);
  draw(ctx);
  cache.set(key, canvas);
  return canvas;
}

function shadowSpriteCanvas(type, frame, branch) {
  return cachedSprite(`unit:${type}:${frame}:${branch || "base"}`, 20, 24, (ctx) => {
    if (type === "blade") drawBlade(ctx, frame, branch);
    else if (type === "bow") drawBow(ctx, frame, branch);
    else if (type === "flask") drawFlask(ctx, frame, branch);
    else if (type === "shield") drawShield(ctx, frame, branch);
    else if (type === "dagger") drawDagger(ctx, frame, branch);
    else drawPrism(ctx, frame, branch);
  });
}

function drawBlade(ctx, frame, branch) {
  const step = frame % 2;
  const plume = branch === "blade_cleave" ? P.R : branch === "blade_duel" ? P.Y : P.r;
  const trim = branch === "blade_cleave" ? P.R : branch === "blade_duel" ? P.Y : P.G;

  // Sword behind the body.
  r(ctx, 15, 1, 2, 12, P.k);
  r(ctx, 16, 2, 1, 9, P.M);
  r(ctx, 15, 3, 1, 7, P.m);
  r(ctx, 15, 13, 2, 1, P.k);
  r(ctx, 13, 11, 6, 2, P.k);
  r(ctx, 14, 11, 4, 1, trim);
  r(ctx, 15, 13, 1, 4, P.g);
  r(ctx, 16, 13, 1, 3, P.G);
  r(ctx, 14, 17, 3, 1, P.k);
  r(ctx, 15, 17, 1, 1, P.Y);

  // Cape.
  r(ctx, 3, 9, 7, 8, P.k);
  r(ctx, 4, 10, 5, 6, P.t);
  r(ctx, 3, 14, 4, 4, P.k);
  r(ctx, 4, 14, 3, 3, P.T);
  r(ctx, 2, 15, 2, 3, P.k);
  r(ctx, 2, 15, 1, 2, P.t);

  // Legs and boots.
  const lx = step ? 4 : 5;
  const rx = step ? 12 : 11;
  r(ctx, lx, 16, 4, 6, P.k);
  r(ctx, lx + 1, 17, 2, 4, P.n);
  r(ctx, rx, 16, 4, 6, P.k);
  r(ctx, rx + 1, 17, 2, 4, P.m);
  r(ctx, lx - 1, 21, 5, 2, P.k);
  r(ctx, lx, 21, 3, 1, P.m);
  r(ctx, rx, 21, 6, 2, P.k);
  r(ctx, rx + 1, 21, 4, 1, P.M);

  // Torso.
  r(ctx, 5, 9, 10, 8, P.k);
  r(ctx, 6, 10, 8, 6, P.m);
  r(ctx, 7, 10, 5, 2, P.M);
  r(ctx, 6, 12, 8, 1, P.n);
  r(ctx, 7, 13, 6, 3, P.b);
  r(ctx, 7, 14, 6, 1, P.g);
  r(ctx, 9, 14, 2, 1, trim);
  r(ctx, 6, 15, 8, 2, P.n);

  // Arms and shoulders.
  r(ctx, 3, 10, 3, 5, P.k);
  r(ctx, 4, 11, 2, 3, P.m);
  r(ctx, 12, 10, 3, 6, P.k);
  r(ctx, 13, 11, 2, 4, P.M);
  r(ctx, 14, 14, 2, 2, P.s);
  r(ctx, 12, 9, 5, 3, P.k);
  r(ctx, 13, 9, 3, 2, P.M);
  r(ctx, 3, 9, 4, 2, P.k);
  r(ctx, 4, 9, 2, 1, P.m);

  // Head and helmet.
  r(ctx, 8, 1, 3, 2, P.k);
  r(ctx, 9, 0, 2, 2, plume);
  r(ctx, 6, 2, 8, 8, P.k);
  r(ctx, 7, 3, 6, 6, P.m);
  r(ctx, 8, 3, 4, 2, P.M);
  r(ctx, 7, 5, 6, 2, P.n);
  r(ctx, 8, 5, 4, 1, P.k);
  r(ctx, 10, 5, 1, 1, P.e);
  r(ctx, 7, 7, 6, 2, P.m);
  r(ctx, 9, 8, 3, 1, P.s);
  r(ctx, 5, 3, 2, 5, P.k);
  r(ctx, 13, 3, 2, 5, P.k);
  r(ctx, 6, 4, 1, 3, P.M);
  r(ctx, 13, 4, 1, 3, P.M);
  r(ctx, 6, 7, 1, 2, trim);
  r(ctx, 13, 7, 1, 2, trim);
}

function drawBow(ctx, frame, branch) {
  const step = frame % 2;
  const accent = branch === "bow_pierce" ? P.G : branch === "bow_storm" ? P.E : P.e;

  // Quiver behind.
  r(ctx, 2, 8, 4, 9, P.k);
  r(ctx, 3, 9, 2, 7, P.x);
  r(ctx, 2, 8, 1, 3, P.G);
  r(ctx, 4, 6, 1, 4, P.b);
  r(ctx, 2, 5, 1, 4, P.b);
  r(ctx, 1, 4, 1, 2, P.R);
  r(ctx, 3, 3, 1, 2, P.R);

  // Cloak and legs.
  r(ctx, 5, 10, 8, 9, P.k);
  r(ctx, 6, 11, 6, 7, P.t);
  r(ctx, 7, 11, 4, 3, P.T);
  r(ctx, 5, 17, 4, 6, P.k);
  r(ctx, 6, 18, 2, 4, P.n);
  r(ctx, 9, 17, 4, 6, P.k);
  r(ctx, 10, 18, 2, 4, P.n);
  const footY = step ? 21 : 22;
  r(ctx, 4, footY, 4, 2, P.k);
  r(ctx, 10, footY, 4, 2, P.k);

  // Hood.
  r(ctx, 5, 2, 9, 9, P.k);
  r(ctx, 6, 3, 7, 6, P.l);
  r(ctx, 7, 4, 5, 4, P.k);
  r(ctx, 8, 5, 4, 3, P.s);
  r(ctx, 9, 5, 2, 1, P.S);
  r(ctx, 10, 6, 1, 1, P.E);
  r(ctx, 6, 3, 5, 1, P.t);
  r(ctx, 5, 8, 5, 2, P.t);

  // Torso, belt and glove.
  r(ctx, 6, 10, 7, 6, P.k);
  r(ctx, 7, 10, 5, 4, P.T);
  r(ctx, 7, 14, 5, 2, P.G);
  r(ctx, 8, 14, 2, 2, P.G);
  r(ctx, 11, 10, 3, 4, P.k);
  r(ctx, 12, 11, 2, 2, P.s);

  // Bow.
  r(ctx, 16, 5, 2, 2, P.k);
  r(ctx, 17, 7, 2, 8, P.k);
  r(ctx, 16, 15, 2, 2, P.k);
  r(ctx, 17, 6, 1, 2, P.G);
  r(ctx, 18, 8, 1, 6, P.g);
  r(ctx, 17, 14, 1, 2, P.G);
  r(ctx, 15, 7, 1, 1, P.k);
  r(ctx, 15, 8, 1, 6, P.b);
  r(ctx, 14, 14, 1, 1, P.k);
  r(ctx, 16, 12, 3, 1, P.k);
  r(ctx, 17, 12, 2, 1, P.b);
  r(ctx, 19, 12, 1, 1, accent);
  if (branch === "bow_storm") {
    r(ctx, 12, 8, 1, 1, P.E);
    r(ctx, 14, 5, 1, 1, P.E);
  }
}

function drawFlask(ctx, frame, branch) {
  const accent = branch === "flask_burn" ? P.o : branch === "flask_plague" ? P.P : P.e;
  const bob = frame % 2;

  // Robe and feet.
  r(ctx, 4, 10, 10, 10, P.k);
  r(ctx, 5, 11, 8, 7, P.p);
  r(ctx, 6, 11, 6, 3, P.P);
  r(ctx, 5, 16, 8, 5, P.k);
  r(ctx, 5, 17, 8, 3, P.p);
  r(ctx, 5, 20, 3, 2, P.k);
  r(ctx, 10, 20, 4, 2, P.k);
  r(ctx, 6, 21, 1, 1, P.g);
  r(ctx, 11, 21, 2, 1, P.g);

  // Hood and mask.
  r(ctx, 5, 2, 10, 9, P.k);
  r(ctx, 6, 3, 8, 7, P.p);
  r(ctx, 7, 4, 6, 4, P.d);
  r(ctx, 8, 4, 4, 3, P.s);
  r(ctx, 8, 5, 2, 1, accent);
  r(ctx, 11, 5, 1, 1, P.k);
  r(ctx, 5, 8, 9, 2, P.k);
  r(ctx, 6, 8, 7, 1, P.g);
  r(ctx, 5, 9, 2, 2, P.G);
  r(ctx, 13, 9, 2, 2, P.G);

  // Chest and belt vials.
  r(ctx, 6, 10, 7, 5, P.k);
  r(ctx, 7, 10, 5, 4, P.d);
  r(ctx, 8, 10, 3, 2, P.T);
  r(ctx, 7, 14, 5, 2, P.x);
  r(ctx, 8, 14, 1, 2, accent);
  r(ctx, 10, 14, 1, 2, P.G);

  // Arm holding flask.
  r(ctx, 12, 11, 3, 4, P.k);
  r(ctx, 13, 12, 2, 2, P.s);
  r(ctx, 14, 13, 3, 1, P.s);

  // Flask.
  const fy = bob ? 12 : 13;
  r(ctx, 15, fy, 2, 1, P.x);
  r(ctx, 14, fy + 1, 5, 5, P.k);
  r(ctx, 15, fy + 2, 3, 3, accent);
  r(ctx, 16, fy + 2, 1, 1, P.E);
  r(ctx, 14, fy + 6, 5, 1, accent);
  r(ctx, 17, fy - 1, 1, 1, accent);
  r(ctx, 19, fy + 3, 1, 1, accent);

  // Spare vials at belt.
  r(ctx, 4, 14, 2, 3, P.k);
  r(ctx, 4, 15, 1, 2, P.T);
  r(ctx, 3, 13, 1, 1, P.G);
}

function drawShield(ctx, frame, branch) {
  const step = frame % 2;
  const rim = branch === "shield_bastion" ? P.M : branch === "shield_crusher" ? P.R : P.G;

  // Legs, heavy stance.
  r(ctx, 4, 16, 5, 7, P.k);
  r(ctx, 5, 17, 3, 4, P.n);
  r(ctx, 10, 16, 5, 7, P.k);
  r(ctx, 11, 17, 3, 4, P.m);
  r(ctx, 2, 21, 7, 2, P.k);
  r(ctx, 3, 21, 5, 1, P.m);
  r(ctx, 10, 21, 8, 2, P.k);
  r(ctx, 11, 21, 6, 1, P.M);

  // Cape.
  r(ctx, 2, 9, 6, 9, P.k);
  r(ctx, 3, 10, 4, 7, P.r);
  r(ctx, 3, 14, 3, 3, P.r);

  // Torso.
  r(ctx, 3, 8, 11, 10, P.k);
  r(ctx, 4, 9, 9, 8, P.m);
  r(ctx, 5, 9, 6, 2, P.M);
  r(ctx, 5, 12, 7, 4, P.n);
  r(ctx, 6, 12, 2, 2, P.m);
  r(ctx, 9, 12, 2, 2, P.m);
  r(ctx, 5, 15, 8, 2, P.b);
  r(ctx, 7, 15, 4, 1, rim);

  // Helmet.
  r(ctx, 5, 1, 9, 8, P.k);
  r(ctx, 6, 2, 7, 6, P.m);
  r(ctx, 7, 2, 5, 2, P.M);
  r(ctx, 6, 4, 7, 2, P.n);
  r(ctx, 8, 4, 3, 1, P.k);
  r(ctx, 9, 4, 1, 1, P.e);
  r(ctx, 8, 6, 4, 2, P.s);
  r(ctx, 3, 3, 3, 2, P.k);
  r(ctx, 3, 2, 2, 2, rim);
  r(ctx, 14, 3, 3, 2, P.k);
  r(ctx, 14, 2, 2, 2, rim);

  // Big shield on the right.
  const sy = step ? 8 : 7;
  r(ctx, 12, sy, 7, 13, P.k);
  r(ctx, 13, sy + 1, 5, 10, P.n);
  r(ctx, 13, sy + 1, 5, 2, rim);
  r(ctx, 13, sy + 10, 5, 1, rim);
  r(ctx, 14, sy + 3, 3, 7, P.m);
  r(ctx, 15, sy + 4, 1, 5, P.M);
  r(ctx, 14, sy + 5, 3, 2, P.t);
  r(ctx, 15, sy + 5, 1, 2, P.e);
  r(ctx, 14, sy + 12, 3, 1, P.m);
  r(ctx, 15, sy + 12, 1, 2, rim);

  // Shield arm.
  r(ctx, 11, 11, 3, 4, P.k);
  r(ctx, 12, 12, 1, 2, rim);

  // Branch marks.
  if (branch === "shield_bastion") {
    r(ctx, 6, 3, 1, 1, P.E);
    r(ctx, 13, 3, 1, 1, P.E);
  }
  if (branch === "shield_crusher") {
    r(ctx, 2, 4, 1, 3, P.R);
    r(ctx, 1, 5, 1, 1, P.R);
  }
}

function drawDagger(ctx, frame, branch) {
  const step = frame % 2;
  const accent = branch === "dagger_assassin" ? P.R : branch === "dagger_blood" ? P.R : P.P;

  // Back leg.
  r(ctx, 4, 16, 4, 6, P.k);
  r(ctx, 5, 17, 2, 4, P.p);
  r(ctx, 2, 21, 6, 2, P.k);
  r(ctx, 3, 21, 4, 1, P.n);
  // Front leg.
  const fx = step ? 11 : 10;
  r(ctx, fx, 16, 4, 6, P.k);
  r(ctx, fx + 1, 17, 2, 4, P.n);
  r(ctx, fx, 21, 5, 2, P.k);
  r(ctx, fx + 1, 21, 3, 1, P.M);

  // Coattails.
  r(ctx, 3, 10, 7, 7, P.k);
  r(ctx, 4, 11, 5, 5, P.p);
  r(ctx, 3, 14, 4, 3, P.k);
  r(ctx, 4, 14, 2, 2, P.P);

  // Torso.
  r(ctx, 7, 9, 7, 8, P.k);
  r(ctx, 8, 10, 5, 6, P.l);
  r(ctx, 9, 10, 3, 3, P.n);
  r(ctx, 8, 13, 5, 2, P.p);
  r(ctx, 9, 13, 2, 1, accent);
  r(ctx, 8, 15, 5, 1, P.x);

  // Hood and face.
  r(ctx, 7, 2, 9, 8, P.k);
  r(ctx, 8, 3, 7, 6, P.p);
  r(ctx, 9, 3, 5, 3, P.P);
  r(ctx, 9, 5, 5, 2, P.k);
  r(ctx, 11, 5, 1, 1, P.E);
  r(ctx, 9, 7, 4, 2, P.s);
  r(ctx, 7, 7, 2, 3, P.d);
  r(ctx, 14, 6, 2, 3, P.d);

  // Arms.
  r(ctx, 5, 10, 3, 4, P.k);
  r(ctx, 6, 11, 2, 2, P.s);
  r(ctx, 13, 10, 3, 4, P.k);
  r(ctx, 14, 11, 2, 2, P.s);

  // Left dagger.
  r(ctx, 2, 7, 1, 4, P.k);
  r(ctx, 2, 8, 1, 2, P.M);
  r(ctx, 1, 11, 4, 1, P.k);
  r(ctx, 2, 11, 2, 1, accent);
  r(ctx, 3, 12, 1, 3, P.x);
  // Right dagger.
  r(ctx, 17, 5, 1, 5, P.k);
  r(ctx, 17, 6, 1, 3, P.M);
  r(ctx, 15, 10, 5, 1, P.k);
  r(ctx, 16, 10, 3, 1, accent);
  r(ctx, 16, 11, 1, 3, P.x);

  if (branch === "dagger_assassin") {
    r(ctx, 11, 4, 2, 1, P.R);
    r(ctx, 18, 9, 1, 1, P.R);
  }
  if (branch === "dagger_blood") {
    r(ctx, 6, 13, 1, 2, P.R);
    r(ctx, 5, 15, 1, 1, P.R);
  }
}

function drawPrism(ctx, frame, branch) {
  const wave = frame % 2;
  const robeTrim = branch === "prism_chain" ? P.Y : P.P;

  // Spectral lower robe.
  r(ctx, 4, 10, 12, 10, P.k);
  r(ctx, 5, 11, 10, 7, P.p);
  r(ctx, 6, 12, 8, 4, P.P);
  r(ctx, 5, 17, 10, 3, P.k);
  r(ctx, 6, 17, 8, 2, P.t);
  r(ctx, 4, 19, 3, 2, P.k);
  r(ctx, 8, 19, 2, 2, P.k);
  r(ctx, 12, 19, 3, 2, P.k);
  r(ctx, 5, 18, 2, 1, robeTrim);
  r(ctx, 10, 18, 1, 1, robeTrim);
  r(ctx, 13, 18, 2, 1, robeTrim);
  if (wave) {
    r(ctx, 3, 20, 2, 1, P.P);
    r(ctx, 11, 21, 2, 1, P.P);
  } else {
    r(ctx, 6, 21, 2, 1, P.P);
    r(ctx, 14, 20, 2, 1, P.P);
  }

  // Chest and collar.
  r(ctx, 6, 9, 8, 7, P.k);
  r(ctx, 7, 10, 6, 5, P.d);
  r(ctx, 8, 10, 4, 3, P.t);
  r(ctx, 9, 10, 2, 2, P.e);
  r(ctx, 7, 13, 6, 2, P.g);
  r(ctx, 9, 13, 2, 1, P.Y);

  // Head and face.
  r(ctx, 7, 3, 7, 7, P.k);
  r(ctx, 8, 4, 5, 5, P.s);
  r(ctx, 8, 4, 5, 2, P.S);
  r(ctx, 9, 6, 1, 1, P.E);
  r(ctx, 11, 6, 1, 1, P.E);
  r(ctx, 9, 8, 3, 1, P.k);

  // Crown.
  r(ctx, 6, 1, 9, 2, P.k);
  r(ctx, 7, 0, 1, 2, P.G);
  r(ctx, 9, 0, 1, 2, P.G);
  r(ctx, 11, 0, 1, 2, P.G);
  r(ctx, 13, 0, 1, 2, P.G);
  r(ctx, 7, 1, 6, 1, P.Y);
  r(ctx, 9, 1, 1, 1, P.R);
  r(ctx, 5, 2, 2, 1, P.G);
  r(ctx, 14, 2, 2, 1, P.G);

  // Arms and staff.
  r(ctx, 4, 10, 3, 5, P.k);
  r(ctx, 5, 11, 2, 3, P.P);
  r(ctx, 13, 10, 3, 5, P.k);
  r(ctx, 14, 11, 2, 3, P.s);
  r(ctx, 17, 4, 2, 16, P.k);
  r(ctx, 17, 5, 1, 13, P.g);
  r(ctx, 18, 6, 1, 10, P.G);
  r(ctx, 15, 3, 6, 4, P.k);
  r(ctx, 16, 4, 4, 2, P.t);
  r(ctx, 17, 4, 2, 2, P.e);
  r(ctx, 16, 1, 1, 2, P.E);
  r(ctx, 19, 3, 1, 2, P.E);
}

function drawHusk(ctx, frame) {
  const s = frame % 2;
  r(ctx, 4 + s, 18, 4, 7, P.k);
  r(ctx, 5 + s, 19, 2, 5, P.n);
  r(ctx, 12 - s, 18, 4, 7, P.k);
  r(ctx, 13 - s, 19, 2, 5, P.n);
  r(ctx, 2 + s, 24, 6, 2, P.k);
  r(ctx, 12 - s, 24, 7, 2, P.k);

  r(ctx, 4, 9, 12, 11, P.k);
  r(ctx, 5, 10, 10, 8, P.l);
  r(ctx, 6, 11, 7, 4, P.T);
  r(ctx, 7, 14, 7, 4, P.t);
  r(ctx, 5, 17, 10, 2, P.d);
  r(ctx, 8, 12, 3, 5, P.n);
  r(ctx, 6, 15, 2, 1, P.e);

  // Head.
  r(ctx, 6, 3, 9, 8, P.k);
  r(ctx, 7, 4, 7, 6, P.l);
  r(ctx, 8, 5, 5, 3, P.T);
  r(ctx, 10, 5, 2, 1, P.E);
  r(ctx, 7, 7, 5, 2, P.k);
  r(ctx, 8, 7, 1, 1, P.e);
  r(ctx, 5, 2, 3, 3, P.k);
  r(ctx, 6, 2, 1, 2, P.n);
  r(ctx, 13, 2, 3, 3, P.k);
  r(ctx, 14, 2, 1, 2, P.n);

  // Arms.
  r(ctx, 1, 10, 4, 9, P.k);
  r(ctx, 2, 11, 2, 6, P.T);
  r(ctx, 1, 18, 3, 4, P.k);
  r(ctx, 16, 10, 4, 8, P.k);
  r(ctx, 17, 11, 2, 5, P.T);
  r(ctx, 17, 17, 3, 4, P.k);
  r(ctx, 17, 18, 2, 2, P.e);

  // Chains and scars.
  r(ctx, 5, 9, 1, 1, P.G);
  r(ctx, 7, 9, 1, 1, P.G);
  r(ctx, 12, 12, 1, 3, P.r);
  r(ctx, 8, 16, 1, 2, P.b);
}

function drawRunner(ctx, frame) {
  const s = frame % 2;
  r(ctx, 3 + s, 17, 3, 8, P.k);
  r(ctx, 4 + s, 18, 1, 5, P.d);
  r(ctx, 11 - s, 16, 3, 9, P.k);
  r(ctx, 12 - s, 17, 1, 6, P.p);
  r(ctx, 1 + s, 23, 6, 2, P.k);
  r(ctx, 11 - s, 23, 7, 3, P.k);

  r(ctx, 5, 8, 9, 12, P.k);
  r(ctx, 6, 9, 7, 8, P.p);
  r(ctx, 7, 10, 5, 5, P.d);
  r(ctx, 6, 14, 6, 3, P.n);
  r(ctx, 7, 16, 5, 2, P.k);
  r(ctx, 9, 12, 1, 4, P.R);

  // Long arms.
  r(ctx, 1, 9, 5, 6, P.k);
  r(ctx, 2, 10, 3, 4, P.p);
  r(ctx, 1, 14, 3, 5, P.k);
  r(ctx, 2, 15, 1, 3, P.d);
  r(ctx, 13, 8, 5, 6, P.k);
  r(ctx, 14, 9, 3, 4, P.p);
  r(ctx, 15, 13, 3, 6, P.k);
  r(ctx, 16, 14, 1, 4, P.d);

  // Head and antlers.
  r(ctx, 6, 2, 8, 7, P.k);
  r(ctx, 7, 3, 6, 5, P.d);
  r(ctx, 9, 4, 3, 2, P.k);
  r(ctx, 10, 4, 2, 1, P.R);
  r(ctx, 5, 1, 2, 3, P.k);
  r(ctx, 4, 0, 2, 2, P.k);
  r(ctx, 13, 1, 2, 3, P.k);
  r(ctx, 14, 0, 2, 2, P.k);
  r(ctx, 7, 5, 1, 1, P.R);
  r(ctx, 12, 5, 1, 1, P.R);
}

function drawBrute(ctx, frame) {
  const s = frame % 2;
  r(ctx, 4, 20, 6, 9, P.k);
  r(ctx, 5, 21, 4, 6, P.n);
  r(ctx, 13, 20, 6, 9, P.k);
  r(ctx, 14, 21, 4, 6, P.m);
  r(ctx, 2, 27, 9, 3, P.k);
  r(ctx, 13, 27, 10, 3, P.k);

  // Massive body.
  r(ctx, 2, 8, 19, 14, P.k);
  r(ctx, 3, 9, 17, 11, P.n);
  r(ctx, 4, 9, 13, 4, P.m);
  r(ctx, 5, 13, 13, 6, P.d);
  r(ctx, 8, 11, 7, 8, P.t);
  r(ctx, 6, 18, 11, 3, P.x);
  r(ctx, 7, 18, 3, 2, P.G);
  r(ctx, 3, 8, 5, 5, P.k);
  r(ctx, 4, 8, 3, 3, P.m);
  r(ctx, 16, 8, 5, 5, P.k);
  r(ctx, 17, 8, 3, 3, P.m);

  // Head.
  r(ctx, 7, 1, 10, 9, P.k);
  r(ctx, 8, 2, 8, 6, P.m);
  r(ctx, 9, 2, 5, 2, P.M);
  r(ctx, 8, 4, 8, 2, P.n);
  r(ctx, 10, 4, 1, 1, P.R);
  r(ctx, 13, 4, 1, 1, P.R);
  r(ctx, 10, 7, 4, 2, P.k);
  r(ctx, 11, 7, 1, 1, P.b);
  r(ctx, 13, 7, 1, 1, P.b);
  r(ctx, 5, 2, 2, 3, P.k);
  r(ctx, 17, 2, 3, 3, P.k);

  // Cleaver.
  const cy = s ? 9 : 8;
  r(ctx, 20, cy, 3, 17, P.k);
  r(ctx, 21, cy + 1, 1, 13, P.g);
  r(ctx, 17, cy + 1, 4, 2, P.k);
  r(ctx, 18, cy + 1, 3, 1, P.G);
  r(ctx, 20, cy + 6, 7, 9, P.k);
  r(ctx, 21, cy + 7, 5, 7, P.m);
  r(ctx, 21, cy + 7, 4, 1, P.M);
  r(ctx, 22, cy + 10, 3, 1, P.r);
  r(ctx, 18, cy + 5, 3, 6, P.k);
  r(ctx, 19, cy + 6, 1, 4, P.s);

  // Chains.
  r(ctx, 4, 11, 1, 1, P.G);
  r(ctx, 6, 12, 1, 1, P.G);
  r(ctx, 4, 13, 1, 1, P.G);
}

function drawKnightEnemy(ctx, frame) {
  const s = frame % 2;
  r(ctx, 3 + s, 18, 5, 8, P.k);
  r(ctx, 4 + s, 19, 3, 5, P.n);
  r(ctx, 12 - s, 18, 5, 8, P.k);
  r(ctx, 13 - s, 19, 3, 5, P.n);
  r(ctx, 1 + s, 25, 8, 2, P.k);
  r(ctx, 12 - s, 25, 8, 2, P.k);

  // Cape.
  r(ctx, 1, 8, 6, 13, P.k);
  r(ctx, 2, 9, 4, 10, P.r);
  r(ctx, 2, 16, 3, 3, P.r);

  // Torso.
  r(ctx, 4, 8, 14, 11, P.k);
  r(ctx, 5, 9, 12, 9, P.n);
  r(ctx, 6, 9, 8, 3, P.m);
  r(ctx, 7, 12, 9, 4, P.k);
  r(ctx, 8, 12, 3, 2, P.m);
  r(ctx, 12, 12, 3, 2, P.m);
  r(ctx, 6, 16, 10, 2, P.b);

  // Helmet.
  r(ctx, 6, 1, 10, 8, P.k);
  r(ctx, 7, 2, 8, 6, P.n);
  r(ctx, 8, 2, 5, 2, P.M);
  r(ctx, 7, 4, 8, 2, P.k);
  r(ctx, 9, 4, 1, 1, P.R);
  r(ctx, 12, 4, 1, 1, P.R);
  r(ctx, 8, 6, 6, 2, P.m);
  r(ctx, 8, 0, 5, 2, P.r);
  r(ctx, 9, -1, 2, 2, P.R);

  // Sword.
  r(ctx, 18, 2, 2, 13, P.k);
  r(ctx, 19, 3, 1, 10, P.M);
  r(ctx, 16, 14, 5, 2, P.k);
  r(ctx, 17, 14, 3, 1, P.G);
  r(ctx, 18, 16, 1, 5, P.x);

  // Shield.
  r(ctx, 14, 10, 5, 9, P.k);
  r(ctx, 15, 11, 3, 7, P.g);
  r(ctx, 15, 11, 3, 1, P.G);
  r(ctx, 16, 12, 1, 5, P.n);

  r(ctx, 4, 14, 2, 2, P.G);
}

function drawWisp(ctx, frame) {
  const bob = frame % 2;
  const y = bob ? 2 : 0;

  // Chain.
  r(ctx, 10, 0, 1, 5, P.g);
  r(ctx, 8, 0, 2, 1, P.G);
  r(ctx, 11, 3, 2, 1, P.g);

  // Lantern body.
  r(ctx, 4, 6 + y, 13, 13, P.k);
  r(ctx, 5, 7 + y, 11, 10, P.n);
  r(ctx, 6, 8 + y, 9, 7, P.g);
  r(ctx, 7, 9 + y, 7, 6, P.k);
  r(ctx, 8, 10 + y, 5, 4, P.T);
  r(ctx, 9, 10 + y, 3, 2, P.E);
  r(ctx, 10, 9 + y, 1, 1, P.B);
  r(ctx, 5, 8 + y, 2, 1, P.G);
  r(ctx, 14, 8 + y, 2, 1, P.G);
  r(ctx, 4, 17 + y, 3, 2, P.k);
  r(ctx, 14, 17 + y, 3, 2, P.k);

  // Flame/skull face.
  r(ctx, 8, 12 + y, 1, 1, P.k);
  r(ctx, 12, 12 + y, 1, 1, P.k);
  r(ctx, 10, 14 + y, 1, 1, P.k);
  r(ctx, 10, 3 + y, 1, 3, P.r);
  r(ctx, 9, 5 + y, 3, 1, P.R);
  r(ctx, 11, 1 + y, 1, 3, P.r);
  r(ctx, 8, 18 + y, 1, 2, P.p);
  r(ctx, 12, 18 + y, 1, 2, P.p);

  // Hanging chains.
  r(ctx, 2, 10 + y, 2, 1, P.G);
  r(ctx, 17, 10 + y, 2, 1, P.G);
  r(ctx, 3, 12 + y, 1, 3, P.g);
  r(ctx, 16, 12 + y, 1, 3, P.g);
}

function drawCollector(ctx, frame) {
  const step = frame % 2;
  const coatSway = step ? 1 : 0;

  // Shadowy legs.
  r(ctx, 9, 39, 7, 10, P.k);
  r(ctx, 11, 40, 3, 8, P.n);
  r(ctx, 23, 39, 8, 10, P.k);
  r(ctx, 25, 40, 4, 8, P.n);
  r(ctx, 6, 47, 12, 3, P.k);
  r(ctx, 23, 47, 13, 3, P.k);

  // Long coat.
  r(ctx, 7, 18, 27, 23, P.k);
  r(ctx, 8, 19, 25, 20, P.d);
  r(ctx, 10, 20, 19, 6, P.n);
  r(ctx, 9, 28, 25, 9, P.d);
  r(ctx, 7 + coatSway, 35, 9, 9, P.k);
  r(ctx, 28 - coatSway, 35, 8, 9, P.k);
  r(ctx, 9 + coatSway, 35, 5, 7, P.n);
  r(ctx, 29 - coatSway, 35, 5, 7, P.n);
  r(ctx, 17, 23, 3, 18, P.n);
  r(ctx, 16, 30, 10, 1, P.r);
  r(ctx, 15, 31, 11, 2, P.g);
  for (let y = 13; y < 22; y += 3) {
    r(ctx, 16, y, 2, 1, P.G);
    r(ctx, 24, y + 1, 2, 1, P.G);
  }

  // Torso and coat lapels.
  r(ctx, 12, 13, 18, 13, P.k);
  r(ctx, 13, 14, 16, 11, P.N || P.n);
  r(ctx, 14, 14, 6, 7, P.m);
  r(ctx, 15, 15, 4, 4, P.M);
  r(ctx, 23, 14, 6, 7, P.m);
  r(ctx, 22, 16, 2, 8, P.G);
  r(ctx, 18, 15, 2, 7, P.b);
  r(ctx, 19, 16, 1, 4, P.G);

  // Head.
  r(ctx, 13, 5, 17, 12, P.k);
  r(ctx, 14, 6, 15, 10, P.s);
  r(ctx, 15, 6, 12, 4, P.S);
  r(ctx, 15, 9, 14, 3, P.k);
  r(ctx, 18, 9, 2, 1, P.R);
  r(ctx, 25, 9, 2, 1, P.R);
  r(ctx, 18, 13, 8, 2, P.k);
  r(ctx, 20, 13, 1, 1, P.b);
  r(ctx, 23, 13, 1, 1, P.b);
  r(ctx, 12, 8, 3, 4, P.k);
  r(ctx, 11, 10, 3, 7, P.k);
  r(ctx, 12, 11, 2, 5, P.n);

  // Top hat.
  r(ctx, 12, 0, 20, 8, P.k);
  r(ctx, 14, 1, 16, 5, P.d);
  r(ctx, 15, 0, 13, 1, P.n);
  r(ctx, 15, 4, 13, 2, P.r);
  r(ctx, 14, 7, 19, 2, P.k);
  r(ctx, 15, 7, 17, 1, P.g);

  // Right arm and ledger.
  r(ctx, 30, 17, 6, 15, P.k);
  r(ctx, 31, 18, 4, 10, P.n);
  r(ctx, 29, 29, 7, 2, P.b);
  r(ctx, 30, 31, 10, 8, P.k);
  r(ctx, 31, 32, 8, 6, P.b);
  r(ctx, 32, 33, 5, 1, P.g);
  r(ctx, 32, 35, 4, 1, P.m);
  r(ctx, 33, 27, 3, 2, P.s);

  // Left lantern.
  r(ctx, 3, 23, 1, 8, P.g);
  r(ctx, 0, 30, 7, 5, P.k);
  r(ctx, 1, 31, 5, 3, P.G);
  r(ctx, 2, 31, 3, 2, P.Y);
  r(ctx, 2, 36, 1, 3, P.r);
  r(ctx, 4, 36, 1, 4, P.r);

  // Chain of office.
  r(ctx, 17, 13, 9, 1, P.G);
  r(ctx, 21, 13, 1, 5, P.G);
  r(ctx, 20, 18, 3, 2, P.Y);
}

function drawHouse(ctx, frame) {
  const pulse = frame % 2;
  const eye = pulse ? P.R : P.E;

  // Massive lower body.
  r(ctx, 5, 33, 42, 21, P.k);
  r(ctx, 7, 34, 38, 18, P.p);
  r(ctx, 8, 36, 36, 12, P.d);
  r(ctx, 10, 42, 32, 7, P.k);
  r(ctx, 13, 42, 26, 4, P.n);
  r(ctx, 4, 51, 16, 5, P.k);
  r(ctx, 32, 51, 16, 5, P.k);
  r(ctx, 18, 52, 13, 4, P.k);
  r(ctx, 21, 53, 7, 2, P.g);

  // Tower torso.
  r(ctx, 10, 9, 32, 29, P.k);
  r(ctx, 12, 11, 28, 25, P.n);
  r(ctx, 13, 12, 26, 8, P.m);
  r(ctx, 15, 20, 22, 14, P.k);
  r(ctx, 16, 21, 20, 11, P.x);
  r(ctx, 18, 22, 16, 8, P.g);
  r(ctx, 20, 23, 12, 6, P.d);

  // Face / vault door.
  r(ctx, 17, 14, 7, 2, P.k);
  r(ctx, 18, 14, 5, 1, eye);
  r(ctx, 29, 14, 7, 2, P.k);
  r(ctx, 30, 14, 5, 1, eye);
  r(ctx, 23, 17, 6, 2, P.k);
  r(ctx, 24, 18, 4, 1, P.G);
  r(ctx, 19, 29, 14, 2, P.k);
  r(ctx, 20, 29, 12, 1, P.b);
  for (let x = 21; x < 31; x += 3) r(ctx, x, 29, 1, 2, P.k);

  // Hands and coins.
  r(ctx, 2, 27, 9, 16, P.k);
  r(ctx, 3, 28, 7, 11, P.m);
  r(ctx, 0, 34, 5, 3, P.k);
  r(ctx, 1, 34, 3, 1, P.M);
  r(ctx, 1, 37, 2, 2, P.k);
  r(ctx, 4, 37, 2, 2, P.k);
  r(ctx, 6, 36, 2, 2, P.k);
  r(ctx, 41, 23, 10, 20, P.k);
  r(ctx, 42, 24, 8, 15, P.m);
  r(ctx, 45, 34, 7, 11, P.k);
  r(ctx, 46, 35, 5, 8, P.m);

  // Crown horns.
  r(ctx, 10, 2, 6, 10, P.k);
  r(ctx, 12, 3, 3, 7, P.g);
  r(ctx, 12, 2, 1, 1, P.Y);
  r(ctx, 35, 2, 6, 10, P.k);
  r(ctx, 36, 3, 3, 7, P.g);
  r(ctx, 38, 2, 1, 1, P.Y);
  r(ctx, 15, 5, 22, 6, P.k);
  r(ctx, 17, 6, 18, 3, P.g);
  r(ctx, 19, 5, 2, 2, P.Y);
  r(ctx, 25, 5, 2, 2, P.R);
  r(ctx, 31, 5, 2, 2, P.Y);

  // Chains and gold light.
  for (let x = 6; x < 46; x += 6) {
    r(ctx, x, 31, 2, 2, P.G);
    r(ctx, x + 1, 35, 2, 1, P.g);
  }
  r(ctx, 14, 44, 1, 4, P.G);
  r(ctx, 38, 44, 1, 4, P.G);
}

export function getUnitSprite(type, frame = 0, branch = null) {
  return shadowSpriteCanvas(type, frame % 2, branch);
}

export function getEnemySprite(type, frame = 0) {
  const key = `enemy:${type}:${frame % 2}`;
  if (cache.has(key)) return cache.get(key);
  let width = 22;
  let height = 27;
  if (type === "wisp") {
    width = 20;
    height = 22;
  } else if (type === "brute") {
    width = 30;
    height = 31;
  } else if (type === "collector") {
    width = 43;
    height = 51;
  } else if (type === "house") {
    width = 52;
    height = 57;
  }
  const { canvas, ctx } = makeCanvas(width, height);
  if (type === "husk") drawHusk(ctx, frame);
  else if (type === "runner") drawRunner(ctx, frame);
  else if (type === "brute") drawBrute(ctx, frame);
  else if (type === "knight") drawKnightEnemy(ctx, frame);
  else if (type === "wisp") drawWisp(ctx, frame);
  else if (type === "collector") drawCollector(ctx, frame);
  else drawHouse(ctx, frame);
  cache.set(key, canvas);
  return canvas;
}

function tinted(source, color) {
  const key = `${source.width}:${source.height}:${color}:${source.dataset?.id || Math.random()}`;
  if (source.__tintKey && tintCache.has(`${source.__tintKey}:${color}`)) {
    return tintCache.get(`${source.__tintKey}:${color}`);
  }
  const { canvas, ctx } = makeCanvas(source.width, source.height);
  ctx.drawImage(source, 0, 0);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, source.width, source.height);
  ctx.globalCompositeOperation = "source-over";
  const id = `tint-${tintCache.size}`;
  source.__tintKey = id;
  tintCache.set(`${id}:${color}`, canvas);
  return canvas;
}

export function drawSprite(ctx, sprite, x, bottomY, scale, options = {}) {
  const { flip = false, alpha = 1, flash = null, rotation = 0, sx = 1, sy = 1 } = options;
  const drawSource = flash ? tinted(sprite, flash) : sprite;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(Math.round(x), Math.round(bottomY));
  if (rotation) ctx.rotate(rotation);
  ctx.scale((flip ? -1 : 1) * sx, sy);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(
    drawSource,
    -Math.round((sprite.width * scale) / 2),
    -Math.round(sprite.height * scale),
    Math.round(sprite.width * scale),
    Math.round(sprite.height * scale)
  );
  ctx.restore();
}

function drawIconBase(ctx, id) {
  switch (id) {
    case "sword":
    case "blade":
      r(ctx, 12, 2, 3, 15, P.M);
      r(ctx, 13, 2, 1, 14, P.B);
      r(ctx, 10, 16, 7, 2, P.G);
      r(ctx, 12, 18, 3, 4, P.g);
      r(ctx, 12, 22, 3, 1, P.Y);
      r(ctx, 9, 15, 2, 2, P.k);
      break;
    case "bow":
      r(ctx, 6, 2, 2, 3, P.k);
      r(ctx, 7, 4, 2, 10, P.k);
      r(ctx, 8, 14, 2, 4, P.k);
      r(ctx, 7, 2, 1, 2, P.G);
      r(ctx, 8, 4, 1, 9, P.G);
      r(ctx, 9, 14, 2, 2, P.G);
      r(ctx, 5, 4, 1, 13, P.b);
      r(ctx, 16, 8, 7, 1, P.k);
      r(ctx, 18, 7, 5, 1, P.M);
      r(ctx, 21, 5, 2, 2, P.M);
      r(ctx, 16, 7, 3, 1, P.R);
      break;
    case "flask":
    case "potion":
      r(ctx, 10, 1, 4, 2, P.k);
      r(ctx, 11, 3, 2, 5, P.b);
      r(ctx, 8, 7, 8, 2, P.k);
      r(ctx, 6, 9, 12, 11, P.k);
      r(ctx, 7, 10, 10, 8, P.T);
      r(ctx, 8, 13, 8, 4, P.e);
      r(ctx, 9, 11, 2, 4, P.E);
      r(ctx, 8, 18, 8, 1, P.k);
      r(ctx, 5, 11, 2, 2, P.E);
      r(ctx, 18, 8, 2, 2, P.E);
      break;
    case "shield":
    case "ward":
      r(ctx, 5, 2, 14, 3, P.k);
      r(ctx, 4, 5, 16, 8, P.k);
      r(ctx, 6, 13, 12, 5, P.k);
      r(ctx, 8, 18, 8, 3, P.k);
      r(ctx, 10, 20, 4, 2, P.k);
      r(ctx, 6, 3, 12, 3, P.G);
      r(ctx, 6, 6, 12, 7, P.m);
      r(ctx, 8, 8, 8, 6, P.n);
      r(ctx, 10, 9, 4, 4, P.t);
      r(ctx, 11, 9, 2, 3, P.E);
      r(ctx, 7, 14, 10, 2, P.G);
      r(ctx, 9, 17, 6, 2, P.g);
      break;
    case "dagger":
      r(ctx, 6, 2, 2, 12, P.M);
      r(ctx, 7, 2, 1, 10, P.B);
      r(ctx, 4, 13, 6, 2, P.G);
      r(ctx, 6, 15, 2, 6, P.g);
      r(ctx, 5, 21, 4, 1, P.Y);
      r(ctx, 15, 3, 2, 11, P.M);
      r(ctx, 16, 3, 1, 9, P.B);
      r(ctx, 13, 13, 6, 2, P.G);
      r(ctx, 15, 15, 2, 5, P.g);
      r(ctx, 14, 20, 4, 1, P.Y);
      r(ctx, 10, 17, 4, 2, P.k);
      break;
    case "crown":
      r(ctx, 3, 7, 18, 12, P.k);
      r(ctx, 4, 8, 16, 10, P.G);
      r(ctx, 5, 9, 14, 2, P.Y);
      r(ctx, 4, 3, 3, 7, P.k);
      r(ctx, 5, 4, 1, 5, P.G);
      r(ctx, 10, 1, 4, 8, P.k);
      r(ctx, 11, 2, 2, 6, P.G);
      r(ctx, 17, 3, 3, 7, P.k);
      r(ctx, 18, 4, 1, 5, P.G);
      r(ctx, 3, 7, 18, 1, P.Y);
      r(ctx, 10, 12, 4, 5, P.k);
      r(ctx, 11, 13, 2, 3, P.R);
      r(ctx, 6, 12, 2, 3, P.T);
      r(ctx, 16, 12, 2, 3, P.T);
      break;
    case "coin":
      r(ctx, 7, 2, 10, 2, P.k);
      r(ctx, 4, 5, 16, 14, P.k);
      r(ctx, 6, 19, 12, 3, P.k);
      r(ctx, 7, 4, 10, 16, P.G);
      r(ctx, 5, 7, 14, 10, P.G);
      r(ctx, 7, 5, 8, 1, P.Y);
      r(ctx, 5, 8, 2, 6, P.Y);
      r(ctx, 9, 8, 6, 7, P.g);
      r(ctx, 10, 9, 4, 5, P.d);
      r(ctx, 11, 10, 2, 3, P.G);
      break;
    case "pause":
      r(ctx, 5, 3, 5, 18, P.k);
      r(ctx, 14, 3, 5, 18, P.k);
      r(ctx, 7, 5, 2, 14, P.G);
      r(ctx, 16, 5, 2, 14, P.G);
      break;
    case "spin":
      r(ctx, 6, 2, 11, 2, P.k);
      r(ctx, 3, 5, 4, 12, P.k);
      r(ctx, 6, 18, 10, 3, P.k);
      r(ctx, 17, 8, 3, 8, P.k);
      r(ctx, 8, 4, 8, 1, P.G);
      r(ctx, 5, 7, 2, 7, P.G);
      r(ctx, 8, 18, 7, 1, P.G);
      r(ctx, 18, 9, 1, 5, P.G);
      r(ctx, 16, 3, 4, 2, P.G);
      r(ctx, 19, 3, 2, 5, P.G);
      r(ctx, 15, 5, 2, 2, P.Y);
      break;
    case "nudge":
      r(ctx, 2, 7, 13, 2, P.G);
      r(ctx, 13, 4, 2, 8, P.G);
      r(ctx, 18, 4, 3, 2, P.G);
      r(ctx, 9, 15, 13, 2, P.e);
      r(ctx, 9, 12, 2, 8, P.e);
      r(ctx, 3, 15, 3, 2, P.e);
      r(ctx, 5, 2, 2, 2, P.Y);
      r(ctx, 5, 20, 2, 2, P.Y);
      break;
    case "info":
      r(ctx, 7, 2, 10, 2, P.k);
      r(ctx, 4, 5, 16, 14, P.k);
      r(ctx, 7, 19, 10, 3, P.k);
      r(ctx, 7, 4, 10, 15, P.t);
      r(ctx, 5, 7, 14, 10, P.t);
      r(ctx, 10, 5, 4, 4, P.E);
      r(ctx, 10, 10, 4, 8, P.E);
      break;
    case "skull":
      r(ctx, 5, 3, 14, 3, P.k);
      r(ctx, 3, 6, 18, 12, P.k);
      r(ctx, 6, 18, 12, 4, P.k);
      r(ctx, 7, 4, 10, 12, P.b);
      r(ctx, 4, 7, 16, 8, P.b);
      r(ctx, 7, 17, 3, 4, P.b);
      r(ctx, 14, 17, 3, 4, P.b);
      r(ctx, 7, 8, 4, 4, P.k);
      r(ctx, 13, 8, 4, 4, P.k);
      r(ctx, 8, 9, 2, 2, P.R);
      r(ctx, 14, 9, 2, 2, P.R);
      r(ctx, 11, 13, 2, 2, P.k);
      r(ctx, 8, 16, 1, 2, P.k);
      r(ctx, 11, 16, 1, 2, P.k);
      r(ctx, 14, 16, 1, 2, P.k);
      break;
    case "book":
      r(ctx, 3, 3, 18, 18, P.k);
      r(ctx, 5, 4, 13, 16, P.b);
      r(ctx, 14, 4, 5, 16, P.G);
      r(ctx, 7, 6, 6, 2, P.g);
      r(ctx, 7, 10, 7, 1, P.m);
      r(ctx, 7, 13, 6, 1, P.m);
      r(ctx, 7, 16, 7, 1, P.m);
      r(ctx, 17, 6, 1, 11, P.Y);
      break;
    case "archive":
    case "chest":
      r(ctx, 3, 6, 18, 15, P.k);
      r(ctx, 5, 7, 14, 12, P.g);
      r(ctx, 4, 9, 16, 3, P.G);
      r(ctx, 3, 12, 18, 2, P.k);
      r(ctx, 10, 13, 4, 5, P.G);
      r(ctx, 11, 14, 2, 3, P.k);
      r(ctx, 6, 3, 12, 3, P.k);
      r(ctx, 8, 4, 8, 1, P.G);
      r(ctx, 8, 17, 8, 1, P.Y);
      break;
    case "sigil":
      r(ctx, 10, 1, 4, 3, P.G);
      r(ctx, 6, 4, 12, 4, P.G);
      r(ctx, 8, 8, 8, 7, P.G);
      r(ctx, 10, 15, 4, 6, P.G);
      r(ctx, 11, 2, 2, 3, P.Y);
      r(ctx, 11, 9, 2, 5, P.Y);
      r(ctx, 2, 7, 4, 2, P.G);
      r(ctx, 18, 7, 4, 2, P.G);
      r(ctx, 1, 9, 3, 2, P.g);
      r(ctx, 20, 9, 3, 2, P.g);
      r(ctx, 8, 20, 3, 2, P.g);
      r(ctx, 13, 20, 3, 2, P.g);
      break;
    case "settings":
      r(ctx, 9, 1, 6, 4, P.G);
      r(ctx, 9, 19, 6, 4, P.G);
      r(ctx, 1, 9, 4, 6, P.G);
      r(ctx, 19, 9, 4, 6, P.G);
      r(ctx, 4, 4, 4, 4, P.G);
      r(ctx, 16, 4, 4, 4, P.G);
      r(ctx, 4, 16, 4, 4, P.G);
      r(ctx, 16, 16, 4, 4, P.G);
      r(ctx, 6, 6, 12, 12, P.k);
      r(ctx, 8, 8, 8, 8, P.m);
      r(ctx, 10, 10, 4, 4, P.k);
      break;
    case "spade":
      r(ctx, 10, 2, 4, 3, P.k);
      r(ctx, 7, 5, 10, 6, P.k);
      r(ctx, 3, 8, 8, 8, P.k);
      r(ctx, 13, 8, 8, 8, P.k);
      r(ctx, 8, 14, 8, 4, P.k);
      r(ctx, 9, 17, 6, 3, P.k);
      r(ctx, 10, 20, 4, 2, P.k);
      r(ctx, 8, 6, 8, 5, P.b);
      r(ctx, 5, 9, 7, 6, P.b);
      r(ctx, 12, 9, 7, 6, P.b);
      r(ctx, 9, 15, 6, 3, P.b);
      r(ctx, 11, 18, 2, 3, P.b);
      break;
    case "hourglass":
      r(ctx, 5, 2, 14, 3, P.G);
      r(ctx, 5, 19, 14, 3, P.G);
      r(ctx, 7, 4, 10, 4, P.k);
      r(ctx, 8, 5, 8, 2, P.e);
      r(ctx, 10, 8, 4, 3, P.k);
      r(ctx, 8, 14, 8, 2, P.k);
      r(ctx, 8, 16, 8, 2, P.g);
      r(ctx, 10, 9, 1, 3, P.Y);
      r(ctx, 12, 12, 1, 3, P.Y);
      break;
    case "speed":
      r(ctx, 4, 4, 3, 16, P.k);
      r(ctx, 7, 7, 4, 10, P.k);
      r(ctx, 11, 10, 6, 4, P.k);
      r(ctx, 5, 5, 2, 14, P.G);
      r(ctx, 8, 8, 2, 8, P.G);
      r(ctx, 12, 11, 5, 2, P.G);
      r(ctx, 17, 10, 2, 4, P.Y);
      break;
    case "merge":
      r(ctx, 4, 4, 7, 7, P.k);
      r(ctx, 13, 13, 7, 7, P.k);
      r(ctx, 5, 5, 5, 5, P.G);
      r(ctx, 14, 14, 5, 5, P.e);
      r(ctx, 10, 8, 4, 2, P.G);
      r(ctx, 12, 6, 2, 4, P.G);
      r(ctx, 10, 14, 4, 2, P.e);
      r(ctx, 10, 12, 2, 4, P.e);
      break;
    case "core":
    case "heart":
      r(ctx, 5, 3, 6, 3, P.k);
      r(ctx, 13, 3, 6, 3, P.k);
      r(ctx, 3, 5, 10, 8, P.k);
      r(ctx, 11, 5, 10, 8, P.k);
      r(ctx, 5, 13, 14, 5, P.k);
      r(ctx, 8, 18, 8, 3, P.k);
      r(ctx, 10, 20, 4, 2, P.k);
      r(ctx, 6, 4, 5, 5, P.T);
      r(ctx, 13, 4, 5, 5, P.T);
      r(ctx, 5, 7, 14, 5, P.t);
      r(ctx, 8, 12, 8, 4, P.t);
      r(ctx, 10, 15, 4, 3, P.T);
      r(ctx, 8, 5, 3, 4, P.E);
      r(ctx, 11, 8, 2, 3, P.e);
      r(ctx, 13, 5, 1, 2, P.Y);
      break;
    case "case_heart":
      r(ctx, 4, 4, 7, 3, P.k);
      r(ctx, 13, 4, 7, 3, P.k);
      r(ctx, 2, 6, 10, 8, P.k);
      r(ctx, 12, 6, 10, 8, P.k);
      r(ctx, 4, 14, 16, 5, P.k);
      r(ctx, 7, 19, 10, 3, P.k);
      r(ctx, 5, 5, 5, 5, P.R);
      r(ctx, 14, 5, 5, 5, P.R);
      r(ctx, 4, 8, 16, 5, P.r);
      r(ctx, 7, 13, 10, 4, P.r);
      r(ctx, 7, 6, 3, 4, P.R);
      break;
    case "blood":
      r(ctx, 10, 1, 4, 3, P.k);
      r(ctx, 8, 3, 8, 5, P.k);
      r(ctx, 5, 7, 14, 10, P.k);
      r(ctx, 7, 17, 10, 4, P.k);
      r(ctx, 10, 6, 4, 5, P.R);
      r(ctx, 8, 10, 8, 6, P.R);
      r(ctx, 9, 16, 6, 3, P.r);
      r(ctx, 11, 7, 1, 4, P.R);
      r(ctx, 9, 10, 2, 3, P.R);
      break;
    case "die":
      r(ctx, 4, 4, 16, 16, P.k);
      r(ctx, 5, 5, 14, 14, P.b);
      r(ctx, 5, 5, 14, 2, P.B);
      r(ctx, 8, 8, 2, 2, P.k);
      r(ctx, 14, 8, 2, 2, P.k);
      r(ctx, 11, 11, 2, 2, P.k);
      r(ctx, 8, 14, 2, 2, P.k);
      r(ctx, 14, 14, 2, 2, P.k);
      break;
    case "dice_high":
      r(ctx, 3, 6, 12, 14, P.k);
      r(ctx, 4, 7, 10, 12, P.b);
      r(ctx, 6, 9, 2, 2, P.R);
      r(ctx, 10, 15, 2, 2, P.R);
      r(ctx, 8, 12, 2, 2, P.R);
      r(ctx, 12, 3, 10, 12, P.k);
      r(ctx, 13, 4, 8, 10, P.G);
      r(ctx, 15, 6, 2, 2, P.k);
      r(ctx, 19, 8, 1, 1, P.k);
      r(ctx, 15, 10, 1, 1, P.k);
      break;
    case "lever":
      r(ctx, 5, 15, 14, 5, P.k);
      r(ctx, 7, 16, 10, 3, P.g);
      r(ctx, 11, 3, 3, 13, P.k);
      r(ctx, 12, 4, 1, 11, P.M);
      r(ctx, 9, 1, 7, 5, P.k);
      r(ctx, 10, 2, 5, 3, P.R);
      r(ctx, 7, 20, 3, 2, P.G);
      r(ctx, 14, 20, 3, 2, P.G);
      break;
    case "arrow":
      r(ctx, 2, 15, 18, 2, P.k);
      r(ctx, 3, 15, 14, 1, P.G);
      r(ctx, 16, 11, 2, 4, P.k);
      r(ctx, 17, 12, 3, 3, P.G);
      r(ctx, 19, 13, 2, 2, P.Y);
      r(ctx, 2, 12, 2, 3, P.b);
      r(ctx, 2, 18, 4, 2, P.b);
      r(ctx, 4, 16, 2, 2, P.R);
      break;
    case "fever":
      r(ctx, 11, 1, 3, 5, P.k);
      r(ctx, 9, 4, 5, 6, P.k);
      r(ctx, 6, 8, 10, 10, P.k);
      r(ctx, 8, 18, 7, 3, P.k);
      r(ctx, 12, 2, 1, 4, P.R);
      r(ctx, 10, 5, 3, 6, P.R);
      r(ctx, 8, 9, 7, 8, P.G);
      r(ctx, 10, 10, 3, 5, P.Y);
      r(ctx, 5, 10, 2, 4, P.G);
      r(ctx, 17, 9, 2, 3, P.G);
      break;
    case "wild":
      r(ctx, 10, 1, 4, 22, P.k);
      r(ctx, 1, 10, 22, 4, P.k);
      r(ctx, 4, 4, 16, 16, P.k);
      r(ctx, 10, 3, 4, 18, P.G);
      r(ctx, 3, 11, 18, 2, P.G);
      r(ctx, 6, 6, 12, 12, P.k);
      r(ctx, 10, 7, 4, 10, P.Y);
      r(ctx, 7, 10, 10, 4, P.Y);
      r(ctx, 11, 10, 2, 2, P.B);
      break;
    case "banner":
      r(ctx, 4, 1, 3, 22, P.k);
      r(ctx, 5, 2, 1, 19, P.g);
      r(ctx, 7, 3, 14, 11, P.k);
      r(ctx, 8, 4, 12, 9, P.r);
      r(ctx, 9, 5, 10, 2, P.R);
      r(ctx, 10, 7, 4, 4, P.G);
      r(ctx, 12, 8, 1, 2, P.Y);
      r(ctx, 8, 13, 3, 2, P.k);
      r(ctx, 17, 13, 3, 2, P.k);
      break;
    case "scroll":
      r(ctx, 5, 3, 14, 18, P.k);
      r(ctx, 6, 4, 12, 16, P.b);
      r(ctx, 4, 2, 16, 3, P.G);
      r(ctx, 5, 3, 14, 1, P.Y);
      r(ctx, 8, 7, 8, 1, P.g);
      r(ctx, 8, 10, 6, 1, P.g);
      r(ctx, 8, 13, 8, 1, P.g);
      r(ctx, 8, 16, 4, 1, P.g);
      r(ctx, 12, 15, 4, 4, P.R);
      break;
    case "bone":
      r(ctx, 5, 4, 4, 4, P.k);
      r(ctx, 11, 4, 5, 4, P.k);
      r(ctx, 8, 6, 6, 11, P.k);
      r(ctx, 6, 16, 4, 4, P.k);
      r(ctx, 13, 16, 4, 4, P.k);
      r(ctx, 6, 5, 3, 2, P.b);
      r(ctx, 12, 5, 3, 2, P.b);
      r(ctx, 9, 7, 4, 9, P.b);
      r(ctx, 7, 17, 3, 2, P.b);
      r(ctx, 13, 17, 3, 2, P.b);
      r(ctx, 11, 8, 1, 5, P.B);
      break;
    case "purse":
      r(ctx, 7, 2, 10, 3, P.k);
      r(ctx, 8, 4, 8, 3, P.G);
      r(ctx, 5, 6, 14, 15, P.k);
      r(ctx, 6, 7, 12, 13, P.g);
      r(ctx, 8, 8, 8, 2, P.G);
      r(ctx, 9, 12, 6, 5, P.k);
      r(ctx, 10, 12, 4, 1, P.Y);
      r(ctx, 10, 15, 4, 1, P.Y);
      r(ctx, 10, 9, 4, 2, P.b);
      break;
    case "echo":
      r(ctx, 11, 2, 7, 2, P.e);
      r(ctx, 17, 4, 3, 6, P.e);
      r(ctx, 15, 10, 5, 2, P.G);
      r(ctx, 11, 12, 5, 2, P.G);
      r(ctx, 8, 14, 4, 5, P.G);
      r(ctx, 7, 19, 8, 2, P.G);
      r(ctx, 8, 6, 4, 7, P.k);
      r(ctx, 12, 8, 4, 3, P.k);
      r(ctx, 12, 14, 4, 2, P.k);
      r(ctx, 9, 8, 2, 2, P.E);
      break;
    case "glass":
      r(ctx, 10, 1, 4, 4, P.k);
      r(ctx, 11, 5, 2, 4, P.G);
      r(ctx, 7, 9, 10, 9, P.k);
      r(ctx, 9, 18, 6, 3, P.k);
      r(ctx, 12, 20, 4, 2, P.k);
      r(ctx, 8, 10, 5, 6, P.T);
      r(ctx, 13, 10, 3, 4, P.e);
      r(ctx, 11, 13, 3, 2, P.E);
      r(ctx, 6, 12, 2, 2, P.E);
      r(ctx, 16, 7, 2, 2, P.E);
      break;
    case "horseshoe":
      r(ctx, 6, 3, 12, 3, P.k);
      r(ctx, 4, 5, 5, 11, P.k);
      r(ctx, 15, 5, 5, 11, P.k);
      r(ctx, 6, 15, 4, 6, P.k);
      r(ctx, 14, 15, 4, 6, P.k);
      r(ctx, 7, 4, 10, 1, P.G);
      r(ctx, 5, 6, 2, 9, P.G);
      r(ctx, 17, 6, 2, 9, P.G);
      r(ctx, 7, 16, 2, 4, P.G);
      r(ctx, 15, 16, 2, 4, P.G);
      r(ctx, 9, 14, 6, 2, P.g);
      r(ctx, 11, 18, 2, 2, P.R);
      break;
    case "grave":
      r(ctx, 6, 2, 12, 4, P.k);
      r(ctx, 4, 5, 16, 15, P.k);
      r(ctx, 6, 20, 12, 2, P.k);
      r(ctx, 7, 3, 10, 15, P.m);
      r(ctx, 6, 6, 12, 11, P.m);
      r(ctx, 8, 4, 6, 2, P.M);
      r(ctx, 9, 8, 2, 7, P.k);
      r(ctx, 7, 10, 6, 2, P.k);
      r(ctx, 12, 8, 3, 2, P.G);
      r(ctx, 9, 3, 2, 3, P.G);
      r(ctx, 14, 18, 2, 1, P.n);
      r(ctx, 8, 18, 3, 1, P.n);
      break;
    case "moon":
      r(ctx, 7, 2, 11, 3, P.k);
      r(ctx, 4, 5, 10, 14, P.k);
      r(ctx, 7, 19, 11, 3, P.k);
      r(ctx, 7, 3, 9, 2, P.Y);
      r(ctx, 5, 6, 8, 11, P.G);
      r(ctx, 7, 17, 8, 2, P.G);
      r(ctx, 13, 6, 5, 5, P.d);
      r(ctx, 15, 9, 5, 7, P.d);
      r(ctx, 14, 16, 4, 3, P.d);
      r(ctx, 9, 6, 2, 2, P.B);
      break;
    case "star":
      r(ctx, 10, 1, 4, 22, P.k);
      r(ctx, 1, 10, 22, 4, P.k);
      r(ctx, 5, 5, 14, 14, P.k);
      r(ctx, 10, 2, 4, 20, P.G);
      r(ctx, 2, 11, 20, 2, P.G);
      r(ctx, 7, 7, 10, 10, P.G);
      r(ctx, 10, 8, 4, 8, P.Y);
      r(ctx, 8, 11, 8, 2, P.Y);
      r(ctx, 3, 14, 2, 2, P.Y);
      r(ctx, 19, 6, 2, 2, P.Y);
      break;
    case "debt":
      r(ctx, 5, 3, 14, 18, P.k);
      r(ctx, 6, 4, 12, 16, P.b);
      r(ctx, 8, 7, 8, 1, P.m);
      r(ctx, 8, 10, 6, 1, P.m);
      r(ctx, 8, 13, 8, 1, P.m);
      r(ctx, 8, 16, 5, 1, P.m);
      r(ctx, 14, 2, 5, 5, P.R);
      r(ctx, 16, 1, 1, 2, P.k);
      r(ctx, 13, 4, 2, 1, P.k);
      break;
    default:
      r(ctx, 6, 6, 12, 12, P.k);
      r(ctx, 8, 8, 8, 8, P.G);
      r(ctx, 11, 11, 2, 2, P.Y);
      break;
  }
}

function slotLine(ctx, x1, y1, x2, y2, color, weight = 1) {
  let x = Math.round(x1);
  let y = Math.round(y1);
  const targetX = Math.round(x2);
  const targetY = Math.round(y2);
  const dx = Math.abs(targetX - x);
  const dy = -Math.abs(targetY - y);
  const sx = x < targetX ? 1 : -1;
  const sy = y < targetY ? 1 : -1;
  let error = dx + dy;
  const offset = Math.floor(weight / 2);
  while (true) {
    r(ctx, x - offset, y - offset, weight, weight, color);
    if (x === targetX && y === targetY) break;
    const twice = error * 2;
    if (twice >= dy) {
      error += dy;
      x += sx;
    }
    if (twice <= dx) {
      error += dx;
      y += sy;
    }
  }
}

function drawSlotFrame(ctx, accent, field) {
  r(ctx, 8, 2, 32, 44, P.k);
  r(ctx, 4, 4, 40, 40, P.k);
  r(ctx, 2, 8, 44, 32, P.k);
  r(ctx, 9, 4, 30, 40, P.d);
  r(ctx, 5, 6, 38, 36, field);
  r(ctx, 4, 9, 40, 30, field);
  r(ctx, 8, 4, 32, 1, P.G);
  r(ctx, 4, 6, 4, 1, P.G);
  r(ctx, 40, 6, 4, 1, P.G);
  r(ctx, 3, 9, 1, 30, P.g);
  r(ctx, 44, 9, 1, 30, P.g);
  r(ctx, 4, 41, 4, 1, P.G);
  r(ctx, 40, 41, 4, 1, P.G);
  r(ctx, 8, 43, 32, 1, P.g);
  r(ctx, 10, 8, 28, 1, P.k);
  r(ctx, 7, 10, 1, 28, P.k);
  r(ctx, 40, 10, 1, 28, P.k);
  r(ctx, 10, 39, 28, 1, P.k);
  r(ctx, 23, 5, 2, 2, P.Y);
  r(ctx, 22, 6, 4, 1, accent);
  r(ctx, 5, 22, 2, 4, accent);
  r(ctx, 41, 22, 2, 4, accent);
  r(ctx, 22, 41, 4, 1, accent);
  r(ctx, 23, 40, 2, 1, P.Y);
  r(ctx, 7, 8, 1, 1, P.Y);
  r(ctx, 40, 8, 1, 1, P.Y);
  r(ctx, 7, 39, 1, 1, P.Y);
  r(ctx, 40, 39, 1, 1, P.Y);
}

function drawSlotBlade(ctx) {
  slotLine(ctx, 14, 37, 33, 10, P.k, 5);
  slotLine(ctx, 34, 37, 15, 10, P.k, 5);
  slotLine(ctx, 14, 37, 33, 10, P.M, 2);
  slotLine(ctx, 34, 37, 15, 10, P.B, 2);
  slotLine(ctx, 15, 36, 32, 11, P.m, 1);
  slotLine(ctx, 20, 9, 15, 10, P.Y, 2);
  slotLine(ctx, 28, 9, 33, 10, P.Y, 2);
  r(ctx, 16, 30, 7, 2, P.k);
  r(ctx, 25, 30, 7, 2, P.k);
  r(ctx, 17, 30, 5, 1, P.G);
  r(ctx, 26, 30, 5, 1, P.Y);
  slotLine(ctx, 15, 32, 11, 37, P.g, 2);
  slotLine(ctx, 33, 32, 37, 37, P.g, 2);
  r(ctx, 9, 36, 4, 3, P.k);
  r(ctx, 10, 36, 2, 2, P.G);
  r(ctx, 35, 36, 4, 3, P.k);
  r(ctx, 36, 36, 2, 2, P.G);
  r(ctx, 21, 20, 6, 5, P.k);
  r(ctx, 22, 21, 4, 3, P.R);
  r(ctx, 23, 22, 2, 1, P.Y);
}

function drawSlotBow(ctx) {
  slotLine(ctx, 17, 8, 11, 16, P.k, 4);
  slotLine(ctx, 11, 16, 10, 27, P.k, 4);
  slotLine(ctx, 10, 27, 17, 40, P.k, 4);
  slotLine(ctx, 17, 8, 11, 16, P.G, 2);
  slotLine(ctx, 11, 16, 10, 27, P.Y, 2);
  slotLine(ctx, 10, 27, 17, 40, P.G, 2);
  slotLine(ctx, 17, 8, 13, 15, P.g, 1);
  slotLine(ctx, 13, 15, 12, 27, P.g, 1);
  slotLine(ctx, 12, 27, 18, 38, P.g, 1);
  slotLine(ctx, 18, 8, 18, 40, P.b, 1);
  slotLine(ctx, 8, 34, 39, 13, P.k, 3);
  slotLine(ctx, 8, 34, 39, 13, P.e, 1);
  r(ctx, 35, 10, 5, 5, P.k);
  r(ctx, 36, 11, 3, 3, P.Y);
  r(ctx, 37, 11, 1, 1, P.B);
  r(ctx, 5, 34, 5, 2, P.k);
  r(ctx, 6, 33, 2, 4, P.k);
  r(ctx, 6, 34, 2, 1, P.R);
  r(ctx, 4, 37, 4, 1, P.T);
  r(ctx, 8, 31, 3, 2, P.T);
  r(ctx, 9, 37, 5, 1, P.t);
  r(ctx, 13, 22, 1, 2, P.E);
  r(ctx, 30, 27, 2, 2, P.E);
}

function drawSlotFlask(ctx) {
  for (const [x, y] of [[24, 10], [31, 16], [15, 18], [36, 24], [12, 27], [24, 38]]) {
    r(ctx, x, y, 1, 1, P.t);
  }
  r(ctx, 19, 7, 10, 3, P.k);
  r(ctx, 21, 8, 6, 1, P.Y);
  r(ctx, 21, 10, 6, 5, P.k);
  r(ctx, 22, 10, 4, 4, P.b);
  r(ctx, 24, 10, 2, 3, P.E);
  r(ctx, 17, 15, 14, 3, P.k);
  r(ctx, 14, 18, 20, 4, P.k);
  r(ctx, 12, 22, 24, 11, P.k);
  r(ctx, 15, 33, 18, 4, P.k);
  r(ctx, 19, 37, 10, 2, P.k);
  r(ctx, 15, 17, 10, 2, P.T);
  r(ctx, 13, 20, 17, 4, P.T);
  r(ctx, 13, 23, 9, 6, P.e);
  r(ctx, 26, 21, 8, 8, P.T);
  r(ctx, 16, 28, 16, 4, P.t);
  r(ctx, 19, 31, 11, 2, P.t);
  r(ctx, 16, 21, 3, 5, P.E);
  r(ctx, 21, 17, 2, 2, P.E);
  r(ctx, 28, 24, 2, 2, P.E);
  r(ctx, 19, 25, 3, 3, P.E);
  r(ctx, 30, 30, 2, 2, P.E);
  r(ctx, 23, 35, 2, 2, P.Y);
  r(ctx, 10, 23, 2, 2, P.Y);
  r(ctx, 36, 19, 2, 2, P.Y);
}

function drawSlotShield(ctx) {
  r(ctx, 12, 10, 24, 3, P.k);
  r(ctx, 10, 13, 28, 5, P.k);
  r(ctx, 9, 18, 30, 8, P.k);
  r(ctx, 11, 26, 26, 6, P.k);
  r(ctx, 14, 32, 20, 4, P.k);
  r(ctx, 18, 36, 12, 3, P.k);
  r(ctx, 21, 39, 6, 2, P.k);
  r(ctx, 13, 11, 22, 2, P.G);
  r(ctx, 11, 14, 26, 4, P.b);
  r(ctx, 10, 18, 28, 7, P.m);
  r(ctx, 12, 25, 24, 5, P.n);
  r(ctx, 15, 30, 18, 3, P.m);
  r(ctx, 19, 34, 10, 2, P.n);
  r(ctx, 23, 36, 2, 3, P.G);
  r(ctx, 23, 10, 2, 27, P.G);
  r(ctx, 10, 18, 28, 2, P.G);
  r(ctx, 21, 20, 6, 6, P.k);
  r(ctx, 22, 21, 4, 4, P.T);
  r(ctx, 23, 22, 2, 2, P.E);
  r(ctx, 16, 15, 3, 1, P.B);
  r(ctx, 29, 15, 3, 1, P.M);
  r(ctx, 15, 28, 3, 1, P.g);
  r(ctx, 30, 28, 3, 1, P.g);
}

function drawSlotDagger(ctx) {
  for (const [x, y] of [[16, 15], [33, 18], [14, 29], [35, 31], [23, 8]]) {
    r(ctx, x, y, 1, 1, P.P);
  }
  slotLine(ctx, 13, 36, 21, 24, P.k, 5);
  slotLine(ctx, 21, 24, 30, 10, P.k, 5);
  slotLine(ctx, 35, 36, 27, 24, P.k, 5);
  slotLine(ctx, 27, 24, 18, 10, P.k, 5);
  slotLine(ctx, 13, 36, 21, 24, P.P, 2);
  slotLine(ctx, 21, 24, 30, 10, P.M, 2);
  slotLine(ctx, 35, 36, 27, 24, P.P, 2);
  slotLine(ctx, 27, 24, 18, 10, P.B, 2);
  slotLine(ctx, 22, 22, 29, 11, P.E, 1);
  slotLine(ctx, 26, 22, 19, 11, P.P, 1);
  r(ctx, 17, 15, 4, 2, P.k);
  r(ctx, 18, 15, 2, 1, P.R);
  r(ctx, 28, 15, 4, 2, P.k);
  r(ctx, 29, 15, 2, 1, P.G);
  r(ctx, 11, 35, 6, 3, P.k);
  r(ctx, 12, 35, 4, 1, P.G);
  r(ctx, 32, 35, 6, 3, P.k);
  r(ctx, 33, 35, 4, 1, P.Y);
  r(ctx, 9, 38, 4, 2, P.k);
  r(ctx, 10, 38, 2, 1, P.g);
  r(ctx, 36, 38, 4, 2, P.k);
  r(ctx, 37, 38, 2, 1, P.g);
  r(ctx, 21, 24, 6, 4, P.k);
  r(ctx, 22, 24, 4, 3, P.b);
  r(ctx, 23, 25, 2, 1, P.p);
  r(ctx, 24, 25, 1, 1, P.E);
}

function drawSlotCrown(ctx) {
  slotLine(ctx, 24, 8, 24, 38, P.g, 1);
  slotLine(ctx, 14, 13, 34, 34, P.g, 1);
  slotLine(ctx, 34, 13, 14, 34, P.g, 1);
  r(ctx, 8, 25, 32, 5, P.k);
  r(ctx, 7, 30, 34, 8, P.k);
  r(ctx, 11, 38, 26, 2, P.k);
  r(ctx, 9, 26, 30, 4, P.G);
  r(ctx, 8, 30, 32, 4, P.G);
  r(ctx, 10, 34, 28, 4, P.g);
  r(ctx, 11, 27, 9, 1, P.Y);
  r(ctx, 9, 31, 12, 1, P.Y);
  r(ctx, 10, 35, 9, 1, P.G);
  r(ctx, 12, 10, 3, 17, P.k);
  r(ctx, 22, 7, 4, 20, P.k);
  r(ctx, 33, 10, 3, 17, P.k);
  r(ctx, 13, 12, 1, 12, P.Y);
  r(ctx, 23, 9, 2, 15, P.Y);
  r(ctx, 34, 12, 1, 12, P.G);
  r(ctx, 10, 9, 5, 3, P.k);
  r(ctx, 11, 10, 3, 1, P.G);
  r(ctx, 20, 6, 8, 3, P.k);
  r(ctx, 21, 7, 6, 1, P.Y);
  r(ctx, 32, 8, 6, 3, P.k);
  r(ctx, 33, 9, 4, 1, P.G);
  r(ctx, 21, 30, 6, 6, P.k);
  r(ctx, 22, 31, 4, 4, P.R);
  r(ctx, 23, 31, 2, 2, P.Y);
  r(ctx, 14, 33, 3, 2, P.T);
  r(ctx, 31, 33, 3, 2, P.e);
  r(ctx, 4, 16, 2, 2, P.Y);
  r(ctx, 42, 12, 2, 2, P.Y);
  r(ctx, 39, 22, 1, 1, P.G);
  r(ctx, 7, 20, 1, 1, P.G);
}

function drawSlotSymbolBase(ctx, symbol) {
  const accents = {
    blade: [P.M, P.d],
    bow: [P.e, P.l],
    flask: [P.E, P.l],
    shield: [P.G, P.x],
    dagger: [P.P, P.d],
    crown: [P.Y, P.x],
  };
  const [accent, field] = accents[symbol] || [P.G, P.d];
  drawSlotFrame(ctx, accent, field);
  if (symbol === "blade") drawSlotBlade(ctx);
  else if (symbol === "bow") drawSlotBow(ctx);
  else if (symbol === "flask") drawSlotFlask(ctx);
  else if (symbol === "shield") drawSlotShield(ctx);
  else if (symbol === "dagger") drawSlotDagger(ctx);
  else drawSlotCrown(ctx);
}

export function getSymbolDataURL(symbol) {
  const key = `symbol:${symbol}`;
  if (dataUrlCache.has(key)) return dataUrlCache.get(key);
  const { canvas, ctx } = makeCanvas(48, 48);
  drawSlotSymbolBase(ctx, symbol);
  const url = canvas.toDataURL("image/png");
  dataUrlCache.set(key, url);
  return url;
}

export function getIconCanvas(id) {
  const key = `icon:${id}`;
  if (cache.has(key)) return cache.get(key);
  const { canvas, ctx } = makeCanvas(24, 24);
  drawIconBase(ctx, id);
  cache.set(key, canvas);
  return canvas;
}

const dataUrlCache = new Map();

export function getIconDataURL(id) {
  if (dataUrlCache.has(id)) return dataUrlCache.get(id);
  const url = getIconCanvas(id).toDataURL("image/png");
  dataUrlCache.set(id, url);
  return url;
}

export function getUnitDataURL(type, branch = null) {
  const key = `unit-data:${type}:${branch || "base"}`;
  if (dataUrlCache.has(key)) return dataUrlCache.get(key);
  const url = getUnitSprite(type, 0, branch).toDataURL("image/png");
  dataUrlCache.set(key, url);
  return url;
}

export function getEnemyDataURL(type) {
  const key = `enemy-data:${type}`;
  if (dataUrlCache.has(key)) return dataUrlCache.get(key);
  const url = getEnemySprite(type, 0).toDataURL("image/png");
  dataUrlCache.set(key, url);
  return url;
}

export function applyIconStyles(root = document) {
  root.querySelectorAll("[data-icon]").forEach((el) => {
    const icon = el.dataset.icon;
    if (!icon) return;
    const url = getIconDataURL(icon);
    if (el.style.backgroundImage !== `url("${url}")`) {
      el.style.backgroundImage = `url("${url}")`;
    }
  });
}

export const PALETTE = P;
