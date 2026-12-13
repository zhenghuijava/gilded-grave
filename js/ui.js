import {
  ACHIEVEMENTS,
  BASE_SPIN_COST,
  DIFFICULTIES,
  ENEMY_DEFS,
  ENEMY_ORDER,
  LEGACY_NODES,
  PAYLINES,
  RELICS,
  SYMBOLS,
  SYMBOL_ORDER,
  TILE_X,
  TOTAL_WAVES,
  UNIT_DEFS,
  UNIT_ORDER,
  WAVES,
} from "./data.js";
import {
  applyIconStyles,
  getEnemyDataURL,
  getIconDataURL,
  getSymbolDataURL,
  getUnitDataURL,
} from "./sprites.js";
import { audio } from "./audio.js";

const SETTINGS_KEY = "gilded_grave_settings_v1";
const RELIC_MAP = new Map(RELICS.map((relic) => [relic.id, relic]));
const ACHIEVEMENT_MAP = new Map(ACHIEVEMENTS.map((achievement) => [achievement.id, achievement]));
const CELL_CENTERS = [50, 150, 250];

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

function firstDefined(...values) {
  return values.find((value) => value !== undefined && value !== null);
}

function stars(rank) {
  return `<span class="unit-stars">${"★".repeat(rank)}${"☆".repeat(Math.max(0, 5 - rank))}</span>`;
}

function icon(id, className = "") {
  return `<span class="${className}" data-icon="${id}" aria-hidden="true"></span>`;
}

function loadSettings() {
  const defaults = {
    master: 0.72,
    music: 0.38,
    sfx: 0.65,
    shake: true,
    flash: true,
    scanlines: true,
    language: "zh",
  };
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return defaults;
  }
}

function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

function loadUnit(unit) {
  if (!unit) return null;
  return ENEMY_DEFS[unit.type] ? ENEMY_DEFS[unit.type] : UNIT_DEFS[unit.type] || null;
}

export class UI {
  constructor(game, renderer) {
    this.game = game;
    this.renderer = renderer;
    this.renderer.setGame(game);
    this.settings = loadSettings();
    this.game.applySettings(this.settings);
    this.selectedDifficulty = "normal";
    this.currentModal = null;
    this.modalReturn = null;
    this.reelCells = [];
    this.paylineEls = new Map();
    this.reelTimers = [];
    this.spinCycleTimer = null;
    this.spinPayload = null;
    this.spinFinalized = false;
    this.spinAnimationActive = false;
    this.dragState = null;
    this.toastTimers = new Set();
    this.battleTipTimer = null;
    this.lastSelectedId = null;
    this.lastHudUpdate = 0;
    this.lastSlotSignature = "";
    this.audioUnlocked = false;
    this.tooltipTimer = null;
    this.dom = this.collectDom();
    this.bindGame();
    this.bindDom();
    this.buildReels();
    this.applySettingsToDocument();
    this.refreshTitle();
    this.showTitle();
    this.ensureAudioOnGesture();
    applyIconStyles(document);
    this.refreshAll();
  }

  collectDom() {
    const byId = (id) => document.getElementById(id);
    return {
      app: byId("app"),
      titleScreen: byId("titleScreen"),
      titleNewRun: byId("titleNewRun"),
      titleContinue: byId("titleContinue"),
      titleHowTo: byId("titleHowTo"),
      titleLegacy: byId("titleLegacy"),
      titleCodex: byId("titleCodex"),
      titleSettings: byId("titleSettings"),
      difficultyOptions: byId("difficultyOptions"),
      bestWave: byId("bestWave"),
      totalSigils: byId("totalSigils"),
      coreValue: byId("coreValue"),
      coreMeter: byId("coreMeter"),
      goldValue: byId("goldValue"),
      waveValue: byId("waveValue"),
      waveProgress: byId("waveProgress"),
      speedButton: byId("speedButton"),
      speedGlyph: byId("speedGlyph"),
      pauseButton: byId("pauseButton"),
      coreHud: document.querySelector(".hud-core"),
      spinButton: byId("spinButton"),
      spinCost: byId("spinCost"),
      spinCount: byId("spinCount"),
      nudgeButton: byId("nudgeButton"),
      nudgeCount: byId("nudgeCount"),
      pityLabel: byId("pityLabel"),
      luckPips: byId("luckPips"),
      reelGrid: byId("reelGrid"),
      paylineSvg: byId("paylineSvg"),
      paylineTag: document.querySelector(".payline-tag-top span"),
      slotMachine: byId("slotPanel"),
      leverStem: byId("leverStem"),
      leverKnob: byId("leverKnob"),
      phaseLabel: byId("phaseLabel"),
      waveTitle: byId("waveTitle"),
      phaseTitle: byId("phaseTitle"),
      phaseSubtitle: byId("phaseSubtitle"),
      phaseGlyph: byId("phaseGlyph"),
      enemyPreview: byId("enemyPreview"),
      startWaveButton: byId("startWaveButton"),
      startWaveSmall: byId("startWaveSmall"),
      relicStrip: byId("relicStrip"),
      selectedUnit: byId("selectedUnit"),
      selectedEyebrow: byId("selectedEyebrow"),
      selectedName: byId("selectedName"),
      selectedStats: byId("selectedStats"),
      selectedActions: byId("selectedActions"),
      selectedPortrait: document.querySelector(".selected-portrait"),
      sellUnitButton: byId("sellUnitButton"),
      sellValue: byId("sellValue"),
      tutorialText: byId("tutorialText"),
      tutorialHint: byId("tutorialHint"),
      tutorialDismiss: byId("tutorialDismiss"),
      battleTip: byId("battleTip"),
      battleTipText: byId("battleTipText"),
      tipClose: byId("tipClose"),
      waveAnnouncement: byId("waveAnnouncement"),
      announceLines: byId("announceLines"),
      announceTitle: byId("announceTitle"),
      jackpotBurst: byId("jackpotBurst"),
      jackpotKicker: byId("jackpotKicker"),
      jackpotTitle: byId("jackpotTitle"),
      jackpotSub: byId("jackpotSub"),
      bossBar: byId("bossBar"),
      bossName: byId("bossName"),
      bossHpText: byId("bossHpText"),
      bossHpFill: byId("bossHpFill"),
      seedValue: byId("seedValue"),
      difficultyTag: byId("difficultyTag"),
      battleFrame: byId("battleFrame"),
      battleCanvas: byId("battleCanvas"),
      canvasTooltip: byId("canvasTooltip"),
      modalRoot: byId("modalRoot"),
      toastRoot: byId("toastRoot"),
      paytableButton: byId("paytableButton"),
      helpButton: byId("helpButton"),
      dragGhost: byId("dragGhost"),
      runHud: byId("runHud"),
      topbar: byId("topbar"),
    };
  }

  bindGame() {
    const game = this.game;
    game.on("state", () => this.scheduleRefresh());
    game.on("newRun", () => this.enterRun());
    game.on("runLoaded", () => this.enterRun());
    game.on("sound", (name) => audio.play(name));
    game.on("scene", (scene) => {
      if (this.audioUnlocked) audio.setScene(scene);
      else audio.pendingScene = scene;
    });
    game.on("toast", (payload) => this.toast(payload.text, payload.kind));
    game.on("shake", (power) => this.shake(power));
    game.on("flash", () => this.flash());
    game.on("tutorial", ({ step }) => this.handleTutorial(step));
    game.on("spinStarted", (payload) => this.startReelAnimation(payload));
    game.on("spinResolved", (payload) => this.resolveReelAnimation(payload));
    game.on("nudgeMode", () => this.refreshNudgeUI());
    game.on("nudgeSelection", () => this.refreshNudgeUI());
    game.on("nudgeResolved", (payload) => this.handleNudgeResolved(payload));
    game.on("waveStarted", (payload) => {
      this.showWaveAnnouncement(payload);
      this.hideBattleTip();
      if (payload.isBoss) this.toast(`${ENEMY_DEFS[payload.boss]?.name || "债主"} 已进入金库。`, "danger");
    });
    game.on("waveCleared", (payload) => this.handleWaveCleared(payload));
    game.on("bossSpawned", () => this.updateBossBar());
    game.on("bossDefeated", () => {
      this.dom.bossBar.hidden = true;
      this.toast("债主倒下了。金库暂时安静。", "gold");
    });
    game.on("rewardReady", (payload) => {
      if (payload?.reroll) this.openRewardModal();
      else window.setTimeout(() => this.openRewardModal(), 620);
    });
    game.on("evolutionReady", ({ unit }) => this.openEvolutionModal(unit));
    game.on("runDefeated", (payload) => {
      window.setTimeout(() => this.openEnding(payload.result), 500);
    });
    game.on("runVictory", (payload) => {
      window.setTimeout(() => this.openEnding(payload.result), 650);
    });
    game.on("achievement", () => {
      this.refreshTitle();
    });
    game.on("returnedToTitle", () => this.showTitle());
    game.on("unitDied", ({ unit }) => {
      if (this.game.state.selectedUnitId === unit.id) this.game.state.selectedUnitId = null;
      this.scheduleRefresh();
    });
    game.on("unitSummoned", ({ unit }) => {
      if (this.game.state.spinCount <= 2) this.maybeShowMergeTip();
    });
    game.on("goldPulse", () => this.pulseGold());
  }

  bindDom() {
    this.dom.titleNewRun.addEventListener("click", () => {
      this.ensureAudio();
      if (this.game.hasRunSave()) {
        this.openNewRunConfirm();
      } else {
        this.beginNewRun();
      }
    });
    this.dom.titleContinue.addEventListener("click", () => {
      this.ensureAudio();
      if (this.game.loadRun()) {
        this.enterRun();
      } else {
        this.toast("没有找到可继续的契约。", "danger");
      }
    });
    this.dom.titleHowTo.addEventListener("click", () => {
      this.ensureAudio();
      this.openHelp("title");
    });
    this.dom.titleLegacy.addEventListener("click", () => {
      this.ensureAudio();
      this.openLegacy("title");
    });
    this.dom.titleCodex.addEventListener("click", () => {
      this.ensureAudio();
      this.openCodex("units", "title");
    });
    this.dom.titleSettings.addEventListener("click", () => {
      this.ensureAudio();
      this.openSettings("title");
    });
    this.dom.difficultyOptions.addEventListener("click", (event) => {
      const button = event.target.closest("[data-difficulty]");
      if (!button) return;
      this.selectedDifficulty = button.dataset.difficulty;
      this.dom.difficultyOptions.querySelectorAll(".difficulty-option").forEach((entry) => {
        entry.classList.toggle("is-active", entry === button);
      });
      audio.play("ui_click");
    });

    this.dom.spinButton.addEventListener("click", () => {
      this.ensureAudio();
      this.requestSpin();
    });
    this.dom.nudgeButton.addEventListener("click", () => {
      this.ensureAudio();
      this.game.nudgeModeStart();
      this.refreshNudgeUI();
    });
    this.dom.startWaveButton.addEventListener("click", () => {
      this.ensureAudio();
      if (this.game.isBattle) return;
      if (this.game.state.units.length === 0) {
        this.requestSpin();
        return;
      }
      this.game.startWave();
    });
    this.dom.pauseButton.addEventListener("click", () => {
      this.ensureAudio();
      this.openPauseMenu();
    });
    this.dom.speedButton.addEventListener("click", () => {
      this.ensureAudio();
      this.game.toggleSpeed();
    });
    this.dom.paytableButton.addEventListener("click", () => {
      this.ensureAudio();
      this.openPaytable("run");
    });
    this.dom.helpButton.addEventListener("click", () => {
      this.ensureAudio();
      this.openHelp("run");
    });
    this.dom.tipClose.addEventListener("click", () => {
      if (this.dom.battleTip.dataset.tipKey) this.game.markTutorialSeen(this.dom.battleTip.dataset.tipKey);
      this.hideBattleTip();
    });
    this.dom.tutorialDismiss.addEventListener("click", () => {
      this.dom.tutorialHint.hidden = true;
    });
    this.dom.sellUnitButton.addEventListener("click", () => {
      const selected = this.game.getSelectedUnit();
      if (!selected) return;
      this.game.sellUnit(selected.id);
      this.refreshSelectedUnit();
    });
    this.dom.reelGrid.addEventListener("click", (event) => {
      const cell = event.target.closest(".reel-cell");
      if (!cell) return;
      const index = Number(cell.dataset.index);
      if (this.game.state.nudgeMode) {
        this.game.nudgeSelect(index);
      }
    });

    this.bindCanvas();
    this.dom.modalRoot.addEventListener("click", (event) => this.handleModalClick(event));
    this.dom.modalRoot.addEventListener("input", (event) => this.handleModalInput(event));
    this.dom.modalRoot.addEventListener("change", (event) => this.handleModalInput(event));
    document.addEventListener("keydown", (event) => this.handleKeydown(event));
    document.addEventListener("pointerdown", () => this.ensureAudio(), { once: true });
    document.addEventListener("visibilitychange", () => {
      if (!audio.ctx) return;
      if (document.hidden) audio.ctx.suspend?.();
      else audio.ctx.resume?.();
    });
    this.dom.battleCanvas.addEventListener("pointerleave", () => {
      this.renderer.setPointer(-1, -1, false);
      this.dom.canvasTooltip.hidden = true;
    });
    this.dom.battleCanvas.addEventListener("pointerenter", () => {
      this.renderer.pointer.inside = true;
    });
  }

  bindCanvas() {
    const canvas = this.dom.battleCanvas;
    const toWorld = (event) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((event.clientX - rect.left) / rect.width) * 960,
        y: ((event.clientY - rect.top) / rect.height) * 540,
      };
    };

    canvas.addEventListener("pointermove", (event) => {
      const { x, y } = toWorld(event);
      this.renderer.setPointer(x, y, true);
      if (this.dragState?.active) {
        this.dragState.x = x;
        this.dragState.y = y;
        this.dragState.moved = true;
        this.renderer.setDrag({ unit: this.game.getUnitById(this.dragState.unitId) });
        this.positionDragGhost(event);
      }
      this.updateCanvasTooltip(event);
    });

    canvas.addEventListener("pointerdown", (event) => {
      this.ensureAudio();
      if (event.button !== 0) return;
      if (this.currentModal) return;
      const { x, y } = toWorld(event);
      this.renderer.setPointer(x, y, true);
      const hitUnit = this.renderer.hitTestUnit(x, y);
      if (hitUnit) {
        this.game.selectUnit(hitUnit.id);
        this.refreshSelectedUnit();
        if (this.game.state.phase === "prep") {
          this.dragState = {
            unitId: hitUnit.id,
            startX: event.clientX,
            startY: event.clientY,
            x,
            y,
            active: true,
            moved: false,
            pointerId: event.pointerId,
          };
          canvas.setPointerCapture(event.pointerId);
          this.renderer.setDrag({ unit: hitUnit });
          this.dom.canvasTooltip.hidden = true;
        }
        audio.play("select");
      } else {
        this.game.selectUnit(null);
        this.refreshSelectedUnit();
      }
    });

    canvas.addEventListener("pointerup", (event) => {
      if (!this.dragState) return;
      const { x, y } = toWorld(event);
      const unitId = this.dragState.unitId;
      const moved = this.dragState.moved;
      this.dragState = null;
      this.renderer.setDrag(null);
      this.dom.dragGhost.hidden = true;
      if (moved) {
        const tile = this.renderer.hitTestTile(x, y);
        if (tile) this.game.dropUnit(unitId, tile.lane, tile.col);
      }
      this.refreshAll();
    });

    canvas.addEventListener("pointercancel", () => {
      this.dragState = null;
      this.renderer.setDrag(null);
      this.dom.dragGhost.hidden = true;
    });
  }

  handleKeydown(event) {
    const activeTag = document.activeElement?.tagName;
    const typing = activeTag === "INPUT" || activeTag === "TEXTAREA";
    if (typing) return;
    if (event.key === "Escape") {
      if (this.currentModal) {
        if (this.currentModal.closeable) this.closeModal();
        return;
      }
      if (this.game.hasActiveRun) this.openPauseMenu();
      return;
    }
    if (this.currentModal) {
      const key = Number(event.key);
      if (key >= 1 && key <= 3) {
        if (this.currentModal.kind === "reward") {
          const id = this.game.state.rewardChoices[key - 1];
          if (id) this.pickReward(id);
        } else if (this.currentModal.kind === "evolution") {
          const unit = this.game.getUnitById(this.game.state.activeEvolution);
          const branch = unit ? UNIT_DEFS[unit.type].branches[key - 1] : null;
          if (branch) this.pickEvolution(branch.id);
        }
      }
      return;
    }
    if (!this.game.hasActiveRun || this.game.state.phase === "victory" || this.game.state.phase === "defeat") return;
    if (event.code === "Space" || event.key === " ") {
      if (activeTag === "BUTTON") return;
      event.preventDefault();
      this.requestSpin();
    } else if (event.key === "Enter") {
      if (this.game.state.phase === "prep") {
        event.preventDefault();
        if (this.game.state.units.length === 0) this.requestSpin();
        else this.game.startWave();
      }
    } else if (event.key.toLowerCase() === "n") {
      event.preventDefault();
      this.game.nudgeModeStart();
      this.refreshNudgeUI();
    } else if (event.key.toLowerCase() === "f") {
      this.game.toggleSpeed();
    } else if (event.key.toLowerCase() === "p") {
      this.openPauseMenu();
    }
  }

  requestSpin() {
    if (this.currentModal) return;
    const result = this.game.startSpin();
    if (!result.ok) {
      if (result.reason === "gold") this.shake(0.25);
      return;
    }
  }

  ensureAudioOnGesture() {
    const unlock = () => this.ensureAudio({ silent: true });
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
  }

  async ensureAudio({ silent = false } = {}) {
    if (this.audioUnlocked && audio.ctx) {
      if (audio.ctx.state === "suspended") audio.ctx.resume();
      return;
    }
    try {
      await audio.init();
      audio.setVolumes({ master: this.settings.master, music: this.settings.music, sfx: this.settings.sfx });
      this.audioUnlocked = true;
      const scene = this.game.screen === "title" ? "menu" : this.game.state.phase === "battle" ? "battle" : "prep";
      audio.setScene(scene, true);
      if (!silent) audio.play("ui_click");
    } catch (error) {
      console.warn("Audio could not initialize", error);
    }
  }

  enterRun() {
    this.dom.app.classList.remove("is-title");
    this.dom.titleScreen.classList.add("is-hidden");
    this.currentModal = null;
    this.dom.modalRoot.innerHTML = "";
    this.dom.app.classList.remove("is-modal-open");
    this.selectedDifficulty = this.game.state.difficulty;
    this.dom.difficultyOptions.querySelectorAll(".difficulty-option").forEach((entry) => {
      entry.classList.toggle("is-active", entry.dataset.difficulty === this.selectedDifficulty);
    });
    this.refreshAll();
    this.updateSlotSymbols(this.game.state.slot, true);
    if (this.game.state.lastWinLines?.length) this.showPaylines(this.game.state.lastWinLines);
    else this.clearPaylines();
    this.handleTutorial(this.game.state.tutorialStep || 0);
    this.showBattleTipForStep(this.game.state.tutorialStep || 0);
    audio.setScene("prep");
    if (this.game.state.pendingEvolutions.length) this.game.openNextEvolution();
  }

  showTitle() {
    this.dom.app.classList.add("is-title");
    this.dom.titleScreen.classList.remove("is-hidden");
    this.currentModal = null;
    this.dom.modalRoot.innerHTML = "";
    this.dom.app.classList.remove("is-modal-open");
    this.dom.bossBar.hidden = true;
    this.game.setPaused(false);
    this.refreshTitle();
    audio.setScene("menu");
  }

  refreshTitle() {
    const saved = this.game.getSavedRun();
    this.dom.titleContinue.hidden = !saved;
    if (saved) {
      this.dom.titleContinue.querySelector("small").textContent = `第 ${saved.state.wave} 波 · ${DIFFICULTIES[saved.state.difficulty]?.name || "契约"}`;
    }
    const best = this.game.meta.bestWave || 0;
    this.dom.bestWave.textContent = best ? `第 ${best} / ${TOTAL_WAVES} 波` : "—";
    this.dom.totalSigils.textContent = String(this.game.meta.earnedSigils || 0);
    this.selectedDifficulty = this.dom.difficultyOptions.querySelector(".difficulty-option.is-active")?.dataset.difficulty || "normal";
  }

  beginNewRun() {
    this.closeModal(true);
    this.game.newRun(this.selectedDifficulty);
    this.enterRun();
  }

  openNewRunConfirm() {
    const body = `
      <div class="confirm-layout">
        ${icon("info", "confirm-glyph")}
        <div>
          <p>你已经有一份尚未履行的契约。签下新契约会覆盖原来的自动存档。</p>
          <p class="confirm-sub">原来的进度无法找回，但墓穴总是欢迎再次下注。</p>
        </div>
      </div>
      <div class="modal-footer-note" style="margin-top:18px">当前存档：第 ${this.game.getSavedRun()?.state?.wave || "?"} 波</div>
    `;
    const footer = `
      <span class="modal-footer-note">覆盖不可撤销</span>
      <div class="modal-button-row">
        <button class="modal-button is-quiet" data-action="close-modal">保留旧契约</button>
        <button class="modal-button is-primary" data-action="confirm-new-run">签下新契约</button>
      </div>
    `;
    this.openModal({
      kind: "confirm",
      title: "覆盖旧契约？",
      eyebrow: "A CONTRACT ALREADY EXISTS",
      body,
      footer,
      closeable: true,
      className: "modal-small",
      managePause: false,
    });
  }

  buildReels() {
    this.dom.reelGrid.innerHTML = "";
    this.reelCells = [];
    for (let i = 0; i < 9; i += 1) {
      const cell = document.createElement("button");
      cell.type = "button";
      cell.className = "reel-cell";
      cell.dataset.index = String(i);
      cell.setAttribute("role", "gridcell");
      cell.innerHTML = `<span class="reel-symbol"></span><span class="reel-wild-mark" hidden></span>`;
      this.dom.reelGrid.appendChild(cell);
      this.reelCells.push(cell);
    }

    const ns = "http://www.w3.org/2000/svg";
    this.dom.paylineSvg.innerHTML = "";
    const coords = {
      top: [50, 50, 50, 150, 250, 250],
      middle: [50, 150, 250, 150, 250, 150],
      bottom: [50, 250, 250, 250, 250, 250],
      left: [50, 50, 50, 150, 50, 250],
      center: [150, 50, 150, 150, 150, 250],
      right: [250, 50, 250, 150, 250, 250],
      diagDown: [50, 50, 150, 150, 250, 250],
      diagUp: [250, 50, 150, 150, 50, 250],
    };
    for (const payline of PAYLINES) {
      const line = document.createElementNS(ns, "line");
      const [x1, y1, x2, y2] = coords[payline.id];
      line.setAttribute("x1", String(x1));
      line.setAttribute("y1", String(y1));
      line.setAttribute("x2", String(x2));
      line.setAttribute("y2", String(y2));
      line.dataset.line = payline.id;
      line.style.opacity = "0";
      this.dom.paylineSvg.appendChild(line);
      this.paylineEls.set(payline.id, line);
    }
    this.updateSlotSymbols(this.game.state.slot, true);
  }

  updateSlotSymbols(slot, force = false) {
    if (!this.reelCells.length) return;
    if (this.spinAnimationActive && !force) return;
    const wild = this.game.hasRelic("wild_heart");
    for (let i = 0; i < 9; i += 1) {
      const symbol = slot[i] || "blade";
      this.setCellSymbol(i, symbol, { wild: wild && i === 4 });
    }
    this.lastSlotSignature = slot.join(",");
  }

  setCellSymbol(index, symbol, { wild = false } = {}) {
    const cell = this.reelCells[index];
    if (!cell) return;
    const image = cell.querySelector(".reel-symbol");
    const url = getSymbolDataURL(symbol);
    image.style.backgroundImage = `url("${url}")`;
    image.title = `${SYMBOLS[symbol].name} · ${SYMBOLS[symbol].nameEn}`;
    cell.setAttribute("aria-label", `${SYMBOLS[symbol].name}，${SYMBOLS[symbol].nameEn}`);
    const mark = cell.querySelector(".reel-wild-mark");
    mark.hidden = !wild;
    if (wild) mark.style.backgroundImage = `url("${getIconDataURL("wild")}")`;
  }

  startReelAnimation(payload) {
    this.clearReelTimers();
    this.spinPayload = payload;
    this.spinFinalized = false;
    this.spinAnimationActive = true;
    this.dom.slotMachine.classList.add("is-pulling");
    this.clearPaylines();
    this.dom.paylineTag.textContent = "SPINNING";
    this.reelCells.forEach((cell) => {
      cell.classList.remove("is-win", "is-settling", "is-swapping");
      cell.classList.add("is-spinning");
    });
    this.refreshDisabledStates();
    const duration = payload.duration || 1480;
    const stopOrder = this.shuffleIndices([0, 1, 2, 3, 4, 5, 6, 7, 8]);
    const firstStop = 390;
    const lastStop = duration - 250;
    const stopTimes = new Map();
    stopOrder.forEach((cellIndex, orderIndex) => {
      const t = firstStop + (orderIndex / 8) * (lastStop - firstStop) + Math.random() * 55;
      stopTimes.set(cellIndex, t);
      const timer = window.setTimeout(() => {
        if (!this.spinPayload) return;
        const symbol = payload.result[cellIndex];
        this.setCellSymbol(cellIndex, symbol, {
          wild: this.game.hasRelic("wild_heart") && cellIndex === 4,
        });
        const cell = this.reelCells[cellIndex];
        cell.classList.remove("is-spinning");
        cell.classList.add("is-settling");
        audio.play("reel_stop", { volume: 0.35 + orderIndex * 0.03 });
        window.setTimeout(() => cell.classList.remove("is-settling"), 260);
      }, t);
      this.reelTimers.push(timer);
    });

    this.spinCycleTimer = window.setInterval(() => {
      if (!this.spinPayload) return;
      for (let i = 0; i < 9; i += 1) {
        const stopAt = stopTimes.get(i) ?? 0;
        if (performance.now() - this.animationStartedAt < stopAt) {
          const randomSymbol = SYMBOL_ORDER[Math.floor(Math.random() * SYMBOL_ORDER.length)];
          this.setCellSymbol(i, randomSymbol);
        }
      }
      audio.play("reel_tick");
    }, 62);
    this.animationStartedAt = performance.now();

    const settleTimer = window.setTimeout(() => {
      this.dom.slotMachine.classList.remove("is-pulling");
    }, 430);
    this.reelTimers.push(settleTimer);
  }

  shuffleIndices(indices) {
    const copy = [...indices];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  resolveReelAnimation(payload) {
    this.spinFinalized = true;
    this.spinAnimationActive = false;
    this.clearReelTimers();
    this.dom.slotMachine.classList.remove("is-pulling");
    this.reelCells.forEach((cell) => cell.classList.remove("is-spinning"));
    this.updateSlotSymbols(this.game.state.slot, true);
    const winIds = payload.wins.map((win) => win.id);
    if (winIds.length) {
      this.showPaylines(winIds);
      this.reelCells.forEach((cell) => cell.classList.add("is-win"));
      this.dom.paylineTag.textContent = `${winIds.length} LINE${winIds.length > 1 ? "S" : ""} PAY`;
    } else {
      this.clearPaylines();
      this.dom.paylineTag.textContent = "NO LINE";
    }
    if (payload.jackpot) {
      this.showJackpot(payload);
    } else if (payload.wins.length === 2) {
      this.toast("双线共鸣 · 守军降临，额外获得 3 金币。", "gold");
    } else if (payload.wins.length === 1) {
      const symbol = payload.wins[0].symbol;
      this.toast(`${SYMBOLS[symbol].name}连线命中 · ${UNIT_DEFS[SYMBOLS[symbol].unit].name}加入战场。`, "good");
    }
    this.spinPayload = null;
    this.refreshAll();
  }

  showPaylines(ids) {
    document.querySelectorAll(".reel-cell").forEach((cell) => cell.classList.remove("is-win"));
    for (const [id, line] of this.paylineEls) {
      line.style.opacity = ids.includes(id) ? "1" : "0";
    }
    const cells = new Set();
    for (const payline of PAYLINES) {
      if (ids.includes(payline.id)) payline.cells.forEach((cell) => cells.add(cell));
    }
    for (const index of cells) this.reelCells[index]?.classList.add("is-win");
  }

  clearPaylines() {
    for (const line of this.paylineEls.values()) line.style.opacity = "0";
    this.reelCells.forEach((cell) => cell.classList.remove("is-win"));
  }

  clearReelTimers() {
    for (const timer of this.reelTimers) clearTimeout(timer);
    this.reelTimers = [];
    if (this.spinCycleTimer) {
      clearInterval(this.spinCycleTimer);
      this.spinCycleTimer = null;
    }
  }

  handleNudgeResolved(payload) {
    const a = this.reelCells[payload.first];
    const b = this.reelCells[payload.second];
    a?.classList.add("is-swapping");
    b?.classList.add("is-swapping");
    this.updateSlotSymbols(this.game.state.slot, true);
    window.setTimeout(() => {
      a?.classList.remove("is-swapping");
      b?.classList.remove("is-swapping");
    }, 320);
    const ids = payload.wins.map((win) => win.id);
    if (ids.length) {
      this.showPaylines(ids);
      this.dom.paylineTag.textContent = `${ids.length} LINE${ids.length > 1 ? "S" : ""} PAY`;
    } else {
      this.clearPaylines();
      this.dom.paylineTag.textContent = "NO LINE";
    }
    this.refreshAll();
  }

  showJackpot(payload) {
    this.dom.jackpotKicker.textContent = payload.wins.some((win) => win.symbol === "crown")
      ? "THREE CROWNS REMEMBER YOUR NAME"
      : "THE HOUSE HAS MISCALCULATED";
    this.dom.jackpotTitle.textContent = "JACKPOT";
    this.dom.jackpotSub.textContent = `头奖 · ${payload.wins.length} 条命线 · 全体守军晋阶`;
    this.restartAnimation(this.dom.jackpotBurst, "is-visible", 2700);
  }

  restartAnimation(element, className, duration = 2400) {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    window.setTimeout(() => element.classList.remove(className), duration);
  }

  handleWaveCleared(payload) {
    const title = payload.flawless ? "无伤守夜" : "契约完成";
    this.dom.announceLines.textContent = payload.flawless ? "NOT A SCRATCH" : "THE NIGHT IS PAID";
    this.dom.announceTitle.textContent = payload.wave >= TOTAL_WAVES ? "全部契约已履行" : `第 ${payload.wave} 波 · ${title}`;
    this.restartAnimation(this.dom.waveAnnouncement, "is-visible", 2400);
    this.toast(
      `第 ${payload.wave} 波结束 · +${payload.gold} 金币 · 守军回复 ${payload.heal}% 生命`,
      payload.flawless ? "gold" : "good"
    );
    this.dom.bossBar.hidden = true;
    if (payload.wave === 1) {
      window.setTimeout(() => this.maybeShowNudgeTip(), 1200);
    }
  }

  showWaveAnnouncement(payload) {
    const wave = payload.data || WAVES[payload.wave - 1];
    this.dom.announceLines.textContent = payload.isBoss ? "A DEBT COLLECTOR ARRIVES" : "THE CONTRACT DEEPENS";
    this.dom.announceTitle.textContent = `第 ${payload.wave} 波 · ${wave?.title || "未知契约"}`;
    this.restartAnimation(this.dom.waveAnnouncement, "is-visible", 2500);
    this.updateBossBar();
    this.refreshAll();
    if (this.game.state.tutorialStep <= 2 && !this.game.meta.tutorialSeen.includes("battle")) {
      window.setTimeout(() => this.maybeShowBattleTip(), 300);
    }
  }

  scheduleRefresh() {
    if (this.refreshScheduled) return;
    this.refreshScheduled = true;
    requestAnimationFrame(() => {
      this.refreshScheduled = false;
      this.refreshAll();
    });
  }

  refreshAll() {
    if (!this.dom.app) return;
    const state = this.game.state;
    this.dom.coreValue.textContent = `${Math.max(0, state.coreHp)} / ${state.coreMax}`;
    const coreRatio = clamp(state.coreHp / Math.max(1, state.coreMax), 0, 1);
    this.dom.coreMeter.style.width = `${coreRatio * 100}%`;
    this.dom.coreHud.classList.toggle("is-low", coreRatio <= 0.3);
    this.dom.goldValue.textContent = String(state.gold);
    this.dom.waveValue.textContent = String(state.wave);
    this.dom.waveProgress.style.width = `${(state.wave / TOTAL_WAVES) * 100}%`;
    this.dom.spinCount.textContent = String(state.spinCount);
    this.dom.spinCost.textContent = String(state.spinCost);
    this.dom.nudgeCount.textContent = String(state.nudge);
    this.dom.seedValue.textContent = this.game.getSeedLabel();
    this.dom.difficultyTag.textContent = DIFFICULTIES[state.difficulty]?.name || "普通契约";
    this.dom.speedGlyph.textContent = `×${state.speed}`;
    this.dom.phaseLabel.textContent =
      state.phase === "battle" ? "战斗阶段" : state.phase === "reward" ? "契约奖励" : state.phase === "victory" ? "契约终章" : state.phase === "defeat" ? "契约破裂" : "备战阶段";
    const waveData = WAVES[state.wave - 1];
    this.dom.waveTitle.textContent = waveData ? `第 ${state.wave} 波 · ${waveData.title}` : `第 ${state.wave} 波`;
    this.updatePhaseCopy();
    this.updatePity();
    this.updateRelicStrip();
    this.updateEnemyPreview();
    this.updateBossBar();
    this.refreshSelectedUnit();
    this.refreshDisabledStates();
    this.refreshNudgeUI();
    if (!this.spinAnimationActive) {
      const signature = state.slot.join(",");
      if (signature !== this.lastSlotSignature) {
        this.updateSlotSymbols(state.slot, true);
        this.lastSlotSignature = signature;
      }
      if (state.lastWinLines?.length) this.showPaylines(state.lastWinLines);
      else if (!this.game.isSpinning) this.clearPaylines();
    }
    this.updateTutorialHint();
  }

  updatePhaseCopy() {
    const state = this.game.state;
    const waveData = WAVES[state.wave - 1];
    if (state.phase === "prep") {
      this.dom.phaseTitle.textContent = state.spinCount === 0 ? "命运尚未开账" : "守军正在候命";
      this.dom.phaseSubtitle.textContent = state.units.length
        ? `${state.units.length} 名守军就位。拖动阵型，或继续旋转补强。`
        : "先旋转拉霸召唤守军，再交出这一夜。";
      this.dom.phaseGlyph.dataset.icon = "hourglass";
      if (state.units.length === 0) {
        this.dom.startWaveSmall.textContent = "轮盘尚未给出守军";
        this.dom.startWaveButton.querySelector("strong").textContent = "先旋转命运";
      } else {
        this.dom.startWaveSmall.textContent = "交出这一夜";
        this.dom.startWaveButton.querySelector("strong").textContent = `开始第 ${state.wave} 波`;
      }
    } else if (state.phase === "battle") {
      const remaining = this.game.getEnemyCountRemaining();
      this.dom.phaseTitle.textContent = `${waveData?.title || "债魂"} · 剩余 ${remaining}`;
      this.dom.phaseSubtitle.textContent = this.game.state.bossId ? "债主仍在场。所有火力集中。" : "守军自动迎战。战斗中仍可旋转命运。";
      this.dom.phaseGlyph.dataset.icon = "skull";
      this.dom.startWaveSmall.textContent = "债魂正在逼近";
      this.dom.startWaveButton.querySelector("strong").textContent = `第 ${state.wave} 波 进行中`;
    } else if (state.phase === "transition") {
      this.dom.phaseTitle.textContent = "正在收拢下一批债务";
      this.dom.phaseSubtitle.textContent = "烛火还亮着。下一份契约即将摊开。";
      this.dom.phaseGlyph.dataset.icon = "hourglass";
      this.dom.startWaveSmall.textContent = "短暂的安静";
      this.dom.startWaveButton.querySelector("strong").textContent = "下一波即将开始";
    } else if (state.phase === "reward") {
      this.dom.phaseTitle.textContent = "命运给予选择";
      this.dom.phaseSubtitle.textContent = "从战利品中选择一件遗物，改变下一次旋转。";
      this.dom.phaseGlyph.dataset.icon = "sigil";
      this.dom.startWaveSmall.textContent = "先挑选战利品";
      this.dom.startWaveButton.querySelector("strong").textContent = "等待遗物选择";
    } else if (state.phase === "victory") {
      this.dom.phaseTitle.textContent = "庄家倒下";
      this.dom.phaseSubtitle.textContent = "金库第一次学会了偿还。";
      this.dom.startWaveButton.querySelector("strong").textContent = "契约已履行";
    } else if (state.phase === "defeat") {
      this.dom.phaseTitle.textContent = "金库沉默";
      this.dom.phaseSubtitle.textContent = "债务又增加了一页。";
      this.dom.startWaveButton.querySelector("strong").textContent = "契约破裂";
    }
    applyIconStyles(this.dom.phaseGlyph.parentElement || document);
  }

  updatePity() {
    const state = this.game.state;
    const ready = this.game.isPityReady();
    const threshold = Math.max(2, state.pityThreshold);
    const filled = Math.min(3, Math.ceil((state.pity / Math.max(1, threshold - 1)) * 3));
    [...this.dom.luckPips.children].forEach((pip, index) => pip.classList.toggle("is-filled", index < filled));
    this.dom.luckPips.classList.toggle("is-ready", ready);
    this.dom.pityLabel.textContent = ready ? "下一旋必中" : `${Math.min(state.pity, threshold - 1)} / ${threshold}${this.game.hasRelic("echo_sigil") ? " · 回响" : ""}`;
  }

  updateRelicStrip() {
    const relics = this.game.state.relics;
    this.dom.relicStrip.innerHTML = relics
      .map(
        (relic) => `
        <button class="relic-chip" type="button" title="${relic.name} — ${relic.desc}" aria-label="${relic.name}">
          ${icon(relic.icon)}
          <span class="relic-tier">${relic.rarity === "legendary" ? "L" : relic.rarity === "rare" ? "R" : relic.rarity === "cursed" ? "C" : ""}</span>
        </button>`
      )
      .join("");
    applyIconStyles(this.dom.relicStrip);
  }

  updateEnemyPreview() {
    const wave = this.game.getWaveDefinition();
    const counts = new Map();
    for (const group of wave.groups) counts.set(group.type, (counts.get(group.type) || 0) + group.count);
    this.dom.enemyPreview.innerHTML = [...counts.entries()]
      .slice(0, 5)
      .map(
        ([type, count]) => `
        <div class="enemy-preview-item" title="${ENEMY_DEFS[type].name}">
          <img src="${getEnemyDataURL(type)}" alt="">
          <span>×<b>${count}</b></span>
        </div>`
      )
      .join("");
  }

  updateBossBar() {
    const boss = this.game.getBossEnemy();
    if (!boss) {
      this.dom.bossBar.hidden = true;
      return;
    }
    this.dom.bossBar.hidden = false;
    this.dom.bossName.textContent = boss.def.name;
    this.dom.bossHpText.textContent = `${Math.max(0, Math.ceil(boss.hp))} / ${Math.ceil(boss.maxHp)}`;
    this.dom.bossHpFill.style.width = `${clamp(boss.hp / boss.maxHp, 0, 1) * 100}%`;
  }

  refreshSelectedUnit() {
    const unit = this.game.getSelectedUnit();
    this.dom.selectedActions.hidden = !unit;
    if (!unit) {
      this.dom.selectedEyebrow.textContent = "守军档案";
      this.dom.selectedName.textContent = "尚未选择守军";
      this.dom.selectedStats.textContent = "悬停查看守军。拖动可换位；拖到另一名守军身上即可吞噬。";
      this.dom.selectedPortrait.className = "selected-portrait empty";
      this.dom.selectedPortrait.innerHTML = icon("merge");
      applyIconStyles(this.dom.selectedPortrait);
      this.lastSelectedId = null;
      return;
    }
    const def = UNIT_DEFS[unit.type];
    const branch = unit.branch ? def.branches.find((entry) => entry.id === unit.branch) : null;
    const stats = this.game.getUnitStats(unit);
    this.dom.selectedPortrait.className = "selected-portrait";
    this.dom.selectedPortrait.innerHTML = `<img src="${getUnitDataURL(unit.type, unit.branch)}" alt="${def.name}">`;
    this.dom.selectedEyebrow.textContent = `${def.role} · ${branch?.role || def.title}`;
    this.dom.selectedName.innerHTML = `${def.name}${stars(unit.rank)}${branch ? `<span class="unit-branch">${branch.name}</span>` : ""}`;
    this.dom.selectedStats.textContent = `生命 ${Math.ceil(unit.hp)}/${unit.maxHp} · 攻击 ${stats.atk} · 攻速 ${(1 / stats.interval).toFixed(2)}/秒 · 射程 ${Math.round(stats.range)}${unit.xp ? ` · 成长 ${unit.xp}/${unit.rank + 1}` : ""}`;
    this.dom.sellUnitButton.disabled = this.game.state.phase !== "prep";
    this.dom.sellValue.textContent = String(3 + unit.rank * 3 + (unit.branch ? 3 : 0));
    this.lastSelectedId = unit.id;
  }

  refreshDisabledStates() {
    const state = this.game.state;
    const spinDisabled = state.spinning || !["prep", "battle"].includes(state.phase) || state.gold < state.spinCost;
    this.dom.spinButton.disabled = spinDisabled;
    this.dom.spinButton.classList.toggle("is-disabled", spinDisabled);
    this.dom.nudgeButton.disabled = state.nudge <= 0 || state.spinning || !state.slotReady;
    this.dom.speedButton.disabled = state.phase !== "battle";
    this.dom.pauseButton.disabled = !this.game.hasActiveRun;
    const startBlocked = state.phase !== "prep" || state.spinning || (state.units.length === 0 && state.gold < state.spinCost);
    this.dom.startWaveButton.disabled = startBlocked;
    this.dom.startWaveButton.classList.toggle("is-waiting", state.phase === "battle" || state.phase === "transition" || state.phase === "reward");
    this.dom.startWaveButton.classList.toggle("is-primary-disabled", state.phase !== "prep");
    const canSell = state.phase === "prep" && Boolean(this.game.getSelectedUnit());
    this.dom.sellUnitButton.disabled = !canSell;
    this.dom.spinCost.textContent = String(state.spinCost);
  }

  refreshNudgeUI() {
    const state = this.game.state;
    this.dom.nudgeButton.classList.toggle("is-active", state.nudgeMode);
    this.reelCells.forEach((cell) => {
      cell.classList.remove("is-nudge-source", "is-nudge-valid");
    });
    if (!state.nudgeMode) return;
    if (state.nudgeSelection === null || state.nudgeSelection === undefined) {
      this.reelCells.forEach((cell) => cell.classList.add("is-nudge-valid"));
    } else {
      const selected = state.nudgeSelection;
      this.reelCells[selected]?.classList.add("is-nudge-source");
      const row = Math.floor(selected / 3);
      const col = selected % 3;
      for (let i = 0; i < 9; i += 1) {
        const r = Math.floor(i / 3);
        const c = i % 3;
        if ((r === row && Math.abs(c - col) === 1) || (c === col && Math.abs(r - row) === 1)) {
          this.reelCells[i].classList.add("is-nudge-valid");
        }
      }
    }
  }

  updateTutorialHint() {
    const state = this.game.state;
    if (state.phase === "prep") {
      this.dom.tutorialText.textContent = "拖动守军换位；拖到另一名守军身上可吞噬升星。每一波开始前都会自动存档。";
    } else if (state.phase === "battle") {
      this.dom.tutorialText.textContent = "守军自动迎战。战斗中也可以继续旋转拉霸，把新的命运填进空位。";
    } else if (state.phase === "transition") {
      this.dom.tutorialText.textContent = "战场正在清点损失。存活守军会自动回复一部分生命。";
    } else if (state.phase === "reward") {
      this.dom.tutorialText.textContent = "遗物会改写下一次旋转、守军或金库。选择一件，然后继续守夜。";
    } else {
      this.dom.tutorialText.textContent = "每一份契约都会在墓穴里留下新的名字。";
    }
  }

  handleTutorial(step) {
    if (!this.dom.battleTip) return;
    this.game.state.tutorialStep = step;
    if (!this.game.meta.tutorialSeen.includes("first-spin") && step === 0) {
      this.showBattleTip("点击拉杆旋转命运。三个相同符号连成一线，就会召唤一名守军。", "first-spin");
    }
  }

  showBattleTipForStep(step) {
    if (this.game.meta.tutorialSeen.includes("first-spin")) return;
    if (step === 0) {
      this.showBattleTip("点击拉杆旋转命运。三个相同符号连成一条线，就会召唤一名守军。", "first-spin");
    }
  }

  maybeShowMergeTip() {
    if (this.game.meta.tutorialSeen.includes("merge")) return;
    if (this.game.state.spinCount < 1) return;
    if (this.mergeTipTimer) return;
    this.mergeTipTimer = window.setTimeout(() => {
      this.mergeTipTimer = null;
      this.showBattleTip("拖动守军可以换位。拖到另一名守军身上，会把它吞噬并累积成长。同类吞噬获得更多经验。", "merge");
    }, 900);
  }

  maybeShowBattleTip() {
    if (this.game.meta.tutorialSeen.includes("battle")) return;
    this.showBattleTip("守军会自动迎战。别让债魂走到左侧金库；战斗中也可以继续旋转拉霸补强。", "battle");
  }

  maybeShowNudgeTip() {
    if (this.game.meta.tutorialSeen.includes("nudge")) return;
    this.showBattleTip("选择「命运微调」后，点击两个相邻符号即可交换。交换后新形成的连线会立刻召唤守军。", "nudge");
  }

  showBattleTip(text, key) {
    if (!this.dom.battleTip) return;
    this.dom.battleTipText.textContent = text;
    this.dom.battleTip.dataset.tipKey = key;
    this.dom.battleTip.hidden = false;
    if (this.battleTipTimer) clearTimeout(this.battleTipTimer);
    this.battleTipTimer = window.setTimeout(() => {
      this.hideBattleTip();
    }, 11500);
  }

  hideBattleTip() {
    if (!this.dom.battleTip) return;
    this.dom.battleTip.hidden = true;
    if (this.battleTipTimer) clearTimeout(this.battleTipTimer);
    this.battleTipTimer = null;
  }

  toast(text, kind = "normal") {
    if (!text) return;
    const existing = [...this.dom.toastRoot.children].find((node) => node.textContent === text);
    if (existing) return;
    const node = document.createElement("div");
    node.className = `toast ${kind === "danger" ? "is-danger" : kind === "good" ? "is-good" : kind === "gold" ? "is-gold" : ""}`;
    node.textContent = text;
    this.dom.toastRoot.appendChild(node);
    while (this.dom.toastRoot.children.length > 2) {
      this.dom.toastRoot.firstElementChild?.remove();
    }
    const timer = window.setTimeout(() => {
      node.classList.add("is-out");
      window.setTimeout(() => node.remove(), 230);
      this.toastTimers.delete(timer);
    }, 2350);
    this.toastTimers.add(timer);
  }

  pulseGold() {
    this.dom.goldValue.animate?.(
      [
        { transform: "scale(1)", color: "var(--bone)" },
        { transform: "scale(1.22)", color: "var(--gold-bright)" },
        { transform: "scale(1)", color: "var(--bone)" },
      ],
      { duration: 260, easing: "steps(3, end)" }
    );
  }

  shake(power = 1) {
    if (!this.settings.shake) return;
    this.dom.battleFrame.style.setProperty("--shake-power", String(power));
    this.dom.app.classList.remove("is-shaking");
    void this.dom.app.offsetWidth;
    this.dom.app.classList.add("is-shaking");
    window.setTimeout(() => this.dom.app.classList.remove("is-shaking"), 220);
  }

  flash() {
    if (!this.settings.flash) return;
    this.dom.app.classList.remove("is-flashing");
    void this.dom.app.offsetWidth;
    this.dom.app.classList.add("is-flashing");
    window.setTimeout(() => this.dom.app.classList.remove("is-flashing"), 330);
  }

  updateCanvasTooltip(event) {
    if (this.dragState?.active) {
      this.dom.canvasTooltip.hidden = true;
      return;
    }
    const unitId = this.renderer.hoveredUnitId;
    const enemyId = this.renderer.hoveredEnemyId;
    let html = "";
    if (unitId) {
      const unit = this.game.getUnitById(unitId);
      if (unit) {
        const def = UNIT_DEFS[unit.type];
        const branch = unit.branch ? def.branches.find((entry) => entry.id === unit.branch) : null;
        const stats = this.game.getUnitStats(unit);
        html = `
          <strong>${def.name}${stars(unit.rank)}</strong>
          <small>${branch ? branch.name : def.title} · ${branch ? branch.role : def.role}</small>
          <div>生命 ${Math.ceil(unit.hp)} / ${unit.maxHp}　攻速 ${(1 / stats.interval).toFixed(2)}/秒</div>
          <div>攻击 ${stats.atk}　射程 ${Math.round(stats.range)}　护甲 ${stats.armor}</div>
          ${branch ? `<div style="margin-top:4px;color:var(--teal)">${branch.desc}</div>` : `<div style="margin-top:4px;color:var(--muted)">3 星时可选择进化方向。</div>`}
          <div style="margin-top:4px;color:var(--muted)">${this.game.state.phase === "prep" ? "拖动换位 · 拖到同型守军可吞噬" : "战斗中自动攻击"}</div>
        `;
      }
    } else if (enemyId) {
      const enemy = this.game.state.enemies.find((entry) => entry.id === enemyId);
      if (enemy) {
        html = `
          <strong>${enemy.def.name}</strong>
          <small>${enemy.def.nameEn}${enemy.boss ? " · BOSS" : ""}</small>
          <div>生命 ${Math.max(0, Math.ceil(enemy.hp))} / ${Math.ceil(enemy.maxHp)}　护甲 ${enemy.armor}</div>
          <div>攻击 ${Math.round(enemy.atk)}　速度 ${Math.round(enemy.speed)}</div>
          <div style="margin-top:4px;color:var(--muted)">${enemy.def.desc}</div>
        `;
      }
    }
    if (!html) {
      this.dom.canvasTooltip.hidden = true;
      return;
    }
    this.dom.canvasTooltip.innerHTML = html;
    this.dom.canvasTooltip.hidden = false;
    const frameRect = this.dom.battleFrame.getBoundingClientRect();
    let x = event.clientX - frameRect.left + 14;
    let y = event.clientY - frameRect.top + 14;
    const tooltipRect = this.dom.canvasTooltip.getBoundingClientRect();
    if (x + tooltipRect.width > frameRect.width - 12) x = event.clientX - frameRect.left - tooltipRect.width - 14;
    if (y + tooltipRect.height > frameRect.height - 12) y = event.clientY - frameRect.top - tooltipRect.height - 14;
    this.dom.canvasTooltip.style.left = `${Math.max(10, x)}px`;
    this.dom.canvasTooltip.style.top = `${Math.max(10, y)}px`;
  }

  positionDragGhost(event) {
    const unit = this.game.getUnitById(this.dragState?.unitId);
    if (!unit) return;
    if (this.dom.dragGhost.hidden) {
      this.dom.dragGhost.hidden = false;
      this.dom.dragGhost.innerHTML = `<img src="${getUnitDataURL(unit.type, unit.branch)}" alt="">`;
    }
    this.dom.dragGhost.style.left = `${event.clientX}px`;
    this.dom.dragGhost.style.top = `${event.clientY}px`;
  }

  tick(now) {
    if (now - this.lastHudUpdate < 80) return;
    this.lastHudUpdate = now;
    if (!this.game.hasActiveRun) return;
    this.updateBossBar();
    this.dom.coreValue.textContent = `${Math.max(0, this.game.state.coreHp)} / ${this.game.state.coreMax}`;
    this.dom.goldValue.textContent = String(this.game.state.gold);
    this.dom.phaseTitle.textContent =
      this.game.state.phase === "battle"
        ? `${this.game.getWaveDefinition()?.title || "债魂"} · 剩余 ${this.game.getEnemyCountRemaining()}`
        : this.dom.phaseTitle.textContent;
    if (this.game.state.selectedUnitId !== this.lastSelectedId) this.refreshSelectedUnit();
    else if (this.game.getSelectedUnit()) this.refreshSelectedUnit();
  }

  getModalShell({
    kind,
    title,
    eyebrow = "GILDED GRAVE",
    subtitle = "",
    body = "",
    footer = "",
    className = "",
    closeable = true,
    raw = null,
  }) {
    const closeButton = closeable
      ? `<button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">×</button>`
      : "";
    const header = title
      ? `<div class="modal-header">
          <div class="modal-title-block">
            <p class="eyebrow">${eyebrow}</p>
            <h2>${title}</h2>
            ${subtitle ? `<p>${subtitle}</p>` : ""}
          </div>
          ${closeButton}
        </div>`
      : "";
    return `<div class="modal-backdrop">
      <div class="modal ${className}" role="dialog" aria-modal="true" aria-label="${title || "墓穴菜单"}">
        ${raw || `${header}<div class="modal-body">${body}</div>${footer ? `<div class="modal-footer">${footer}</div>` : ""}`}
      </div>
    </div>`;
  }

  openModal(options) {
    const {
      kind,
      closeable = true,
      managePause = true,
      onClose = null,
      returnTo = null,
      ...shell
    } = options;
    if (this.currentModal?.kind === "pause" && gamePausedBy(this.game)) {
      this.modalReturn = returnTo || "pause";
    }
    const wasPaused = this.game.state.paused;
    if (managePause && this.game.hasActiveRun && !wasPaused) {
      this.game.setPaused(true);
      this.modalPausedForUs = true;
    } else {
      this.modalPausedForUs = false;
    }
    this.currentModal = {
      kind,
      closeable,
      managePause,
      onClose,
      returnTo,
      pausedByUs: this.modalPausedForUs,
    };
    this.dom.modalRoot.innerHTML = this.getModalShell({ ...shell, kind, closeable });
    this.dom.app.classList.add("is-modal-open");
    applyIconStyles(this.dom.modalRoot);
    audio.play("modal_open");
  }

  closeModal(silent = false) {
    if (!this.currentModal) return;
    const modal = this.currentModal;
    const returnTo = modal.returnTo || this.modalReturn;
    if (!silent) audio.play("modal_close");
    this.currentModal = null;
    this.modalReturn = null;
    this.dom.modalRoot.innerHTML = "";
    this.dom.app.classList.remove("is-modal-open");
    if (modal.kind === "pause") {
      this.game.setPaused(false);
    } else if (modal.pausedByUs) {
      this.game.setPaused(false);
    }
    if (modal.onClose) modal.onClose();
    if (
      returnTo === "pause" &&
      this.game.hasActiveRun &&
      !["reward", "evolution", "victory", "defeat"].includes(this.game.state.phase)
    ) {
      this.openPauseMenu();
    }
  }

  handleModalClick(event) {
    const backdrop = event.target.closest(".modal-backdrop");
    if (event.target === backdrop && this.currentModal?.closeable) {
      this.closeModal();
      return;
    }
    const actionEl = event.target.closest("[data-action]");
    if (!actionEl) return;
    const action = actionEl.dataset.action;
    this.ensureAudio();
    switch (action) {
      case "close-modal":
        if (this.currentModal?.closeable) this.closeModal();
        break;
      case "open-settings":
        this.openSettings(this.currentModal?.kind === "pause" ? "pause" : "run");
        break;
      case "open-help":
        this.openHelp(this.currentModal?.kind === "pause" ? "pause" : "run");
        break;
      case "open-codex":
        this.openCodex("units", this.currentModal?.kind === "pause" ? "pause" : "title");
        break;
      case "open-legacy":
        this.openLegacy(this.currentModal?.kind === "pause" ? "pause" : "title");
        break;
      case "open-pause":
        this.openPauseMenu();
        break;
      case "resume":
        this.closeModal();
        break;
      case "pick-relic":
        this.pickReward(actionEl.dataset.id);
        break;
      case "reroll-reward":
        this.rerollReward();
        break;
      case "skip-reward":
        this.skipReward();
        break;
      case "pick-evolution":
        this.pickEvolution(actionEl.dataset.id);
        break;
      case "buy-legacy":
        if (this.game.purchaseLegacy(actionEl.dataset.id)) {
          this.openLegacy(this.modalReturn || "title", true);
          this.refreshTitle();
        }
        break;
      case "codex-tab":
        this.openCodex(actionEl.dataset.tab, this.modalReturn || "title", true);
        break;
      case "confirm-new-run":
        this.closeModal(true);
        this.beginNewRun();
        break;
      case "abandon-confirm":
        this.closeModal(true);
        this.game.abandonRun();
        break;
      case "restart-run":
        {
          const difficulty = this.game.state.difficulty || this.selectedDifficulty;
          this.closeModal(true);
          this.game.newRun(difficulty);
          this.enterRun();
        }
        break;
      case "return-title":
        this.closeModal(true);
        this.game.toTitle();
        break;
      case "fullscreen":
        this.toggleFullscreen();
        break;
      default:
        break;
    }
  }

  handleModalInput(event) {
    const target = event.target;
    if (!target.matches("[data-setting]")) return;
    const key = target.dataset.setting;
    let value;
    if (target.type === "checkbox") value = target.checked;
    else if (target.type === "range") value = Number(target.value);
    else value = target.value;
    this.settings[key] = value;
    this.game.applySettings(this.settings);
    saveSettings(this.settings);
    if (["master", "music", "sfx"].includes(key)) {
      audio.setVolumes({ [key]: value });
      const display = target.closest(".range-control")?.querySelector("span");
      if (display) display.textContent = `${Math.round(value * 100)}%`;
    }
    this.applySettingsToDocument();
  }

  applySettingsToDocument() {
    this.dom.app.classList.toggle("no-scanlines", !this.settings.scanlines);
    audio.setVolumes({
      master: this.settings.master,
      music: this.settings.music,
      sfx: this.settings.sfx,
    });
  }

  openPauseMenu() {
    if (!this.game.hasActiveRun || this.currentModal?.kind === "reward" || this.currentModal?.kind === "evolution") return;
    this.game.setPaused(true);
    const seed = this.game.getSeedLabel();
    const wave = this.game.state.wave;
    const raw = `
      <div class="pause-art">
        <h2>PAUSED</h2>
        <p>墓穴不会催你。账单会。<br>第 ${wave} 波 · 契约种子 ${seed}</p>
      </div>
      <div class="pause-menu">
        <button class="title-button title-button-primary" type="button" data-action="resume">
          <span class="title-button-index">01</span>
          <span><small>RETURN TO THE GRAVE</small><strong>继续守夜</strong></span>
          <span class="title-button-arrow">▶</span>
        </button>
        <button class="title-button" type="button" data-action="open-help">
          <span class="title-button-index">02</span>
          <span><small>READ THE RULES</small><strong>如何游玩</strong></span>
          <span class="title-button-arrow">▶</span>
        </button>
        <button class="title-button" type="button" data-action="open-settings">
          <span class="title-button-index">03</span>
          <span><small>TUNE THE HOUSE</small><strong>设置</strong></span>
          <span class="title-button-arrow">▶</span>
        </button>
        <button class="title-button" type="button" data-action="open-legacy">
          <span class="title-button-index">04</span>
          <span><small>SPEND WHAT REMAINS</small><strong>墓穴传承</strong></span>
          <span class="title-button-arrow">▶</span>
        </button>
        <button class="title-button" type="button" data-action="open-codex">
          <span class="title-button-index">05</span>
          <span><small>THE VIGIL ARCHIVE</small><strong>守夜档案</strong></span>
          <span class="title-button-arrow">▶</span>
        </button>
        <button class="title-button pause-abandon" type="button" data-action="abandon-confirm">
          <span class="title-button-index">06</span>
          <span><small>LEAVE THE TABLE</small><strong>放弃本局契约</strong></span>
          <span class="title-button-arrow">▶</span>
        </button>
        <div class="pause-seed">每波开始时自动保存。战斗中退出会回到本波开始前的备战状态。</div>
      </div>
    `;
    this.currentModal = {
      kind: "pause",
      closeable: true,
      managePause: false,
      pausedByUs: true,
    };
    this.dom.modalRoot.innerHTML = this.getModalShell({
      kind: "pause",
      className: "pause-panel",
      closeable: false,
      raw,
    });
    this.dom.app.classList.add("is-modal-open");
    applyIconStyles(this.dom.modalRoot);
    audio.play("modal_open");
    this.modalReturn = null;
  }

  openSettings(returnTo = "run") {
    this.modalReturn = returnTo;
    const s = this.settings;
    const body = `
      <div class="settings-group">
        <p class="section-label">声音 · SOUND</p>
        ${this.rangeRow("master", "主音量", "整个墓穴的声音", s.master)}
        ${this.rangeRow("music", "音乐", "命运之厅的低语", s.music)}
        ${this.rangeRow("sfx", "音效", "金币、钢铁与拉杆", s.sfx)}
      </div>
      <div class="settings-group">
        <p class="section-label">画面 · VISION</p>
        ${this.toggleRow("shake", "屏幕震动", "拉杆重击和债魂冲撞", s.shake)}
        ${this.toggleRow("flash", "闪光效果", "头奖、金库受击时的闪光", s.flash)}
        ${this.toggleRow("scanlines", "扫描线与噪点", "复古 CRT 风格", s.scanlines)}
        <div class="settings-row">
          <div class="settings-label"><strong>全屏</strong><small>推荐用 16:9 显示器游玩</small></div>
          <button class="modal-button is-quiet" type="button" data-action="fullscreen">切换全屏</button>
        </div>
      </div>
      <div class="settings-group">
        <p class="section-label">语言 · LANGUAGE</p>
        <div class="settings-row">
          <div class="settings-label"><strong>界面语言</strong><small>当前版本仅提供简体中文</small></div>
          <div class="language-switch"><button type="button" class="is-active">简体中文</button><button type="button" disabled>EN · SOON</button></div>
        </div>
      </div>
    `;
    const footer = `
      <span class="modal-footer-note">设置会立即保存。</span>
      <div class="modal-button-row">
        <button class="modal-button is-primary" type="button" data-action="close-modal">完成</button>
      </div>
    `;
    this.openModal({
      kind: "settings",
      title: "设置",
      eyebrow: "TUNE THE HOUSE",
      subtitle: "墓穴可以安静一点，也可以更响一点。",
      body,
      footer,
      closeable: true,
      className: "modal-settings",
      managePause: false,
      returnTo,
    });
    if (this.game.state.phase === "battle" && returnTo === "pause") this.game.setPaused(true);
  }

  rangeRow(key, label, note, value) {
    return `<div class="settings-row">
      <div class="settings-label"><strong>${label}</strong><small>${note}</small></div>
      <div class="range-control">
        <input type="range" min="0" max="1" step="0.05" value="${value}" data-setting="${key}" aria-label="${label}">
        <span>${Math.round(value * 100)}%</span>
      </div>
    </div>`;
  }

  toggleRow(key, label, note, value) {
    return `<div class="settings-row">
      <div class="settings-label"><strong>${label}</strong><small>${note}</small></div>
      <label class="toggle-control">
        <input type="checkbox" data-setting="${key}" ${value ? "checked" : ""}>
        <span class="toggle-track"></span>
      </label>
    </div>`;
  }

  openHelp(returnTo = "run") {
    this.modalReturn = returnTo;
    const body = `
      <div class="help-loop">
        <div class="help-step"><span>01</span><strong>旋转命运</strong><p>花费金币旋转 3×3 轮盘。三个相同符号连成横、竖或斜线即可召唤守军。</p></div>
        <div class="help-step"><span>02</span><strong>布下守军</strong><p>近战守军站前排，远程站后排。三路各有自己的敌人，别让任意一路失守。</p></div>
        <div class="help-step"><span>03</span><strong>吞噬升星</strong><p>拖一名守军到另一名守军身上，让它吞噬并累积成长。同类吞噬获得更多经验。</p></div>
        <div class="help-step"><span>04</span><strong>选择遗物</strong><p>每两次契约结束后选择一件遗物。遗物会改变拉霸、守军、金币或金库本身。</p></div>
      </div>
      <div class="help-columns">
        <div>
          <h3>一点点规则</h3>
          <ul>
            <li>旋转落空会累积「霉运补偿」。攒满后，下一次旋转必定连线。</li>
            <li>一次命中三条以上连线触发头奖，所有召唤守军额外升一阶。</li>
            <li>「命运微调」可交换两个相邻符号，只对交换后新形成的连线结算奖励。</li>
            <li>战斗中仍然可以旋转拉霸。金币不会过期，但金库会。</li>
            <li>3 星守军可以选择两条进化路径，决定它后半场的职责。</li>
          </ul>
        </div>
        <div>
          <h3>钱包与代价</h3>
          <p>金币来自击杀、波次奖励和空转补偿。旋转费用会在获得某些遗物后改变。遗物可以叠加，诅咒遗物通常更强，也更贵。</p>
          <p>左侧的金库生命是你唯一的失败条件。金库归零时，本局结束，但会按照抵达的波次获得「灵魂」，用于局外传承。</p>
          <p style="color:var(--gold-deep)">快捷键：空格旋转 · N 微调 · Enter 开波 · F 倍速 · Esc 暂停</p>
        </div>
      </div>
      <p class="section-label" style="margin-top:24px">赔率与连线 · PAYLINES</p>
      <div class="paytable-lines">
        ${this.renderPaylineDiagrams()}
      </div>
      <div class="unit-paytable">
        ${SYMBOL_ORDER.map((id) => {
          const symbol = SYMBOLS[id];
          const def = UNIT_DEFS[symbol.unit];
          return `<div class="unit-pay-row">
            <img src="${getUnitDataURL(def.id)}" alt="">
            <div><strong>${symbol.name} · ${def.name}</strong><small>${def.role}</small></div>
          </div>`;
        }).join("")}
      </div>
    `;
    const footer = `
      <span class="modal-footer-note">三个相同符号，一条命定之路。</span>
      <div class="modal-button-row"><button class="modal-button is-primary" type="button" data-action="close-modal">明白了</button></div>
    `;
    this.openModal({
      kind: "help",
      title: "如何游玩",
      eyebrow: "A SHORT GUIDE TO BAD ODDS",
      subtitle: "庄家已经写好了规则。你要做的，是在规则里塞一颗钉子。",
      body,
      footer,
      closeable: true,
      className: "modal-help modal-wide",
      managePause: returnTo === "run" || returnTo === "pause",
      returnTo,
    });
    if (returnTo === "pause") this.game.setPaused(true);
  }

  openPaytable(returnTo = "run") {
    const body = `
      <div class="help-columns">
        <div>
          <h3>六种符号</h3>
          <p>锋刃、长弓、魔药、铁壁、暗匕与王冠。每个符号对应一名守军；王冠稀有，但会召唤强大的鎏金棱镜。</p>
          <h3 style="margin-top:16px">霉运补偿</h3>
          <p>一次未命中会让补偿槽前进一格。连续两次空转后，下一旋必定至少形成一条连线。</p>
        </div>
        <div>
          <h3>连线与头奖</h3>
          <p>横向、纵向和两条斜线都算连线。一次命中两条连线额外获得金币；三条以上触发头奖，所有召唤物升一阶。</p>
          <h3 style="margin-top:16px">微调</h3>
          <p>交换相邻符号后，只结算新形成的连线。旧连线不会重复支付，但可以用来补出一条新的召唤线。</p>
        </div>
      </div>
      <div class="paytable-lines">${this.renderPaylineDiagrams()}</div>
      <div class="unit-paytable">
        ${SYMBOL_ORDER.map((id) => {
          const symbol = SYMBOLS[id];
          const def = UNIT_DEFS[symbol.unit];
          return `<div class="unit-pay-row">
            <img src="${getUnitDataURL(def.id)}" alt="">
            <div><strong>${symbol.name} · ${def.name}</strong><small>${def.role} · 权重 ${symbol.weight}</small></div>
          </div>`;
        }).join("")}
      </div>
    `;
    this.openModal({
      kind: "paytable",
      title: "赔率与守军",
      eyebrow: "THE PAYTABLE",
      subtitle: "所有数字都不保证未来。但它们保证庄家算过。",
      body,
      footer: `<span class="modal-footer-note">旋转费用：${this.game.state.spinCost} 金币</span><div class="modal-button-row"><button class="modal-button is-primary" type="button" data-action="close-modal">收起账本</button></div>`,
      closeable: true,
      className: "modal-help modal-wide",
      managePause: true,
      returnTo,
    });
  }

  renderPaylineDiagrams() {
    return PAYLINES.map((payline) => {
      const cells = new Set(payline.cells);
      const mini = Array.from({ length: 9 }, (_, i) => `<i class="${cells.has(i) ? "is-line" : ""}"></i>`).join("");
      return `<div class="payline-diagram"><div class="mini-reel">${mini}</div><span>${payline.label}</span></div>`;
    }).join("");
  }

  openRewardModal() {
    if (this.game.state.phase !== "reward") return;
    const state = this.game.state;
    const reward = state.lastWaveReward || { gold: 0, heal: 0, kills: 0, damageTaken: 0 };
    const cards = state.rewardChoices
      .map((id, index) => {
        const relic = RELIC_MAP.get(id);
        if (!relic) return "";
        return `<button class="reward-card ${relic.rarity === "cursed" ? "is-cursed" : ""}" type="button" data-action="pick-relic" data-id="${id}" data-rarity="${relic.rarity}">
          <span class="reward-card-index">0${index + 1}</span>
          <span class="reward-icon">${icon(relic.icon)}</span>
          <h3>${relic.name}</h3>
          <p class="reward-en">${relic.nameEn}</p>
          <p>${relic.desc}</p>
          <span class="reward-card-footer">
            <span class="tag ${relic.rarity === "cursed" ? "is-red" : relic.rarity === "legendary" ? "" : "is-teal"}">${relic.rarity === "legendary" ? "传说" : relic.rarity === "cursed" ? "诅咒" : relic.rarity === "rare" ? "稀有" : "普通"}</span>
            <kbd>${index + 1}</kbd>
          </span>
        </button>`;
      })
      .join("");

    const body = `
      <div class="reward-summary">
        <span class="reward-summary-item">${icon("coin")}战利品 <strong>+${reward.gold}</strong></span>
        <span class="reward-summary-item">${icon("heart")}守军回复 <strong>${reward.heal}%</strong></span>
        <span class="reward-summary-item">${icon("skull")}击杀 <strong>${reward.kills}</strong></span>
        <span class="reward-summary-item ${reward.damageTaken === 0 ? "is-good" : ""}">${icon("core")}金库受损 <strong>${reward.damageTaken}</strong></span>
      </div>
      <p class="section-label">选择一件遗物 · CHOOSE ONE</p>
      <div class="relic-pick-grid">${cards}</div>
    `;
    const footer = `
      <span class="modal-footer-note">按 1 / 2 / 3 快速选择</span>
      <div class="modal-button-row">
        <button class="modal-button is-quiet" type="button" data-action="skip-reward">放弃选择 · +6 金币</button>
        <button class="modal-button" type="button" data-action="reroll-reward" ${state.rewardRerolled ? "disabled" : ""}>
          ${icon("spin")} ${state.rewardRerolled ? "已刷新" : "刷新 · 2 金币"}
        </button>
      </div>
    `;
    this.openModal({
      kind: "reward",
      title: `第 ${this.game.state.rewardWave} 波 · 战利品`,
      eyebrow: "THE HOUSE PAYS OUT",
      subtitle: "命运从不赠送东西。它只是把下一笔债务换了一种形状。",
      body,
      footer,
      closeable: false,
      className: "modal-reward",
      managePause: false,
    });
  }

  rerollReward() {
    this.game.rerollReward();
  }

  pickReward(id) {
    if (this.currentModal?.kind !== "reward") return;
    this.closeModal(true);
    this.game.chooseReward(id);
  }

  skipReward() {
    if (this.currentModal?.kind !== "reward") return;
    this.closeModal(true);
    this.game.skipReward();
  }

  openEvolutionModal(unit) {
    const def = UNIT_DEFS[unit.type];
    const cards = def.branches
      .map(
        (branch, index) => `
        <button class="evolution-card" type="button" data-action="pick-evolution" data-id="${branch.id}">
          <kbd>${index + 1}</kbd>
          <span class="evolution-portrait"><img src="${getUnitDataURL(unit.type, branch.id)}" alt=""></span>
          <h3>${branch.name}</h3>
          <span class="evolution-role">${branch.role} · ${branch.nameEn}</span>
          <p>${branch.desc}</p>
        </button>`
      )
      .join("");
    const body = `
      <div class="unit-profile">
        <span class="unit-profile-portrait"><img src="${getUnitDataURL(unit.type, unit.branch)}" alt=""></span>
        <div class="unit-profile-copy">
          <h3>${def.name}${stars(unit.rank)}</h3>
          <p>${def.title} · ${def.role} · 生命 ${Math.ceil(unit.hp)} / ${unit.maxHp}</p>
        </div>
        <span class="tag is-teal" style="margin-left:auto">进化时刻</span>
      </div>
      <div class="evolution-choices">${cards}</div>
    `;
    this.openModal({
      kind: "evolution",
      title: "选择进化路径",
      eyebrow: `RANK ${unit.rank} · A NAME IS CHOSEN`,
      subtitle: "这名守军已经记起了自己的名字。现在，让它决定要成为什么。",
      body,
      closeable: false,
      className: "modal-evolution",
      managePause: false,
    });
    this.game.setPaused(true);
  }

  pickEvolution(branchId) {
    if (this.currentModal?.kind !== "evolution") return;
    this.closeModal(true);
    this.game.chooseEvolution(branchId);
    if (!this.game.state.pendingEvolutions.length) this.game.setPaused(false);
  }

  openCodex(tab = "units", returnTo = "title", replace = false) {
    this.modalReturn = returnTo;
    if (replace) audio.play("ui_click");
    const tabs = [
      ["units", "守军"],
      ["enemies", "债魂"],
      ["relics", "遗物"],
      ["achievements", "成就"],
    ];
    let grid = "";
    if (tab === "units") {
      grid = UNIT_ORDER.map((id) => {
        const def = UNIT_DEFS[id];
        const unlocked = this.game.meta.codex.units.includes(id);
        return `<div class="codex-entry ${unlocked ? "" : "is-locked"}">
          <span class="codex-portrait">${unlocked ? `<img src="${getUnitDataURL(id)}" alt="">` : icon("lock")}</span>
          <div class="codex-entry-copy">
            <h4>${unlocked ? def.name : "尚未遇见"}</h4>
            <small>${unlocked ? def.nameEn : "UNKNOWN"}</small>
            <p>${unlocked ? def.desc : "在轮盘中召唤这名守军后解锁档案。"}</p>
          </div>
        </div>`;
      }).join("");
    } else if (tab === "enemies") {
      grid = ENEMY_ORDER.map((id) => {
        const def = ENEMY_DEFS[id];
        const unlocked = this.game.meta.codex.enemies.includes(id);
        return `<div class="codex-entry ${unlocked ? "" : "is-locked"}">
          <span class="codex-portrait">${unlocked ? `<img src="${getEnemyDataURL(id)}" alt="">` : icon("lock")}</span>
          <div class="codex-entry-copy">
            <h4>${unlocked ? def.name : "尚未遇见"}</h4>
            <small>${unlocked ? def.nameEn : "UNKNOWN"}</small>
            <p>${unlocked ? def.desc : "在战场上遭遇这种债魂后解锁档案。"}</p>
          </div>
        </div>`;
      }).join("");
    } else if (tab === "relics") {
      grid = RELICS.map((relic) => {
        const unlocked = this.game.meta.codex.relics.includes(relic.id);
        return `<div class="codex-entry ${unlocked ? "" : "is-locked"}">
          <span class="codex-relic-icon">${icon(relic.icon)}</span>
          <div class="codex-entry-copy">
            <h4>${unlocked ? relic.name : "未鉴定的遗物"}</h4>
            <small>${unlocked ? relic.nameEn : "UNKNOWN"}</small>
            <p>${unlocked ? relic.desc : "在奖励或传承中见过这件遗物后解锁档案。"}</p>
          </div>
        </div>`;
      }).join("");
    } else {
      grid = ACHIEVEMENTS.map((achievement) => {
        const unlocked = this.game.meta.achievements.includes(achievement.id);
        return `<div class="codex-entry ${unlocked ? "" : "is-locked"}">
          <span class="codex-relic-icon">${icon(unlocked ? achievement.icon : "lock")}</span>
          <div class="codex-entry-copy">
            <h4>${unlocked ? achievement.name : "未完成的成就"}</h4>
            <small>${unlocked ? achievement.nameEn : "LOCKED"}</small>
            <p>${achievement.desc}</p>
          </div>
        </div>`;
      }).join("");
    }
    const body = `<div class="codex-grid">${grid}</div>`;
    const raw = `
      <div class="modal-header">
        <div class="modal-title-block">
          <p class="eyebrow">THE VIGIL ARCHIVE</p>
          <h2>守夜档案</h2>
          <p>守军、债魂与遗物的记录。只有见过的东西才会留下名字。</p>
        </div>
        <button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">×</button>
      </div>
      <div class="codex-tabs">
        ${tabs.map(([id, label]) => `<button class="codex-tab ${tab === id ? "is-active" : ""}" type="button" data-action="codex-tab" data-tab="${id}">${label}</button>`).join("")}
      </div>
      <div class="modal-body">${body}</div>
      <div class="modal-footer">
        <span class="modal-footer-note">档案会随着每次契约自动扩充。</span>
        <div class="modal-button-row"><button class="modal-button" type="button" data-action="close-modal">合上档案</button></div>
      </div>
    `;
    this.currentModal = {
      kind: "codex",
      closeable: true,
      managePause: true,
      pausedByUs: this.game.hasActiveRun && !this.game.state.paused,
    };
    if (this.game.hasActiveRun && !this.game.state.paused) this.game.setPaused(true);
    this.dom.modalRoot.innerHTML = this.getModalShell({
      kind: "codex",
      className: "modal-wide",
      closeable: true,
      raw,
    });
    this.dom.app.classList.add("is-modal-open");
    applyIconStyles(this.dom.modalRoot);
    audio.play("modal_open");
  }

  openLegacy(returnTo = "title", replace = false) {
    this.modalReturn = returnTo;
    if (replace) audio.play("ui_click");
    const meta = this.game.meta;
    const nodes = LEGACY_NODES.map((node) => {
      const owned = meta.nodes.includes(node.id);
      const affordable = meta.sigils >= node.cost;
      return `<div class="legacy-node ${owned ? "is-owned" : ""}">
        <div class="legacy-node-head">
          <span class="legacy-node-icon">${icon(node.icon)}</span>
          <span class="tag ${owned ? "is-teal" : ""}">${owned ? "已激活" : `消耗 ${node.cost}`}</span>
        </div>
        <h4>${node.name}</h4>
        <p>${node.desc}</p>
        <div class="legacy-cost">${icon("sigil")}<span>${owned ? "LEGACY BOUND" : `${node.cost} 灵魂`}</span></div>
        <button class="legacy-buy" type="button" data-action="buy-legacy" data-id="${node.id}" ${owned || !affordable ? "disabled" : ""}>${owned ? "已传承" : affordable ? "以灵魂交换" : "灵魂不足"}</button>
      </div>`;
    }).join("");
    const body = `
      <div class="legacy-head">
        <div>
          <p class="eyebrow" style="margin-bottom:5px">WHAT THE GRAVE REMEMBERS</p>
          <p style="margin:0;color:var(--muted);font-size:10px;line-height:1.6">每次契约都会留下灵魂。把它们花在下一次，墓穴不会介意多收一点利息。</p>
        </div>
        <div class="legacy-wallet">${icon("sigil")}<span>可用灵魂</span><strong>${meta.sigils}</strong></div>
      </div>
      <div class="legacy-grid">${nodes}</div>
    `;
    const raw = `
      <div class="modal-header">
        <div class="modal-title-block">
          <p class="eyebrow">THE GRAVE REMEMBERS</p>
          <h2>墓穴传承</h2>
          <p>用从失败与胜利中收集的灵魂，让下一次契约稍微不那么公平。</p>
        </div>
        <button class="modal-close" type="button" data-action="close-modal" aria-label="关闭">×</button>
      </div>
      <div class="modal-body">${body}</div>
      <div class="modal-footer">
        <span class="modal-footer-note">累计获得灵魂：${meta.earnedSigils}</span>
        <div class="modal-button-row"><button class="modal-button" type="button" data-action="close-modal">离开传承</button></div>
      </div>
    `;
    this.openModal({
      kind: "legacy",
      raw,
      className: "modal-legacy",
      closeable: true,
      managePause: true,
      returnTo,
    });
  }

  openEnding(result) {
    if (!result) return;
    const victory = result.victory;
    const stats = result.stats;
    const subtitle = victory ? "金库最后一次开门，里面空无一人。" : "账本合上了。下一页还是你的名字。";
    const body = `
      <div class="ending-layout">
        <div class="ending-art ${victory ? "" : "is-defeat"}">
          <h2>${victory ? "THE HOUSE<br>FALLS" : "THE HOUSE<br>ALWAYS WINS"}<span>${victory ? "庄家倒下" : "金库沉默"}</span></h2>
        </div>
        <div class="ending-copy">
          <div class="outcome-head">
            <div class="outcome-seal">${icon(victory ? "crown" : "skull")}</div>
            <div>
              <h2>${victory ? "契约履行" : "契约破裂"}</h2>
              <p>${subtitle}</p>
            </div>
          </div>
          <div class="ending-stats">
            <div><span>抵达波次</span><strong>${result.wave} / ${TOTAL_WAVES}</strong></div>
            <div><span>击杀债魂</span><strong>${stats.kills}</strong></div>
            <div><span>旋转次数</span><strong>${stats.spins}</strong></div>
            <div><span>命中连线</span><strong>${stats.linesHit}</strong></div>
            <div><span>头奖</span><strong>${stats.jackpots}</strong></div>
            <div><span>遗物</span><strong>${stats.relicsTaken}</strong></div>
          </div>
          <div class="ending-sigils">${icon("sigil")}<span>本次获得灵魂</span><strong>+${result.sigils}</strong></div>
          <p style="font-size:9px;color:var(--muted);line-height:1.6;margin:12px 0 0">契约种子 ${String(result.seed).padStart(8, "0").toUpperCase()} · ${DIFFICULTIES[result.difficulty]?.name || "普通契约"}</p>
        </div>
      </div>
    `;
    const footer = `
      <span class="modal-footer-note">${victory ? "墓穴记住了一个新的名字。" : "失败也会留下灵魂。"}</span>
      <div class="modal-button-row">
        <button class="modal-button is-quiet" type="button" data-action="return-title">返回大厅</button>
        <button class="modal-button is-primary" type="button" data-action="restart-run">再签一局</button>
      </div>
    `;
    this.openModal({
      kind: "ending",
      title: victory ? "庄家倒下" : "金库沉默",
      eyebrow: victory ? "THE HOUSE FALLS" : "THE HOUSE ALWAYS WINS",
      subtitle: victory ? "你从金库手里赢回了自己的名字。" : "你输掉了这一夜，但没有输掉全部。",
      body,
      footer,
      closeable: false,
      className: "modal-ending modal-wide",
      managePause: false,
    });
    this.dom.bossBar.hidden = true;
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }
}

function gamePausedBy(game) {
  return game.state.paused;
}
