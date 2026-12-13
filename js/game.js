import {
  BASE_SPIN_COST,
  BOARD_COLS,
  BOARD_ROWS,
  CORE_X,
  CORE_MAX,
  DIFFICULTIES,
  ENEMY_DEFS,
  GAME_VERSION,
  LANE_Y,
  LEGACY_NODES,
  META_SAVE_KEY,
  PAYLINES,
  PITY_MAX,
  RELICS,
  RUN_SAVE_KEY,
  SPIN_FLOOR,
  SPAWN_X,
  STARTING_GOLD,
  SYMBOLS,
  SYMBOL_ORDER,
  TILE_X,
  TOTAL_WAVES,
  UNIT_DEFS,
  WAVES,
} from "./data.js";

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const lerp = (a, b, t) => a + (b - a) * t;

function xpNeeded(rank) {
  return rank >= 5 ? Infinity : rank + 1;
}

function unitSaleValue(unit) {
  return 3 + unit.rank * 3 + (unit.branch ? 3 : 0);
}

function romanForWave(index) {
  return WAVES[index]?.roman || String(index + 1);
}

function defaultMeta() {
  return {
    version: 1,
    sigils: 0,
    earnedSigils: 0,
    nodes: [],
    bestWave: 0,
    bestDifficulty: null,
    runs: 0,
    wins: 0,
    normalWins: 0,
    hardWins: 0,
    achievements: [],
    codex: {
      units: [],
      enemies: [],
      relics: [],
    },
    tutorialSeen: [],
    lastRun: null,
  };
}

function defaultSettingsFallback() {
  return {
    master: 0.72,
    music: 0.38,
    sfx: 0.65,
    shake: true,
    flash: true,
    scanlines: true,
    language: "zh",
  };
}

function initialState() {
  return {
    screen: "title",
    phase: "prep",
    paused: false,
    wave: 1,
    waveTime: 0,
    waveDamageTaken: 0,
    waveKills: 0,
    coreHp: CORE_MAX,
    coreMax: CORE_MAX,
    gold: STARTING_GOLD,
    difficulty: "normal",
    relics: [],
    units: [],
    enemies: [],
    projectiles: [],
    floaters: [],
    particles: [],
    effects: [],
    spawnQueue: [],
    spawnedTotal: 0,
    spawnedCount: 0,
    slot: ["blade", "bow", "flask", "dagger", "shield", "bow", "crown", "flask", "dagger"],
    slotReady: false,
    spinning: false,
    spinCount: 0,
    spinCost: BASE_SPIN_COST,
    nudge: 1,
    nudgeMax: 1,
    nudgeMode: false,
    nudgeSelection: null,
    pity: 0,
    pityThreshold: PITY_MAX,
    lastWinLines: [],
    scoredLines: [],
    lastSpinResult: null,
    selectedUnitId: null,
    draggingUnitId: null,
    phaseTransition: null,
    rewardChoices: [],
    rewardRerolled: false,
    rewardWave: 0,
    pendingEvolutions: [],
    activeEvolution: null,
    bossId: null,
    seed: 1,
    rngSeed: 1,
    stats: {
      spins: 0,
      kills: 0,
      goldEarned: 0,
      goldSpent: 0,
      linesHit: 0,
      jackpots: 0,
      unitsSummoned: 0,
      unitsLost: 0,
      damageTaken: 0,
      relicsTaken: 0,
      bestSpinLines: 0,
      bosses: 0,
      maxRank: 1,
    },
    tutorialStep: 0,
    tutorialDismissed: false,
    reviveAvailable: false,
    reviveUsed: false,
    speed: 1,
    finalWaveCleared: false,
    victorySigils: 0,
    defeatReason: "",
    lastClearedWave: 0,
    lastWaveReward: null,
    runStartTime: Date.now(),
  };
}

export class Game {
  constructor() {
    this.state = initialState();
    this.meta = this.loadMeta();
    this.settings = defaultSettingsFallback();
    this.listeners = new Map();
    this.uid = 1;
    this.projectileUid = 1;
    this.spinTimeout = null;
    this.relicChoicesCache = null;
    this.lastSaveAt = 0;
  }

  on(type, listener) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(listener);
    return () => this.listeners.get(type)?.delete(listener);
  }

  emit(type, payload = {}) {
    const listeners = this.listeners.get(type);
    if (!listeners) return;
    for (const listener of [...listeners]) {
      try {
        listener(payload);
      } catch (error) {
        console.error(`Game event listener failed: ${type}`, error);
      }
    }
  }

  get hasActiveRun() {
    return this.state.screen === "run";
  }

  get isBattle() {
    return this.state.phase === "battle";
  }

  get isSpinning() {
    return this.state.spinning;
  }

  loadMeta() {
    try {
      const raw = localStorage.getItem(META_SAVE_KEY);
      if (!raw) return defaultMeta();
      const parsed = JSON.parse(raw);
      return {
        ...defaultMeta(),
        ...parsed,
        codex: { ...defaultMeta().codex, ...(parsed.codex || {}) },
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
        nodes: Array.isArray(parsed.nodes) ? parsed.nodes : [],
        tutorialSeen: Array.isArray(parsed.tutorialSeen) ? parsed.tutorialSeen : [],
      };
    } catch {
      return defaultMeta();
    }
  }

  saveMeta() {
    try {
      localStorage.setItem(META_SAVE_KEY, JSON.stringify(this.meta));
    } catch {
      // Local storage can be unavailable in private preview contexts.
    }
  }

  applySettings(settings) {
    this.settings = { ...this.settings, ...settings };
    document.documentElement.classList.toggle("no-scanlines", !this.settings.scanlines);
  }

  random() {
    let t = (this.state.rngSeed = (this.state.rngSeed + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  randomRange(min, max) {
    return min + this.random() * (max - min);
  }

  randomInt(min, max) {
    return Math.floor(this.randomRange(min, max + 1));
  }

  shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  pick(array) {
    return array[Math.floor(this.random() * array.length)];
  }

  weightedPick(entries) {
    const total = entries.reduce((sum, entry) => sum + entry.weight, 0);
    let roll = this.random() * total;
    for (const entry of entries) {
      roll -= entry.weight;
      if (roll <= 0) return entry.value;
    }
    return entries[entries.length - 1].value;
  }

  makeSeed() {
    const now = Date.now();
    return ((now & 0xffffffff) ^ Math.floor(Math.random() * 0xffffffff)) >>> 0;
  }

  newRun(difficulty = "normal") {
    this.clearSpinTimer();
    const settings = this.settings;
    this.state = initialState();
    this.state.settings = settings;
    this.state.screen = "run";
    this.state.difficulty = DIFFICULTIES[difficulty] ? difficulty : "normal";
    this.state.seed = this.makeSeed();
    this.state.rngSeed = this.state.seed;
    this.state.runStartTime = Date.now();
    this.uid = 1;
    this.projectileUid = 1;

    const diff = DIFFICULTIES[this.state.difficulty];
    const hasNode = (id) => this.meta.nodes.includes(id);
    this.state.gold = diff.startGold + (hasNode("deep_pockets") ? 5 : 0);
    this.state.coreMax = diff.startCore + (hasNode("iron_vault") ? 4 : 0);
    this.state.coreHp = this.state.coreMax;
    this.state.spinCost = this.calculateSpinCost();
    this.state.nudge = 1 + (hasNode("steady_hands") ? 1 : 0);
    this.state.nudgeMax = this.state.nudge;
    this.state.reviveAvailable = hasNode("lucky_scar");
    this.state.pityThreshold = PITY_MAX;
    this.state.slot = this.generateInitialSlot();
    this.state.stats.maxRank = 1;
    this.state.tutorialStep = 0;
    this.state.lastClearedWave = 0;
    this.state.finalWaveCleared = false;

    if (hasNode("old_contract")) {
      const commons = RELICS.filter((relic) => relic.rarity === "common");
      const relic = commons[Math.floor(Math.random() * commons.length)];
      this.addRelic(relic.id, { silent: true });
    }

    this.markCodex("units", "blade");
    this.emit("newRun", { state: this.state });
    this.emit("toast", {
      text: hasNode("old_contract") ? "旧日契约生效：一件遗物从灰烬中醒来。" : "新契约已签下。拉下拉杆，让命运替你守夜。",
      kind: "good",
    });
    this.emit("scene", "prep");
    this.checkpoint();
    this.emit("state", this.state);
    this.emit("tutorial", { step: 0 });
    return this.state;
  }

  generateInitialSlot() {
    const patterns = [
      ["blade", "bow", "flask", "dagger", "shield", "bow", "crown", "flask", "dagger"],
      ["bow", "flask", "dagger", "shield", "blade", "crown", "flask", "dagger", "bow"],
      ["shield", "dagger", "bow", "flask", "crown", "blade", "dagger", "bow", "flask"],
    ];
    return [...this.pick(patterns)];
  }

  calculateSpinCost() {
    let cost = BASE_SPIN_COST;
    if (this.hasRelic("gilded_die")) cost -= 1;
    if (this.hasRelic("high_roller")) cost += 2;
    return Math.max(SPIN_FLOOR, cost);
  }

  hasRelic(id) {
    return this.state.relics.some((relic) => relic.id === id);
  }

  getRelicCount() {
    return this.state.relics.length;
  }

  startSpin() {
    if (this.state.screen !== "run") return { ok: false, reason: "no_run" };
    if (this.state.spinning) return { ok: false, reason: "spinning" };
    if (!["prep", "battle"].includes(this.state.phase)) return { ok: false, reason: "phase" };
    if (this.state.gold < this.state.spinCost) {
      this.emit("sound", "error");
      this.emit("toast", { text: "金币不足。庄家不接受空头承诺。", kind: "danger" });
      return { ok: false, reason: "gold" };
    }

    this.state.spinning = true;
    this.state.nudgeMode = false;
    this.state.nudgeSelection = null;
    this.state.gold -= this.state.spinCost;
    this.state.stats.goldSpent += this.state.spinCost;
    this.state.spinCount += 1;
    this.state.stats.spins += 1;
    this.updateUIHints();

    const threshold = this.state.pityThreshold;
    const forced = this.state.pity >= threshold - 1;
    const result = this.rollSlotResult(forced);
    const payload = {
      result,
      forced,
      staggered: this.state.spinCount % 4 === 0,
      cost: this.state.spinCost,
    };
    this.emit("spinStarted", payload);
    this.emit("sound", "lever");
    this.emit("state", this.state);

    this.clearSpinTimer();
    const spinDuration = payload.staggered ? 1720 : 1480;
    this.spinTimeout = setTimeout(() => {
      this.spinTimeout = null;
      this.resolveSpin(result, { forced });
    }, spinDuration);
    return { ok: true, ...payload, duration: spinDuration };
  }

  clearSpinTimer() {
    if (this.spinTimeout) {
      clearTimeout(this.spinTimeout);
      this.spinTimeout = null;
    }
  }

  rollSymbol() {
    const entries = SYMBOL_ORDER.map((id) => {
      let weight = SYMBOLS[id].weight;
      if (id === "crown" && this.hasRelic("crown_fragment")) weight *= 1.9;
      return { value: id, weight };
    });
    return this.weightedPick(entries);
  }

  rollSlotResult(forced = false) {
    const result = Array.from({ length: 9 }, () => this.rollSymbol());
    if (forced) {
      const payline = this.pick(PAYLINES);
      const symbol = this.rollSymbol();
      for (const cell of payline.cells) result[cell] = symbol;
    }
    return result;
  }

  resolveSpin(result, options = {}) {
    if (this.state.screen !== "run") return;
    this.state.spinning = false;
    this.state.slot = [...result];
    this.state.slotReady = true;
    this.state.nudgeMode = false;
    this.state.nudgeSelection = null;

    const wildIndex = this.hasRelic("wild_heart") ? 4 : -1;
    const wins = this.evaluateSlot(result, wildIndex);
    this.state.pityThreshold = PITY_MAX;
    this.state.lastWinLines = wins.map((win) => win.id);
    this.state.scoredLines = wins.map((win) => win.id);
    this.state.lastSpinResult = {
      result: [...result],
      wins,
      forced: Boolean(options.forced),
      time: Date.now(),
    };

    if (wins.length === 0) {
      if (!options.forced) {
        this.state.pity = Math.min(this.state.pityThreshold - 1, this.state.pity + 1);
      }
      const compensation = 2 + (this.hasRelic("lucky_coin") ? 3 : 0);
      this.addGold(compensation, { silent: true });
      this.emit("spinResolved", {
        wins,
        jackpot: false,
        combo: 0,
        compensation,
        forced: Boolean(options.forced),
        summoned: [],
      });
      this.emit("toast", {
        text: `命运沉默。霉运补偿 +${compensation} 金币。${this.state.pity >= this.state.pityThreshold - 1 ? "下一旋，命运必定回应。" : ""}`,
        kind: "normal",
      });
      this.emit("sound", "reel_stop");
      this.checkAchievement("line_of_work");
      this.checkpoint();
      this.emit("state", this.state);
      return;
    }

    this.state.pity = 0;
    const jackpot = wins.length >= 3;
    const combo = wins.length;
    if (jackpot) {
      this.state.stats.jackpots += 1;
      this.checkAchievement("jackpot");
    }
    this.state.stats.bestSpinLines = Math.max(this.state.stats.bestSpinLines, wins.length);
    this.state.stats.linesHit += wins.length;
    let bonusGold = 0;
    if (jackpot) bonusGold += 8;
    else if (wins.length === 2) bonusGold += 3;
    if (this.hasRelic("golden_fever")) bonusGold += wins.length * 2;
    if (bonusGold > 0) this.addGold(bonusGold, { silent: true });

    const summoned = this.summonWinningLines(wins, { jackpot });
    this.emit("spinResolved", {
      wins,
      jackpot,
      combo,
      compensation: 0,
      bonusGold,
      summoned,
    });
    this.emit("sound", jackpot ? "jackpot" : wins.length > 1 ? "win_big" : "win");
    if (jackpot) {
      this.emit("flash");
      this.emit("shake", 1.4);
    }
    this.checkAchievement("line_of_work");
    this.checkFullHouse();
    this.checkpoint();
    this.emit("state", this.state);
  }

  evaluateSlot(slot, wildIndex = -1) {
    const wins = [];
    for (const payline of PAYLINES) {
      const values = payline.cells.map((index) => (index === wildIndex ? null : slot[index]));
      const nonWild = values.filter(Boolean);
      if (!nonWild.length) continue;
      const symbol = nonWild[0];
      if (nonWild.every((value) => value === symbol) && (nonWild.length >= 2 || wildIndex < 0)) {
        wins.push({ ...payline, symbol, wild: wildIndex >= 0 && payline.cells.includes(wildIndex) });
      }
    }
    return wins;
  }

  summonWinningLines(wins, { jackpot = false } = {}) {
    const summoned = [];
    for (const win of wins) {
      const unitType = SYMBOLS[win.symbol].unit;
      let rank = 1;
      if (jackpot) rank += 1;
      if (this.hasRelic("high_roller") && this.random() < 0.3) rank += 1;
      rank = clamp(rank, 1, 5);
      const unit = this.spawnUnit(unitType, {
        rank,
        source: "slot",
        forceLane: win.id === "top" ? 0 : win.id === "middle" ? 1 : win.id === "bottom" ? 2 : null,
      });
      if (unit) summoned.push(unit.id);
      this.emit("sound", "summon");
    }
    return summoned;
  }

  chooseSpawnTile(type) {
    const def = UNIT_DEFS[type];
    const occupied = new Set(this.state.units.map((unit) => `${unit.lane}:${unit.col}`));
    const lanes = [0, 1, 2].sort((a, b) => {
      const countA = this.state.units.filter((unit) => unit.lane === a).length;
      const countB = this.state.units.filter((unit) => unit.lane === b).length;
      if (countA !== countB) return countA - countB;
      return this.random() - 0.5;
    });
    const columns = def.placement === "front" ? [2, 1, 0] : [0, 1, 2];
    for (const col of columns) {
      for (const lane of lanes) {
        if (!occupied.has(`${lane}:${col}`)) return { lane, col };
      }
    }
    return null;
  }

  spawnUnit(type, { rank = 1, lane = null, col = null, source = "slot" } = {}) {
    if (!UNIT_DEFS[type]) return null;
    let tile = lane !== null && col !== null ? { lane, col } : null;
    if (tile && this.getUnitAt(tile.lane, tile.col)) tile = null;
    if (!tile) tile = this.chooseSpawnTile(type);
    this.markCodex("units", type);

    if (!tile) {
      const candidate = this.state.units
        .filter((unit) => unit.type === type && unit.rank < 5)
        .sort((a, b) => a.rank - b.rank)[0];
      if (candidate) {
        const temp = {
          id: -1,
          type,
          rank,
          xp: 0,
          branch: null,
        };
        this.feedUnitInternal(temp, candidate, { auto: true });
        this.emit("toast", { text: "战场已满，新守军被同型守军吞噬。", kind: "good" });
        return null;
      }
      const overflowValue = 2 + Math.ceil(rank / 2);
      this.addGold(overflowValue, { silent: true });
      this.emit("toast", { text: `战场已满，召唤物化为 ${overflowValue} 金币。`, kind: "normal" });
      return null;
    }

    const unit = {
      id: this.uid++,
      type,
      lane: tile.lane,
      col: tile.col,
      rank,
      xp: 0,
      branch: null,
      hp: 1,
      maxHp: 1,
      shield: 0,
      attackTimer: this.randomRange(0.05, 0.4),
      hitFlash: 0,
      attackPulse: 0,
      bobOffset: this.randomRange(0, 2),
      x: TILE_X[tile.col],
      y: LANE_Y[tile.lane],
      source,
      lastTargetId: null,
      kills: 0,
      attackCount: 0,
    };
    this.refreshUnitStats(unit, { fill: true });
    this.state.units.push(unit);
    this.state.selectedUnitId = unit.id;
    this.state.stats.unitsSummoned += 1;
    this.addFx("summon", {
      x: unit.x,
      y: unit.y,
      color: UNIT_DEFS[type].color,
      life: 0.7,
    });
    this.addParticles(unit.x, unit.y, 14, UNIT_DEFS[type].color, { spread: 48, up: 55, gravity: 25 });
    this.emit("unitSummoned", { unit, source });
    this.emit("state", this.state);
    return unit;
  }

  getUnitAt(lane, col) {
    return this.state.units.find((unit) => unit.lane === lane && unit.col === col) || null;
  }

  getUnitById(id) {
    return this.state.units.find((unit) => unit.id === id) || null;
  }

  getUnitStats(unit) {
    const def = UNIT_DEFS[unit.type];
    const rankMul = Math.pow(1.58, unit.rank - 1);
    let hp = def.base.hp * rankMul;
    let atk = def.base.atk * rankMul;
    let interval = def.base.interval * Math.pow(0.965, unit.rank - 1);
    let range = def.base.range;
    let armor = def.base.armor || 0;
    let splash = def.base.splash || 0;
    let crit = 0.05;
    let critMultiplier = 1.8;
    let dodge = 0;
    let lifesteal = 0;
    let chain = def.base.chain || 0;
    let attackSpeedBonus = 0;
    let damageBonus = 0;
    let maxHpBonus = 0;
    let rangeBonus = 0;
    let openingBlow = 0;
    let cleave = 0;
    let pierce = 0;
    let doubleShot = 0;
    let burnOnHit = 0;
    let poisonOnHit = 0;
    let weakenOnHit = 0;
    let weakenTime = 0;
    let stunEvery = 0;
    let waveShield = 0;
    let chainFalloff = 0.72;

    if (unit.branch) {
      const branch = def.branches.find((entry) => entry.id === unit.branch);
      if (branch?.effects) {
        const effects = branch.effects;
        if (effects.damage) damageBonus += effects.damage;
        if (effects.maxHp) maxHpBonus += effects.maxHp;
        if (effects.attackSpeed) attackSpeedBonus += effects.attackSpeed;
        if (effects.range) rangeBonus += effects.range;
        if (effects.cleave) cleave = effects.cleave;
        if (effects.openingBlow) openingBlow = effects.openingBlow;
        if (effects.pierce) pierce = Math.max(pierce, effects.pierce);
        if (effects.doubleShot) doubleShot = effects.doubleShot;
        if (effects.splash) splash *= 1 + effects.splash;
        if (effects.burn) burnOnHit = Math.max(burnOnHit, effects.burn);
        if (effects.poison) poisonOnHit = Math.max(poisonOnHit, effects.poison);
        if (effects.weaken) weakenOnHit = Math.max(weakenOnHit, effects.weaken);
        if (effects.weakenTime) weakenTime = Math.max(weakenTime, effects.weakenTime);
        if (effects.crit) crit += effects.crit;
        if (effects.critMult) critMultiplier = Math.max(critMultiplier, effects.critMult);
        if (effects.dodge) dodge += effects.dodge;
        if (effects.lifesteal) lifesteal += effects.lifesteal;
        if (effects.chain) chain += effects.chain;
        if (effects.chainFalloff) chainFalloff = effects.chainFalloff;
        if (effects.stunEvery) stunEvery = effects.stunEvery;
        if (effects.waveShield) waveShield = effects.waveShield;
      }
    }

    if (this.hasRelic("executioner") && unit.type === "blade") damageBonus += 0.35;
    if (this.hasRelic("piercing_verse") && unit.type === "bow") pierce = Math.max(pierce, 0.55);
    if (this.hasRelic("volatile_ledger") && unit.type === "flask") {
      splash *= 1.4;
      burnOnHit = Math.max(burnOnHit, 2);
    }
    if (this.hasRelic("aegis_of_debt")) {
      if (unit.type === "shield") maxHpBonus += 0.35;
      maxHpBonus += 0.08;
    }
    if (this.hasRelic("shadow_pact") && unit.type === "dagger") {
      crit += 0.2;
      critMultiplier = Math.max(critMultiplier, 2.1);
    }
    if (this.hasRelic("crown_fragment") && unit.type === "prism") chain += 1;
    if (this.hasRelic("blood_oath")) {
      damageBonus += 0.28;
      maxHpBonus -= 0.12;
    }
    if (this.hasRelic("vanguard_banner") && unit.col === 2) {
      damageBonus += 0.22;
      maxHpBonus += 0.22;
    }
    if (this.hasRelic("backline_orders") && unit.col === 0) {
      damageBonus += 0.2;
      rangeBonus += 0.18;
    }
    if (this.hasRelic("glass_cannon")) damageBonus += 0.42;
    if (this.hasRelic("last_stand") && this.state.coreHp <= 5) damageBonus += 0.65;

    if (unit.type === "prism") chain = Math.max(1, chain);
    damageBonus *= 1 + (unit.rank - 1) * 0.025;
    hp *= Math.max(0.35, 1 + maxHpBonus);
    atk *= 1 + damageBonus;
    interval /= 1 + attackSpeedBonus;
    range *= 1 + rangeBonus;
    splash *= rankMul > 1 ? 1 + (unit.rank - 1) * 0.035 : 1;
    armor += Math.floor((unit.rank - 1) * 2);
    crit = clamp(crit, 0, 0.85);
    dodge = clamp(dodge, 0, 0.6);
    chain = Math.floor(chain);

    return {
      hp: Math.round(hp),
      atk: Math.round(atk * 10) / 10,
      interval: Math.max(0.22, interval),
      range,
      armor,
      splash,
      crit,
      critMultiplier,
      dodge,
      lifesteal,
      chain,
      openingBlow,
      cleave,
      pierce,
      doubleShot,
      burnOnHit,
      poisonOnHit,
      weakenOnHit,
      weakenTime,
      stunEvery,
      waveShield,
      chainFalloff,
    };
  }

  refreshUnitStats(unit, { fill = false } = {}) {
    const oldMax = unit.maxHp || 1;
    const ratio = fill ? 1 : unit.hp / Math.max(1, oldMax);
    const stats = this.getUnitStats(unit);
    unit.maxHp = stats.hp;
    unit.atk = stats.atk;
    unit.interval = stats.interval;
    unit.range = stats.range;
    unit.armor = stats.armor;
    unit.splash = stats.splash;
    unit.crit = stats.crit;
    unit.critMultiplier = stats.critMultiplier;
    unit.dodge = stats.dodge;
    unit.lifesteal = stats.lifesteal;
    unit.chain = stats.chain;
    unit.openingBlow = stats.openingBlow;
    unit.cleave = stats.cleave;
    unit.pierce = stats.pierce;
    unit.doubleShot = stats.doubleShot;
    unit.burnOnHit = stats.burnOnHit;
    unit.poisonOnHit = stats.poisonOnHit;
    unit.weakenOnHit = stats.weakenOnHit;
    unit.weakenTime = stats.weakenTime;
    unit.stunEvery = stats.stunEvery;
    unit.waveShield = stats.waveShield;
    unit.chainFalloff = stats.chainFalloff;
    unit.hp = fill ? unit.maxHp : clamp(unit.maxHp * ratio, 1, unit.maxHp);
    unit.x = TILE_X[unit.col];
    unit.y = LANE_Y[unit.lane];
    this.state.stats.maxRank = Math.max(this.state.stats.maxRank, unit.rank);
  }

  refreshAllUnits({ preserve = true } = {}) {
    for (const unit of this.state.units) {
      this.refreshUnitStats(unit, { fill: !preserve });
    }
  }

  selectUnit(id) {
    if (!this.getUnitById(id)) {
      this.state.selectedUnitId = null;
    } else {
      this.state.selectedUnitId = id;
    }
    this.emit("selection", { id: this.state.selectedUnitId });
    this.emit("state", this.state);
  }

  dropUnit(unitId, lane, col) {
    if (this.state.phase !== "prep") {
      this.emit("toast", { text: "战火之中无法重整阵型。", kind: "normal" });
      return false;
    }
    const unit = this.getUnitById(unitId);
    if (!unit) return false;
    if (lane < 0 || lane >= BOARD_ROWS || col < 0 || col >= BOARD_COLS) return false;
    const target = this.getUnitAt(lane, col);
    if (target && target.id !== unit.id) {
      return this.feedUnit(unitId, target.id);
    }
    if (target?.id === unit.id) return false;
    unit.lane = lane;
    unit.col = col;
    this.refreshUnitStats(unit);
    this.emit("sound", "select");
    this.emit("unitMoved", { unit });
    this.emit("state", this.state);
    this.checkpoint();
    return true;
  }

  feedUnit(sourceId, targetId) {
    if (!["prep", "battle"].includes(this.state.phase)) return false;
    if (this.state.phase === "battle") {
      this.emit("toast", { text: "战斗中无法手动吞噬。等这一波结束吧。", kind: "normal" });
      return false;
    }
    const source = this.getUnitById(sourceId);
    const target = this.getUnitById(targetId);
    if (!source || !target || source.id === target.id) return false;
    this.feedUnitInternal(source, target);
    this.state.selectedUnitId = target.id;
    this.checkpoint();
    this.emit("state", this.state);
    return true;
  }

  feedUnitInternal(source, target, { auto = false } = {}) {
    if (!source || !target || target.rank >= 5) return false;
    const sameType = source.type === target.type;
    const sourceRank = source.rank || 1;
    const gainedXp = sourceRank + (sameType ? 1 : 0);
    const oldRank = target.rank;
    target.xp += gainedXp;
    let levels = 0;
    while (target.rank < 5 && target.xp >= xpNeeded(target.rank)) {
      target.xp -= xpNeeded(target.rank);
      target.rank += 1;
      levels += 1;
    }
    if (target.rank >= 5) target.xp = 0;
    if (source.id !== -1) {
      const index = this.state.units.findIndex((unit) => unit.id === source.id);
      if (index >= 0) this.state.units.splice(index, 1);
    }
    this.refreshUnitStats(target, { fill: levels > 0 });
    this.state.selectedUnitId = target.id;
    this.addFx("devour", {
      x: TILE_X[target.col],
      y: LANE_Y[target.lane],
      color: UNIT_DEFS[target.type].color,
      life: 0.8,
    });
    this.emit("sound", levels > 0 ? "unit_merge" : "select");
    this.emit("unitFed", { source, target, levels, auto });
    if (levels > 0) {
      this.emit("toast", {
        text: `${UNIT_DEFS[target.type].name} 升至 ${target.rank} 星。`,
        kind: "good",
      });
      if (target.rank >= 3) this.checkAchievement("star_three");
      if (target.rank >= 5) this.checkAchievement("rank_five");
      if (target.rank >= 3 && !target.branch) this.queueEvolution(target.id);
    } else {
      this.emit("toast", {
        text: `${UNIT_DEFS[target.type].name} 吞噬了 ${UNIT_DEFS[source.type]?.name || "回声"}，获得 ${gainedXp} 点成长。`,
        kind: "normal",
      });
    }
    return true;
  }

  sellUnit(id) {
    if (this.state.phase !== "prep") return false;
    const unit = this.getUnitById(id);
    if (!unit) return false;
    const value = unitSaleValue(unit);
    this.state.units = this.state.units.filter((entry) => entry.id !== id);
    this.addGold(value, { silent: true });
    this.state.selectedUnitId = null;
    this.emit("sound", "gold");
    this.emit("toast", { text: `守军离开战场，留下 ${value} 金币。`, kind: "normal" });
    this.emit("unitSold", { unit, value });
    this.emit("state", this.state);
    this.checkpoint();
    return true;
  }

  queueEvolution(unitId) {
    if (!this.state.pendingEvolutions.includes(unitId)) {
      this.state.pendingEvolutions.push(unitId);
    }
    this.openNextEvolution();
  }

  openNextEvolution() {
    if (this.state.activeEvolution) return;
    const id = this.state.pendingEvolutions.shift();
    if (id === undefined) return;
    const unit = this.getUnitById(id);
    if (!unit || unit.branch || unit.rank < 3) {
      this.openNextEvolution();
      return;
    }
    this.state.activeEvolution = unit.id;
    if (this.state.phase === "battle") this.state.paused = true;
    this.emit("evolutionReady", { unit });
    this.emit("sound", "unit_evolve");
  }

  chooseEvolution(branchId) {
    const unit = this.getUnitById(this.state.activeEvolution);
    if (!unit) {
      this.state.activeEvolution = null;
      this.openNextEvolution();
      return false;
    }
    const branch = UNIT_DEFS[unit.type].branches.find((entry) => entry.id === branchId);
    if (!branch) return false;
    unit.branch = branch.id;
    this.refreshUnitStats(unit, { fill: true });
    this.state.activeEvolution = null;
    this.emit("sound", "unit_evolve");
    this.emit("toast", { text: `${UNIT_DEFS[unit.type].name} 进化为「${branch.name}」。`, kind: "good" });
    this.emit("evolutionChosen", { unit, branch });
    if (this.state.pendingEvolutions.length) {
      setTimeout(() => this.openNextEvolution(), 300);
    } else {
      this.state.paused = false;
    }
    this.checkpoint();
    this.emit("state", this.state);
    return true;
  }

  addGold(amount, { silent = false } = {}) {
    if (!amount) return;
    this.state.gold += amount;
    if (amount > 0) this.state.stats.goldEarned += amount;
    if (!silent) {
      this.emit("sound", "gold");
      this.emit("goldPulse", { amount });
    }
    this.emit("state", this.state);
  }

  addRelic(id, { silent = false } = {}) {
    if (this.hasRelic(id)) return false;
    const relic = RELICS.find((entry) => entry.id === id);
    if (!relic) return false;
    this.state.relics.push({ ...relic });
    this.state.stats.relicsTaken = this.state.relics.length;
    this.markCodex("relics", id);
    if (id === "second_lever") {
      this.state.nudgeMax += 1;
      this.state.nudge += 1;
    }
    if (id === "gilded_heart") {
      this.state.coreMax += 5;
      this.state.coreHp = Math.min(this.state.coreMax, this.state.coreHp + 5);
    }
    if (id === "echo_sigil") {
      this.state.pityThreshold = 2;
    }
    this.state.spinCost = this.calculateSpinCost();
    this.refreshAllUnits({ preserve: true });
    if (this.state.stats.relicsTaken >= 5) this.checkAchievement("collector");
    if (!silent) {
      this.emit("sound", "heal");
      this.emit("toast", { text: `获得遗物「${relic.name}」`, kind: "gold" });
    }
    this.emit("state", this.state);
    return true;
  }

  offerRelics() {
    const owned = new Set(this.state.relics.map((relic) => relic.id));
    const pool = RELICS.filter((relic) => !owned.has(relic.id));
    if (!pool.length) {
      this.state.rewardChoices = [];
      return [];
    }
    const weights = { common: 5, rare: 3.2, legendary: 1.1, cursed: 2 };
    const choices = [];
    const localPool = [...pool];
    while (choices.length < Math.min(3, localPool.length)) {
      const entries = localPool.map((relic) => ({
        value: relic,
        weight: weights[relic.rarity] || 1,
      }));
      const relic = this.weightedPick(entries);
      choices.push(relic);
      localPool.splice(localPool.indexOf(relic), 1);
    }
    this.state.rewardChoices = choices.map((relic) => relic.id);
    this.state.rewardRerolled = false;
    for (const relic of choices) this.markCodex("relics", relic.id);
    this.emit("rewardReady", { choices: choices.map((relic) => relic.id), wave: this.state.rewardWave });
    return this.state.rewardChoices;
  }

  rerollReward() {
    if (this.state.rewardRerolled || this.state.phase !== "reward") return false;
    if (this.state.gold < 2) {
      this.emit("sound", "error");
      return false;
    }
    const owned = new Set(this.state.relics.map((relic) => relic.id));
    const current = new Set(this.state.rewardChoices);
    const pool = RELICS.filter((relic) => !owned.has(relic.id) && !current.has(relic.id));
    if (!pool.length) {
      this.emit("toast", { text: "没有更多可抽取的遗物。", kind: "normal" });
      return false;
    }
    this.addGold(-2, { silent: true });
    this.state.rewardRerolled = true;
    const weights = { common: 5, rare: 3.2, legendary: 1.1, cursed: 2 };
    const choices = [];
    const localPool = [...pool];
    while (choices.length < Math.min(3, localPool.length)) {
      const relic = this.weightedPick(localPool.map((entry) => ({ value: entry, weight: weights[entry.rarity] || 1 })));
      choices.push(relic);
      localPool.splice(localPool.indexOf(relic), 1);
    }
    this.state.rewardChoices = choices.map((relic) => relic.id);
    for (const relic of choices) this.markCodex("relics", relic.id);
    this.emit("sound", "ui_click");
    this.emit("rewardReady", { choices: this.state.rewardChoices, wave: this.state.rewardWave, reroll: true });
    this.emit("state", this.state);
    return true;
  }

  chooseReward(relicId) {
    if (this.state.phase !== "reward") return false;
    const id = relicId || this.state.rewardChoices[0];
    if (!this.state.rewardChoices.includes(id)) return false;
    this.addRelic(id);
    this.state.rewardChoices = [];
    this.emit("rewardChosen", { id });
    this.beginNextWavePrep();
    return true;
  }

  skipReward() {
    if (this.state.phase !== "reward") return false;
    this.addGold(6, { silent: true });
    this.state.rewardChoices = [];
    this.emit("toast", { text: "你把选择留给下一夜。获得 6 金币。", kind: "normal" });
    this.beginNextWavePrep();
    return true;
  }

  startWave() {
    if (this.state.screen !== "run" || this.state.phase !== "prep") return false;
    if (this.state.spinning) {
      this.emit("toast", { text: "轮盘仍在旋转，等它停下来。", kind: "normal" });
      return false;
    }
    if (this.state.units.length === 0) {
      this.emit("toast", { text: "至少召唤一名守军，否则金库无人看守。", kind: "danger" });
      this.emit("sound", "error");
      return false;
    }
    this.state.phase = "battle";
    this.state.paused = false;
    this.state.waveTime = 0;
    this.state.waveDamageTaken = 0;
    this.state.waveKills = 0;
    this.state.spawnQueue = this.buildWaveQueue(this.state.wave);
    this.state.spawnedTotal = this.state.spawnQueue.length;
    this.state.spawnedCount = 0;
    this.state.enemies = [];
    this.state.projectiles = [];
    this.state.bossId = null;
    this.state.pendingEvolutions = this.state.pendingEvolutions.filter((id) => this.getUnitById(id));
    this.state.nudgeMode = false;
    this.state.nudgeSelection = null;

    for (const unit of this.state.units) {
      unit.attackTimer = Math.min(unit.attackTimer, 0.3);
      unit.shield = unit.waveShield ? Math.round(unit.maxHp * unit.waveShield) : 0;
      unit.attackPulse = 0;
      unit.hitFlash = 0;
    }

    const wave = WAVES[this.state.wave - 1];
    const isBoss = Boolean(wave?.boss);
    this.emit("waveStarted", {
      wave: this.state.wave,
      data: wave,
      isBoss,
      boss: wave?.boss || null,
    });
    this.emit("sound", isBoss ? "boss_start" : "wave_start");
    this.emit("shake", isBoss ? 1.2 : 0.45);
    this.emit("scene", isBoss ? "boss" : "battle");
    this.emit("state", this.state);
    this.saveRunSnapshot();
    return true;
  }

  buildWaveQueue(waveIndex) {
    const wave = WAVES[waveIndex - 1];
    if (!wave) return [];
    const queue = [];
    for (const group of wave.groups) {
      for (let i = 0; i < group.count; i += 1) {
        queue.push({
          time: (group.start || 1) + i * (group.interval || 1),
          type: group.type,
          lane: group.lanes?.length ? group.lanes[i % group.lanes.length] : i % 3,
        });
      }
    }
    queue.sort((a, b) => a.time - b.time);
    return queue;
  }

  update(dt) {
    if (this.state.screen !== "run") return;
    if (this.state.paused) return;
    const scaled = dt * (this.state.phase === "battle" ? this.state.speed : 1);
    if (this.state.phase === "battle") {
      this.updateBattle(scaled);
    } else if (this.state.phase === "transition") {
      this.updateTransition(scaled);
    }
    this.updateEffects(scaled);
  }

  updateBattle(dt) {
    this.state.waveTime += dt;
    while (
      this.state.spawnedCount < this.state.spawnQueue.length &&
      this.state.waveTime >= this.state.spawnQueue[this.state.spawnedCount].time
    ) {
      const spawn = this.state.spawnQueue[this.state.spawnedCount];
      this.spawnEnemy(spawn.type, spawn.lane);
      this.state.spawnedCount += 1;
    }

    this.updateStatusEffects(dt);
    this.updateUnits(dt);
    this.updateEnemies(dt);
    this.updateProjectiles(dt);
    this.state.enemies = this.state.enemies.filter((enemy) => !enemy.dead);
    this.state.units = this.state.units.filter((unit) => !unit.dead);

    for (const unit of this.state.units) {
      unit.hitFlash = Math.max(0, unit.hitFlash - dt);
      unit.attackPulse = Math.max(0, unit.attackPulse - dt * 4);
    }

    if (this.state.coreHp <= 0) {
      this.handleCoreDestroyed();
      return;
    }

    if (
      this.state.spawnedCount >= this.state.spawnQueue.length &&
      this.state.enemies.length === 0 &&
      this.state.phase === "battle"
    ) {
      this.completeWave();
    }
  }

  updateUnits(dt) {
    for (const unit of this.state.units) {
      if (unit.dead) continue;
      unit.attackTimer -= dt;
      if (unit.attackTimer > 0) continue;
      const target = this.findTargetForUnit(unit);
      if (!target) {
        unit.attackTimer = 0.05;
        continue;
      }
      this.unitAttack(unit, target);
      unit.attackTimer = unit.interval;
    }
  }

  findTargetForUnit(unit) {
    let best = null;
    let bestDistance = Infinity;
    for (const enemy of this.state.enemies) {
      if (enemy.dead || enemy.lane !== unit.lane) continue;
      const gap = enemy.x - unit.x;
      if (gap < -28 || gap > unit.range) continue;
      const dist = Math.abs(gap);
      if (dist < bestDistance) {
        bestDistance = dist;
        best = enemy;
      }
    }
    return best;
  }

  unitAttack(unit, target) {
    const def = UNIT_DEFS[unit.type];
    const critical = this.random() < unit.crit;
    let damage = unit.atk * (critical ? unit.critMultiplier : 1);
    if (unit.openingBlow && target.hp / target.maxHp > 0.7) damage *= 1 + unit.openingBlow;
    if (unit.type === "prism" && target.weakenedByPrism) damage *= 1.15;

    unit.attackCount += 1;
    unit.attackPulse = 1;
    unit.lastTargetId = target.id;

    if (unit.type === "bow") {
      this.spawnUnitProjectile(unit, target, {
        kind: "arrow",
        damage,
        color: "#dfe6c0",
      });
      if (unit.doubleShot && this.random() < unit.doubleShot) {
        const second = this.findSecondaryTarget(unit, target);
        if (second) {
          this.spawnUnitProjectile(unit, second, {
            kind: "arrow",
            damage: damage * 0.5,
            color: "#dfe6c0",
            offset: 5,
          });
        }
      }
      this.emit("sound", "arrow");
      return;
    }

    if (unit.type === "flask") {
      this.spawnUnitProjectile(unit, target, {
        kind: "flask",
        damage,
        color: "#8fe7ca",
        splash: unit.splash,
        burn: unit.burnOnHit,
        poison: unit.poisonOnHit,
        weaken: unit.weakenOnHit,
        weakenTime: unit.weakenTime,
      });
      this.emit("sound", "magic");
      return;
    }

    if (unit.type === "prism") {
      this.firePrism(unit, target, damage);
      this.emit("sound", "magic");
      return;
    }

    this.meleeStrike(unit, target, damage, critical);
  }

  findSecondaryTarget(unit, primary) {
    let best = null;
    let bestDistance = Infinity;
    for (const enemy of this.state.enemies) {
      if (enemy.dead || enemy.id === primary.id || enemy.lane !== primary.lane) continue;
      const dist = Math.abs(enemy.x - primary.x);
      if (dist < bestDistance && dist < 210) {
        bestDistance = dist;
        best = enemy;
      }
    }
    return best;
  }

  spawnUnitProjectile(unit, target, options) {
    this.state.projectiles.push({
      id: this.projectileUid++,
      side: "unit",
      kind: options.kind,
      x: unit.x,
      y: unit.y - 42,
      tx: target.x,
      ty: target.y - 30,
      targetId: target.id,
      speed: options.kind === "arrow" ? 540 : 360,
      damage: options.damage,
      color: options.color,
      splash: options.splash || 0,
      burn: options.burn || 0,
      poison: options.poison || 0,
      weaken: options.weaken || 0,
      weakenTime: options.weakenTime || 0,
      ownerId: unit.id,
      ownerType: unit.type,
      critical: false,
      life: 3.2,
      trail: [],
      offset: options.offset || 0,
    });
  }

  meleeStrike(unit, target, damage, critical) {
    this.damageEnemy(target, damage, {
      source: unit,
      crit: critical,
      damageType: "physical",
    });
    this.addFx("slash", {
      x: target.x - 18,
      y: target.y - 28,
      x2: target.x + 22,
      y2: target.y - 45,
      color: critical ? "#ffe39a" : "#dce3c9",
      life: 0.18,
    });
    this.emit("sound", "hit");
    unit.hp = Math.min(unit.maxHp, unit.hp + (unit.lifesteal || 0) * Math.min(damage, target.hp));
    if (unit.stunEvery && unit.attackCount % unit.stunEvery === 0) {
      this.applyStun(target, 1);
      this.addFloater(target.x, target.y - 54, "眩晕", "#ffe39a", 10);
      this.emit("sound", "magic");
    }
    if (unit.cleave) {
      const nearby = this.state.enemies.filter(
        (enemy) => !enemy.dead && enemy.id !== target.id && distance(enemy, target) < 84
      );
      for (const enemy of nearby) {
        this.damageEnemy(enemy, damage * unit.cleave, { source: unit, damageType: "cleave" });
      }
      if (nearby.length) this.emit("shake", 0.18);
    }
  }

  firePrism(unit, target, damage) {
    const hit = new Set([target.id]);
    let current = target;
    let currentDamage = damage;
    let currentX = unit.x;
    let currentY = unit.y - 42;
    let segments = 0;
    this.damageEnemy(target, currentDamage, { source: unit, damageType: "arcane" });
    if (unit.weakenOnHit) {
      this.applyWeaken(target, unit.weakenOnHit, unit.weakenTime || 3, unit);
    }
    this.addFx("beam", {
      x: currentX,
      y: currentY,
      x2: target.x,
      y2: target.y - 30,
      color: "#ffe29a",
      life: 0.16,
    });
    const jumps = unit.chain;
    for (let i = 0; i < jumps; i += 1) {
      const next = this.findChainTarget(current, hit);
      if (!next) break;
      hit.add(next.id);
      currentDamage *= unit.chainFalloff;
      this.damageEnemy(next, currentDamage, { source: unit, damageType: "arcane" });
      if (unit.weakenOnHit) this.applyWeaken(next, unit.weakenOnHit, unit.weakenTime || 3, unit);
      this.addFx("beam", {
        x: current.x,
        y: current.y - 28,
        x2: next.x,
        y2: next.y - 30,
        color: "#9ff2d6",
        life: 0.16 + i * 0.015,
      });
      current = next;
      segments += 1;
    }
    if (segments > 0) this.addFx("arcaneBurst", { x: current.x, y: current.y - 28, color: "#a0f5d8", life: 0.4 });
  }

  findChainTarget(from, hit) {
    let best = null;
    let bestDistance = 170;
    for (const enemy of this.state.enemies) {
      if (enemy.dead || hit.has(enemy.id)) continue;
      const dist = distance(enemy, from);
      if (dist < bestDistance) {
        bestDistance = dist;
        best = enemy;
      }
    }
    return best;
  }

  updateEnemies(dt) {
    for (const enemy of this.state.enemies) {
      if (enemy.dead) continue;
      if (enemy.stun > 0) {
        enemy.stun -= dt;
        continue;
      }
      const blocker = this.findBlockerForEnemy(enemy);
      if (blocker) {
        enemy.attackTimer -= dt;
        if (enemy.attackTimer <= 0) {
          this.enemyAttack(enemy, blocker);
          enemy.attackTimer = enemy.interval;
        }
        if (enemy.def.ranged && enemy.x - blocker.x > 58) {
          enemy.x -= enemy.speed * 0.65 * dt;
          enemy.walkTime += dt;
        }
      } else {
        enemy.x -= enemy.speed * dt;
        enemy.walkTime += dt;
        if (enemy.x <= CORE_X + 36) {
          this.damageCore(enemy);
        }
      }
    }
  }

  findBlockerForEnemy(enemy) {
    let best = null;
    let bestX = -Infinity;
    for (const unit of this.state.units) {
      if (unit.dead || unit.lane !== enemy.lane) continue;
      const gap = enemy.x - unit.x;
      if (gap < -8 || gap > enemy.attackRange) continue;
      if (unit.x > bestX) {
        bestX = unit.x;
        best = unit;
      }
    }
    return best;
  }

  enemyAttack(enemy, unit) {
    let atk = enemy.atk * (1 - (enemy.weaken || 0));
    enemy.attackTimer = enemy.interval;
    enemy.attackPulse = 1;
    if (enemy.def.ranged) {
      this.spawnEnemyProjectile(enemy, unit, atk);
      return;
    }
    this.damageUnit(unit, atk, enemy);
    this.addFx("enemySlash", {
      x: unit.x + 10,
      y: unit.y - 28,
      x2: unit.x - 24,
      y2: unit.y - 44,
      color: "#d45c4f",
      life: 0.16,
    });
    this.emit("sound", "enemy_hit");
  }

  spawnEnemyProjectile(enemy, unit, damage) {
    this.state.projectiles.push({
      id: this.projectileUid++,
      side: "enemy",
      kind: "hex",
      x: enemy.x - 10,
      y: enemy.y - 42,
      tx: unit.x,
      ty: unit.y - 30,
      targetId: unit.id,
      speed: 310,
      damage,
      color: "#c682d2",
      life: 3,
      trail: [],
    });
    this.emit("sound", "orb");
  }

  updateProjectiles(dt) {
    const next = [];
    for (const projectile of this.state.projectiles) {
      projectile.life -= dt;
      if (projectile.life <= 0) continue;
      let target = null;
      if (projectile.side === "unit") target = this.state.enemies.find((enemy) => enemy.id === projectile.targetId && !enemy.dead);
      else target = this.state.units.find((unit) => unit.id === projectile.targetId && !unit.dead);
      if (target) {
        projectile.tx = target.x + (projectile.offset || 0);
        projectile.ty = target.y - 32;
      }
      const dx = projectile.tx - projectile.x;
      const dy = projectile.ty - projectile.y;
      const dist = Math.hypot(dx, dy);
      const travel = projectile.speed * dt;
      if (dist <= travel + 7) {
        this.projectileHit(projectile, target);
        continue;
      }
      projectile.x += (dx / dist) * travel;
      projectile.y += (dy / dist) * travel;
      projectile.trail.push({ x: projectile.x, y: projectile.y });
      if (projectile.trail.length > 6) projectile.trail.shift();
      next.push(projectile);
    }
    this.state.projectiles = next;
  }

  projectileHit(projectile, target) {
    if (projectile.side === "enemy") {
      if (target && !target.dead) {
        this.damageUnit(target, projectile.damage, { id: -1, name: "放债灯" });
        this.addParticles(projectile.x, projectile.y, 6, projectile.color, { spread: 20, up: 18, gravity: 0 });
      }
      this.emit("sound", "magic");
      return;
    }
    const owner = this.getUnitById(projectile.ownerId);
    if (projectile.kind === "flask") {
      const impact = target && !target.dead ? target : { x: projectile.tx, y: projectile.ty };
      const affected = this.state.enemies.filter(
        (enemy) => !enemy.dead && Math.hypot(enemy.x - impact.x, enemy.y - impact.y) <= projectile.splash
      );
      for (const enemy of affected) {
        this.damageEnemy(enemy, projectile.damage, { source: owner, damageType: "fire" });
        if (projectile.burn) this.applyBurn(enemy, projectile.burn, owner);
        if (projectile.poison) this.applyPoison(enemy, projectile.poison, owner);
        if (projectile.weaken) this.applyWeaken(enemy, projectile.weaken, projectile.weakenTime, owner);
      }
      this.addFx("explosion", {
        x: impact.x,
        y: impact.y - 28,
        radius: projectile.splash,
        color: projectile.color,
        life: 0.5,
      });
      this.addParticles(impact.x, impact.y - 28, 18, projectile.color, { spread: 60, up: 70, gravity: 100 });
      this.emit("sound", "orb");
      return;
    }
    if (!target || target.dead) return;
    this.damageEnemy(target, projectile.damage, {
      source: owner,
      damageType: "physical",
    });
    this.addFx("impact", {
      x: target.x,
      y: target.y - 30,
      color: projectile.color,
      life: 0.22,
    });
    if (owner?.type === "bow" && owner.pierce) {
      const secondary = this.findSecondaryTarget(owner, target);
      if (secondary) {
        this.damageEnemy(secondary, projectile.damage * owner.pierce, {
          source: owner,
          damageType: "physical",
        });
        this.addFx("impact", {
          x: secondary.x,
          y: secondary.y - 30,
          color: "#9fe8cb",
          life: 0.22,
        });
      }
    }
    this.emit("sound", "enemy_hit");
  }

  spawnEnemy(type, lane) {
    const def = ENEMY_DEFS[type];
    if (!def) return;
    const wave = WAVES[this.state.wave - 1] || {};
    const diff = DIFFICULTIES[this.state.difficulty];
    const waveHp = 1 + (this.state.wave - 1) * 0.16;
    const waveAtk = 1 + (this.state.wave - 1) * 0.11;
    let hp;
    if (def.id === "collector") hp = (1220 + this.state.wave * 120) * diff.hpMul;
    else if (def.id === "house") hp = 7800 * diff.hpMul;
    else hp = def.hp * waveHp * diff.hpMul;
    const speedMod = wave.speedMod || 0;
    const enemy = {
      id: this.uid++,
      def,
      type,
      lane,
      x: SPAWN_X + this.randomRange(-10, 12),
      y: LANE_Y[lane],
      hp,
      maxHp: hp,
      atk: def.atk * waveAtk * diff.atkMul,
      interval: def.interval,
      speed: def.speed * (1 + speedMod),
      attackRange: def.attackRange,
      armor: def.armor + (wave.armorMod || 0),
      attackTimer: this.randomRange(0.4, 0.9),
      walkTime: this.randomRange(0, 3),
      dead: false,
      stun: 0,
      weaken: 0,
      weakenTimer: 0,
      burn: 0,
      burnDps: 0,
      burnSource: null,
      burnTick: 0,
      poison: 0,
      poisonDps: 0,
      poisonSource: null,
      poisonTick: 0,
      hitFlash: 0,
      attackPulse: 0,
      boss: Boolean(def.boss),
      finalBoss: Boolean(def.finalBoss),
      weakenedByPrism: false,
      bounty: def.bounty,
      coreDamage: def.coreDamage,
    };
    this.state.enemies.push(enemy);
    this.markCodex("enemies", type);
    if (enemy.boss) {
      this.state.bossId = enemy.id;
      this.emit("bossSpawned", { enemy });
      this.emit("toast", { text: `${def.name} 踏入金库。`, kind: "danger" });
    }
    this.addFx("enemySpawn", {
      x: enemy.x,
      y: enemy.y - 20,
      color: enemy.boss ? "#d95c4c" : "#7a9e8d",
      life: enemy.boss ? 0.9 : 0.45,
    });
    return enemy;
  }

  applyBurn(enemy, duration, source) {
    enemy.burn = Math.max(enemy.burn, duration);
    enemy.burnDps = Math.max(enemy.burnDps, (source?.atk || 12) * 0.22);
    enemy.burnSource = source;
  }

  applyPoison(enemy, duration, source) {
    enemy.poison = Math.max(enemy.poison, duration);
    enemy.poisonDps = Math.max(enemy.poisonDps, (source?.atk || 12) * 0.16);
    enemy.poisonSource = source;
    enemy.weaken = Math.max(enemy.weaken, 0.18);
    enemy.weakenTimer = Math.max(enemy.weakenTimer, duration);
  }

  applyWeaken(enemy, amount, duration, source) {
    enemy.weaken = Math.max(enemy.weaken, amount);
    enemy.weakenTimer = Math.max(enemy.weakenTimer, duration || 3);
    if (source?.type === "prism") enemy.weakenedByPrism = true;
  }

  applyStun(enemy, duration) {
    enemy.stun = Math.max(enemy.stun, duration);
  }

  updateStatusEffects(dt) {
    for (const enemy of this.state.enemies) {
      if (enemy.dead) continue;
      enemy.hitFlash = Math.max(0, enemy.hitFlash - dt);
      enemy.attackPulse = Math.max(0, enemy.attackPulse - dt * 4);
      if (enemy.weakenTimer > 0) {
        enemy.weakenTimer -= dt;
        if (enemy.weakenTimer <= 0) {
          enemy.weaken = 0;
          enemy.weakenedByPrism = false;
        }
      }
      if (enemy.burn > 0) {
        enemy.burn -= dt;
        enemy.burnTick += dt;
        const dps = enemy.burnDps;
        enemy.hp -= dps * dt;
        if (enemy.burnTick > 0.55) {
          enemy.burnTick = 0;
          this.addFloater(enemy.x + this.randomRange(-5, 5), enemy.y - 40, Math.max(1, Math.round(dps * 0.55)), "#f2a24d", 9);
        }
        if (enemy.burn <= 0) enemy.burnDps = 0;
      }
      if (enemy.poison > 0) {
        enemy.poison -= dt;
        enemy.poisonTick += dt;
        const dps = enemy.poisonDps;
        enemy.hp -= dps * dt;
        if (enemy.poisonTick > 0.62) {
          enemy.poisonTick = 0;
          this.addFloater(enemy.x - 4, enemy.y - 36, Math.max(1, Math.round(dps * 0.62)), "#bda3e6", 9);
        }
        if (enemy.poison <= 0) enemy.poisonDps = 0;
      }
      if (enemy.hp <= 0 && !enemy.dead) {
        this.killEnemy(enemy, enemy.burnSource || enemy.poisonSource || null);
      }
    }
  }

  damageEnemy(enemy, amount, options = {}) {
    if (!enemy || enemy.dead) return 0;
    const crit = Boolean(options.crit);
    const armor = options.ignoreArmor ? 0 : enemy.armor;
    const dealt = Math.max(1, Math.round(amount - armor));
    enemy.hp -= dealt;
    enemy.hitFlash = 0.08;
    if (enemy.hp <= 0) {
      this.killEnemy(enemy, options.source);
    } else {
      this.addFloater(
        enemy.x + this.randomRange(-8, 8),
        enemy.y - 48,
        dealt,
        crit ? "#ffe39a" : options.damageType === "fire" ? "#f4a45d" : options.damageType === "arcane" ? "#aaf0de" : "#e9e1c9",
        crit ? 13 : 10
      );
      if (this.random() < 0.2 && options.source?.type === "dagger") {
        this.addFx("spark", { x: enemy.x + 8, y: enemy.y - 32, color: "#e888b4", life: 0.2 });
      }
    }
    return dealt;
  }

  killEnemy(enemy, source) {
    if (!enemy || enemy.dead) return;
    enemy.dead = true;
    this.state.stats.kills += 1;
    this.state.waveKills += 1;
    let bounty = enemy.bounty || 1;
    if (this.hasRelic("grave_tax") && this.random() < 0.2) bounty += 1;
    if (this.hasRelic("executioner") && source?.type === "blade") bounty += 1;
    this.addGold(bounty, { silent: true });
    if (source) source.kills = (source.kills || 0) + 1;
    this.addParticles(enemy.x, enemy.y - 26, enemy.boss ? 32 : 10, enemy.boss ? "#e4b158" : "#9cc0ae", {
      spread: enemy.boss ? 100 : 40,
      up: enemy.boss ? 100 : 48,
      gravity: 120,
    });
    this.addFx("death", {
      x: enemy.x,
      y: enemy.y - 28,
      color: enemy.boss ? "#f0c36c" : "#8eb7a3",
      life: enemy.boss ? 1 : 0.4,
    });
    if (enemy.boss) {
      this.emit("bossDefeated", { enemy });
      this.emit("shake", 1.8);
      this.emit("flash");
      this.state.stats.bosses += 1;
    }
    this.emit("sound", enemy.boss ? "wave_clear" : "enemy_die");
    this.addFloater(enemy.x, enemy.y - 55, `+${bounty}`, "#f2cf7c", 10);
  }

  damageUnit(unit, amount, source) {
    if (!unit || unit.dead) return;
    if (unit.dodge && this.random() < unit.dodge) {
      this.addFloater(unit.x, unit.y - 56, "闪避", "#b5f3dc", 10);
      return;
    }
    let damage = Math.max(1, amount - unit.armor);
    if (this.hasRelic("glass_cannon")) damage *= 1.2;
    if (unit.shield > 0) {
      const absorbed = Math.min(unit.shield, damage);
      unit.shield -= absorbed;
      damage -= absorbed;
      if (absorbed > 0) {
        this.addFloater(unit.x, unit.y - 57, `-${Math.round(absorbed)}盾`, "#d8c68d", 9);
      }
    }
    if (damage <= 0) return;
    unit.hp -= damage;
    unit.hitFlash = 0.12;
    this.addFloater(unit.x + this.randomRange(-6, 6), unit.y - 58, `-${Math.round(damage)}`, "#ff8a78", 10);
    this.addParticles(unit.x, unit.y - 36, 5, "#d95c4e", { spread: 22, up: 24, gravity: 80 });
    this.emit("shake", 0.18);
    if (unit.hp <= 0) {
      unit.dead = true;
      this.state.stats.unitsLost += 1;
      if (this.hasRelic("bone_tithe")) this.addGold(4, { silent: true });
      this.addFx("death", {
        x: unit.x,
        y: unit.y - 30,
        color: UNIT_DEFS[unit.type].color,
        life: 0.55,
      });
      this.addParticles(unit.x, unit.y - 28, 16, UNIT_DEFS[unit.type].color, {
        spread: 44,
        up: 60,
        gravity: 120,
      });
      this.state.selectedUnitId = null;
      this.emit("sound", "death");
      this.emit("unitDied", { unit, source });
      this.emit("toast", { text: `${UNIT_DEFS[unit.type].name} 倒下了。`, kind: "danger" });
    }
  }

  damageCore(enemy) {
    const diff = DIFFICULTIES[this.state.difficulty];
    const damage = Math.max(1, Math.round((enemy.coreDamage || 1) * diff.damageTakenMul));
    this.state.coreHp -= damage;
    this.state.waveDamageTaken += damage;
    this.state.stats.damageTaken += damage;
    enemy.dead = true;
    this.addFx("coreHit", {
      x: CORE_X + 20,
      y: LANE_Y[enemy.lane] - 24,
      color: "#ff6d5b",
      life: 0.7,
    });
    this.addFloater(CORE_X + 26, LANE_Y[enemy.lane] - 62, `-${damage} 金库`, "#ff7868", 12);
    this.addParticles(CORE_X + 30, LANE_Y[enemy.lane] - 30, 18, "#db5849", { spread: 65, up: 70, gravity: 100 });
    this.emit("sound", "core_hit");
    this.emit("shake", 1.3);
    this.emit("flash");
    this.emit("state", this.state);
    if (this.state.coreHp <= 0) this.handleCoreDestroyed();
  }

  handleCoreDestroyed() {
    if (this.state.phase === "defeat") return;
    if (this.state.reviveAvailable && !this.state.reviveUsed) {
      this.state.reviveUsed = true;
      this.state.coreHp = 5;
      this.state.stats.damageTaken += 1;
      this.emit("toast", { text: "「幸运伤痕」撕裂了死亡判决：金库以 5 点生命重新站起。", kind: "gold" });
      this.emit("flash");
      this.emit("sound", "heal");
      return;
    }
    this.state.coreHp = 0;
    this.state.phase = "defeat";
    this.state.paused = false;
    this.state.defeatReason = "金库被债魂攻破";
    this.state.lastClearedWave = this.state.wave - 1;
    this.clearActiveRun();
    const result = this.awardRunResults(false);
    this.emit("sound", "defeat");
    this.emit("scene", "none");
    this.emit("runDefeated", { result });
    this.emit("state", this.state);
  }

  completeWave() {
    if (this.state.phase !== "battle") return;
    const clearedWave = this.state.wave;
    this.state.phase = "transition";
    this.state.lastClearedWave = clearedWave;
    const baseGold = 6 + clearedWave * 2 + (this.meta.nodes.includes("heavy_purse") ? 2 : 0) + (this.hasRelic("thrifty_night") ? 4 : 0);
    const goldReward = Math.round(baseGold * DIFFICULTIES[this.state.difficulty].rewardMul);
    this.addGold(goldReward, { silent: true });
    const healBase = 0.2 + (this.hasRelic("field_medic") ? 0.35 : 0);
    for (const unit of this.state.units) {
      unit.hp = Math.min(unit.maxHp, unit.hp + Math.round(unit.maxHp * healBase));
      unit.shield = 0;
      unit.attackTimer = 0.2;
    }
    this.state.enemies = [];
    this.state.projectiles = [];
    this.state.spawnQueue = [];
    this.state.bossId = null;
    this.state.lastWaveReward = {
      wave: clearedWave,
      gold: goldReward,
      heal: Math.round(healBase * 100),
      kills: this.state.waveKills,
      damageTaken: this.state.waveDamageTaken,
    };
    this.checkAchievement("first_night");
    if (clearedWave > 3 && this.state.waveDamageTaken === 0) this.checkAchievement("no_scratch");
    this.checkFullHouse();
    this.emit("waveCleared", {
      wave: clearedWave,
      gold: goldReward,
      heal: Math.round(healBase * 100),
      flawless: this.state.waveDamageTaken === 0,
      lastWave: clearedWave >= TOTAL_WAVES,
    });
    this.emit("sound", "wave_clear");
    this.emit("scene", "prep");
    this.emit("state", this.state);
    this.clearActiveRun();

    if (clearedWave >= TOTAL_WAVES) {
      this.state.finalWaveCleared = true;
      this.state.phase = "victory";
      this.state.lastClearedWave = TOTAL_WAVES;
      const result = this.awardRunResults(true);
      this.emit("scene", "none");
      this.emit("sound", "victory");
      this.emit("runVictory", { result });
      return;
    }

    const rewardWaves = [2, 4, 6, 8, 10];
    if (rewardWaves.includes(clearedWave)) {
      this.state.phase = "reward";
      this.state.rewardWave = clearedWave;
      this.state.phaseTransition = null;
      const choices = this.offerRelics();
      if (!choices.length) {
        this.beginNextWavePrep();
      }
      return;
    }

    this.state.phase = "transition";
    this.state.phaseTransition = {
      timer: 2.45,
      nextWave: clearedWave + 1,
      mode: "prep",
    };
  }

  updateTransition(dt) {
    if (!this.state.phaseTransition) return;
    this.state.phaseTransition.timer -= dt;
    if (this.state.phaseTransition.timer <= 0) {
      const next = this.state.phaseTransition.nextWave;
      this.state.phaseTransition = null;
      this.beginNextWavePrep(next);
    }
  }

  beginNextWavePrep(nextWave = null) {
    if (this.state.screen !== "run") return;
    if (this.state.finalWaveCleared) return;
    const targetWave = nextWave ?? this.state.wave + 1;
    if (targetWave > TOTAL_WAVES) return;
    this.state.wave = clamp(targetWave, 1, TOTAL_WAVES);
    this.state.phase = "prep";
    this.state.paused = false;
    this.state.waveTime = 0;
    this.state.waveDamageTaken = 0;
    this.state.waveKills = 0;
    this.state.enemies = [];
    this.state.projectiles = [];
    this.state.spawnQueue = [];
    this.state.spawnedCount = 0;
    this.state.spawnedTotal = 0;
    this.state.nudgeMode = false;
    this.state.nudgeSelection = null;
    this.state.nudgeMax = 1 + (this.hasRelic("second_lever") ? 1 : 0) + (this.meta.nodes.includes("steady_hands") ? 1 : 0);
    this.state.nudge = this.state.nudgeMax + (this.hasRelic("iron_luck") ? 1 : 0);
    this.state.spinCost = this.calculateSpinCost();
    this.state.phaseTransition = null;
    this.state.bossId = null;
    if (this.state.pendingEvolutions.length) this.openNextEvolution();
    this.emit("prepStarted", { wave: this.state.wave });
    this.emit("sound", "ui_click");
    this.emit("scene", "prep");
    this.emit("state", this.state);
    this.checkpoint();
  }

  awardRunResults(victory) {
    const cleared = victory ? TOTAL_WAVES : this.state.lastClearedWave;
    const bosses = this.state.stats.bosses;
    const sigils = Math.max(1, Math.floor(cleared * 1.05) + bosses * 2 + (victory ? 8 : 0));
    this.meta.sigils += sigils;
    this.meta.earnedSigils += sigils;
    this.meta.runs += 1;
    if (victory) {
      this.meta.wins += 1;
      if (this.state.difficulty === "normal") this.meta.normalWins += 1;
      if (this.state.difficulty === "hard") this.meta.hardWins += 1;
      this.checkAchievement("house_falls");
      if (this.state.difficulty === "hard") this.checkAchievement("blood_debt");
    }
    if (cleared > this.meta.bestWave) {
      this.meta.bestWave = cleared;
      this.meta.bestDifficulty = this.state.difficulty;
    }
    this.state.victorySigils = sigils;
    this.meta.lastRun = {
      victory,
      wave: cleared,
      difficulty: this.state.difficulty,
      seed: this.state.seed,
      kills: this.state.stats.kills,
      spins: this.state.stats.spins,
      lines: this.state.stats.linesHit,
      jackpots: this.state.stats.jackpots,
      relics: this.state.stats.relicsTaken,
      date: Date.now(),
    };
    this.saveMeta();
    return {
      victory,
      wave: cleared,
      sigils,
      difficulty: this.state.difficulty,
      stats: { ...this.state.stats },
      lastReward: this.state.lastWaveReward,
      seed: this.state.seed,
    };
  }

  checkFullHouse() {
    if (this.state.units.length >= 9) this.checkAchievement("full_house");
  }

  checkAchievement(id) {
    if (!id || this.meta.achievements.includes(id)) return;
    this.meta.achievements.push(id);
    this.saveMeta();
    const achievement = this.getAchievement(id);
    if (achievement) {
      this.emit("achievement", achievement);
      this.emit("sound", "achievement");
      this.emit("toast", { text: `成就解锁：${achievement.name}`, kind: "gold" });
    }
  }

  getAchievement(id) {
    return this.importAchievements().find((entry) => entry.id === id);
  }

  importAchievements() {
    return this._achievements || [];
  }

  setAchievementData(data) {
    this._achievements = data;
  }

  markCodex(kind, id) {
    if (!this.meta.codex[kind]) this.meta.codex[kind] = [];
    if (!this.meta.codex[kind].includes(id)) {
      this.meta.codex[kind].push(id);
      this.saveMeta();
    }
  }

  purchaseLegacy(id) {
    const node = LEGACY_NODES.find((entry) => entry.id === id);
    if (!node || this.meta.nodes.includes(id) || this.meta.sigils < node.cost) {
      this.emit("sound", "error");
      return false;
    }
    this.meta.sigils -= node.cost;
    this.meta.nodes.push(id);
    this.saveMeta();
    this.emit("sound", "heal");
    this.emit("legacyPurchased", { node });
    this.emit("toast", { text: `传承激活：${node.name}`, kind: "gold" });
    return true;
  }

  markTutorialSeen(id) {
    if (!id || this.meta.tutorialSeen.includes(id)) return;
    this.meta.tutorialSeen.push(id);
    this.saveMeta();
  }

  showTutorialStep(step = 0) {
    const index = clamp(step, 0, 3);
    this.state.tutorialStep = index;
    this.emit("tutorial", { step: index });
  }

  updateUIHints() {
    if (this.state.spinCount === 0) this.emit("tutorial", { step: 0 });
  }

  addFloater(x, y, text, color = "#e9e1c9", size = 10) {
    this.state.floaters.push({
      x,
      y,
      text: String(text),
      color,
      size,
      life: 0.85,
      maxLife: 0.85,
      vy: -25,
      vx: this.randomRange(-4, 4),
    });
    if (this.state.floaters.length > 80) this.state.floaters.shift();
  }

  addParticles(x, y, count, color, options = {}) {
    const spread = options.spread ?? 40;
    const up = options.up ?? 40;
    const gravity = options.gravity ?? 80;
    for (let i = 0; i < count; i += 1) {
      this.state.particles.push({
        x,
        y,
        vx: this.randomRange(-spread, spread),
        vy: this.randomRange(-up, 10),
        gravity,
        color,
        size: this.random() < 0.3 ? 3 : 2,
        life: this.randomRange(0.35, 0.85),
        maxLife: 0.85,
      });
    }
    if (this.state.particles.length > 300) this.state.particles.splice(0, this.state.particles.length - 300);
  }

  addFx(type, data) {
    this.state.effects.push({
      type,
      life: data.life || 0.4,
      maxLife: data.life || 0.4,
      ...data,
    });
    if (this.state.effects.length > 100) this.state.effects.shift();
  }

  updateEffects(dt) {
    for (const floater of this.state.floaters) {
      floater.life -= dt;
      floater.y += floater.vy * dt;
      floater.x += floater.vx * dt;
      floater.vy += 25 * dt;
    }
    this.state.floaters = this.state.floaters.filter((floater) => floater.life > 0);

    for (const particle of this.state.particles) {
      particle.life -= dt;
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += particle.gravity * dt;
    }
    this.state.particles = this.state.particles.filter((particle) => particle.life > 0);

    for (const effect of this.state.effects) effect.life -= dt;
    this.state.effects = this.state.effects.filter((effect) => effect.life > 0);
  }

  getBossEnemy() {
    return this.state.enemies.find((enemy) => enemy.id === this.state.bossId && !enemy.dead) || null;
  }

  getWavePreview() {
    const wave = WAVES[this.state.wave - 1];
    if (!wave) return [];
    const counts = new Map();
    for (const group of wave.groups) {
      counts.set(group.type, (counts.get(group.type) || 0) + group.count);
    }
    return [...counts.entries()].map(([type, count]) => ({ type, count }));
  }

  getWaveDefinition() {
    return WAVES[this.state.wave - 1] || WAVES[0];
  }

  getEnemyCountRemaining() {
    return Math.max(0, this.state.spawnedTotal - this.state.spawnedCount + this.state.enemies.filter((enemy) => !enemy.dead).length);
  }

  getSelectedUnit() {
    return this.getUnitById(this.state.selectedUnitId);
  }

  serializeRun() {
    const state = this.state;
    return {
      version: 1,
      gameVersion: GAME_VERSION,
      savedAt: Date.now(),
      state: {
        screen: state.screen,
        phase: "prep",
        wave: state.wave,
        coreHp: state.coreHp,
        coreMax: state.coreMax,
        gold: state.gold,
        difficulty: state.difficulty,
        relics: state.relics,
        units: state.units.map((unit) => ({
          id: unit.id,
          type: unit.type,
          lane: unit.lane,
          col: unit.col,
          rank: unit.rank,
          xp: unit.xp,
          branch: unit.branch,
          hp: Math.max(1, Math.round(unit.hp)),
          hpRatio: clamp(unit.hp / Math.max(1, unit.maxHp), 0, 1),
          shield: 0,
        })),
        slot: state.slot,
        slotReady: state.slotReady,
        spinCount: state.spinCount,
        spinCost: state.spinCost,
        nudge: state.nudge,
        nudgeMax: state.nudgeMax,
        pity: state.pity,
        pityThreshold: state.pityThreshold,
        lastWinLines: state.lastWinLines,
        scoredLines: state.scoredLines,
        seed: state.seed,
        rngSeed: state.rngSeed,
        stats: state.stats,
        tutorialStep: state.tutorialStep,
        tutorialDismissed: state.tutorialDismissed,
        reviveAvailable: state.reviveAvailable,
        reviveUsed: state.reviveUsed,
        speed: state.speed,
        finalWaveCleared: state.finalWaveCleared,
        lastClearedWave: state.lastClearedWave,
        lastWaveReward: state.lastWaveReward,
        runStartTime: state.runStartTime,
        activeEvolution: null,
        pendingEvolutions: [],
      },
    };
  }

  saveRunSnapshot() {
    if (this.state.screen !== "run") return;
    try {
      localStorage.setItem(RUN_SAVE_KEY, JSON.stringify(this.serializeRun()));
      this.lastSaveAt = Date.now();
    } catch {
      // Saving is a convenience; gameplay continues if storage is unavailable.
    }
  }

  checkpoint() {
    if (this.state.screen !== "run") return;
    if (!["prep", "reward", "transition"].includes(this.state.phase)) return;
    if (this.state.spinning) return;
    this.saveRunSnapshot();
  }

  hasRunSave() {
    return Boolean(this.getSavedRun());
  }

  getSavedRun() {
    try {
      const raw = localStorage.getItem(RUN_SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed?.state || parsed.state.screen !== "run") return null;
      return parsed;
    } catch {
      return null;
    }
  }

  loadRun() {
    const saved = this.getSavedRun();
    if (!saved) return false;
    this.state = { ...initialState(), ...saved.state };
    this.state.screen = "run";
    this.state.phase = "prep";
    this.state.paused = false;
    this.state.spinning = false;
    this.state.enemies = [];
    this.state.projectiles = [];
    this.state.floaters = [];
    this.state.particles = [];
    this.state.effects = [];
    this.state.spawnQueue = [];
    this.state.spawnedCount = 0;
    this.state.spawnedTotal = 0;
    this.state.phaseTransition = null;
    this.state.rewardChoices = [];
    this.state.activeEvolution = null;
    this.state.pendingEvolutions = [];
    this.state.stats = { ...initialState().stats, ...(saved.state.stats || {}) };
    this.state.selectedUnitId = null;
    this.state.draggingUnitId = null;
    this.state.nudgeMode = false;
    this.state.nudgeSelection = null;
    this.state.rngSeed = saved.state.rngSeed || saved.state.seed || this.makeSeed();
    this.state.units = (saved.state.units || []).map((unit) => ({
      ...unit,
      shield: 0,
      attackTimer: 0.2,
      hitFlash: 0,
      attackPulse: 0,
      bobOffset: 0,
      x: TILE_X[unit.col],
      y: LANE_Y[unit.lane],
      lastTargetId: null,
      kills: 0,
      attackCount: 0,
    }));
    for (const unit of this.state.units) {
      const savedUnit = (saved.state.units || []).find((entry) => entry.id === unit.id);
      unit.hpRatio = savedUnit?.hpRatio ?? 1;
    }
    for (const unit of this.state.units) {
      this.refreshUnitStats(unit, { fill: true });
      unit.hp = clamp(Math.round(unit.maxHp * (unit.hpRatio ?? 1)), 1, unit.maxHp);
    }
    this.state.rewardWave = 0;
    this.state.lastWaveReward = saved.state.lastWaveReward || null;
    this.state.pendingEvolutions = this.state.units
      .filter((unit) => unit.rank >= 3 && !unit.branch)
      .map((unit) => unit.id);
    this.state.activeEvolution = null;
    this.emit("runLoaded", { state: this.state });
    this.emit("scene", "prep");
    this.emit("state", this.state);
    this.emit("toast", { text: "契约已重新摊开。第 " + this.state.wave + " 波在等你。", kind: "good" });
    return true;
  }

  clearActiveRun({ keepSnapshot = false } = {}) {
    try {
      if (!keepSnapshot) localStorage.removeItem(RUN_SAVE_KEY);
    } catch {
      // ignore
    }
  }

  abandonRun() {
    if (!this.hasActiveRun) return;
    this.clearActiveRun();
    this.clearSpinTimer();
    this.state.screen = "title";
    this.state.phase = "prep";
    this.emit("scene", "menu");
    this.emit("returnedToTitle");
  }

  toTitle() {
    this.clearSpinTimer();
    this.state.screen = "title";
    this.state.phase = "prep";
    this.emit("scene", "menu");
    this.emit("returnedToTitle");
  }

  setSpeed(speed) {
    this.state.speed = speed === 2 ? 2 : 1;
    this.emit("state", this.state);
  }

  toggleSpeed() {
    this.setSpeed(this.state.speed === 1 ? 2 : 1);
    this.emit("sound", "ui_click");
  }

  setPaused(paused) {
    this.state.paused = Boolean(paused);
    this.emit("paused", { paused: this.state.paused });
  }

  nudgeModeStart() {
    if (this.state.nudge <= 0) {
      this.emit("sound", "error");
      this.emit("toast", { text: "命运微调已经用尽。下一波会重新充能。", kind: "normal" });
      return false;
    }
    if (!this.state.slotReady) {
      this.emit("sound", "error");
      this.emit("toast", { text: "至少先旋转一次，命运才有东西可以修。", kind: "normal" });
      return false;
    }
    if (this.state.spinning) return false;
    this.state.nudgeMode = !this.state.nudgeMode;
    this.state.nudgeSelection = null;
    this.emit("nudgeMode", { active: this.state.nudgeMode });
    this.emit("sound", "ui_click");
    return this.state.nudgeMode;
  }

  nudgeSelect(index) {
    if (!this.state.nudgeMode || this.state.spinning) return false;
    if (!this.state.nudgeSelection && this.state.nudgeSelection !== 0) {
      this.state.nudgeSelection = index;
      this.emit("nudgeSelection", { index });
      this.emit("sound", "select");
      return true;
    }
    const first = this.state.nudgeSelection;
    if (first === index) {
      this.state.nudgeSelection = null;
      this.emit("nudgeSelection", { index: null });
      return false;
    }
    const adjacent =
      (Math.abs((first % 3) - (index % 3)) === 1 && Math.floor(first / 3) === Math.floor(index / 3)) ||
      (Math.abs(Math.floor(first / 3) - Math.floor(index / 3)) === 1 && first % 3 === index % 3);
    if (!adjacent) {
      this.state.nudgeSelection = index;
      this.emit("nudgeSelection", { index });
      this.emit("toast", { text: "只能交换上下左右相邻的符号。", kind: "normal" });
      return false;
    }
    return this.performNudge(first, index);
  }

  performNudge(first, second) {
    const originalLines = new Set(this.state.scoredLines);
    const next = [...this.state.slot];
    [next[first], next[second]] = [next[second], next[first]];
    this.state.slot = next;
    this.state.nudge -= 1;
    this.state.nudgeMode = false;
    this.state.nudgeSelection = null;
    const wildIndex = this.hasRelic("wild_heart") ? 4 : -1;
    const allWins = this.evaluateSlot(next, wildIndex);
    const newWins = allWins.filter((win) => !originalLines.has(win.id));
    this.state.lastWinLines = allWins.map((win) => win.id);
    this.state.scoredLines = allWins.map((win) => win.id);
    if (newWins.length) {
      this.state.stats.linesHit += newWins.length;
      this.state.pity = 0;
      let bonusGold = this.hasRelic("golden_fever") ? newWins.length * 2 : 0;
      if (newWins.length >= 2) bonusGold += 3;
      if (bonusGold) this.addGold(bonusGold, { silent: true });
      const summoned = this.summonWinningLines(newWins, { jackpot: newWins.length >= 3 });
      this.emit("nudgeResolved", {
        first,
        second,
        wins: allWins,
        newWins,
        summoned,
        bonusGold,
      });
      this.emit("sound", "win_big");
      this.emit("toast", { text: `命运微调成功：新增 ${newWins.length} 条连线。`, kind: "gold" });
    } else {
      this.emit("nudgeResolved", { first, second, wins: allWins, newWins: [], summoned: [], bonusGold: 0 });
      this.emit("sound", "ui_click");
      this.emit("toast", { text: "两个符号交换了位置，但命运没有改口。", kind: "normal" });
    }
    this.checkpoint();
    this.emit("state", this.state);
    return true;
  }

  getSymbolAt(index) {
    return this.state.slot[index] || "blade";
  }

  getDifficulty() {
    return DIFFICULTIES[this.state.difficulty] || DIFFICULTIES.normal;
  }

  getSeedLabel() {
    return String(this.state.seed).padStart(8, "0").toUpperCase();
  }

  getSpinCost() {
    return this.state.spinCost;
  }

  getPityPercent() {
    const threshold = Math.max(2, this.state.pityThreshold);
    return clamp(this.state.pity / (threshold - 1), 0, 1);
  }

  isPityReady() {
    return this.state.pity >= Math.max(2, this.state.pityThreshold) - 1;
  }

  markRunPausedForModal(value) {
    if (this.state.phase === "battle") this.state.paused = Boolean(value);
  }
}

export const game = new Game();
