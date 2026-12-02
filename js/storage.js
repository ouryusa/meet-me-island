(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  const DEFAULT_STATE = {
    day: 1,
    timeIndex: 1, // 0:あさ, 1:ひる, 2:ゆうがた, 3:よる
    ageGroup: 'elementary',
    hasSelectedAge: false,
    coins: 20, // お試しでもすぐまきエサなどを試せるように少し初期コインを付与
    stamina: 100,
    maxStamina: 100,
    apples: 1, // 木ゆらしでも増える回復りんご（最初から1個所持）
    baitCount: 1, // レア呼び寄せ「まきエサ」1個プレゼント！
    savings: 0, // ちょきんばこ（夜に寝ると+5%利息）
    seeds: { tulip: 1 }, // チューリップの種1個プレゼント
    gardenPlots: [null, null, null], // 3つの3D花壇区画
    treasuresMap: {}, // 見つけた宝もの図鑑
    dramasDone: {}, // ライフスキル相談ドラマ記録
    avatar: {
      hairId: 'brown',
      shirtId: 'emerald',
      hatStyle: 'cap',
      hatColorId: 'orange',
      bagColorId: 'tan'
    },
    combo: 0,
    completedMissions: [],
    equippedTool: 'rod',
    soundMuted: false,
    voiceEnabled: true,
    unlocks: [],
    caughtFishMap: {},
    caughtBugMap: {},
    stats: {
      fishAttempts: 0,
      fishSuccess: 0,
      fishEscapes: 0,
      fishEarlyPulls: 0,
      earlyAbandons: 0,
      patientCatches: 0,
      longestWaitSec: 0,
      totalWaitSec: 0,
      rareFishCaught: 0,
      bugAttempts: 0,
      bugSuccess: 0,
      bugEscapes: 0,
      sneakCatches: 0,
      rareBugCaught: 0,
      superRareCaught: 0,
      bestCombo: 0,
      treeShakes: 0,
      nightCatches: 0,
      baitUsed: 0,
      studyHelps: 0,
      restCount: 0,
      sellCount: 0,
      shareCount: 0,
      treasuresFound: 0,
      flowersGrown: 0,
      shopActions: 0
    },
    actionLogs: [],
    zukanPages: [],
    chatHistory: [],
    residentEventsDone: {}, // { ganta: { choiceId, choiceLabel, trait, axis }, ... }
    residentChats: {} // { ganta: [{ role, text }], ... }
  };

  let memoryState = null;
  let memoryApiKey = '';

  function cloneDefault() {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  function safeGet(key) {
    try {
      return global.localStorage ? global.localStorage.getItem(key) : null;
    } catch (_) {
      return null;
    }
  }

  function safeSet(key, val) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function safeRemove(key) {
    try {
      if (global.localStorage) global.localStorage.removeItem(key);
    } catch (_) {
      // ignore
    }
  }

  MMI.Storage = {
    loadState() {
      const raw = safeGet(MMI.CONFIG.STORAGE_KEYS.GAME_STATE);
      if (!raw) {
        memoryState = cloneDefault();
        return memoryState;
      }
      try {
        const parsed = JSON.parse(raw);
        const base = cloneDefault();
        memoryState = Object.assign(base, parsed);
        memoryState.stats = Object.assign(base.stats, parsed.stats || {});
        if (!Array.isArray(memoryState.unlocks)) memoryState.unlocks = [];
        if (!Array.isArray(memoryState.completedMissions)) memoryState.completedMissions = [];
        if (!memoryState.caughtFishMap) memoryState.caughtFishMap = {};
        if (!memoryState.caughtBugMap) memoryState.caughtBugMap = {};
        if (!memoryState.residentEventsDone) memoryState.residentEventsDone = {};
        if (!memoryState.residentChats) memoryState.residentChats = {};
        if (!memoryState.seeds) memoryState.seeds = { tulip: 1 };
        if (!Array.isArray(memoryState.gardenPlots) || memoryState.gardenPlots.length < 3) memoryState.gardenPlots = [null, null, null];
        if (!memoryState.treasuresMap) memoryState.treasuresMap = {};
        if (!memoryState.dramasDone) memoryState.dramasDone = {};
        if (!memoryState.avatar) memoryState.avatar = Object.assign({}, base.avatar);
        if (typeof memoryState.savings !== 'number') memoryState.savings = 0;
        return memoryState;
      } catch (_) {
        memoryState = cloneDefault();
        return memoryState;
      }
    },

    saveState(state) {
      memoryState = state;
      safeSet(MMI.CONFIG.STORAGE_KEYS.GAME_STATE, JSON.stringify(state));
    },

    resetProgress() {
      const fresh = cloneDefault();
      this.saveState(fresh);
      return fresh;
    },

    hasUnlock(state, unlockId) {
      return Array.isArray(state.unlocks) && state.unlocks.includes(unlockId);
    },

    addUnlock(state, unlockId) {
      if (!Array.isArray(state.unlocks)) state.unlocks = [];
      if (!state.unlocks.includes(unlockId)) {
        state.unlocks.push(unlockId);
        this.saveState(state);
        return true;
      }
      return false;
    },

    getCurrentTimeSlot(state) {
      const slots = MMI.CONFIG.TIME_SLOTS;
      const idx = ((state.timeIndex || 0) % slots.length + slots.length) % slots.length;
      return slots[idx];
    },

    advanceTime(state) {
      const slots = MMI.CONFIG.TIME_SLOTS;
      state.timeIndex = ((state.timeIndex || 0) + 1) % slots.length;
      if (state.timeIndex === 0) state.day += 1;
      this.saveState(state);
      return slots[state.timeIndex];
    },

    consumeStamina(state, amount) {
      const cur = typeof state.stamina === 'number' ? state.stamina : 100;
      if (cur < amount) return false;
      state.stamina = Math.max(0, cur - amount);
      this.saveState(state);
      return true;
    },

    recoverStamina(state, amount) {
      const max = state.maxStamina || 100;
      state.stamina = Math.min(max, (typeof state.stamina === 'number' ? state.stamina : 0) + amount);
      this.saveState(state);
      return state.stamina;
    },

    restAndRecover(state) {
      const currentSlot = this.getCurrentTimeSlot(state);
      // 寝て全回復できるのは「🌙 よる」の時間帯だけ！
      if (currentSlot.id !== 'night') {
        return { rested: false, slot: currentSlot };
      }
      state.stamina = state.maxStamina || 100;
      state.stats.restCount = (state.stats.restCount || 0) + 1;
      let interest = 0;
      if ((state.savings || 0) > 0) {
        interest = Math.max(1, Math.round(state.savings * 0.05));
        state.savings += interest;
      }
      const nextSlot = this.advanceTime(state); // 翌日の「あさ」へ
      return { rested: true, slot: nextSlot, interest };
    },

    getActiveMission(state) {
      const done = new Set(state.completedMissions || []);
      return MMI.CONFIG.MISSIONS.find((m) => !done.has(m.id)) || null;
    },

    checkAndClaimMissions(state) {
      const done = new Set(state.completedMissions || []);
      const newlyCompleted = [];
      for (const m of MMI.CONFIG.MISSIONS) {
        if (!done.has(m.id) && m.check(state)) {
          done.add(m.id);
          state.completedMissions.push(m.id);
          state.coins += m.reward;
          newlyCompleted.push(m);
        }
      }
      if (newlyCompleted.length > 0) this.saveState(state);
      return newlyCompleted;
    },

    recordFishCatch(state, fish, sizeCm) {
      const prev = state.caughtFishMap[fish.id];
      const isNew = !prev;
      const isRecord = !prev || sizeCm > prev.bestCm;
      state.caughtFishMap[fish.id] = {
        count: (prev ? prev.count : 0) + 1,
        bestCm: prev ? Math.max(prev.bestCm, sizeCm) : sizeCm
      };
      state.stats.fishSuccess += 1;
      state.combo = (state.combo || 0) + 1;
      state.stats.bestCombo = Math.max(state.stats.bestCombo || 0, state.combo);
      if (fish.rarity !== 'normal') state.stats.rareFishCaught += 1;
      if (fish.rarity === 'super_rare') state.stats.superRareCaught += 1;
      if (this.getCurrentTimeSlot(state).id === 'night') state.stats.nightCatches += 1;
      this.saveState(state);
      return { isNew, isRecord, combo: state.combo };
    },

    recordBugCatch(state, bug, sizeMm, usedSneak) {
      const prev = state.caughtBugMap[bug.id];
      const isNew = !prev;
      const isRecord = !prev || sizeMm > prev.bestMm;
      state.caughtBugMap[bug.id] = {
        count: (prev ? prev.count : 0) + 1,
        bestMm: prev ? Math.max(prev.bestMm, sizeMm) : sizeMm
      };
      state.stats.bugSuccess += 1;
      state.combo = (state.combo || 0) + 1;
      state.stats.bestCombo = Math.max(state.stats.bestCombo || 0, state.combo);
      if (usedSneak) state.stats.sneakCatches += 1;
      if (bug.rarity !== 'normal') state.stats.rareBugCaught += 1;
      if (bug.rarity === 'super_rare') state.stats.superRareCaught += 1;
      if (this.getCurrentTimeSlot(state).id === 'night') state.stats.nightCatches += 1;
      this.saveState(state);
      return { isNew, isRecord, combo: state.combo };
    },

    resetCombo(state) {
      if (state.combo > 0) {
        state.combo = 0;
        this.saveState(state);
      }
    },

    addActionLog(state, entry) {
      const now = new Date();
      const timeStr = now.toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' });
      const logEntry = {
        id: 'log_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
        day: state.day,
        ageGroup: state.ageGroup,
        time: timeStr,
        ...entry
      };
      state.actionLogs.push(logEntry);
      if (state.actionLogs.length > 60) state.actionLogs.shift();
      this.saveState(state);
      return logEntry;
    },

    getApiKey() {
      const stored = safeGet(MMI.CONFIG.STORAGE_KEYS.API_KEY);
      return (stored !== null ? stored : memoryApiKey).trim();
    },

    setApiKey(key) {
      const trimmed = (key || '').trim();
      memoryApiKey = trimmed;
      if (trimmed) safeSet(MMI.CONFIG.STORAGE_KEYS.API_KEY, trimmed);
      else safeRemove(MMI.CONFIG.STORAGE_KEYS.API_KEY);
    }
  };
})(window);
