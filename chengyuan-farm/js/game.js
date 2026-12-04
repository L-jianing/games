(function (global) {
  'use strict';

  const CY = (global.Chengyuan = global.Chengyuan || {});
  const SAVE_KEY = 'chengyuan_farm_save_v1';

  let uidCounter = Date.now();
  function nextUid(prefix) {
    uidCounter += 1;
    return (prefix || 'id') + '_' + uidCounter.toString(36);
  }

  function createEmptyPlot() {
    return {
      cropId: null,
      daysGrown: 0,
      stage: 0,
      watered: false,
      offSeason: false,
      harvestsDone: 0,
      dormant: false
    };
  }

  function createEmptyPondSlot() {
    return {
      speciesId: null,
      daysGrown: 0,
      fedToday: false,
      qualityScore: 0
    };
  }

  function createEmptyVat() {
    return {
      recipeId: null,
      daysBrewed: 0,
      seasonBonus: false,
      usedSelfBaijiu: false,
      baseQuality: 1
    };
  }

  function createInitialState() {
    const market = CY.MARKET.initMarketState();
    const firstWeather = 'sunny';
    const nextWeather = CY.MARKET.pickWeatherForSeason('spring');
    const temps = CY.MARKET.computeTemperatures('spring', firstWeather);

    const plots = [];
    for (let i = 0; i < 9; i++) plots.push(createEmptyPlot());
    plots[0] = { cropId: 'bokchoy', daysGrown: 2, stage: 2, watered: true, offSeason: false, harvestsDone: 0, dormant: false };
    plots[1] = { cropId: 'strawberry', daysGrown: 2, stage: 1, watered: true, offSeason: false, harvestsDone: 0, dormant: false };

    const orchard = [];
    for (let i = 0; i < 6; i++) orchard.push(createEmptyPlot());

    const pond = [];
    for (let i = 0; i < 3; i++) pond.push(createEmptyPondSlot());
    pond[0] = { speciesId: 'crucian', daysGrown: 3, fedToday: false, qualityScore: 1 };

    const brewingVats = [createEmptyVat(), createEmptyVat(), createEmptyVat(), createEmptyVat()];

    const state = {
      version: 1,
      hasCustomizedAvatar: false,
      avatar: CY.AVATAR.getDefaultAvatar(),
      cash: 680,
      year: 1,
      seasonIdx: 0,
      dayInSeason: 1,
      totalDays: 1,
      weather: firstWeather,
      nextWeather: nextWeather,
      airTemp: temps.airTemp,
      waterTemp: temps.waterTemp,
      calendarMode: 'lunar',
      autoOpenPaper: true,
      speedMode: 0,
      shovelMode: false,
      selectedSeedId: 'bokchoy',
      pondAeratedToday: false,
      plots,
      orchard,
      pond,
      brewingVats,
      cellar: [],
      wineInventory: [],
      seeds: {
        bokchoy: 4,
        spring_glutinous: 3,
        strawberry: 2
      },
      supplies: {
        xiaoqu: 2,
        fish_feed: 3,
        rocksugar: 2
      },
      warehouse: {},
      upgrades: {},
      milestonesClaimed: {},
      unlockedCosmetics: {},
      codex: {
        crops: {},
        fish: {},
        wines: {}
      },
      market,
      dailyPaper: null,
      paperHistory: [],
      tradeHistory: [],
      eventHistory: [],
      pendingEvent: null,
      pendingDistillVatIdx: null,
      lastEventDay: 0,
      recentEventIds: [],
      freedomCelebrated: false,
      stats: {
        totalEarned: 0,
        totalHarvested: 0,
        totalFishCaught: 0,
        totalWineBrewed: 0
      },
      logs: [
        '搬来澄园第一天。地已经翻好了，塘里放着一网鲫鱼，慢慢来。'
      ],
      lastSavedAt: Date.now()
    };

    CY.MARKET.advanceMarketDay(state);
    state.dailyPaper = CY.NEWSPAPER.generateDailyPaper(state);
    state.paperHistory = [state.dailyPaper];
    return state;
  }

  class GameEngine {
    constructor() {
      this.state = null;
      this.listeners = [];
      this.toastListeners = [];
      this.clockTimer = null;
      this.dayProgress = 0;
    }

    init() {
      const loaded = this.loadFromStorage();
      if (!loaded) {
        this.state = createInitialState();
        this.save();
      }
      this.startClockLoop();
      this.emit();
    }

    onChange(fn) { this.listeners.push(fn); }
    onToast(fn) { this.toastListeners.push(fn); }

    emit() {
      this.listeners.forEach(fn => fn(this.state));
    }

    toast(msg, tone) {
      this.toastListeners.forEach(fn => fn(msg, tone || 'info'));
    }

    log(msg) {
      const season = CY.DATA.SEASONS[this.state.seasonIdx];
      const stamp = `第${this.state.year}年·${season.short}${this.state.dayInSeason}日`;
      this.state.logs.unshift(`[${stamp}] ${msg}`);
      if (this.state.logs.length > 40) this.state.logs.length = 40;
    }

    pruneTenDayArchivesOnState(s) {
      const cutoff = (s.totalDays || 1) - 9;
      s.tradeHistory = (s.tradeHistory || []).filter(t => t && t.day >= cutoff);
      s.eventHistory = (s.eventHistory || []).filter(e => e && e.day >= cutoff);
      s.paperHistory = (s.paperHistory || []).filter(p => p && p.issue >= cutoff);
    }

    recordTrade(info) {
      const s = this.state;
      if (!Array.isArray(s.tradeHistory)) s.tradeHistory = [];
      s.tradeHistory.unshift({
        uid: nextUid('tr'),
        day: s.totalDays,
        year: s.year,
        seasonIdx: s.seasonIdx,
        dayInSeason: s.dayInSeason,
        dir: info.dir,          // 'in' | 'out'
        kind: info.kind,        // e.g. '出售农产' | '出售自酿' | '采买种子' | '采买物料' | '放养鱼苗' | '营建添置'
        iconId: info.iconId || 'ui_coin',
        label: info.label,
        amount: Math.round(info.amount || 0)
      });
      this.pruneTenDayArchivesOnState(s);
    }

    save() {
      try {
        this.state.lastSavedAt = Date.now();
        const toSave = Object.assign({}, this.state);
        // Strip function-bearing event object; persist only its ID for safe reload
        toSave.pendingEventId = this.state.pendingEvent ? this.state.pendingEvent.id : null;
        delete toSave.pendingEvent;
        localStorage.setItem(SAVE_KEY, JSON.stringify(toSave));
      } catch (e) {
        console.warn('Auto-save failed:', e);
      }
    }

    rehydrateState(parsed) {
      const def = createInitialState();
      const s = Object.assign({}, def, parsed);
      s.avatar = Object.assign({}, def.avatar, parsed.avatar || {});
      if (!CY.AVATAR.PORTRAITS.some(p => p.id === s.avatar.portraitId)) {
        const match = CY.AVATAR.PORTRAITS.find(p => p.gender === s.avatar.gender) || CY.AVATAR.PORTRAITS[0];
        s.avatar.portraitId = match.id;
      }
      if (!CY.AVATAR.FRAMES.some(f => f.id === s.avatar.frameId)) {
        s.avatar.frameId = 'paper';
      }
      if (s.calendarMode !== 'lunar' && s.calendarMode !== 'solar') {
        s.calendarMode = 'lunar';
      }
      s.codex = Object.assign({ crops: {}, fish: {}, wines: {} }, parsed.codex || {});
      s.shovelMode = false;
      // Migrate legacy plots, orchard & warehouse entries seamlessly
      const targetPlotSize = (s.upgrades && s.upgrades.plots_24) ? 24
        : (s.upgrades && s.upgrades.plots_20) ? 20
        : (s.upgrades && s.upgrades.plots_12) ? 16
        : (s.upgrades && s.upgrades.plots_9) ? 12
        : 9;
      s.plots = (s.plots || []).map(p => Object.assign(createEmptyPlot(), p));
      while (s.plots.length < targetPlotSize) s.plots.push(createEmptyPlot());
      const targetOrchardSize = (s.upgrades && s.upgrades.orchard_24) ? 24
        : (s.upgrades && s.upgrades.orchard_8) ? 16
        : (s.upgrades && s.upgrades.orchard_6) ? 10
        : 6;
      s.orchard = Array.isArray(parsed.orchard)
        ? parsed.orchard.map(p => Object.assign(createEmptyPlot(), p))
        : [];
      while (s.orchard.length < targetOrchardSize) s.orchard.push(createEmptyPlot());
      const targetVatSize = (s.upgrades && s.upgrades.vats_16) ? 16
        : (s.upgrades && s.upgrades.vats_10) ? 10
        : (s.upgrades && s.upgrades.vats_4) ? 6
        : 4;
      s.brewingVats = Array.isArray(parsed.brewingVats)
        ? parsed.brewingVats.map(v => Object.assign(createEmptyVat(), v))
        : [];
      while (s.brewingVats.length < targetVatSize) s.brewingVats.push(createEmptyVat());
      // Migrate any legacy shelf wineInventory jars directly into unified cellar
      s.cellar = Array.isArray(parsed.cellar) ? parsed.cellar.slice() : [];
      if (Array.isArray(parsed.wineInventory) && parsed.wineInventory.length > 0) {
        s.cellar = s.cellar.concat(parsed.wineInventory);
      }
      s.wineInventory = [];
      // Backfill market prices & history for any newly added crops/fish/wines in existing saves
      if (s.market && s.market.prices) {
        CY.MARKET.getTradableItems().forEach(item => {
          if (typeof s.market.prices[item.id] !== 'number') {
            s.market.prices[item.id] = item.basePrice;
            s.market.noise[item.id] = 0;
            s.market.history[item.id] = [item.basePrice];
            s.market.breakdowns[item.id] = [];
          }
        });
      }
      // Auto-transplant any perennial trees previously planted in field plots into orchard!
      s.plots.forEach((p, idx) => {
        if (!p.cropId) return;
        const c = CY.DATA.ITEMS_BY_ID[p.cropId];
        if (c && c.plantType === 'perennial') {
          const emptyOrchard = s.orchard.findIndex(o => !o.cropId);
          if (emptyOrchard >= 0) {
            s.orchard[emptyOrchard] = Object.assign({}, p);
            s.plots[idx] = createEmptyPlot();
          }
        }
      });
      // Wake any in-season orchard perennial trees that were previously forced dormant by old maxHarvests cap
      const curSeasonId = (CY.DATA.SEASONS[s.seasonIdx] || CY.DATA.SEASONS[0]).id;
      s.orchard.forEach(tree => {
        if (!tree.cropId) return;
        const c = CY.DATA.ITEMS_BY_ID[tree.cropId];
        if (c && c.plantType === 'perennial' && tree.dormant && c.seasons.includes(curSeasonId)) {
          tree.dormant = false;
          tree.daysGrown = Math.max(tree.daysGrown || 0, Math.floor(c.growthDays * 0.4));
          tree.stage = this.computeCropStage(tree.daysGrown, c.growthDays);
        }
      });
      if (s.warehouse) {
        Object.keys(s.warehouse).forEach(id => {
          const entry = s.warehouse[id];
          if (entry && !Array.isArray(entry.batches) && entry.qty > 0) {
            const prem = Math.min(entry.qty, entry.premiumQty || 0);
            const norm = entry.qty - prem;
            entry.batches = [];
            if (prem > 0) entry.batches.push({ qty: prem, ageDays: 0, premium: true });
            if (norm > 0) entry.batches.push({ qty: norm, ageDays: 0, premium: false });
          }
          this.syncWarehouseEntryOnState(s, id);
        });
      }
      // Rehydrate pending event safely from EVENT_POOL by ID
      const evId = parsed.pendingEventId || (parsed.pendingEvent && parsed.pendingEvent.id) || null;
      s.pendingEvent = evId ? (CY.EVENTS.EVENT_POOL.find(e => e.id === evId) || null) : null;
      delete s.pendingEventId;
      s.dailyPaper = CY.NEWSPAPER.generateDailyPaper(s);
      s.tradeHistory = Array.isArray(parsed.tradeHistory) ? parsed.tradeHistory : [];
      s.eventHistory = Array.isArray(parsed.eventHistory) ? parsed.eventHistory : [];
      s.paperHistory = Array.isArray(parsed.paperHistory) ? parsed.paperHistory.slice() : [];
      if (!s.paperHistory.some(p => p && p.issue === s.dailyPaper.issue)) {
        s.paperHistory.unshift(s.dailyPaper);
      }
      this.pruneTenDayArchivesOnState(s);
      return s;
    }

    loadFromStorage() {
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return false;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed.cash !== 'number' || !parsed.plots) return false;
        this.state = this.rehydrateState(parsed);
        return true;
      } catch (e) {
        console.warn('Save parse failed:', e);
        return false;
      }
    }

    resetSave() {
      localStorage.removeItem(SAVE_KEY);
      this.state = createInitialState();
      this.dayProgress = 0;
      this.save();
      this.emit();
      this.toast('存档已清空，重新开始。', 'success');
    }

    exportSaveJSON() {
      const toSave = Object.assign({}, this.state);
      toSave.pendingEventId = this.state.pendingEvent ? this.state.pendingEvent.id : null;
      delete toSave.pendingEvent;
      return JSON.stringify(toSave, null, 2);
    }

    importSaveJSON(jsonText) {
      try {
        const parsed = JSON.parse(jsonText);
        if (!parsed || typeof parsed.cash !== 'number' || !Array.isArray(parsed.plots)) {
          this.toast('存档格式不对，请检查后再试。', 'warn');
          return false;
        }
        this.state = this.rehydrateState(parsed);
        this.save();
        this.emit();
        this.toast('存档已恢复。', 'success');
        return true;
      } catch (e) {
        this.toast('读取失败，请确认粘贴内容完整。', 'warn');
        return false;
      }
    }

    startClockLoop() {
      if (this.clockTimer) clearInterval(this.clockTimer);
      this.clockTimer = setInterval(() => {
        if (!this.state) return;
        const modalBlocking = CY.UI && CY.UI.isBlockingModalOpen && CY.UI.isBlockingModalOpen();
        if (this.state.speedMode === 0 || this.state.pendingEvent || this.state.pendingDistillVatIdx !== null || !this.state.hasCustomizedAvatar || modalBlocking) {
          return;
        }
        const step = this.state.speedMode === 2 ? 10 : 4.2;
        this.dayProgress += step;
        if (this.dayProgress >= 100) {
          this.dayProgress = 0;
          this.nextDay(true);
        } else {
          const bar = document.getElementById('clock-progress-fill');
          if (bar) bar.style.width = this.dayProgress.toFixed(0) + '%';
        }
      }, 500);
    }

    setSpeedMode(mode) {
      this.state.speedMode = mode;
      if (mode === 0) this.dayProgress = 0;
      this.save();
      this.emit();
    }

    toggleCalendarMode() {
      this.state.calendarMode = this.state.calendarMode === 'lunar' ? 'solar' : 'lunar';
      this.save();
      this.emit();
    }

    getAgingTier(agedDays) {
      const tiers = CY.DATA.AGING_TIERS;
      let tier = tiers[0];
      for (let i = 0; i < tiers.length; i++) {
        if (agedDays >= tiers[i].minDays) tier = tiers[i];
      }
      return tier;
    }

    getWineValue(wineObj) {
      const recipe = CY.DATA.ITEMS_BY_ID[wineObj.recipeId];
      if (!recipe) return 50;
      const tier = this.getAgingTier(wineObj.agedDays || 0);
      const agingMult = Math.min(recipe.agingMultiplierCap || 4.0, tier.mult);
      const fineBonus = 1 + Math.min(0.25, ((wineObj.agedDays || 0) % 18) * 0.012);
      const starMult = wineObj.qualityStars === 3 ? 1.35 : (wineObj.qualityStars === 2 ? 1.15 : 1.0);
      const heartMult = wineObj.distillingCut === 'heart' ? 1.35 : 1.0;
      const totalQualityMult = agingMult * fineBonus * starMult * heartMult;
      return CY.MARKET.getItemEffectivePrice(this.state, wineObj.recipeId, { qualityMult: totalQualityMult });
    }

    getWineTierBreakdown(recipeId, qualityStars, distillingCut) {
      const recipe = CY.DATA.ITEMS_BY_ID[recipeId];
      if (!recipe) return [];
      const cap = recipe.agingMultiplierCap || 4.0;
      const starMult = qualityStars === 3 ? 1.35 : (qualityStars === 2 ? 1.15 : 1.0);
      const heartMult = distillingCut === 'heart' ? 1.35 : 1.0;
      let reachedCap = false;
      const shortMap = { new: '新酒', aged1: '一季', aged2: '半年', aged4: '周年', aged8: '两年' };
      return CY.DATA.AGING_TIERS.map(t => {
        const effAging = Math.min(cap, t.mult);
        const cappedOut = reachedCap;
        if (t.mult >= cap) reachedCap = true;
        const price = CY.MARKET.getItemEffectivePrice(this.state, recipeId, {
          qualityMult: effAging * starMult * heartMult
        });
        return {
          id: t.id,
          name: t.name,
          shortName: shortMap[t.id] || t.name,
          minDays: t.minDays,
          badge: t.badge,
          effMult: +effAging.toFixed(2),
          price,
          cappedOut
        };
      });
    }

    isWineAtPeakAging(wineObj) {
      const recipe = CY.DATA.ITEMS_BY_ID[wineObj.recipeId];
      if (!recipe) return false;
      const aged = wineObj.agedDays || 0;
      if (aged >= 144) return true;
      const tier = this.getAgingTier(aged);
      return tier.mult >= (recipe.agingMultiplierCap || 4.0);
    }

    getNetWorth() {
      const s = this.state;
      let total = s.cash;
      Object.keys(s.warehouse).forEach(id => {
        const entry = s.warehouse[id];
        if (!entry || entry.qty <= 0) return;
        const unitVal = CY.MARKET.getItemEffectivePrice(s, id, { fresh: entry.freshQty > 0 });
        total += entry.qty * unitVal;
      });
      (s.wineInventory || []).forEach(w => { total += this.getWineValue(w); });
      (s.cellar || []).forEach(w => { total += this.getWineValue(w); });
      CY.DATA.UPGRADES.forEach(u => {
        if (s.upgrades[u.id]) total += Math.round(u.cost * 0.85);
      });
      return Math.round(total);
    }

    checkMilestones() {
      const nw = this.getNetWorth();
      let unlockedAny = false;
      CY.DATA.MILESTONES.forEach(m => {
        if (nw >= m.target && !this.state.milestonesClaimed[m.id]) {
          this.state.milestonesClaimed[m.id] = true;
          if (m.unlockCosmetic) {
            this.state.unlockedCosmetics[m.unlockCosmetic.slot + ':' + m.unlockCosmetic.id] = true;
          }
          unlockedAny = true;
          this.log(`总身家达到 ¥${m.target.toLocaleString()}（${m.title}），${m.rewardText}。`);
          this.toast(`达成「${m.title}」，${m.rewardText}`, 'milestone');
          if (m.id === 'm6') {
            this.state.freedomCelebrated = true;
          }
        }
      });
      return unlockedAny;
    }

    updateAvatar(partial, markCustomized) {
      this.state.avatar = Object.assign({}, this.state.avatar, partial);
      if (markCustomized) this.state.hasCustomizedAvatar = true;
      this.save();
      this.emit();
    }

    getItemShelfConfig(stateObj, itemId) {
      const item = CY.DATA.ITEMS_BY_ID[itemId];
      const rawShelf = (item && item.shelfDays) ? item.shelfDays : 999;
      const isDurable = rawShelf >= 500;
      const hasCold = !!(stateObj.upgrades && stateObj.upgrades.cold_storage);
      const effShelf = isDurable ? 999 : (hasCold ? rawShelf * 3 : rawShelf);
      const freshWindow = isDurable ? 0 : (hasCold ? Math.ceil(effShelf * 0.85) : Math.max(1, Math.ceil(rawShelf * 0.6)));
      const spoilLimit = isDurable ? 9999 : (effShelf + Math.max(2, Math.ceil(rawShelf * 0.6)));
      return { isDurable, hasCold, rawShelf, effShelf, freshWindow, spoilLimit };
    }

    syncWarehouseEntryOnState(stateObj, itemId) {
      const entry = stateObj.warehouse[itemId];
      if (!entry) return;
      const cfg = this.getItemShelfConfig(stateObj, itemId);
      const batches = (entry.batches || []).filter(b => b && b.qty > 0);
      if (batches.length === 0) {
        delete stateObj.warehouse[itemId];
        return;
      }
      let qty = 0;
      let freshQty = 0;
      let staleQty = 0;
      let premiumQty = 0;
      let oldestAge = 0;
      batches.forEach(b => {
        qty += b.qty;
        if (b.premium) premiumQty += b.qty;
        if (!cfg.isDurable) {
          if (b.ageDays <= cfg.freshWindow) freshQty += b.qty;
          if (b.ageDays > cfg.effShelf) staleQty += b.qty;
        }
        if (b.ageDays > oldestAge) oldestAge = b.ageDays;
      });
      entry.batches = batches;
      entry.qty = qty;
      entry.freshQty = freshQty;
      entry.staleQty = staleQty;
      entry.premiumQty = premiumQty;
      entry.isDurable = cfg.isDurable;
      entry.effShelf = cfg.effShelf;
      entry.minDaysLeft = cfg.isDurable ? 999 : Math.max(0, Math.ceil(cfg.effShelf - oldestAge));
    }

    addToWarehouse(itemId, qty, isPremium) {
      if (!this.state.warehouse[itemId]) {
        this.state.warehouse[itemId] = { qty: 0, freshQty: 0, staleQty: 0, premiumQty: 0, batches: [] };
      }
      const entry = this.state.warehouse[itemId];
      if (!Array.isArray(entry.batches)) entry.batches = [];
      // Merge into same-day same-grade batch if present
      const existing = entry.batches.find(b => b.ageDays === 0 && !!b.premium === !!isPremium);
      if (existing) {
        existing.qty += qty;
      } else {
        entry.batches.push({ qty, ageDays: 0, premium: !!isPremium });
      }
      this.syncWarehouseEntryOnState(this.state, itemId);
    }

    consumeFromWarehouse(itemId, qty) {
      const entry = this.state.warehouse[itemId];
      if (!entry || entry.qty < qty) return null;
      const cfg = this.getItemShelfConfig(this.state, itemId);
      // Sort oldest first (FIFO)
      entry.batches.sort((a, b) => b.ageDays - a.ageDays);
      let need = qty;
      let hadPremium = false;
      let freshCount = 0;
      let staleCount = 0;
      for (let i = 0; i < entry.batches.length && need > 0; i++) {
        const b = entry.batches[i];
        const take = Math.min(need, b.qty);
        if (take > 0) {
          b.qty -= take;
          need -= take;
          if (b.premium) hadPremium = true;
          if (!cfg.isDurable && b.ageDays <= cfg.freshWindow) freshCount += take;
          if (!cfg.isDurable && b.ageDays > cfg.effShelf) staleCount += take;
        }
      }
      this.syncWarehouseEntryOnState(this.state, itemId);
      return {
        hadPremium,
        hadFresh: freshCount >= Math.ceil(qty * 0.5),
        allStale: !cfg.isDurable && staleCount === qty
      };
    }

    selectSeed(cropId) {
      this.state.selectedSeedId = cropId;
      this.state.shovelMode = false;
      this.emit();
    }

    toggleShovelMode() {
      this.state.shovelMode = !this.state.shovelMode;
      this.emit();
    }

    clearPlot(plotIdx) {
      const plot = this.state.plots[plotIdx];
      if (!plot || !plot.cropId) {
        this.toast('这块地本来就是空的。', 'info');
        return;
      }
      const crop = CY.DATA.ITEMS_BY_ID[plot.cropId];
      this.state.plots[plotIdx] = createEmptyPlot();
      this.toast(`已铲除${crop ? crop.shortName : '作物'}，腾出空地。`, 'info');
      this.save();
      this.emit();
    }

    plantPlot(plotIdx, cropId) {
      const plot = this.state.plots[plotIdx];
      if (!plot || plot.cropId) return;
      const cid = cropId || this.state.selectedSeedId;
      const crop = CY.DATA.ITEMS_BY_ID[cid];
      if (!crop || crop.itemType !== 'crop') {
        this.toast('先选一包手头有的种子。', 'warn');
        return;
      }
      if (crop.plantType === 'perennial') {
        this.toast(`${crop.shortName}是多年生果木，请去「院畔果林」栽种，不占农田格子。`, 'warn');
        return;
      }
      if (!this.state.seeds[cid] || this.state.seeds[cid] <= 0) {
        this.toast(`${crop.shortName}种子用完了，去集市买几包吧。`, 'warn');
        return;
      }
      const seasonId = CY.DATA.SEASONS[this.state.seasonIdx].id;
      const inSeason = crop.seasons.includes(seasonId);
      if (!inSeason && !this.state.upgrades.greenhouse) {
        const seasonNames = crop.seasons.map(sid => CY.DATA.SEASONS.find(x => x.id === sid).short).join('/');
        this.toast(`${crop.shortName}要${seasonNames}季才好种，搭了玻璃温室就能反季种。`, 'warn');
        return;
      }

      this.state.seeds[cid] -= 1;
      plot.cropId = cid;
      plot.daysGrown = 0;
      plot.stage = 0;
      plot.harvestsDone = 0;
      plot.dormant = false;
      plot.offSeason = !inSeason;
      plot.watered = !!(this.state.upgrades.sprinkler || CY.DATA.WEATHERS[this.state.weather].autoWater);

      // Auto-select next available seasonal field seed when current stack finishes
      if (this.state.seeds[cid] <= 0) {
        const nextCrop = CY.DATA.CROPS.find(c =>
          c.plantType !== 'perennial' &&
          (this.state.seeds[c.id] || 0) > 0 &&
          (c.seasons.includes(seasonId) || this.state.upgrades.greenhouse)
        );
        if (nextCrop) this.state.selectedSeedId = nextCrop.id;
      }
      this.save();
      this.emit();
    }

    // --- Dedicated Orchard (院畔果林) Actions ---
    plantOrchard(slotIdx, cropId) {
      const slot = this.state.orchard[slotIdx];
      const crop = CY.DATA.ITEMS_BY_ID[cropId];
      if (!slot || slot.cropId || !crop || crop.plantType !== 'perennial') return;

      const seasonId = CY.DATA.SEASONS[this.state.seasonIdx].id;
      const inSeason = crop.seasons.includes(seasonId);
      const hasSapling = (this.state.seeds[cropId] || 0) > 0;

      if (hasSapling) {
        this.state.seeds[cropId] -= 1;
      } else {
        if (this.state.cash < crop.seedPrice) {
          this.toast(`钱不够，购苗栽种${crop.shortName}要 ¥${crop.seedPrice}。`, 'warn');
          return;
        }
        this.state.cash -= crop.seedPrice;
        this.recordTrade({ dir: 'out', kind: '购苗栽树', iconId: crop.iconId, label: `${crop.name}树苗 ×1株`, amount: crop.seedPrice });
      }

      slot.cropId = cropId;
      slot.daysGrown = 0;
      slot.stage = 0;
      slot.harvestsDone = 0;
      slot.offSeason = !inSeason;
      // Outdoor orchard trees follow real seasons: if planted off-season, settle into dormancy safely until its season!
      slot.dormant = !inSeason;
      slot.watered = slot.dormant || !!(this.state.upgrades.sprinkler || CY.DATA.WEATHERS[this.state.weather].autoWater);

      this.toast(
        slot.dormant
          ? `在院畔果林栽下了${crop.shortName}（非当季，先养根休眠，到应季自动抽梢开花）。`
          : `在院畔果林栽下了${crop.shortName}。`,
        'success'
      );
      this.save();
      this.emit();
    }

    plantOrchardBatch(cropId, count) {
      const crop = CY.DATA.ITEMS_BY_ID[cropId];
      if (!crop || crop.plantType !== 'perennial') return;
      const want = Math.max(1, count || 1);
      const seasonId = CY.DATA.SEASONS[this.state.seasonIdx].id;
      const inSeason = crop.seasons.includes(seasonId);
      let planted = 0;
      let totalSpent = 0;

      for (let i = 0; i < this.state.orchard.length && planted < want; i++) {
        const slot = this.state.orchard[i];
        if (slot.cropId) continue;
        if ((this.state.seeds[cropId] || 0) > 0) {
          this.state.seeds[cropId] -= 1;
        } else {
          if (this.state.cash < crop.seedPrice) break;
          this.state.cash -= crop.seedPrice;
          totalSpent += crop.seedPrice;
        }
        slot.cropId = cropId;
        slot.daysGrown = 0;
        slot.stage = 0;
        slot.harvestsDone = 0;
        slot.offSeason = !inSeason;
        slot.dormant = !inSeason;
        slot.watered = slot.dormant || !!(this.state.upgrades.sprinkler || CY.DATA.WEATHERS[this.state.weather].autoWater);
        planted++;
      }

      if (planted === 0) {
        this.toast(`钱不够或果林空位已满，购苗栽种${crop.shortName}每株要 ¥${crop.seedPrice}。`, 'warn');
        return;
      }
      if (totalSpent > 0) {
        this.recordTrade({ dir: 'out', kind: '购苗栽树', iconId: crop.iconId, label: `${crop.name}树苗 ×${planted}株`, amount: totalSpent });
      }
      this.toast(
        !inSeason
          ? `在果林连栽了 ${planted} 株${crop.shortName}（非当季，先养根休眠，应季自动复花）。`
          : `在果林连栽了 ${planted} 株${crop.shortName}。`,
        'success'
      );
      this.save();
      this.emit();
    }

    waterOrchard(slotIdx) {
      const slot = this.state.orchard[slotIdx];
      if (!slot || !slot.cropId || slot.watered || slot.dormant) return;
      slot.watered = true;
      this.save();
      this.emit();
    }

    waterAllOrchard() {
      let count = 0;
      this.state.orchard.forEach(s => {
        if (s.cropId && !s.watered && !s.dormant) {
          s.watered = true;
          count++;
        }
      });
      if (count > 0) {
        this.toast(`给果林 ${count} 株果木浇了水。`, 'success');
        this.save();
        this.emit();
      } else {
        this.toast('果林水分都还充足。', 'info');
      }
    }

    harvestOrchard(slotIdx, silent) {
      const slot = this.state.orchard[slotIdx];
      if (!slot || !slot.cropId || slot.dormant) return 0;
      const crop = CY.DATA.ITEMS_BY_ID[slot.cropId];
      if (slot.stage < 3) return 0;

      const nextBatchNum = (slot.harvestsDone || 0) + 1;
      const minY = crop.yield[0];
      const maxY = crop.yield[1];
      const qty = minY + Math.floor(Math.random() * (maxY - minY + 1));
      const isPremium = Math.random() < (nextBatchNum === 1 ? 0.42 : 0.28);

      this.addToWarehouse(crop.id, qty, isPremium);
      this.state.stats.totalHarvested += qty;
      this.state.codex.crops[crop.id] = (this.state.codex.crops[crop.id] || 0) + qty;

      const seasonId = CY.DATA.SEASONS[this.state.seasonIdx].id;
      const inSeason = crop.seasons.includes(seasonId);
      const regrow = crop.regrowDays || 4;
      let msgTail = '';
      if (!inSeason) {
        slot.harvestsDone = nextBatchNum;
        slot.dormant = true;
        slot.daysGrown = 0;
        slot.stage = 1;
        slot.watered = true;
        msgTail = '（已过结果季，转入休眠养树）';
      } else {
        slot.harvestsDone = nextBatchNum;
        slot.daysGrown = Math.max(0, crop.growthDays - regrow);
        slot.stage = 2;
        msgTail = `（本季第 ${nextBatchNum} 批，隔 ${regrow} 天可再采）`;
      }

      if (!silent) {
        this.toast(`在果林采了 ${qty} ${crop.unit}${crop.shortName}${isPremium ? '（上等品）' : ''}${msgTail}。`, 'success');
        this.checkMilestones();
        this.save();
        this.emit();
      }
      return qty;
    }

    harvestAllOrchard() {
      let total = 0;
      this.state.orchard.forEach((s, idx) => {
        if (s.cropId && !s.dormant && s.stage >= 3) {
          total += this.harvestOrchard(idx, true);
        }
      });
      if (total > 0) {
        this.toast(`在果林一共采了 ${total} 份花果，已入仓。`, 'success');
        this.checkMilestones();
        this.save();
        this.emit();
      } else {
        this.toast('果林里还没有熟透的花果。', 'info');
      }
    }

    clearOrchard(slotIdx) {
      const slot = this.state.orchard[slotIdx];
      if (!slot || !slot.cropId) return;
      const crop = CY.DATA.ITEMS_BY_ID[slot.cropId];
      this.state.orchard[slotIdx] = createEmptyPlot();
      this.toast(`已移走${crop ? crop.shortName : '果木'}，腾出果林树位。`, 'info');
      this.save();
      this.emit();
    }

    waterPlot(plotIdx) {
      const plot = this.state.plots[plotIdx];
      if (!plot || !plot.cropId || plot.watered || plot.dormant) return;
      plot.watered = true;
      this.save();
      this.emit();
    }

    waterAllPlots() {
      let count = 0;
      this.state.plots.forEach(p => {
        if (p.cropId && !p.watered && !p.dormant) {
          p.watered = true;
          count++;
        }
      });
      if (count > 0) {
        this.toast(`浇完了 ${count} 块地。`, 'success');
        this.save();
        this.emit();
      } else {
        this.toast('地里的水都还够。', 'info');
      }
    }

    harvestPlot(plotIdx, silent) {
      const plot = this.state.plots[plotIdx];
      if (!plot || !plot.cropId || plot.dormant) return 0;
      const crop = CY.DATA.ITEMS_BY_ID[plot.cropId];
      if (plot.stage < 3) return 0;

      const nextBatchNum = (plot.harvestsDone || 0) + 1;
      const minY = crop.yield[0];
      const maxY = crop.yield[1];
      const qty = minY + Math.floor(Math.random() * (maxY - minY + 1));
      // First harvest on multi-harvest herbs (头茬果) has noticeably higher top-grade chance
      const premChance = (crop.plantType === 'herb_multi' && nextBatchNum === 1) ? 0.45 : 0.28;
      const isPremium = Math.random() < premChance;

      this.addToWarehouse(crop.id, qty, isPremium);
      this.state.stats.totalHarvested += qty;
      this.state.codex.crops[crop.id] = (this.state.codex.crops[crop.id] || 0) + qty;

      let lifecycleMsg = '';
      if (crop.plantType === 'herb_multi') {
        const maxH = crop.maxHarvests || 3;
        if (nextBatchNum >= maxH) {
          this.state.plots[plotIdx] = createEmptyPlot();
          lifecycleMsg = `（摘满 ${maxH} 茬，已拔秧清畦）`;
        } else {
          plot.harvestsDone = nextBatchNum;
          plot.daysGrown = Math.max(0, crop.growthDays - (crop.regrowDays || 3));
          plot.stage = 2;
          lifecycleMsg = `（第 ${nextBatchNum}/${maxH} 茬）`;
        }
      } else if (crop.plantType === 'perennial') {
        const seasonId = CY.DATA.SEASONS[this.state.seasonIdx].id;
        const inSeason = crop.seasons.includes(seasonId);
        const regrow = crop.regrowDays || 4;
        if (!inSeason) {
          plot.harvestsDone = nextBatchNum;
          plot.dormant = true;
          plot.daysGrown = 0;
          plot.stage = 1;
          plot.watered = true;
          lifecycleMsg = '（已过结果季，转入休眠养树）';
        } else {
          plot.harvestsDone = nextBatchNum;
          plot.daysGrown = Math.max(0, crop.growthDays - regrow);
          plot.stage = 2;
          lifecycleMsg = `（本季第 ${nextBatchNum} 批，隔 ${regrow} 天可再采）`;
        }
      } else {
        this.state.plots[plotIdx] = createEmptyPlot();
      }

      if (!silent) {
        this.toast(`收了 ${qty} ${crop.unit}${crop.shortName}${isPremium ? '（上等品）' : ''}${lifecycleMsg}。`, 'success');
        this.checkMilestones();
        this.save();
        this.emit();
      }
      return qty;
    }

    harvestAllPlots() {
      let total = 0;
      this.state.plots.forEach((p, idx) => {
        if (p.cropId && p.stage >= 3) {
          total += this.harvestPlot(idx, true);
        }
      });
      if (total > 0) {
        this.log(`从地里收了 ${total} 份熟菜熟果，存进仓库。`);
        this.toast(`一共收了 ${total} 份，已入库。`, 'success');
        this.checkMilestones();
        this.save();
        this.emit();
      } else {
        this.toast('地里还没有熟透的。', 'info');
      }
    }

    plantAllEmptyPlots() {
      const cid = this.state.selectedSeedId;
      const crop = CY.DATA.ITEMS_BY_ID[cid];
      if (!crop || !this.state.seeds[cid]) {
        this.toast('选中的种子不够了，先换一种或去集市买点。', 'warn');
        return;
      }
      const seasonId = CY.DATA.SEASONS[this.state.seasonIdx].id;
      if (!crop.seasons.includes(seasonId) && !this.state.upgrades.greenhouse) {
        this.toast(`${crop.shortName}不合这个季节，换当季种子或搭玻璃温室再种。`, 'warn');
        return;
      }
      let planted = 0;
      this.state.plots.forEach((p, idx) => {
        if (!p.cropId && this.state.seeds[cid] > 0) {
          this.plantPlot(idx, cid);
          planted++;
        }
      });
      if (planted > 0) {
        this.toast(`种下了 ${planted} 块${crop.shortName}。`, 'success');
      }
    }

    handleScenePlotClick(plotIdx) {
      const plot = this.state.plots[plotIdx];
      if (!plot) return;
      if (this.state.shovelMode) {
        this.clearPlot(plotIdx);
        return;
      }
      if (!plot.cropId) {
        this.plantPlot(plotIdx);
      } else if (plot.dormant) {
        const crop = CY.DATA.ITEMS_BY_ID[plot.cropId];
        const seasonNames = crop.seasons.map(sid => CY.DATA.SEASONS.find(x => x.id === sid).short).join('/');
        this.toast(`${crop.shortName}正在休眠养树，到${seasonNames}季会自动复花结果；想腾地可点下方「铲地」。`, 'info');
      } else if (plot.stage >= 3) {
        this.harvestPlot(plotIdx);
      } else if (!plot.watered) {
        this.waterPlot(plotIdx);
        this.toast('这块地浇过水了。', 'info');
      } else {
        const crop = CY.DATA.ITEMS_BY_ID[plot.cropId];
        const left = Math.max(1, Math.ceil(crop.growthDays - plot.daysGrown));
        this.toast(`${crop.shortName}长势正好，大概还要 ${left} 天。`, 'info');
      }
    }

    stockFish(slotIdx, speciesId) {
      const slot = this.state.pond[slotIdx];
      const sp = CY.DATA.ITEMS_BY_ID[speciesId];
      if (!slot || slot.speciesId || !sp) return;
      if (this.state.cash < sp.fryPrice) {
        this.toast(`手头钱不够，放${sp.shortName}苗要 ¥${sp.fryPrice}。`, 'warn');
        return;
      }
      this.state.cash -= sp.fryPrice;
      slot.speciesId = speciesId;
      slot.daysGrown = 0;
      slot.fedToday = false;
      slot.qualityScore = 0;
      this.recordTrade({ dir: 'out', kind: '放养鱼苗', iconId: sp.iconId, label: `${sp.name}鱼苗`, amount: sp.fryPrice });
      this.toast(`往塘里放了一批${sp.shortName}苗。`, 'success');
      this.save();
      this.emit();
    }

    feedPond() {
      const stocked = this.state.pond.filter(p => p.speciesId && !p.fedToday);
      if (stocked.length === 0) {
        this.toast('今天喂过了，或者塘里还没放鱼。', 'info');
        return;
      }
      if ((this.state.supplies.fish_feed || 0) <= 0) {
        this.toast('鱼料用完了，去集市买几袋吧。', 'warn');
        return;
      }
      this.state.supplies.fish_feed -= 1;
      stocked.forEach(slot => {
        slot.fedToday = true;
        slot.qualityScore += 1;
      });
      this.toast('撒了一把鱼料，水面冒泡了。', 'success');
      this.save();
      this.emit();
    }

    aeratePond() {
      if (this.state.pondAeratedToday || this.state.upgrades.aerator) {
        this.toast('今天塘里的溶氧已经够了。', 'info');
        return;
      }
      this.state.pondAeratedToday = true;
      this.toast('引了趟山泉活水进塘，水清亮不少。', 'success');
      this.save();
      this.emit();
    }

    catchFish(slotIdx) {
      const slot = this.state.pond[slotIdx];
      if (!slot || !slot.speciesId) return;
      const sp = CY.DATA.ITEMS_BY_ID[slot.speciesId];
      if (slot.daysGrown < sp.growthDays) return;

      const minY = sp.yield[0];
      const maxY = sp.yield[1];
      const qty = minY + Math.floor(Math.random() * (maxY - minY + 1));
      const isPremium = !!(this.state.upgrades.aerator || slot.qualityScore >= 3);

      this.addToWarehouse(sp.id, qty, isPremium);
      this.state.stats.totalFishCaught += qty;
      this.state.codex.fish[sp.id] = (this.state.codex.fish[sp.id] || 0) + qty;
      this.state.pond[slotIdx] = createEmptyPondSlot();

      this.log(`从澄潭起网收了 ${qty} ${sp.unit}${sp.shortName}${isPremium ? '（上等活鲜）' : ''}。`);
      this.toast(`起网收了 ${qty} ${sp.unit}${sp.shortName}${isPremium ? '（上等活鲜）' : ''}，已入库。`, 'success');
      this.checkMilestones();
      this.save();
      this.emit();
    }

    findSelfBaseSpiritIndex() {
      // Prefer cheaper self-distilled spirits first, and youngest agedDays so vintage bottles are spared
      const order = ['sweet_potato_liquor', 'baijiu', 'wuliang_baijiu'];
      for (let i = 0; i < order.length; i++) {
        let bestIdx = -1;
        let minAge = Infinity;
        this.state.cellar.forEach((w, idx) => {
          if (w.recipeId === order[i] && (w.agedDays || 0) < minAge) {
            minAge = w.agedDays || 0;
            bestIdx = idx;
          }
        });
        if (bestIdx >= 0) return bestIdx;
      }
      return -1;
    }

    hasIngredientsForRecipe(recipeId, baseLiquorChoice) {
      const recipe = CY.DATA.ITEMS_BY_ID[recipeId];
      if (!recipe) return { ok: false, missing: [] };
      const missing = [];
      recipe.ingredients.forEach(ing => {
        const item = CY.DATA.ITEMS_BY_ID[ing.id];
        const have = item.itemType === 'supply'
          ? (this.state.supplies[ing.id] || 0)
          : (this.state.warehouse[ing.id] ? this.state.warehouse[ing.id].qty : 0);
        if (have < ing.qty) {
          missing.push(`${item.shortName || item.name}差 ${ing.qty - have}`);
        }
      });
      if (recipe.requiresBaseLiquor) {
        if (baseLiquorChoice === 'self_baijiu') {
          if (this.findSelfBaseSpiritIndex() < 0) missing.push('自酿白酒/烧酒差 1 坛');
        } else {
          const haveBase = this.state.supplies.base_liquor || 0;
          if (haveBase < 1) missing.push('市售基酒差 1 坛');
        }
      }
      return { ok: missing.length === 0, missing };
    }

    getBrewQualityPreview(recipeId, baseLiquorChoice) {
      const recipe = CY.DATA.ITEMS_BY_ID[recipeId];
      if (!recipe) return { stars: 1, reasons: [] };
      const seasonId = CY.DATA.SEASONS[this.state.seasonIdx].id;
      const inIdealTemp = this.state.airTemp >= recipe.idealTemp[0] && this.state.airTemp <= recipe.idealTemp[1];
      const seasonBonus = (recipe.idealSeason === seasonId) || inIdealTemp;

      let matBonus = false;
      let matPenalty = false;
      const reasons = [];
      if (seasonBonus) reasons.push('合时令温候');

      recipe.ingredients.forEach(ing => {
        const item = CY.DATA.ITEMS_BY_ID[ing.id];
        if (!item || item.itemType === 'supply') return;
        const entry = this.state.warehouse[ing.id];
        if (!entry) return;
        if (entry.premiumQty > 0) matBonus = true;
        if (item.category === 'fruit' && entry.freshQty > 0) matBonus = true;
        if (item.category === 'fruit' && entry.staleQty >= entry.qty && entry.qty > 0) matPenalty = true;
      });

      const useSelfBaijiu = recipe.requiresBaseLiquor && baseLiquorChoice === 'self_baijiu' &&
        this.findSelfBaseSpiritIndex() >= 0;
      if (useSelfBaijiu) {
        matBonus = true;
        reasons.push('自酿纯粮基酒');
      } else if (matBonus && !matPenalty) {
        reasons.push('鲜果/上等好料');
      }
      if (matPenalty) {
        reasons.push('陈果风味略减');
      }

      let stars = 1;
      if (seasonBonus) stars += 1;
      if ((matBonus || useSelfBaijiu) && !matPenalty) stars += 1;
      stars = Math.max(1, Math.min(3, stars));
      return { stars, reasons };
    }

    startBrew(vatIdx, recipeId, baseLiquorChoice) {
      const vat = this.state.brewingVats[vatIdx];
      const recipe = CY.DATA.ITEMS_BY_ID[recipeId];
      if (!vat || vat.recipeId || !recipe) return;

      const check = this.hasIngredientsForRecipe(recipeId, baseLiquorChoice);
      if (!check.ok) {
        this.toast('料还没备齐：' + check.missing.join('、'), 'warn');
        return;
      }

      let matBonus = false;
      let matPenalty = false;
      recipe.ingredients.forEach(ing => {
        const item = CY.DATA.ITEMS_BY_ID[ing.id];
        if (item.itemType === 'supply') {
          this.state.supplies[ing.id] -= ing.qty;
        } else {
          const used = this.consumeFromWarehouse(ing.id, ing.qty);
          if (used) {
            if (used.hadPremium) matBonus = true;
            if (item.category === 'fruit' && used.hadFresh) matBonus = true;
            if (item.category === 'fruit' && used.allStale) matPenalty = true;
          }
        }
      });

      let usedSelfBaijiu = false;
      if (recipe.requiresBaseLiquor) {
        if (baseLiquorChoice === 'self_baijiu') {
          const idx = this.findSelfBaseSpiritIndex();
          if (idx >= 0) {
            this.state.cellar.splice(idx, 1);
            usedSelfBaijiu = true;
          }
        } else {
          this.state.supplies.base_liquor -= 1;
        }
      }

      const seasonId = CY.DATA.SEASONS[this.state.seasonIdx].id;
      const inIdealTemp = this.state.airTemp >= recipe.idealTemp[0] && this.state.airTemp <= recipe.idealTemp[1];
      const seasonBonus = (recipe.idealSeason === seasonId) || inIdealTemp;
      let baseQuality = 1;
      if (seasonBonus) baseQuality += 1;
      if ((usedSelfBaijiu || matBonus) && !matPenalty) baseQuality = Math.min(3, baseQuality + 1);

      vat.recipeId = recipeId;
      vat.daysBrewed = 0;
      vat.seasonBonus = seasonBonus;
      vat.usedSelfBaijiu = usedSelfBaijiu;
      vat.baseQuality = baseQuality;

      this.log(`酒坊投料开酿「${recipe.name}」${seasonBonus ? `（${recipe.seasonBonusLabel}）` : ''}。`);
      this.toast(`「${recipe.name}」下缸了${seasonBonus ? '，正合时节' : ''}。`, 'success');
      this.save();
      this.emit();
    }

    startBrewBatch(recipeId, baseLiquorChoice, maxCount) {
      const recipe = CY.DATA.ITEMS_BY_ID[recipeId];
      if (!recipe) return;
      const limit = Math.max(1, maxCount || 3);
      let started = 0;

      for (let i = 0; i < this.state.brewingVats.length && started < limit; i++) {
        const vat = this.state.brewingVats[i];
        if (vat.recipeId) continue;
        const check = this.hasIngredientsForRecipe(recipeId, baseLiquorChoice);
        if (!check.ok) break;

        let matBonus = false;
        let matPenalty = false;
        recipe.ingredients.forEach(ing => {
          const item = CY.DATA.ITEMS_BY_ID[ing.id];
          if (item.itemType === 'supply') {
            this.state.supplies[ing.id] -= ing.qty;
          } else {
            const used = this.consumeFromWarehouse(ing.id, ing.qty);
            if (used) {
              if (used.hadPremium) matBonus = true;
              if (item.category === 'fruit' && used.hadFresh) matBonus = true;
              if (item.category === 'fruit' && used.allStale) matPenalty = true;
            }
          }
        });

        let usedSelfBaijiu = false;
        if (recipe.requiresBaseLiquor) {
          if (baseLiquorChoice === 'self_baijiu') {
            const idx = this.findSelfBaseSpiritIndex();
            if (idx >= 0) {
              this.state.cellar.splice(idx, 1);
              usedSelfBaijiu = true;
            }
          } else {
            this.state.supplies.base_liquor -= 1;
          }
        }

        const seasonId = CY.DATA.SEASONS[this.state.seasonIdx].id;
        const inIdealTemp = this.state.airTemp >= recipe.idealTemp[0] && this.state.airTemp <= recipe.idealTemp[1];
        const seasonBonus = (recipe.idealSeason === seasonId) || inIdealTemp;
        let baseQuality = 1;
        if (seasonBonus) baseQuality += 1;
        if ((usedSelfBaijiu || matBonus) && !matPenalty) baseQuality = Math.min(3, baseQuality + 1);

        vat.recipeId = recipeId;
        vat.daysBrewed = 0;
        vat.seasonBonus = seasonBonus;
        vat.usedSelfBaijiu = usedSelfBaijiu;
        vat.baseQuality = baseQuality;
        started++;
      }

      if (started === 0) {
        this.toast('原料不够或空酿位已满，无法批量下缸。', 'warn');
        return;
      }
      this.log(`酒坊批量投料，连下 ${started} 缸「${recipe.name}」。`);
      this.toast(`连下 ${started} 缸「${recipe.name}」。`, 'success');
      this.save();
      this.emit();
    }

    collectAllReadyBrews() {
      let totalJars = 0;
      let firstDistillIdx = -1;

      this.state.brewingVats.forEach((vat, idx) => {
        if (!vat.recipeId) return;
        const recipe = CY.DATA.ITEMS_BY_ID[vat.recipeId];
        if (!recipe || vat.daysBrewed < recipe.brewDays) return;
        if (recipe.canDistillChoice) {
          if (firstDistillIdx < 0) firstDistillIdx = idx;
          return;
        }
        const count = recipe.yieldCount;
        let stars = vat.baseQuality;
        if (stars < 3 && Math.random() < 0.20) stars = Math.min(3, stars + 1);
        for (let i = 0; i < count; i++) {
          this.state.cellar.push({
            uid: nextUid('wine'),
            recipeId: recipe.id,
            qualityStars: stars,
            seasonBonus: vat.seasonBonus,
            usedSelfBaijiu: vat.usedSelfBaijiu,
            distillingCut: 'standard',
            agedDays: 0,
            createdDay: this.state.totalDays
          });
        }
        if (!this.state.codex.wines[recipe.id]) {
          this.state.codex.wines[recipe.id] = { count: 0, maxAgedDays: 0 };
        }
        this.state.codex.wines[recipe.id].count += count;
        this.state.stats.totalWineBrewed += count;
        this.state.brewingVats[idx] = createEmptyVat();
        totalJars += count;
      });

      const overCap = this.state.cellar.length > this.getCellarCapacity();
      if (totalJars > 0) {
        this.log(`酒坊一键启缸出坛 ${totalJars} 坛新酒，已直接封入地窖。`);
        this.toast(`一键出坛 ${totalJars} 坛新酒，已封入地窖。${overCap ? '（超出地窖陈酿位，建议卖出部分或扩建地窖）' : ''}${firstDistillIdx >= 0 ? '另有白酒待上甑摘酒。' : ''}`, 'success');
      }
      if (firstDistillIdx >= 0) {
        this.state.pendingDistillVatIdx = firstDistillIdx;
      } else if (totalJars === 0) {
        this.toast('车间里还没有酿好的酒缸。', 'info');
      }
      this.checkMilestones();
      this.save();
      this.emit();
    }

    collectBrew(vatIdx, distillingCut) {
      const vat = this.state.brewingVats[vatIdx];
      if (!vat || !vat.recipeId) return;
      const recipe = CY.DATA.ITEMS_BY_ID[vat.recipeId];
      if (vat.daysBrewed < recipe.brewDays) return;

      if (recipe.canDistillChoice && !distillingCut) {
        this.state.pendingDistillVatIdx = vatIdx;
        this.emit();
        return;
      }

      let count = recipe.yieldCount;
      let stars = vat.baseQuality;
      let cut = distillingCut || 'standard';
      // Natural multi-microbe fermentation variance: 20% chance to jump +1 grade when yeast/koji thrives
      const luckyFerment = stars < 3 && Math.random() < 0.20;
      if (luckyFerment) stars = Math.min(3, stars + 1);

      if (recipe.canDistillChoice) {
        if (cut === 'heart') {
          count = 1;
          stars = Math.min(3, stars + 1);
        } else {
          count = 2;
        }
      }

      for (let i = 0; i < count; i++) {
        this.state.cellar.push({
          uid: nextUid('wine'),
          recipeId: recipe.id,
          qualityStars: stars,
          seasonBonus: vat.seasonBonus,
          usedSelfBaijiu: vat.usedSelfBaijiu,
          distillingCut: cut,
          agedDays: 0,
          createdDay: this.state.totalDays
        });
      }

      if (!this.state.codex.wines[recipe.id]) {
        this.state.codex.wines[recipe.id] = { count: 0, maxAgedDays: 0 };
      }
      this.state.codex.wines[recipe.id].count += count;
      this.state.stats.totalWineBrewed += count;
      this.state.brewingVats[vatIdx] = createEmptyVat();
      this.state.pendingDistillVatIdx = null;

      const gradeText = stars === 3 ? '特等' : (stars === 2 ? '上等' : '寻常');
      const overCap = this.state.cellar.length > this.getCellarCapacity();
      this.log(`「${recipe.name}」出坛 ${count} 坛（${gradeText}${cut === 'heart' ? '·中段酒心' : ''}），直接封入地窖。`);
      this.toast(`出坛 ${count} 坛「${recipe.name}」（${gradeText}${luckyFerment ? ' · 曲香尤佳' : ''}），已封入地窖。${overCap ? '（地窖已超容，超出的暂不陈酿）' : ''}`, 'success');
      this.checkMilestones();
      this.save();
      this.emit();
    }

    cancelDistillModal() {
      this.state.pendingDistillVatIdx = null;
      this.emit();
    }

    getCellarCapacity() {
      const up = this.state.upgrades || {};
      if (up.cellar_80) return 80;
      if (up.cellar_48) return 48;
      if (up.cellar_12) return 24;
      return 10;
    }

    getCellarSpeed() {
      const up = this.state.upgrades || {};
      if (up.cellar_80) return 1.6;
      if (up.cellar_48) return 1.4;
      if (up.cellar_12) return 1.25;
      return 1.0;
    }

    moveAllWinesToCellar() {
      const cap = this.getCellarCapacity();
      const space = cap - this.state.cellar.length;
      if (space <= 0) {
        this.toast(`地窖已经摆满了（${cap} 坛），先清出几坛或扩建地窖吧。`, 'warn');
        return;
      }
      if (this.state.wineInventory.length === 0) {
        this.toast('酒架上没有待封坛的酒。', 'info');
        return;
      }
      const take = Math.min(space, this.state.wineInventory.length);
      const moved = this.state.wineInventory.splice(0, take);
      moved.forEach(w => this.state.cellar.push(w));
      this.toast(`一口气将 ${take} 坛酒泥封入地窖陈酿。`, 'success');
      this.save();
      this.emit();
    }

    sellAllInventoryWines() {
      if (this.state.wineInventory.length === 0) {
        this.toast('酒架上没有现货可卖。', 'info');
        return;
      }
      let totalVal = 0;
      const count = this.state.wineInventory.length;
      this.state.wineInventory.forEach(wine => {
        totalVal += this.getWineValue(wine);
      });
      this.state.wineInventory = [];
      this.state.cash += totalVal;
      this.state.stats.totalEarned += totalVal;
      this.recordTrade({ dir: 'in', kind: '批量售酒', iconId: 'tab_winery', label: `酒架现货 ×${count}坛`, amount: totalVal });
      this.log(`批量卖出酒架现货 ${count} 坛，收款 ¥${totalVal.toLocaleString()}。`);
      this.toast(`卖出酒架 ${count} 坛酒，收款 ¥${totalVal.toLocaleString()}。`, 'success');
      this.checkMilestones();
      this.save();
      this.emit();
    }

    sellNewCellarWines() {
      const newList = this.state.cellar.filter(w => (w.agedDays || 0) < 18);
      if (newList.length === 0) {
        this.toast('地窖里没有未陈满一季的新酒。', 'info');
        return;
      }
      let totalVal = 0;
      newList.forEach(w => { totalVal += this.getWineValue(w); });
      this.state.cellar = this.state.cellar.filter(w => (w.agedDays || 0) >= 18);
      this.state.cash += totalVal;
      this.state.stats.totalEarned += totalVal;
      this.recordTrade({ dir: 'in', kind: '批量售酒', iconId: 'tab_winery', label: `地窖新酒 ×${newList.length}坛`, amount: totalVal });
      this.log(`批量卖出地窖新酒 ${newList.length} 坛，收款 ¥${totalVal.toLocaleString()}。`);
      this.toast(`卖出 ${newList.length} 坛新酒，收款 ¥${totalVal.toLocaleString()}。`, 'success');
      this.checkMilestones();
      this.save();
      this.emit();
    }

    sellPeakCellarWines() {
      const peakList = this.state.cellar.filter(w => this.isWineAtPeakAging(w));
      if (peakList.length === 0) {
        this.toast('地窖里还没有老熟至顶的陈酿。', 'info');
        return;
      }
      let totalVal = 0;
      peakList.forEach(w => { totalVal += this.getWineValue(w); });
      this.state.cellar = this.state.cellar.filter(w => !this.isWineAtPeakAging(w));
      this.state.cash += totalVal;
      this.state.stats.totalEarned += totalVal;
      this.recordTrade({ dir: 'in', kind: '老窖出货', iconId: 'ui_cellar', label: `老熟珍藏 ×${peakList.length}坛`, amount: totalVal });
      this.log(`地窖成批出货 ${peakList.length} 坛老熟陈酒，收款 ¥${totalVal.toLocaleString()}。`);
      this.toast(`卖出 ${peakList.length} 坛老熟至顶陈酒，进账 ¥${totalVal.toLocaleString()}。`, 'milestone');
      this.checkMilestones();
      this.save();
      this.emit();
    }

    moveWineToCellar(wineUid) {
      if (this.state.cellar.length >= this.getCellarCapacity()) {
        this.toast(`地窖摆满了（${this.getCellarCapacity()} 坛），先取出几坛或扩建地窖吧。`, 'warn');
        return;
      }
      const idx = this.state.wineInventory.findIndex(w => w.uid === wineUid);
      if (idx < 0) return;
      const [wine] = this.state.wineInventory.splice(idx, 1);
      this.state.cellar.push(wine);
      this.toast('泥封好放进地窖了，慢慢陈着。', 'success');
      this.save();
      this.emit();
    }

    takeWineFromCellar(wineUid) {
      const idx = this.state.cellar.findIndex(w => w.uid === wineUid);
      if (idx < 0) return;
      const [wine] = this.state.cellar.splice(idx, 1);
      this.state.wineInventory.push(wine);
      this.toast('从地窖抱出来了，放在酒架上。', 'info');
      this.save();
      this.emit();
    }

    sellWine(wineUid, fromCellar) {
      const arr = fromCellar ? this.state.cellar : this.state.wineInventory;
      const idx = arr.findIndex(w => w.uid === wineUid);
      if (idx < 0) return;
      const [wine] = arr.splice(idx, 1);
      const val = this.getWineValue(wine);
      const recipe = CY.DATA.ITEMS_BY_ID[wine.recipeId];
      const tier = this.getAgingTier(wine.agedDays || 0);

      this.state.cash += val;
      this.state.stats.totalEarned += val;
      this.recordTrade({ dir: 'in', kind: '出售自酿', iconId: recipe.iconId, label: `${tier.name}·${recipe.name} ×1坛`, amount: val });
      this.log(`卖出一坛${tier.name}「${recipe.name}」，收款 ¥${val.toLocaleString()}。`);
      this.toast(`卖出${tier.name}「${recipe.name}」，收款 ¥${val.toLocaleString()}。`, 'success');
      this.checkMilestones();
      this.save();
      this.emit();
    }

    buySeed(cropId, qty) {
      const crop = CY.DATA.ITEMS_BY_ID[cropId];
      if (!crop) return;
      const cost = crop.seedPrice * qty;
      if (this.state.cash < cost) {
        this.toast(`钱不够，要 ¥${cost}。`, 'warn');
        return;
      }
      this.state.cash -= cost;
      this.state.seeds[cropId] = (this.state.seeds[cropId] || 0) + qty;
      if (crop.plantType !== 'perennial') {
        this.state.selectedSeedId = cropId;
      }
      this.recordTrade({ dir: 'out', kind: crop.plantType === 'perennial' ? '采买树苗' : '采买种子', iconId: crop.iconId, label: `${crop.shortName}${crop.plantType === 'perennial' ? '树苗' : '种子'} ×${qty}`, amount: cost });
      this.toast(`买了 ${qty} ${crop.plantType === 'perennial' ? '株' : '包'}${crop.shortName}${crop.plantType === 'perennial' ? '苗（去院畔果林栽种）' : '种子'}（-¥${cost}）。`, 'success');
      this.save();
      this.emit();
    }

    buySupply(supplyId, qty) {
      const sup = CY.DATA.ITEMS_BY_ID[supplyId];
      if (!sup) return;
      const cost = sup.price * qty;
      if (this.state.cash < cost) {
        this.toast(`钱不够，要 ¥${cost}。`, 'warn');
        return;
      }
      this.state.cash -= cost;
      this.state.supplies[supplyId] = (this.state.supplies[supplyId] || 0) + qty;
      this.recordTrade({ dir: 'out', kind: '采买物料', iconId: sup.iconId, label: `${sup.name} ×${qty}${sup.unit}`, amount: cost });
      this.toast(`买了 ${qty} ${sup.unit}${sup.name}（-¥${cost}）。`, 'success');
      this.save();
      this.emit();
    }

    sellWarehouseItem(itemId, qty) {
      const entry = this.state.warehouse[itemId];
      const item = CY.DATA.ITEMS_BY_ID[itemId];
      if (!entry || !item || entry.qty <= 0) return;
      const sellQty = Math.min(qty, entry.qty);
      const cfg = this.getItemShelfConfig(this.state, itemId);

      // Sell oldest batches first (FIFO) while honoring each batch's freshness/grade/stale discount
      if (!Array.isArray(entry.batches)) {
        this.syncWarehouseEntryOnState(this.state, itemId);
      }
      entry.batches.sort((a, b) => b.ageDays - a.ageDays);
      let need = sellQty;
      let totalRevenue = 0;
      for (let i = 0; i < entry.batches.length && need > 0; i++) {
        const b = entry.batches[i];
        const take = Math.min(need, b.qty);
        if (take > 0) {
          const isFresh = !cfg.isDurable && b.ageDays <= cfg.freshWindow;
          const isStale = !cfg.isDurable && b.ageDays > cfg.effShelf;
          let qMult = b.premium ? 1.2 : 1.0;
          if (isStale) qMult *= 0.7;
          const unitVal = CY.MARKET.getItemEffectivePrice(this.state, itemId, {
            fresh: isFresh,
            qualityMult: qMult
          });
          totalRevenue += unitVal * take;
          b.qty -= take;
          need -= take;
        }
      }
      this.syncWarehouseEntryOnState(this.state, itemId);

      this.state.cash += totalRevenue;
      this.state.stats.totalEarned += totalRevenue;
      this.recordTrade({
        dir: 'in',
        kind: item.itemType === 'fish' ? '出售水产' : '出售农产',
        iconId: item.iconId,
        label: `${item.shortName || item.name} ×${sellQty}${item.unit}`,
        amount: totalRevenue
      });
      this.log(`卖出 ${sellQty} ${item.unit}${item.shortName || item.name}，收款 ¥${totalRevenue.toLocaleString()}。`);
      this.toast(`卖出 ${sellQty} ${item.unit}${item.shortName || item.name}，收款 ¥${totalRevenue.toLocaleString()}。`, 'success');
      this.checkMilestones();
      this.save();
      this.emit();
    }

    getCourtyardStatus(st) {
      const target = st || this.state;
      const up = (target && target.upgrades) || {};
      const decorItems = CY.DATA.UPGRADES.filter(u => u.category === 'decor');
      const count = decorItems.filter(u => !!up[u.id]).length;
      const total = decorItems.length;
      const tiers = CY.DATA.COURTYARD_TIERS || [];
      let tier = tiers[0] || { min: 0, name: '质朴农舍', desc: '' };
      let nextTier = null;
      for (let i = 0; i < tiers.length; i++) {
        if (count >= tiers[i].min) {
          tier = tiers[i];
          nextTier = tiers[i + 1] || null;
        }
      }
      return { count, total, tier, nextTier };
    }

    petCat() {
      if (!this.state.upgrades || !this.state.upgrades.decor_cat) return;
      const lines = [
        '小橘猫眯起眼睛蹭了蹭你的裤脚，喉咙里发出咕噜噜的声响。',
        '小橘猫在晒暖的青石板上翻了个身，露出软乎乎的白肚皮。',
        '小橘猫摇摇尾巴，盯着酒坊檐下飞过的麻雀看了半晌。',
        '小橘猫懒洋洋打了个哈欠，又团成一团继续晒太阳。'
      ];
      this._catPetIdx = ((this._catPetIdx || 0) + 1) % lines.length;
      this.toast(lines[this._catPetIdx], 'info');
    }

    buyUpgrade(upgradeId) {
      const up = CY.DATA.UPGRADES.find(u => u.id === upgradeId);
      if (!up || this.state.upgrades[upgradeId]) return;
      if (up.requires && !this.state.upgrades[up.requires]) {
        this.toast('得先把前一项盖好。', 'warn');
        return;
      }
      if (this.state.cash < up.cost) {
        this.toast(`钱不够，要 ¥${up.cost.toLocaleString()}。`, 'warn');
        return;
      }
      const prevTier = this.getCourtyardStatus().tier.name;
      this.state.cash -= up.cost;
      this.state.upgrades[upgradeId] = true;
      this.recordTrade({ dir: 'out', kind: up.category === 'decor' ? '小院装修' : '营建添置', iconId: up.iconId, label: up.name, amount: up.cost });

      if (upgradeId === 'plots_9') {
        while (this.state.plots.length < 12) this.state.plots.push(createEmptyPlot());
      } else if (upgradeId === 'plots_12') {
        while (this.state.plots.length < 16) this.state.plots.push(createEmptyPlot());
      } else if (upgradeId === 'plots_20') {
        while (this.state.plots.length < 20) this.state.plots.push(createEmptyPlot());
      } else if (upgradeId === 'plots_24') {
        while (this.state.plots.length < 24) this.state.plots.push(createEmptyPlot());
      } else if (upgradeId === 'orchard_6') {
        while (this.state.orchard.length < 10) this.state.orchard.push(createEmptyPlot());
      } else if (upgradeId === 'orchard_8') {
        while (this.state.orchard.length < 16) this.state.orchard.push(createEmptyPlot());
      } else if (upgradeId === 'orchard_24') {
        while (this.state.orchard.length < 24) this.state.orchard.push(createEmptyPlot());
      } else if (upgradeId === 'pond_expand') {
        while (this.state.pond.length < 6) this.state.pond.push(createEmptyPondSlot());
      } else if (upgradeId === 'vats_4') {
        while (this.state.brewingVats.length < 6) this.state.brewingVats.push(createEmptyVat());
      } else if (upgradeId === 'vats_10') {
        while (this.state.brewingVats.length < 10) this.state.brewingVats.push(createEmptyVat());
      } else if (upgradeId === 'vats_16') {
        while (this.state.brewingVats.length < 16) this.state.brewingVats.push(createEmptyVat());
      } else if (upgradeId === 'sprinkler') {
        this.state.plots.forEach(p => { if (p.cropId && !p.dormant) p.watered = true; });
        this.state.orchard.forEach(o => { if (o.cropId && !o.dormant) o.watered = true; });
      } else if (upgradeId === 'cold_storage') {
        Object.keys(this.state.warehouse).forEach(id => this.syncWarehouseEntryOnState(this.state, id));
      }

      const nextStatus = this.getCourtyardStatus();
      if (up.category === 'decor' && nextStatus.tier.name !== prevTier) {
        this.log(`院里添置了「${up.name}」，澄园院貌升为「${nextStatus.tier.name}」。`);
        this.toast(`「${up.name}」已在院中落成，澄园现已迈入「${nextStatus.tier.name}」。`, 'milestone');
      } else if (up.category === 'decor') {
        this.log(`院里添置了「${up.name}」。`);
        this.toast(`「${up.name}」已在小院里摆好了，合上面板就能看到。`, 'milestone');
      } else {
        this.log(`园里添置了「${up.name}」。`);
        this.toast(`「${up.name}」落成了。`, 'milestone');
      }
      this.checkMilestones();
      this.save();
      this.emit();
    }

    resolveEventChoice(choiceIdx) {
      const ev = this.state.pendingEvent;
      if (!ev) return;
      const choice = ev.choices[choiceIdx];
      if (!choice) return;

      const engine = this;
      const api = {
        state: this.state,
        getNetWorth: () => engine.getNetWorth(),
        addCash: (amt) => {
          engine.state.cash += amt;
          engine.state.stats.totalEarned += amt;
        },
        addSeed: (id, qty) => {
          engine.state.seeds[id] = (engine.state.seeds[id] || 0) + qty;
        },
        addSupply: (id, qty) => {
          engine.state.supplies[id] = (engine.state.supplies[id] || 0) + qty;
        },
        boostAllCrops: (days) => {
          engine.state.plots.forEach(p => {
            if (!p.cropId || p.dormant) return;
            const c = CY.DATA.ITEMS_BY_ID[p.cropId];
            p.daysGrown = Math.min(c.growthDays, p.daysGrown + days);
            p.stage = engine.computeCropStage(p.daysGrown, c.growthDays);
          });
          (engine.state.orchard || []).forEach(o => {
            if (!o.cropId || o.dormant) return;
            const c = CY.DATA.ITEMS_BY_ID[o.cropId];
            o.daysGrown = Math.min(c.growthDays, o.daysGrown + days);
            o.stage = engine.computeCropStage(o.daysGrown, c.growthDays);
          });
        },
        boostBrewing: (days) => {
          engine.state.brewingVats.forEach(v => {
            if (!v.recipeId) return;
            const r = CY.DATA.ITEMS_BY_ID[v.recipeId];
            v.daysBrewed = Math.min(r.brewDays, v.daysBrewed + days);
          });
        },
        boostPond: (days) => {
          engine.state.pond.forEach(slot => {
            if (!slot.speciesId) return;
            const sp = CY.DATA.ITEMS_BY_ID[slot.speciesId];
            slot.daysGrown = Math.min(sp.growthDays, slot.daysGrown + days);
          });
        },
        boostCellar: (days) => {
          engine.state.cellar.forEach(w => {
            w.agedDays = (w.agedDays || 0) + days;
            const rec = engine.state.codex.wines[w.recipeId];
            if (rec && w.agedDays > rec.maxAgedDays) rec.maxAgedDays = Math.floor(w.agedDays);
          });
        },
        triggerCustomTrend: (trend) => {
          engine.state.market.activeTrends.push(trend);
          CY.MARKET.advanceMarketDay(engine.state);
        },
        sellBestWineAtMultiplier: (mult) => {
          const all = [];
          engine.state.wineInventory.forEach((w, i) => all.push({ w, arr: engine.state.wineInventory, i, val: engine.getWineValue(w) }));
          engine.state.cellar.forEach((w, i) => all.push({ w, arr: engine.state.cellar, i, val: engine.getWineValue(w) }));
          if (all.length === 0) return null;
          all.sort((a, b) => b.val - a.val);
          const pick = all[0];
          pick.arr.splice(pick.i, 1);
          const price = Math.round(pick.val * mult);
          engine.state.cash += price;
          engine.state.stats.totalEarned += price;
          const recipe = CY.DATA.ITEMS_BY_ID[pick.w.recipeId];
          const tier = engine.getAgingTier(pick.w.agedDays || 0);
          const label = `${tier.name}·${recipe.name}`;
          engine.recordTrade({ dir: 'in', kind: '熟客收酒', iconId: recipe.iconId, label: `${label} ×1坛`, amount: price });
          return { price, label };
        },
        sellOldestCellarWine: (mult) => {
          if (engine.state.cellar.length === 0) return null;
          let bestIdx = 0;
          for (let i = 1; i < engine.state.cellar.length; i++) {
            if ((engine.state.cellar[i].agedDays || 0) > (engine.state.cellar[bestIdx].agedDays || 0)) bestIdx = i;
          }
          const [w] = engine.state.cellar.splice(bestIdx, 1);
          const price = Math.round(engine.getWineValue(w) * mult);
          engine.state.cash += price;
          engine.state.stats.totalEarned += price;
          const recipe = CY.DATA.ITEMS_BY_ID[w.recipeId];
          const tier = engine.getAgingTier(w.agedDays || 0);
          const label = `${tier.name}·${recipe.name}`;
          engine.recordTrade({ dir: 'in', kind: '藏家收酒', iconId: recipe.iconId, label: `${label} ×1坛`, amount: price });
          return { price, label };
        }
      };

      const outcomeText = choice.effect(api);
      this.state.lastEventDay = this.state.totalDays;
      this.state.recentEventIds = (this.state.recentEventIds || []).concat([ev.id]).slice(-5);
      if (!Array.isArray(this.state.eventHistory)) this.state.eventHistory = [];
      this.state.eventHistory.unshift({
        uid: nextUid('ev'),
        day: this.state.totalDays,
        year: this.state.year,
        seasonIdx: this.state.seasonIdx,
        dayInSeason: this.state.dayInSeason,
        iconId: ev.iconId || 'ui_seal',
        title: ev.title,
        desc: ev.desc,
        choiceLabel: choice.label,
        outcomeText
      });
      this.pruneTenDayArchivesOnState(this.state);
      this.state.pendingEvent = null;
      this.log(`${ev.title}：${outcomeText}`);
      this.toast(outcomeText, 'success');
      this.checkMilestones();
      this.save();
      this.emit();
    }

    computeCropStage(daysGrown, growthDays) {
      if (daysGrown >= growthDays) return 3;
      const ratio = daysGrown / growthDays;
      if (ratio >= 0.66) return 2;
      if (ratio >= 0.33) return 1;
      return 0;
    }

    nextDay(fromAutoClock) {
      const D = CY.DATA;
      const s = this.state;

      s.totalDays += 1;
      s.dayInSeason += 1;
      let seasonChanged = false;
      if (s.dayInSeason > D.DAYS_PER_SEASON) {
        s.dayInSeason = 1;
        s.seasonIdx = (s.seasonIdx + 1) % D.SEASONS.length;
        if (s.seasonIdx === 0) s.year += 1;
        seasonChanged = true;
      }

      const season = D.SEASONS[s.seasonIdx];

      s.weather = s.nextWeather || CY.MARKET.pickWeatherForSeason(season.id);
      const tomorrowSeasonIdx = s.dayInSeason >= D.DAYS_PER_SEASON ? (s.seasonIdx + 1) % D.SEASONS.length : s.seasonIdx;
      s.nextWeather = CY.MARKET.pickWeatherForSeason(D.SEASONS[tomorrowSeasonIdx].id);
      const temps = CY.MARKET.computeTemperatures(season.id, s.weather);
      s.airTemp = temps.airTemp;
      s.waterTemp = temps.waterTemp;
      const weatherObj = D.WEATHERS[s.weather];

      // Seasonal crop transitions (pull out-of-season herb vines; wake or rest orchard perennial trees)
      if (seasonChanged) {
        s.plots.forEach((plot, idx) => {
          if (!plot.cropId) return;
          const crop = D.ITEMS_BY_ID[plot.cropId];
          const inSeason = crop.seasons.includes(season.id);
          if (crop.plantType === 'herb_multi' && !inSeason && !s.upgrades.greenhouse && plot.stage < 3) {
            s.plots[idx] = createEmptyPlot();
          }
        });
        (s.orchard || []).forEach(tree => {
          if (!tree.cropId) return;
          const crop = D.ITEMS_BY_ID[tree.cropId];
          const inSeason = crop.seasons.includes(season.id);
          if (tree.dormant && inSeason) {
            tree.dormant = false;
            tree.harvestsDone = 0;
            tree.daysGrown = Math.floor(crop.growthDays * 0.4);
            tree.stage = 1;
            tree.watered = !!(s.upgrades.sprinkler || weatherObj.autoWater);
          } else if (!tree.dormant && !inSeason && tree.stage < 3) {
            tree.dormant = true;
            tree.harvestsDone = 0;
            tree.daysGrown = 0;
            tree.stage = 1;
            tree.watered = true;
          }
        });
      }

      s.plots.forEach(plot => {
        if (!plot.cropId || plot.dormant) return;
        const crop = D.ITEMS_BY_ID[plot.cropId];
        if (plot.stage < 3) {
          const growthStep = plot.watered ? 1 : 0.45;
          plot.daysGrown = Math.min(crop.growthDays, plot.daysGrown + growthStep);
          plot.stage = this.computeCropStage(plot.daysGrown, crop.growthDays);
        }
        plot.watered = !!(s.upgrades.sprinkler || weatherObj.autoWater);
      });

      (s.orchard || []).forEach(tree => {
        if (!tree.cropId || tree.dormant) return;
        const crop = D.ITEMS_BY_ID[tree.cropId];
        if (tree.stage < 3) {
          const growthStep = tree.watered ? 1 : 0.55;
          tree.daysGrown = Math.min(crop.growthDays, tree.daysGrown + growthStep);
          tree.stage = this.computeCropStage(tree.daysGrown, crop.growthDays);
        }
        tree.watered = !!(s.upgrades.sprinkler || weatherObj.autoWater);
      });

      const hasOxygen = !!(s.upgrades.aerator || s.pondAeratedToday);
      s.pond.forEach(slot => {
        if (!slot.speciesId) return;
        const sp = D.ITEMS_BY_ID[slot.speciesId];
        if (slot.daysGrown < sp.growthDays) {
          const inIdealWater = s.waterTemp >= sp.idealTemp[0] && s.waterTemp <= sp.idealTemp[1];
          let step = inIdealWater ? 1.0 : 0.65;
          if (slot.fedToday) step += 0.35;
          if (s.weather === 'heatwave' && !hasOxygen) step *= 0.7;
          if (s.upgrades.aerator) step += 0.2;
          slot.daysGrown = Math.min(sp.growthDays, +(slot.daysGrown + step).toFixed(2));
        }
        slot.fedToday = false;
      });
      s.pondAeratedToday = false;

      s.brewingVats.forEach(vat => {
        if (!vat.recipeId) return;
        const recipe = D.ITEMS_BY_ID[vat.recipeId];
        if (vat.daysBrewed < recipe.brewDays) {
          vat.daysBrewed = Math.min(recipe.brewDays, vat.daysBrewed + 1);
        }
      });
      const cellarSpeed = this.getCellarSpeed();
      const cellarCap = this.getCellarCapacity();
      let agedCount = 0;
      s.cellar.forEach(wine => {
        if (!this.isWineAtPeakAging(wine) && agedCount < cellarCap) {
          wine.agedDays = +((wine.agedDays || 0) + cellarSpeed).toFixed(2);
          agedCount++;
        }
        if (!s.codex.wines[wine.recipeId]) {
          s.codex.wines[wine.recipeId] = { count: 1, maxAgedDays: 0 };
        }
        if (wine.agedDays > s.codex.wines[wine.recipeId].maxAgedDays) {
          s.codex.wines[wine.recipeId].maxAgedDays = Math.floor(wine.agedDays);
        }
      });

      // Advance warehouse storage age & clear completely spoiled perishables
      const spoiledNames = [];
      Object.keys(s.warehouse).forEach(id => {
        const entry = s.warehouse[id];
        if (!entry || !Array.isArray(entry.batches)) return;
        const cfg = this.getItemShelfConfig(s, id);
        if (cfg.isDurable) return;
        let spoiledQty = 0;
        entry.batches.forEach(b => {
          b.ageDays += 1;
          if (b.ageDays > cfg.spoilLimit) {
            spoiledQty += b.qty;
            b.qty = 0;
          }
        });
        if (spoiledQty > 0) {
          const item = D.ITEMS_BY_ID[id];
          spoiledNames.push(`${item ? (item.shortName || item.name) : id} ${spoiledQty}${item ? item.unit : ''}`);
        }
        this.syncWarehouseEntryOnState(s, id);
      });
      if (spoiledNames.length > 0) {
        const msg = `仓房里放得太久坏掉了：${spoiledNames.join('、')}。`;
        this.log(msg);
        this.toast(msg, 'warn');
      }

      if (seasonChanged && season.id === 'autumn' && s.upgrades.decor_osmanthus_tree) {
        this.addToWarehouse('osmanthus', 4, true);
        this.log('院里老桂树开花了，清扫收了 4 两头茬金桂。');
      }
      if (seasonChanged) {
        this.log(`时节流转，转眼已是第 ${s.year} 年${season.fullName}。`);
      }

      CY.MARKET.advanceMarketDay(s);
      s.dailyPaper = CY.NEWSPAPER.generateDailyPaper(s);
      if (!Array.isArray(s.paperHistory)) s.paperHistory = [];
      s.paperHistory = s.paperHistory.filter(p => p && p.issue !== s.dailyPaper.issue);
      s.paperHistory.unshift(s.dailyPaper);
      this.pruneTenDayArchivesOnState(s);

      const ev = CY.EVENTS.rollDailyEvent(s, this.getNetWorth());
      if (ev) {
        s.pendingEvent = ev;
      }

      this.dayProgress = 0;
      this.checkMilestones();
      this.save();
      this.emit();

      if (!fromAutoClock && s.autoOpenPaper && !s.pendingEvent && CY.UI && CY.UI.openPaperModal) {
        CY.UI.openPaperModal();
      }
    }
  }

  CY.GameEngine = GameEngine;
})(window);
