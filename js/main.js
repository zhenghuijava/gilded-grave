import { ACHIEVEMENTS } from "./data.js";
import { game } from "./game.js";
import { BattleRenderer } from "./render.js";
import { UI } from "./ui.js";
import { applyIconStyles } from "./sprites.js";
import { audio } from "./audio.js";

game.setAchievementData(ACHIEVEMENTS);

const battleCanvas = document.getElementById("battleCanvas");
const ambientCanvas = document.getElementById("ambientCanvas");
const renderer = new BattleRenderer(battleCanvas);
const ui = new UI(game, renderer);
const ambientCtx = ambientCanvas.getContext("2d");
ambientCtx.imageSmoothingEnabled = false;

applyIconStyles(document);

const motes = Array.from({ length: 58 }, (_, index) => ({
  x: Math.random() * 480,
  y: Math.random() * 270,
  speed: 1 + Math.random() * 4,
  phase: Math.random() * Math.PI * 2,
  size: Math.random() > 0.87 ? 2 : 1,
  color: index % 9 === 0 ? "#ddb465" : index % 4 === 0 ? "#7ad1b6" : "#496f60",
  alpha: 0.12 + Math.random() * 0.42,
}));

const wisps = Array.from({ length: 8 }, (_, index) => ({
  x: 40 + Math.random() * 400,
  y: 55 + Math.random() * 180,
  speed: 2 + Math.random() * 5,
  amplitude: 4 + Math.random() * 12,
  phase: Math.random() * Math.PI * 2,
  size: index % 3 === 0 ? 2 : 1,
}));

function drawAmbient(time) {
  const width = ambientCanvas.width;
  const height = ambientCanvas.height;
  ambientCtx.clearRect(0, 0, width, height);
  ambientCtx.globalCompositeOperation = "source-over";

  const vignette = ambientCtx.createRadialGradient(width * 0.58, height * 0.38, 18, width * 0.58, height * 0.38, width * 0.66);
  vignette.addColorStop(0, "rgba(35, 82, 65, 0.08)");
  vignette.addColorStop(0.56, "rgba(4, 12, 9, 0.02)");
  vignette.addColorStop(1, "rgba(0, 0, 0, 0.42)");
  ambientCtx.fillStyle = vignette;
  ambientCtx.fillRect(0, 0, width, height);

  for (const mote of motes) {
    mote.x += mote.speed * 0.012;
    mote.y -= mote.speed * 0.004;
    if (mote.x > width + 8) mote.x = -8;
    if (mote.y < -8) mote.y = height + 8;
    const flicker = 0.68 + Math.sin(time * 1.8 + mote.phase) * 0.32;
    ambientCtx.globalAlpha = mote.alpha * flicker;
    ambientCtx.fillStyle = mote.color;
    ambientCtx.fillRect(Math.round(mote.x), Math.round(mote.y), mote.size, mote.size);
  }

  for (const wisp of wisps) {
    wisp.x += wisp.speed * 0.008;
    if (wisp.x > width + 10) wisp.x = -10;
    const y = wisp.y + Math.sin(time * 0.5 + wisp.phase) * wisp.amplitude;
    ambientCtx.globalAlpha = 0.08 + Math.sin(time * 1.1 + wisp.phase) * 0.035;
    ambientCtx.fillStyle = "#a6f0d4";
    ambientCtx.beginPath();
    ambientCtx.arc(wisp.x, y, wisp.size === 2 ? 3 : 2, 0, Math.PI * 2);
    ambientCtx.fill();
    ambientCtx.globalAlpha = 0.16;
    ambientCtx.fillStyle = "#73bda2";
    ambientCtx.fillRect(Math.round(wisp.x - 4), Math.round(y + 3), 9, 1);
  }
  ambientCtx.globalAlpha = 1;
}

let last = performance.now();
let elapsed = 0;

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  elapsed += dt;
  game.update(dt);
  renderer.render(game, elapsed);
  ui.tick(now);
  drawAmbient(elapsed);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);

document.fonts?.ready?.then(() => {
  document.documentElement.classList.add("fonts-ready");
});

window.addEventListener("error", (event) => {
  console.error("Gilded Grave runtime error", event.error || event.message);
});

// A single explicit debug handle is useful for QA builds and Steam Deck smoke tests.
window.gildedGrave = {
  game,
  ui,
  renderer,
  audio,
  addGold: (amount = 20) => game.addGold(amount),
  spin: () => ui.requestSpin(),
  startWave: () => game.startWave(),
  win: () => game.summonWinningLines([{ id: "top", symbol: "blade", cells: [0, 1, 2] }]),
};

const params = new URLSearchParams(window.location.search);
if (params.get("play") === "1" || params.get("demo")) {
  window.setTimeout(() => {
    ui.selectedDifficulty = params.get("difficulty") === "hard" ? "hard" : "normal";
    ui.beginNewRun();
    const demo = params.get("demo");
    if (demo) {
      game.addGold(90);
      const demoUnits = ["blade", "shield", "bow", "flask", "dagger", "prism", "blade", "bow", "shield"];
      demoUnits.forEach((type, index) => {
        game.spawnUnit(type, {
          rank: demo === "maxed" ? 4 : index % 3 === 0 ? 3 : 2,
          lane: Math.floor(index / 3),
          col: index % 3,
        });
      });
      if (demo === "battle") {
        game.state.wave = Number(params.get("wave") || 6);
        game.startWave();
        window.setTimeout(() => game.setSpeed(1), 100);
      } else if (demo === "reward") {
        game.state.wave = 4;
        game.state.phase = "reward";
        game.state.rewardWave = 4;
        game.state.lastWaveReward = { wave: 4, gold: 14, heal: 20, kills: 17, damageTaken: 0 };
        game.offerRelics();
      } else if (demo === "evolution") {
        const unit = game.state.units[0];
        if (unit) game.queueEvolution(unit.id);
      }
    }
  }, 80);
}
