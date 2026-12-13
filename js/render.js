import {
  CORE_X,
  LANE_Y,
  SYMBOLS,
  TILE_X,
  UNIT_DEFS,
} from "./data.js";
import { drawSprite, getEnemySprite, getUnitSprite, PALETTE } from "./sprites.js";

const W = 960;
const H = 540;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function r(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function hash(x, y, seed = 0) {
  const v = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return v - Math.floor(v);
}

function linePixels(ctx, x1, y1, x2, y2, color, thickness = 1) {
  let x = Math.round(x1);
  let y = Math.round(y1);
  const ex = Math.round(x2);
  const ey = Math.round(y2);
  const dx = Math.abs(ex - x);
  const sx = x < ex ? 1 : -1;
  const dy = -Math.abs(ey - y);
  const sy = y < ey ? 1 : -1;
  let err = dx + dy;
  while (true) {
    r(ctx, x, y, thickness, thickness, color);
    if (x === ex && y === ey) break;
    const e2 = err * 2;
    if (e2 >= dy) {
      err += dy;
      x += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y += sy;
    }
  }
}

function jaggedLine(ctx, x1, y1, x2, y2, steps, jitter, color, seed = 0, thickness = 1) {
  let prevX = x1;
  let prevY = y1;
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const nx = x1 + (x2 - x1) * t + (i < steps ? (hash(i, seed, 3) - 0.5) * jitter : 0);
    const ny = y1 + (y2 - y1) * t + (i < steps ? (hash(i, seed, 8) - 0.5) * jitter : 0);
    linePixels(ctx, prevX, prevY, nx, ny, color, thickness);
    prevX = nx;
    prevY = ny;
  }
}

function drawPixelStar(ctx, x, y, size, color) {
  r(ctx, x - 1, y - size, 3, size * 2 + 1, color);
  r(ctx, x - size, y - 1, size * 2 + 1, 3, color);
  r(ctx, x - Math.round(size * 0.6), y - Math.round(size * 0.6), Math.ceil(size * 1.2), Math.ceil(size * 1.2), color);
  r(ctx, x, y - Math.round(size * 0.25), 1, Math.max(1, Math.round(size * 0.5)), "#fff3bc");
}

function drawDiamond(ctx, x, y, size, color) {
  for (let i = 0; i < size; i += 1) {
    r(ctx, x - i, y - (size - i), i * 2 + 1, 1, color);
    r(ctx, x - i, y + (size - i), i * 2 + 1, 1, color);
  }
}

function createCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

function drawStonework(ctx) {
  // Deep cave wall.
  const bands = ["#081411", "#0a1815", "#0b1a16", "#0a1714", "#091310"];
  for (let i = 0; i < 24; i += 1) {
    r(ctx, 0, i * 23, W, 24, bands[i % bands.length]);
  }
  const wallGrad = ctx.createLinearGradient(0, 0, 0, 540);
  wallGrad.addColorStop(0, "rgba(40, 75, 59, 0.12)");
  wallGrad.addColorStop(0.55, "rgba(0, 0, 0, 0)");
  wallGrad.addColorStop(1, "rgba(0, 0, 0, 0.45)");
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, W, H);

  // Massive back wall blocks.
  for (let row = 0; row < 8; row += 1) {
    for (let col = 0; col < 10; col += 1) {
      const x = col * 104 - (row % 2) * 46;
      const y = 34 + row * 57;
      const shade = hash(col, row, 6) > 0.55 ? "#12302a" : "#0e2621";
      if (hash(col, row, 14) > 0.8) continue;
      r(ctx, x + 2, y + 2, 98, 51, "#091713");
      r(ctx, x + 4, y + 4, 94, 46, shade);
      r(ctx, x + 5, y + 5, 91, 1, "rgba(86, 139, 113, 0.08)");
      r(ctx, x + 5, y + 47, 91, 2, "#07110e");
      if (hash(col, row, 22) > 0.7) {
        linePixels(ctx, x + 27, y + 8, x + 32, y + 23, "rgba(0, 0, 0, 0.24)");
        linePixels(ctx, x + 32, y + 23, x + 23, y + 34, "rgba(0, 0, 0, 0.19)");
      }
      for (let k = 0; k < 4; k += 1) {
        const sx = x + 8 + Math.floor(hash(k, col, row + 2) * 84);
        const sy = y + 7 + Math.floor(hash(k + 5, row, col + 8) * 36);
        r(ctx, sx, sy, 1, 1, "rgba(113, 164, 136, 0.14)");
      }
    }
  }

  // Central frieze and crown relief.
  r(ctx, 208, 25, 544, 65, "#08130f");
  r(ctx, 216, 31, 528, 52, "#0d211b");
  r(ctx, 226, 36, 508, 1, "rgba(220, 178, 93, 0.14)");
  r(ctx, 226, 79, 508, 1, "rgba(0, 0, 0, 0.6)");
  linePixels(ctx, 232, 66, 260, 43, "rgba(200, 160, 80, 0.2)");
  linePixels(ctx, 728, 66, 700, 43, "rgba(200, 160, 80, 0.2)");
  drawDiamond(ctx, 480, 52, 12, "#173c31");
  drawDiamond(ctx, 480, 52, 8, "#2a5b4a");
  drawDiamond(ctx, 480, 52, 4, "#b48d4c");
  r(ctx, 476, 47, 8, 10, "#d4a854");
  r(ctx, 478, 49, 4, 6, "#1e3128");

  // Side pilasters.
  for (const x of [184, 770]) {
    r(ctx, x - 4, 32, 35, 450, "#07100d");
    r(ctx, x, 36, 27, 440, "#122920");
    r(ctx, x + 4, 38, 19, 435, "#0b1b16");
    r(ctx, x + 6, 41, 2, 428, "rgba(109, 150, 123, 0.09)");
    r(ctx, x + 22, 41, 1, 428, "rgba(0, 0, 0, 0.38)");
    for (let y = 57; y < 455; y += 58) {
      r(ctx, x + 1, y, 25, 3, "#07100d");
      r(ctx, x + 5, y + 3, 18, 1, "rgba(194, 153, 78, 0.08)");
    }
    r(ctx, x - 5, 465, 37, 8, "#07100d");
  }

  // Hanging chains.
  for (const [x, length, seed] of [
    [250, 73, 1],
    [704, 94, 2],
    [785, 55, 3],
  ]) {
    for (let y = 34; y < 34 + length; y += 8) {
      const offset = y % 16 === 2 ? 1 : 0;
      r(ctx, x + offset, y, 2, 6, "rgba(146, 116, 62, 0.48)");
      r(ctx, x + 1 + offset, y + 2, 1, 2, "rgba(226, 185, 98, 0.3)");
    }
    r(ctx, x - 3, 34 + length, 8, 3, "rgba(132, 101, 53, 0.48)");
    if (hash(seed, 4) > 0.3) {
      drawDiamond(ctx, x + 1, 40 + length, 4, "rgba(163, 125, 60, 0.42)");
    }
  }

  // Tattered banners.
  for (const [x, color, length] of [
    [335, "#17382e", 78],
    [630, "#3b1a18", 65],
  ]) {
    r(ctx, x, 31, 2, 4, "#40351e");
    r(ctx, x - 17, 35, 36, 4, "#0a130f");
    r(ctx, x - 14, 39, 28, length, color);
    r(ctx, x - 14, 39, 28, 3, "rgba(228, 190, 105, 0.18)");
    for (let i = 0; i < 7; i += 1) {
      const cut = 3 + Math.floor(hash(i, x) * 7);
      r(ctx, x - 14 + i * 4, 39 + length, 4, -cut, color);
    }
    drawDiamond(ctx, x, 54, 6, "rgba(195, 155, 78, 0.25)");
    drawDiamond(ctx, x, 54, 3, "rgba(31, 67, 54, 0.75)");
  }

  // Cave ceiling silhouettes.
  for (let i = 0; i < 19; i += 1) {
    const x = i * 52 - 10;
    const depth = 7 + Math.floor(hash(i, 9) * 29);
    linePixels(ctx, x, 0, x + 21, depth, "#040b09");
    linePixels(ctx, x + 21, depth, x + 34, 0, "#040b09");
  }

  // Floor lanes.
  const laneTop = [96, 222, 348];
  for (let lane = 0; lane < 3; lane += 1) {
    const top = laneTop[lane];
    r(ctx, 150, top + 58, 760, 70, "#06100c");
    r(ctx, 156, top + 62, 748, 58, "#101e18");
    r(ctx, 172, top + 67, 720, 47, "#1a2b22");
    r(ctx, 188, top + 71, 690, 39, "#213529");
    r(ctx, 188, top + 111, 696, 8, "#07100c");
    r(ctx, 162, top + 56, 756, 4, "#07100c");
    r(ctx, 167, top + 57, 746, 1, "rgba(207, 166, 85, 0.26)");
    r(ctx, 203, top + 112, 660, 1, "rgba(207, 166, 85, 0.12)");
    for (let i = 0; i < 18; i += 1) {
      const x = 198 + i * 38 + (lane % 2) * 7;
      r(ctx, x, top + 73, 2, 36, "rgba(0, 0, 0, 0.13)");
      r(ctx, x + 3, top + 73 + ((i * 11) % 23), 34, 1, "rgba(0, 0, 0, 0.11)");
      r(ctx, x + 4, top + 74 + ((i * 11) % 23), 30, 1, "rgba(126, 159, 126, 0.035)");
    }
    for (let i = 0; i < 21; i += 1) {
      const x = 190 + Math.floor(hash(i, lane, 2) * 690);
      const y = top + 72 + Math.floor(hash(lane, i, 4) * 34);
      r(ctx, x, y, 1 + Math.floor(hash(i, 7) * 3), 1, "rgba(193, 183, 139, 0.09)");
    }
    // Bronze edge strips.
    r(ctx, 169, top + 100, 738, 2, "rgba(115, 82, 37, 0.3)");
    r(ctx, 170, top + 102, 736, 1, "rgba(227, 187, 100, 0.08)");
    // Void gaps under lanes.
    for (let i = 0; i < 3; i += 1) {
      const x = 280 + i * 210;
      r(ctx, x, top + 120, 58 + i * 13, 1, "rgba(58, 119, 95, 0.13)");
      r(ctx, x + 9, top + 123, 32, 1, "rgba(58, 119, 95, 0.08)");
    }
  }

  // Board sigils on the floor.
  for (const x of TILE_X) {
    for (const laneY of LANE_Y) {
      drawDiamond(ctx, x, laneY + 50, 22, "rgba(6, 13, 10, 0.32)");
      drawDiamond(ctx, x, laneY + 50, 17, "rgba(90, 122, 96, 0.12)");
      drawDiamond(ctx, x, laneY + 50, 11, "rgba(205, 169, 93, 0.08)");
      r(ctx, x - 2, laneY + 48, 5, 5, "rgba(6, 13, 10, 0.38)");
      r(ctx, x - 1, laneY + 49, 3, 3, "rgba(201, 168, 97, 0.13)");
    }
  }

  // Foreground debris.
  for (let i = 0; i < 55; i += 1) {
    const x = Math.floor(hash(i, 2, 8) * W);
    const y = 470 + Math.floor(hash(i, 5, 2) * 68);
    const w = 2 + Math.floor(hash(i, 7, 3) * 13);
    r(ctx, x, y, w, 1 + Math.floor(hash(i, 3, 1) * 3), "rgba(3, 8, 6, 0.55)");
  }
}

function drawVault(ctx, time, hpRatio) {
  const pulse = 0.5 + Math.sin(time * 2.2) * 0.5;
  const low = hpRatio <= 0.28;
  r(ctx, 17, 79, 163, 430, "#06100c");
  r(ctx, 22, 84, 153, 418, "#14271f");
  r(ctx, 27, 89, 143, 407, "#0a1813");

  // Vault frame.
  r(ctx, 37, 111, 18, 350, "#06100c");
  r(ctx, 39, 114, 14, 344, "#3a2c19");
  r(ctx, 42, 118, 8, 336, "#8b6734");
  r(ctx, 44, 122, 2, 328, "#d8ad5a");
  r(ctx, 56, 104, 108, 17, "#06100c");
  r(ctx, 60, 107, 100, 11, "#4a351c");
  r(ctx, 64, 109, 92, 3, "#bd8e45");
  r(ctx, 62, 122, 94, 324, "#07100d");
  r(ctx, 68, 126, 82, 314, "#0c1d18");

  // Three sealed doors aligned to lanes.
  for (let lane = 0; lane < 3; lane += 1) {
    const cy = LANE_Y[lane] - 14;
    r(ctx, 118, cy - 31, 28, 74, "#05100c");
    r(ctx, 121, cy - 28, 22, 68, lane === 1 ? "#173d32" : "#102a23");
    r(ctx, 122, cy - 27, 20, 1, "#6a5330");
    r(ctx, 127, cy - 22, 10, 55, "#081611");
    r(ctx, 129, cy - 18, 6, 43, lane === 1 ? "#194b3d" : "#0d2921");
    r(ctx, 131, cy - 12, 2, 26, low ? "#d5594a" : "#66c7ab");
    for (let y = cy - 26; y < cy + 38; y += 8) {
      r(ctx, 121, y, 22, 1, "rgba(191, 152, 78, 0.17)");
    }
    drawDiamond(ctx, 132, cy + 13, 4, low ? "rgba(227, 92, 79, 0.7)" : "rgba(102, 220, 186, 0.62)");
  }

  // Central heart lock.
  const cx = 84;
  const cy = 269;
  drawDiamond(ctx, cx, cy, 34, "#05100c");
  drawDiamond(ctx, cx, cy, 28, "#6a512b");
  drawDiamond(ctx, cx, cy, 23, "#1d3b31");
  drawDiamond(ctx, cx, cy, 16, "#0b1d17");
  const glow = low ? "#e85d4e" : "#78e4c3";
  const glow2 = low ? "#7d221d" : "#2d8e75";
  ctx.save();
  ctx.globalAlpha = 0.12 + pulse * 0.15;
  drawDiamond(ctx, cx, cy, 43 + Math.round(pulse * 5), glow2);
  ctx.restore();
  // Heart shape.
  r(ctx, cx - 12, cy - 11, 10, 7, glow);
  r(ctx, cx + 2, cy - 11, 10, 7, glow);
  r(ctx, cx - 15, cy - 6, 30, 12, glow);
  r(ctx, cx - 11, cy + 5, 22, 7, glow);
  r(ctx, cx - 7, cy + 11, 14, 5, glow);
  r(ctx, cx - 3, cy + 15, 6, 4, glow);
  r(ctx, cx - 9, cy - 8, 5, 5, "#f4f1c7");
  r(ctx, cx + 1, cy - 12, 3, 4, "#f4f1c7");
  r(ctx, cx - 3, cy - 2, 6, 3, "#f4f1c7");
  // Chain cross.
  r(ctx, cx - 36, cy - 2, 16, 3, "#3d2c17");
  r(ctx, cx + 21, cy - 2, 18, 3, "#3d2c17");
  drawDiamond(ctx, cx - 22, cy - 1, 5, "#a57b3d");
  drawDiamond(ctx, cx + 24, cy - 1, 5, "#a57b3d");

  // Lower inscription plate.
  r(ctx, 64, 438, 70, 22, "#06100c");
  r(ctx, 68, 441, 62, 16, "#2b2215");
  r(ctx, 72, 445, 54, 2, "rgba(221, 184, 100, 0.33)");
  for (let x = 78; x < 120; x += 8) r(ctx, x, 450, 4, 1, "rgba(218, 178, 92, 0.24)");
  r(ctx, 88, 454, 20, 1, "rgba(218, 178, 92, 0.15)");

  // Chained skulls.
  r(ctx, 108, 90, 2, 20, "#5a4828");
  r(ctx, 101, 109, 16, 12, "#07100c");
  r(ctx, 104, 110, 10, 8, "#b9b18f");
  r(ctx, 106, 112, 2, 2, "#0b1a15");
  r(ctx, 111, 112, 2, 2, "#0b1a15");
  r(ctx, 108, 116, 2, 1, "#0b1a15");

  // Damage cracks.
  if (hpRatio < 0.7) {
    linePixels(ctx, 66, 150, 79, 192, "#2a1711");
    linePixels(ctx, 79, 192, 73, 208, "#2a1711");
  }
  if (hpRatio < 0.42) {
    linePixels(ctx, 140, 353, 125, 375, "#3b1712");
    linePixels(ctx, 125, 375, 128, 404, "#3b1712");
    linePixels(ctx, 125, 375, 112, 383, "#32140f");
  }
  if (low) {
    ctx.save();
    ctx.globalAlpha = 0.12 + pulse * 0.14;
    r(ctx, 22, 84, 153, 418, "#a6302a");
    ctx.restore();
  }
}

function drawGate(ctx, time) {
  // Right gate architecture.
  r(ctx, 866, 62, 94, 446, "#06100d");
  r(ctx, 872, 67, 82, 434, "#13231c");
  r(ctx, 878, 75, 70, 419, "#0a1511");
  r(ctx, 880, 71, 68, 5, "#3e2c18");
  r(ctx, 886, 74, 56, 2, "#9a7136");
  for (let lane = 0; lane < 3; lane += 1) {
    const cy = LANE_Y[lane] - 16;
    r(ctx, 883, cy - 34, 63, 92, "#05100c");
    r(ctx, 888, cy - 29, 53, 84, "#111f18");
    r(ctx, 893, cy - 24, 43, 77, "#080f0d");
    r(ctx, 897, cy - 20, 35, 69, "#20121a");
    r(ctx, 900, cy - 15, 29, 62, "#3d1520");
    const open = 0.12 + (Math.sin(time * 1.8 + lane * 1.7) + 1) * 0.04;
    ctx.save();
    ctx.globalAlpha = open;
    r(ctx, 902, cy - 11, 25, 55, "#bd4051");
    ctx.restore();
    for (let y = cy - 23; y < cy + 48; y += 9) {
      r(ctx, 888, y, 53, 1, "rgba(134, 92, 46, 0.25)");
    }
    drawDiamond(ctx, 914, cy - 29, 7, "#9a762f");
    drawDiamond(ctx, 914, cy - 29, 3, "#5e2428");
  }
  r(ctx, 880, 474, 68, 7, "#07100c");
  r(ctx, 884, 476, 59, 2, "#3f2e18");

  // Red lanterns.
  for (let lane = 0; lane < 3; lane += 1) {
    const cy = LANE_Y[lane] - 67;
    r(ctx, 927, cy - 17, 1, 18, "#54401f");
    r(ctx, 921, cy, 14, 4, "#1a0d0a");
    r(ctx, 922, cy + 4, 12, 10, "#7e2526");
    r(ctx, 924, cy + 6, 8, 6, "#d04b40");
    r(ctx, 926, cy + 7, 4, 3, "#f7c06d");
    r(ctx, 925, cy + 14, 6, 2, "#451714");
  }
}

function drawTorches(ctx, time) {
  const torches = [
    [205, 112],
    [744, 108],
    [205, 360],
    [744, 361],
  ];
  for (let i = 0; i < torches.length; i += 1) {
    const [x, y] = torches[i];
    const flicker = Math.sin(time * 8 + i * 2.3) * 2 + Math.sin(time * 13 + i) * 1;
    r(ctx, x - 2, y + 5, 5, 16, "#1c140b");
    r(ctx, x, y + 7, 1, 12, "#b78946");
    r(ctx, x - 4, y + 2, 9, 3, "#2b1d0e");
    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = "#f4a64b";
    ctx.beginPath();
    ctx.arc(x, y - 6, 24 + flicker, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    r(ctx, x - 3, y - 3, 7, 7, "#6f2b1b");
    r(ctx, x - 2, y - 7 - flicker, 5, 8, "#d36a2d");
    r(ctx, x - 1, y - 10 - flicker, 3, 7, "#f2ad4f");
    r(ctx, x, y - 8 - flicker, 1, 4, "#ffe29a");
    if (hash(i, Math.floor(time * 12), 2) > 0.68) {
      r(ctx, x - 5 + Math.round(flicker), y - 15, 1, 2, "#f4ad4d");
    }
  }
}

function drawAmbient(ctx, time) {
  // Mist streamers in the gap between lanes.
  for (let band = 0; band < 2; band += 1) {
    const baseY = 215 + band * 126;
    ctx.save();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = band === 0 ? "#68bca1" : "#6d9b86";
    for (let i = 0; i < 13; i += 1) {
      const drift = ((time * (4 + band) + i * 71) % 1100) - 80;
      const x = 150 + ((drift + i * 47) % 760);
      const w = 70 + hash(i, band, 2) * 130;
      ctx.fillRect(Math.round(x), Math.round(baseY + Math.sin(time * 0.4 + i) * 5), Math.round(w), 3);
    }
    ctx.restore();
  }

  // Dust motes.
  for (let i = 0; i < 58; i += 1) {
    const speed = 3 + hash(i, 2, 1) * 9;
    const x = 170 + ((hash(i, 1, 5) * 790 + time * speed) % 790);
    const y = 82 + hash(i, 9, 2) * 420 + Math.sin(time * 0.45 + i) * 12;
    const alpha = 0.12 + hash(i, 3, 4) * 0.35;
    ctx.globalAlpha = alpha;
    r(ctx, x, y, 1 + (hash(i, 4) > 0.83 ? 1 : 0), 1, i % 5 === 0 ? "#f3d58b" : "#87c5ac");
    ctx.globalAlpha = 1;
  }

  // Lower foreground fog.
  const fog = ctx.createLinearGradient(0, 435, 0, 540);
  fog.addColorStop(0, "rgba(13, 35, 28, 0)");
  fog.addColorStop(1, "rgba(4, 11, 9, 0.72)");
  ctx.fillStyle = fog;
  ctx.fillRect(0, 435, W, 105);
}

function drawSelectionTile(ctx, x, y, color, alpha = 1, dashed = false) {
  ctx.save();
  ctx.globalAlpha = alpha;
  const top = y - 23;
  r(ctx, x - 45, top, 2, 55, color);
  r(ctx, x + 43, top, 2, 55, color);
  r(ctx, x - 45, top, 18, 1, color);
  r(ctx, x + 27, top, 18, 1, color);
  r(ctx, x - 45, top + 54, 12, 1, color);
  r(ctx, x + 33, top + 54, 12, 1, color);
  if (!dashed) {
    drawDiamond(ctx, x, y + 40, 18, color);
    drawDiamond(ctx, x, y + 40, 13, "rgba(6, 16, 13, 0.75)");
  }
  ctx.restore();
}

function drawStar(ctx, x, y, color) {
  r(ctx, x, y - 4, 1, 9, color);
  r(ctx, x - 4, y, 9, 1, color);
  r(ctx, x - 2, y - 2, 5, 5, color);
  r(ctx, x - 1, y - 1, 3, 3, "#fff2b6");
}

export class BattleRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ctx.imageSmoothingEnabled = false;
    this.background = createCanvas(W, H);
    drawStonework(this.background.ctx);
    this.hoverTile = null;
    this.drag = null;
    this.hoveredUnitId = null;
    this.hoveredEnemyId = null;
    this.pointer = { x: -1, y: -1, inside: false };
    this.mouseWorld = { x: -1, y: -1 };
  }

  setPointer(x, y, inside = true) {
    this.mouseWorld.x = x;
    this.mouseWorld.y = y;
    this.pointer = { x, y, inside };
    this.hoverTile = inside ? this.hitTestTile(x, y) : null;
    this.hoveredUnitId = inside ? this.hitTestUnit(x, y)?.id || null : null;
    this.hoveredEnemyId = inside ? this.hitTestEnemy(x, y)?.id || null : null;
  }

  setDrag(drag) {
    this.drag = drag;
  }

  hitTestTile(x, y) {
    for (let lane = 0; lane < 3; lane += 1) {
      for (let col = 0; col < 3; col += 1) {
        const cx = TILE_X[col];
        const cy = LANE_Y[lane] + 25;
        if (x >= cx - 54 && x <= cx + 54 && y >= cy - 49 && y <= cy + 53) return { lane, col };
      }
    }
    return null;
  }

  hitTestUnit(x, y) {
    const units = gameRef?.state?.units || [];
    for (let i = units.length - 1; i >= 0; i -= 1) {
      const unit = units[i];
      if (Math.abs(x - unit.x) < 38 && y > unit.y - 32 && y < unit.y + 64) return unit;
    }
    return null;
  }

  hitTestEnemy(x, y) {
    const enemies = gameRef?.state?.enemies || [];
    for (let i = enemies.length - 1; i >= 0; i -= 1) {
      const enemy = enemies[i];
      if (enemy.dead) continue;
      const scale = enemy.boss ? (enemy.finalBoss ? 2.3 : 2.2) : 2.5;
      const halfWidth = (enemy.def.finalBoss ? 40 : enemy.boss ? 34 : 28) * 0.8;
      if (Math.abs(x - enemy.x) < halfWidth + 8 && y > enemy.y - scale * 34 && y < enemy.y + 54) return enemy;
    }
    return null;
  }

  setGame(game) {
    gameRef = game;
  }

  render(game, time) {
    gameRef = game;
    const ctx = this.ctx;
    const state = game.state;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(this.background.canvas, 0, 0);

    const bossActive = state.enemies.some((enemy) => enemy.boss && !enemy.dead);
    if (bossActive) {
      ctx.save();
      ctx.globalAlpha = 0.09 + Math.sin(time * 1.4) * 0.025;
      ctx.fillStyle = "#b5302d";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    drawVault(ctx, time, state.coreMax ? state.coreHp / state.coreMax : 1);
    drawGate(ctx, time);
    drawTorches(ctx, time);
    drawAmbient(ctx, time);

    if (state.phase === "prep" || state.phase === "transition") {
      this.drawTiles(ctx, state);
    }

    this.drawCoreEnergy(ctx, state, time);
    this.drawUnits(ctx, state, time);
    this.drawEnemies(ctx, state, time);
    this.drawProjectiles(ctx, state);
    this.drawEffects(ctx, state, time);
    this.drawParticles(ctx, state);
    this.drawFloaters(ctx, state);

    if (state.phase === "prep" && state.units.length === 0) {
      this.drawEmptyBattlefieldHint(ctx, time);
    }

    if (this.drag?.unit) {
      const unit = this.drag.unit;
      const sprite = getUnitSprite(unit.type, Math.floor(time * 5) % 2, unit.branch);
      ctx.save();
      ctx.globalAlpha = 0.28;
      drawSprite(ctx, sprite, unit.x, LANE_Y[unit.lane] + 52, 3);
      ctx.restore();
    }

    this.drawHover(ctx, game, time);
  }

  drawTiles(ctx, state) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    for (let lane = 0; lane < 3; lane += 1) {
      for (let col = 0; col < 3; col += 1) {
        const occupied = state.units.some((unit) => unit.lane === lane && unit.col === col);
        const hovered = this.hoverTile?.lane === lane && this.hoverTile?.col === col;
        const dragging = this.drag?.unit;
        if (!occupied || hovered || dragging) {
          drawDiamond(ctx, TILE_X[col], LANE_Y[lane] + 49, hovered ? 17 : 13, hovered ? "rgba(124, 231, 201, 0.43)" : "rgba(112, 152, 119, 0.16)");
          r(ctx, TILE_X[col] - 3, LANE_Y[lane] + 34, 7, 1, hovered ? "#7ce7c9" : "rgba(200, 169, 98, 0.17)");
          r(ctx, TILE_X[col] - 3, LANE_Y[lane] + 64, 7, 1, hovered ? "#7ce7c9" : "rgba(200, 169, 98, 0.17)");
        }
      }
    }
    ctx.restore();
    if (this.hoverTile && !this.drag) {
      drawSelectionTile(ctx, TILE_X[this.hoverTile.col], LANE_Y[this.hoverTile.lane] + 30, "rgba(118, 219, 188, 0.38)", 0.65);
    }
    if (this.drag?.unit && this.hoverTile) {
      drawSelectionTile(ctx, TILE_X[this.hoverTile.col], LANE_Y[this.hoverTile.lane] + 30, "rgba(236, 190, 96, 0.8)", 0.85);
    }
  }

  drawCoreEnergy(ctx, state, time) {
    const ratio = state.coreMax ? state.coreHp / state.coreMax : 1;
    const cx = 84;
    const cy = 269;
    const pulse = (Math.sin(time * 3) + 1) / 2;
    ctx.save();
    ctx.globalAlpha = 0.055 + pulse * 0.035 + (1 - ratio) * 0.08;
    ctx.fillStyle = ratio <= 0.28 ? "#ea5c4a" : "#6de1bd";
    const radius = 82 + Math.sin(time * 2.4) * 7;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Energy strands toward the doors.
    for (let lane = 0; lane < 3; lane += 1) {
      const targetY = LANE_Y[lane] - 14;
      const phase = (time * 17 + lane * 31) % 100;
      ctx.globalAlpha = 0.18;
      for (let i = 0; i < 3; i += 1) {
        const t = ((phase + i * 33) % 100) / 100;
        const x = 104 + t * 26;
        const y = cy + (targetY - cy) * t + Math.sin(time * 4 + i) * 2;
        r(ctx, x, y, 1, 1, ratio <= 0.28 ? "#f47162" : "#a8f4df");
      }
      ctx.globalAlpha = 1;
    }
  }

  drawUnits(ctx, state, time) {
    const sorted = [...state.units].sort((a, b) => a.lane - b.lane || a.x - b.x);
    for (const unit of sorted) {
      if (unit.dead) continue;
      const def = UNIT_DEFS[unit.type];
      const isSelected = state.selectedUnitId === unit.id;
      const isHovered = this.hoveredUnitId === unit.id;
      const baseY = LANE_Y[unit.lane] + 52;
      const bob = Math.sin(time * 2.7 + unit.id * 0.9 + (unit.bobOffset || 0)) * 1.4;
      const lunge = Math.sin(Math.max(0, unit.attackPulse) * Math.PI) * 5;
      const sprite = getUnitSprite(unit.type, Math.floor(time * 2.8 + unit.id) % 2, unit.branch);
      const hit = unit.hitFlash > 0;

      // Pixel shadow.
      ctx.save();
      ctx.globalAlpha = 0.35;
      for (let i = 0; i < 5; i += 1) {
        r(ctx, unit.x - 24 + i * 3, baseY - 2, 45 - i * 5, 4, "#030907");
      }
      ctx.restore();

      if (isSelected || isHovered) {
        ctx.save();
        ctx.globalAlpha = isSelected ? 0.7 : 0.35;
        drawDiamond(ctx, unit.x, baseY - 2, isSelected ? 30 : 23, isSelected ? "#d9ad58" : "#638b76");
        drawDiamond(ctx, unit.x, baseY - 2, isSelected ? 22 : 17, "#07100d");
        ctx.restore();
      }

      // Class halo for prism.
      if (unit.type === "prism") {
        ctx.save();
        ctx.globalAlpha = 0.1 + Math.sin(time * 3) * 0.03;
        ctx.fillStyle = "#ffe7a1";
        ctx.beginPath();
        ctx.arc(unit.x, baseY - 35, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      drawSprite(ctx, sprite, unit.x + lunge, baseY + bob, 3, {
        flash: hit ? "rgba(255, 248, 221, 0.9)" : null,
      });

      // Rank stars.
      const starCount = unit.rank;
      const starWidth = starCount * 8;
      for (let i = 0; i < starCount; i += 1) {
        drawStar(ctx, unit.x - starWidth / 2 + 4 + i * 8, baseY - 79 + bob, i >= 4 ? "#f8dd89" : "#d8ad58");
      }

      // Health and shield.
      const showBar = unit.hp < unit.maxHp || unit.shield > 0 || isHovered || isSelected;
      if (showBar) {
        const width = 36;
        const hx = Math.round(unit.x - width / 2);
        const hy = Math.round(baseY + 5);
        r(ctx, hx, hy, width, 4, "#07100d");
        const hpRatio = clamp(unit.hp / unit.maxHp, 0, 1);
        r(ctx, hx + 1, hy + 1, Math.round((width - 2) * hpRatio), 2, hpRatio < 0.3 ? "#d65b4c" : "#65c5a8");
        if (unit.shield > 0) {
          const shieldRatio = clamp(unit.shield / unit.maxHp, 0, 1);
          r(ctx, hx + 1, hy - 2, Math.round((width - 2) * shieldRatio), 2, "#d3bd82");
        }
        if (isSelected) {
          r(ctx, hx - 2, hy - 2, 2, 8, "#d9ad58");
          r(ctx, hx + width, hy - 2, 2, 8, "#d9ad58");
        }
      }

      if (unit.branch) {
        const branch = def.branches.find((entry) => entry.id === unit.branch);
        if (branch) {
          ctx.save();
          ctx.globalAlpha = 0.4;
          r(ctx, unit.x - 2, baseY - 55, 4, 4, unit.type === "shield" ? "#f0dfab" : def.color);
          ctx.restore();
        }
      }
    }
  }

  drawEnemies(ctx, state, time) {
    const sorted = [...state.enemies]
      .filter((enemy) => !enemy.dead)
      .sort((a, b) => a.lane - b.lane || b.x - a.x);
    for (const enemy of sorted) {
      const scale = enemy.finalBoss ? 2.35 : enemy.boss ? 2.2 : enemy.type === "brute" ? 2.55 : 2.45;
      const baseY = LANE_Y[enemy.lane] + 54;
      const bob = Math.sin(time * (enemy.boss ? 1.5 : 5.4) + enemy.id) * (enemy.boss ? 1.2 : 1.6);
      const lunge = Math.sin(Math.max(0, enemy.attackPulse) * Math.PI) * (enemy.boss ? 5 : 3);
      const sprite = getEnemySprite(enemy.type, Math.floor(time * 5.6 + enemy.id) % 2);
      const flash = enemy.hitFlash > 0 ? "rgba(255, 236, 211, 0.9)" : null;
      ctx.save();
      ctx.globalAlpha = 0.35;
      r(ctx, enemy.x - 25, baseY - 1, 50, 4, "#020706");
      ctx.restore();

      if (enemy.boss) {
        const auraColor = enemy.finalBoss ? "#d64a3f" : "#b5843e";
        ctx.save();
        ctx.globalAlpha = 0.09 + Math.sin(time * 2.4) * 0.025;
        ctx.fillStyle = auraColor;
        ctx.beginPath();
        ctx.ellipse(enemy.x, baseY - 44, 56, 60, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      drawSprite(ctx, sprite, enemy.x - lunge, baseY + bob, scale, {
        flip: true,
        flash,
      });

      if (enemy.stun > 0) {
        drawPixelStar(ctx, enemy.x, baseY - sprite.height * scale - 8, 5, "#ffe7a3");
      }
      if (!enemy.boss) {
        const width = enemy.type === "brute" ? 38 : enemy.type === "knight" ? 34 : 28;
        const hx = Math.round(enemy.x - width / 2);
        const hy = Math.round(baseY - sprite.height * scale - 4);
        r(ctx, hx, hy, width, 4, "#07100d");
        const ratio = clamp(enemy.hp / enemy.maxHp, 0, 1);
        r(ctx, hx + 1, hy + 1, Math.max(1, Math.round((width - 2) * ratio)), 2, ratio < 0.3 ? "#d95b4c" : "#caa852");
        if (enemy.burn > 0) r(ctx, hx, hy - 2, Math.round((width - 2) * clamp(enemy.burn / 4, 0, 1)), 1, "#e6813d");
        if (enemy.poison > 0) r(ctx, hx, hy - 3, Math.round((width - 2) * clamp(enemy.poison / 4, 0, 1)), 1, "#a084c9");
        if (enemy.weaken > 0) {
          r(ctx, hx + width + 3, hy, 1, 4, "#b7a3df");
        }
      }

      // Small enemy-type marker for readability.
      if (!enemy.boss && this.hoveredEnemyId === enemy.id) {
        drawSelectionTile(ctx, enemy.x, baseY - 45, "rgba(213, 112, 92, 0.44)", 0.7, true);
      }
    }
  }

  drawProjectiles(ctx, state) {
    for (const projectile of state.projectiles) {
      if (projectile.kind === "arrow") {
        const angle = Math.atan2(projectile.ty - projectile.y, projectile.tx - projectile.x);
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        for (let i = 0; i < 4; i += 1) {
          const t = i * 4;
          r(ctx, projectile.x - dx * t, projectile.y - dy * t, 2, 2, i === 0 ? "#f4eccd" : "rgba(214, 208, 174, 0.45)");
        }
        r(ctx, projectile.x + 3, projectile.y - 2, 5, 1, "#d6c7a0");
        r(ctx, projectile.x + 7, projectile.y - 3, 2, 2, "#e8e1c2");
        for (const point of projectile.trail) {
          ctx.globalAlpha = 0.18;
          r(ctx, point.x, point.y, 1, 1, "#eee6ca");
        }
        ctx.globalAlpha = 1;
      } else if (projectile.kind === "flask") {
        ctx.save();
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = projectile.color;
        ctx.beginPath();
        ctx.arc(projectile.x, projectile.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        r(ctx, projectile.x - 4, projectile.y - 4, 8, 8, "#0a1b16");
        r(ctx, projectile.x - 3, projectile.y - 3, 6, 6, projectile.color);
        r(ctx, projectile.x - 1, projectile.y - 3, 2, 2, "#d5ffe9");
        r(ctx, projectile.x - 4, projectile.y + 4, 8, 1, "#6fcfb1");
      } else if (projectile.kind === "hex") {
        ctx.save();
        ctx.globalAlpha = 0.15;
        ctx.fillStyle = projectile.color;
        ctx.beginPath();
        ctx.arc(projectile.x, projectile.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        drawDiamond(ctx, projectile.x, projectile.y, 6, projectile.color);
        r(ctx, projectile.x - 1, projectile.y - 1, 3, 3, "#f3dbff");
      }
    }
  }

  drawEffects(ctx, state, time) {
    for (const effect of state.effects) {
      const p = 1 - effect.life / effect.maxLife;
      switch (effect.type) {
        case "summon": {
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.75;
          const radius = 12 + p * 44;
          drawDiamond(ctx, effect.x, effect.y + 34, Math.round(radius), effect.color);
          drawDiamond(ctx, effect.x, effect.y + 34, Math.max(1, Math.round(radius - 4)), "#07100d");
          for (let i = 0; i < 4; i += 1) {
            const angle = (p * 9 + i * Math.PI / 2) % (Math.PI * 2);
            r(ctx, effect.x + Math.cos(angle) * radius, effect.y + 32 + Math.sin(angle) * radius * 0.4, 2, 2, "#d9f8e8");
          }
          ctx.restore();
          r(ctx, effect.x - 10, effect.y - 104 + p * 65, 20, 2, "rgba(185, 250, 224, 0.45)");
          break;
        }
        case "devour": {
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.8;
          for (let i = 0; i < 10; i += 1) {
            const angle = p * 6 + i * 0.63;
            const radius = 38 * (1 - p) + 4;
            r(ctx, effect.x + Math.cos(angle) * radius, effect.y + 26 + Math.sin(angle) * radius * 0.45, 2, 2, i % 3 === 0 ? "#ffe4a0" : effect.color);
          }
          drawDiamond(ctx, effect.x, effect.y + 27, Math.round(24 * (1 - p) + 6), effect.color);
          ctx.restore();
          break;
        }
        case "slash":
        case "enemySlash": {
          ctx.save();
          ctx.globalAlpha = 1 - p;
          linePixels(ctx, effect.x, effect.y, effect.x2, effect.y2, effect.color, 2);
          linePixels(ctx, effect.x + 2, effect.y + 3, effect.x2 - 2, effect.y2 + 3, effect.color, 1);
          if (p < 0.5) drawPixelStar(ctx, effect.x2, effect.y2, 3, "#fff3c5");
          ctx.restore();
          break;
        }
        case "beam": {
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.95;
          jaggedLine(ctx, effect.x, effect.y, effect.x2, effect.y2, 7, 13, effect.color, effect.x + effect.y, 2);
          jaggedLine(ctx, effect.x, effect.y, effect.x2, effect.y2, 7, 13, "#ffffff", effect.x + effect.y + 8, 1);
          drawPixelStar(ctx, effect.x2, effect.y2, 4, effect.color);
          ctx.restore();
          break;
        }
        case "explosion": {
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.77;
          drawDiamond(ctx, effect.x, effect.y, Math.round(10 + p * effect.radius), effect.color);
          drawDiamond(ctx, effect.x, effect.y, Math.max(1, Math.round((10 + p * effect.radius) * 0.62)), "rgba(7, 16, 13, 0.72)");
          for (let i = 0; i < 12; i += 1) {
            const angle = i * 0.58;
            const radius = 8 + p * effect.radius * 1.2;
            r(ctx, effect.x + Math.cos(angle) * radius, effect.y + Math.sin(angle) * radius * 0.55, 2 + (i % 2), 2, i % 2 ? "#d3ffe9" : effect.color);
          }
          ctx.restore();
          break;
        }
        case "impact": {
          ctx.save();
          ctx.globalAlpha = 1 - p;
          drawPixelStar(ctx, effect.x, effect.y, Math.round(4 + p * 5), effect.color);
          for (let i = 0; i < 4; i += 1) {
            const angle = i * Math.PI / 2 + 0.3;
            linePixels(ctx, effect.x, effect.y, effect.x + Math.cos(angle) * (8 + p * 9), effect.y + Math.sin(angle) * (8 + p * 9), effect.color, 1);
          }
          ctx.restore();
          break;
        }
        case "death": {
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.3;
          ctx.fillStyle = effect.color;
          ctx.beginPath();
          ctx.ellipse(effect.x, effect.y, 10 + p * 35, 8 + p * 18, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          break;
        }
        case "coreHit": {
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.7;
          for (let i = 0; i < 7; i += 1) {
            const angle = i * 0.9 + 0.4;
            linePixels(ctx, 154, effect.y, 154 + Math.cos(angle) * (18 + p * 30), effect.y + Math.sin(angle) * (15 + p * 24), effect.color, 2);
          }
          ctx.restore();
          break;
        }
        case "enemySpawn": {
          ctx.save();
          ctx.globalAlpha = (1 - p) * 0.7;
          drawDiamond(ctx, effect.x, effect.y, Math.round(7 + p * 28), effect.color);
          for (let i = 0; i < 8; i += 1) {
            const angle = i * 0.78;
            r(ctx, effect.x + Math.cos(angle) * (12 + p * 32), effect.y + Math.sin(angle) * (8 + p * 19), 2, 2, i % 2 ? "#c0dcc6" : effect.color);
          }
          ctx.restore();
          break;
        }
        case "spark": {
          drawPixelStar(ctx, effect.x, effect.y, Math.round(3 + (1 - p) * 3), effect.color);
          break;
        }
        default:
          break;
      }
    }
  }

  drawParticles(ctx, state) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
      r(ctx, particle.x, particle.y, particle.size, particle.size, particle.color);
    }
    ctx.globalAlpha = 1;
  }

  drawFloaters(ctx, state) {
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const floater of state.floaters) {
      const alpha = clamp(floater.life / floater.maxLife, 0, 1);
      ctx.globalAlpha = alpha;
      ctx.font = `${floater.size}px "Fusion Pixel", monospace`;
      ctx.fillStyle = "#04100c";
      ctx.fillText(floater.text, floater.x + 1, floater.y + 2);
      ctx.fillStyle = floater.color;
      ctx.fillText(floater.text, floater.x, floater.y);
    }
    ctx.restore();
  }

  drawHover(ctx, game, time) {
    if (!this.pointer.inside || this.drag) return;
    if (this.hoveredEnemyId) {
      const enemy = game.state.enemies.find((entry) => entry.id === this.hoveredEnemyId);
      if (!enemy) return;
      ctx.save();
      ctx.globalAlpha = 0.5;
      drawDiamond(ctx, enemy.x, LANE_Y[enemy.lane] + 49, 24, "rgba(211, 101, 82, 0.45)");
      ctx.restore();
    }
  }

  drawEmptyBattlefieldHint(ctx, time) {
    const alpha = 0.2 + Math.sin(time * 1.8) * 0.06;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '11px "Fusion Pixel", monospace';
    ctx.fillStyle = "#d8c89f";
    ctx.textAlign = "center";
    ctx.fillText("命运尚未派遣守军", 474, 276);
    ctx.globalAlpha = alpha * 0.6;
    ctx.fillStyle = "#7ca994";
    ctx.fillText("拉下拉杆，让轮盘决定第一批死者", 474, 294);
    ctx.restore();
  }
}

let gameRef = null;
