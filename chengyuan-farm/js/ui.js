(function (global) {
  'use strict';

  const CY = (global.Chengyuan = global.Chengyuan || {});

  let engine = null;
  let activePanel = null; // null | 'pond' | 'winery' | 'shop' | 'warehouse' | 'codex' | 'journal' | 'paper' | 'avatar' | 'settings'
  let shopSubTab = 'ticker';
  let winerySubTab = 'workshop'; // 'workshop' | 'recipes' | 'cellar'
  let journalSubTab = 'trades'; // 'trades' | 'papers' | 'events'
  let selectedPaperIssue = null;
  let selectedVatIdx = 0;
  let infuseBaseChoice = 'market_base';
  let selectedPondSlotIdx = 0;
  let selectedOrchardSlotIdx = 0;

  // Convenient sorting & lightweight seasonal filters
  let seedFilterSeason = true;
  let seedSortBy = 'default';      // 'default' | 'fast' | 'price_desc' | 'cost_asc'
  let orchardFilterSeason = true;
  let pondFilterIdeal = true;
  let upgradeFilterCat = 'all';    // 'all' | 'farm' | 'pond' | 'winery' | 'market'
  let tickerFilterCat = 'all';     // 'all' | 'veg' | 'fruit' | 'grain' | 'fish' | 'wine'
  let tickerSortBy = 'pct_desc';   // 'pct_desc' | 'price_desc' | 'owned_first'
  let warehouseSortBy = 'urgent';  // 'urgent' | 'total_desc' | 'pct_desc' | 'qty_desc'
  let cellarSortBy = 'val_desc';   // 'val_desc' | 'aged_desc' | 'aged_asc'
  let cellarFilterStage = 'all';   // 'all' | 'peak' | 'new' | 'aged1' | 'aged2' | 'aged4' | 'aged8'
  let recipeSortBy = 'ready';      // 'ready' | 'peak_desc' | 'fast'
  let recipeFilterCraft = 'all';   // 'all' | 'ferment' | 'distill' | 'infuse'

  function ico(id, size, cls) {
    return CY.ICONS.icon(id, size || 18, cls);
  }

  function fmtMoney(n) {
    return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
  }

  function gradeTag(stars) {
    if (stars >= 3) return '特等';
    if (stars === 2) return '上等';
    return '寻常';
  }

  function showToast(msg, tone) {
    const host = document.getElementById('toast-container');
    if (!host) return;
    const el = document.createElement('div');
    el.className = 'toast toast-' + (tone || 'info');
    el.textContent = msg;
    host.appendChild(el);
    setTimeout(() => {
      el.classList.add('toast-hide');
      setTimeout(() => el.remove(), 350);
    }, 3000);
  }

  // --- FLOATING TOP HUD ---
  function renderTopHud(state) {
    const D = CY.DATA;
    const season = D.SEASONS[state.seasonIdx];
    const weather = D.WEATHERS[state.weather];
    const solarTerm = CY.NEWSPAPER.getSolarTerm(state.seasonIdx, state.dayInSeason);
    const cal = D.getCalendarInfo(state.year, state.seasonIdx, state.dayInSeason);
    const isLunar = (state.calendarMode || 'lunar') === 'lunar';
    const dateLabel = isLunar
      ? `${cal.lunarFull} · ${season.name} · ${solarTerm}`
      : `${cal.solarFull} · ${season.name} · ${solarTerm}`;

    const nw = engine.getNetWorth();
    const pct = Math.min(100, (nw / D.FREEDOM_GOAL) * 100);
    const savedTime = new Date(state.lastSavedAt || Date.now()).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    const festInfo = CY.MARKET.getActiveFestival(season.id, state.dayInSeason);

    return `
      <header class="floating-hud">
        <div class="hud-pill hud-profile" data-action="open-panel" data-panel="avatar" title="点击打开衣橱更换立绘">
          ${CY.AVATAR.renderAvatarPortrait(state.avatar, 42)}
          <div class="hud-identity">
            <div class="hud-title">我在澄园种地实现财务自由</div>
            <div class="hud-sub">${state.avatar.name} · 已自动存 ${savedTime}</div>
          </div>
        </div>

        <div class="hud-pill hud-status">
          <div class="status-top">
            <span class="season-chip" title="${isLunar ? '公历：' + cal.solarFull : '农历：' + cal.lunarFull}">${ico(season.iconId, 14)} ${dateLabel}</span>
            <button class="cal-toggle-btn" data-action="toggle-calendar" title="点击切换公历 / 农历">${isLunar ? '农历' : '公历'}</button>
            <span class="weather-chip" title="${weather.desc}">${ico(weather.iconId, 14)} ${weather.name} ${state.airTemp}℃</span>
            ${festInfo && festInfo.phase !== 'post'
              ? `<span class="fest-chip">${ico('ui_lantern', 13)} ${festInfo.phase === 'today' ? '今日' : festInfo.daysUntil + '日后'}${festInfo.festival.name}</span>`
              : ''}
          </div>
          <div class="status-wealth" data-action="open-panel" data-panel="codex" title="查看身家阶段与图鉴">
            <span class="cash-inline">${ico('ui_coin', 14)} 现钱 <strong>${fmtMoney(state.cash)}</strong></span>
            <span class="nw-inline">身家 <strong>${fmtMoney(nw)}</strong> / 100万</span>
            <span class="mini-freedom-bar"><span style="width:${pct.toFixed(1)}%"></span></span>
          </div>
        </div>

        <div class="hud-pill hud-controls">
          <div class="speed-seg" title="日历流逝速度">
            <button class="seg-btn ${state.speedMode === 0 ? 'active' : ''}" data-action="set-speed" data-speed="0">手动</button>
            <button class="seg-btn ${state.speedMode === 1 ? 'active' : ''}" data-action="set-speed" data-speed="1">1×</button>
            <button class="seg-btn ${state.speedMode === 2 ? 'active' : ''}" data-action="set-speed" data-speed="2">2×</button>
          </div>
          <button class="btn-primary btn-hud" data-action="next-day">${ico('ui_moon', 15)} 歇息</button>
          <button class="btn-secondary btn-hud" data-action="open-panel" data-panel="paper">${ico('ui_paper', 15)} 早报</button>
          <button class="btn-icon-hud" data-action="open-panel" data-panel="settings" title="存档与设置">${ico('ui_gear', 16)}</button>
          ${state.speedMode > 0 ? `<div class="hud-clock-line"><div id="clock-progress-fill" style="width:${engine.dayProgress}%"></div></div>` : ''}
        </div>
      </header>
    `;
  }

  // --- SLIM FLOATING BOTTOM GAME HOTBAR ---
  function renderBottomHotbar(state) {
    const D = CY.DATA;
    const season = D.SEASONS[state.seasonIdx];
    const hasGreenhouse = !!state.upgrades.greenhouse;
    const ownedSeedCrops = D.CROPS
      .filter(c => c.plantType !== 'perennial' && (state.seeds[c.id] || 0) > 0)
      .sort((a, b) => {
        const aIn = a.seasons.includes(season.id) ? 1 : 0;
        const bIn = b.seasons.includes(season.id) ? 1 : 0;
        const aPlay = (aIn || hasGreenhouse) ? 1 : 0;
        const bPlay = (bIn || hasGreenhouse) ? 1 : 0;
        if (bPlay !== aPlay) return bPlay - aPlay;
        if (bIn !== aIn) return bIn - aIn;
        return (state.seeds[b.id] || 0) - (state.seeds[a.id] || 0);
      });
    const readyCrops = state.plots.filter(p => p.cropId && !p.dormant && p.stage >= 3).length;
    const dryCrops = state.plots.filter(p => p.cropId && !p.dormant && !p.watered && p.stage < 3).length;
    const readyOrchard = (state.orchard || []).filter(o => o.cropId && !o.dormant && o.stage >= 3).length;
    const readyFish = state.pond.filter(p => p.speciesId && p.daysGrown >= D.ITEMS_BY_ID[p.speciesId].growthDays).length;
    const readyBrew = state.brewingVats.filter(v => v.recipeId && v.daysBrewed >= D.ITEMS_BY_ID[v.recipeId].brewDays).length;
    const stockCount = Object.values(state.warehouse).reduce((sum, e) => sum + (e.qty || 0), 0);

    const seedSlots = ownedSeedCrops.length > 0
      ? ownedSeedCrops.map(c => {
          const qty = state.seeds[c.id] || 0;
          const inSeason = c.seasons.includes(season.id);
          const playable = inSeason || hasGreenhouse;
          const active = state.selectedSeedId === c.id;
          return `
            <button class="hotbar-seed ${active ? 'selected' : ''} ${!playable ? 'offseason' : ''}" data-action="select-seed" data-id="${c.id}" title="${c.name}（${inSeason ? '当季' : (hasGreenhouse ? '温室反季' : '非本季')}）">
              ${ico(c.iconId, 20)}
              <span class="hb-seed-name">${c.shortName}</span>
              <span class="hb-seed-qty">${qty}</span>
            </button>
          `;
        }).join('')
      : `<button class="hotbar-empty-seed" data-action="open-shop-seeds">买种子</button>`;

    const showSeedArrows = ownedSeedCrops.length > 3;

    return `
      <div class="mobile-pan-bar" aria-label="视角快移">
        <button class="mpan-btn" data-action="pan-stage" data-pos="0">田地酒坊</button>
        <button class="mpan-btn" data-action="pan-stage" data-pos="0.48">中庭院景</button>
        <button class="mpan-btn" data-action="pan-stage" data-pos="1">果林鱼塘</button>
      </div>
      <div class="bottom-hotbar">
        <div class="hotbar-top-row">
          <div class="hotbar-group hotbar-seeds">
            <span class="hb-label">种子</span>
            ${showSeedArrows ? `<button class="hb-scroll-btn" data-action="scroll-seeds" data-dir="-1" title="向左翻看种子">‹</button>` : ''}
            <div class="hb-seed-scroll">${seedSlots}</div>
            ${showSeedArrows ? `<button class="hb-scroll-btn" data-action="scroll-seeds" data-dir="1" title="向右翻看种子">›</button>` : ''}
          </div>

          <div class="hotbar-divider"></div>

          <div class="hotbar-group hotbar-farm-ops">
            <button class="hb-op" data-action="plant-all" title="用选中种子填满空地">全种</button>
            <button class="hb-op ${dryCrops > 0 ? 'highlight' : ''}" data-action="water-all" title="一键浇水">${ico('ui_water', 14)} 浇水</button>
            <button class="hb-op ${readyCrops > 0 ? 'highlight-gold' : ''}" data-action="harvest-all" title="一键采收">${ico('ui_sickle', 14)} 采收${readyCrops > 0 ? `(${readyCrops})` : ''}</button>
            <button class="hb-op ${state.shovelMode ? 'highlight-danger' : ''}" data-action="toggle-shovel" title="开启后点击田块即可铲除换种">${ico('ui_shovel', 14)} ${state.shovelMode ? '退铲' : '铲地'}</button>
          </div>
        </div>

        <div class="hotbar-divider hotbar-nav-divider"></div>

        <div class="hotbar-group hotbar-nav">
          <button class="hb-nav-btn ${activePanel === 'orchard' ? 'active' : ''}" data-action="open-panel" data-panel="orchard">
            ${ico('tab_orchard', 17)}<span>果林</span>
            ${readyOrchard > 0 ? `<em class="hb-dot">${readyOrchard}</em>` : ''}
          </button>
          <button class="hb-nav-btn ${activePanel === 'pond' ? 'active' : ''}" data-action="open-panel" data-panel="pond">
            ${ico('tab_pond', 17)}<span>鱼塘</span>
            ${readyFish > 0 ? `<em class="hb-dot">${readyFish}</em>` : ''}
          </button>
          <button class="hb-nav-btn ${activePanel === 'winery' ? 'active' : ''}" data-action="open-panel" data-panel="winery">
            ${ico('tab_winery', 17)}<span>酒坊</span>
            ${readyBrew > 0 ? `<em class="hb-dot">${readyBrew}</em>` : ''}
          </button>
          <button class="hb-nav-btn ${activePanel === 'shop' && shopSubTab !== 'decor' ? 'active' : ''}" data-action="open-panel" data-panel="shop">
            ${ico('tab_shop', 17)}<span>集市</span>
          </button>
          <button class="hb-nav-btn ${activePanel === 'shop' && shopSubTab === 'decor' ? 'active' : ''}" data-action="open-shop-decor">
            ${ico('decor_flower', 17)}<span>装修</span>
          </button>
          <button class="hb-nav-btn ${activePanel === 'warehouse' ? 'active' : ''}" data-action="open-panel" data-panel="warehouse">
            ${ico('tab_warehouse', 17)}<span>仓房</span>
            ${stockCount > 0 ? `<em class="hb-dot soft">${stockCount}</em>` : ''}
          </button>
          <button class="hb-nav-btn ${activePanel === 'codex' ? 'active' : ''}" data-action="open-panel" data-panel="codex">
            ${ico('tab_codex', 17)}<span>图鉴</span>
          </button>
          <button class="hb-nav-btn ${activePanel === 'journal' ? 'active' : ''}" data-action="open-panel" data-panel="journal">
            ${ico('ui_journal', 17)}<span>日志</span>
          </button>
        </div>
      </div>
    `;
  }

  // --- PANEL CONTENT RENDERERS (FLOATING GAME OVERLAYS) ---
  function ensureValidOrchardSlot(state) {
    const arr = state.orchard || [];
    if (!arr[selectedOrchardSlotIdx] || arr[selectedOrchardSlotIdx].cropId) {
      const emptyIdx = arr.findIndex(o => !o.cropId);
      if (emptyIdx >= 0) selectedOrchardSlotIdx = emptyIdx;
    }
  }

  function renderOrchardBody(state) {
    const D = CY.DATA;
    const season = D.SEASONS[state.seasonIdx];
    const orchard = state.orchard || [];
    ensureValidOrchardSlot(state);
    const emptySpots = orchard.filter(o => !o.cropId).length;
    const hasEmptySpot = emptySpots > 0;
    const readyCount = orchard.filter(o => o.cropId && !o.dormant && o.stage >= 3).length;
    const dryCount = orchard.filter(o => o.cropId && !o.dormant && !o.watered && o.stage < 3).length;

    const treeCards = orchard.map((slot, idx) => {
      if (!slot.cropId) {
        const isSel = selectedOrchardSlotIdx === idx;
        return `
          <div class="card pond-card empty ${isSel ? 'selected-slot' : ''}" data-action="select-orchard-slot" data-index="${idx}">
            <div class="plot-head"><span>果木位 #${idx + 1}</span><span class="badge neutral">${isSel ? '已选定' : '空树坑'}</span></div>
            <div class="plot-empty-body">选定后在下方挑选青梅、葡萄、金桂或砂糖橘栽下</div>
          </div>
        `;
      }
      const crop = D.ITEMS_BY_ID[slot.cropId];
      const seasonNames = crop.seasons.map(sid => D.SEASONS.find(x => x.id === sid).short).join('/');

      if (slot.dormant) {
        return `
          <div class="card pond-card">
            <div class="plot-head">
              <span class="item-inline">${ico(crop.iconId, 20)} <strong>${crop.name}</strong></span>
              <span class="badge neutral">休眠养树</span>
            </div>
            <p class="small muted desc-text">老树不占农田，无需浇水；等到了${seasonNames}季会自动抽梢复花结果。</p>
            <div class="card-actions">
              <button class="btn-ghost btn-sm" data-action="clear-orchard" data-index="${idx}">移走腾位</button>
            </div>
          </div>
        `;
      }

      const isReady = slot.stage >= 3;
      const pct = Math.min(100, Math.round((slot.daysGrown / crop.growthDays) * 100));
      const daysLeft = Math.max(0, Math.ceil(crop.growthDays - slot.daysGrown));
      const done = slot.harvestsDone || 0;
      const batchStr = done > 0
        ? `本季已采 ${done} 批 · 每${crop.regrowDays || 4}天再熟`
        : `当季连采 · 每${crop.regrowDays || 4}天再熟`;

      return `
        <div class="card pond-card ${isReady ? 'ready' : ''}">
          <div class="plot-head">
            <span class="item-inline">${ico(crop.iconId, 20)} <strong>${crop.name}</strong></span>
            <span class="badge ${isReady ? 'gold' : (slot.watered ? 'ok' : 'warn')}">
              ${isReady ? '花果成熟' : (slot.watered ? '水分充足' : '偏干')}
            </span>
          </div>
          <div class="progress-track"><div class="progress-bar ${isReady ? 'gold' : ''}" style="width:${pct}%"></div></div>
          <div class="plot-meta">
            <span>${isReady ? batchStr : `约剩 ${daysLeft} 天 · ${batchStr}`}</span>
            <span>${seasonNames}季结果</span>
          </div>
          <div class="card-actions">
            ${isReady
              ? `<button class="btn-primary btn-sm" data-action="harvest-orchard" data-index="${idx}">${ico('ui_sickle', 14)} 采摘</button>`
              : (!slot.watered ? `<button class="btn-secondary btn-sm" data-action="water-orchard" data-index="${idx}">${ico('ui_water', 14)} 浇水</button>` : '')}
            <button class="btn-ghost btn-sm" data-action="clear-orchard" data-index="${idx}">移走</button>
          </div>
        </div>
      `;
    }).join('');

    const allPerennials = D.CROPS.filter(c => c.plantType === 'perennial');
    const perennials = (orchardFilterSeason
      ? allPerennials.filter(c => c.seasons.includes(season.id))
      : allPerennials.slice()
    ).sort((a, b) => {
      const aIn = a.seasons.includes(season.id) ? 1 : 0;
      const bIn = b.seasons.includes(season.id) ? 1 : 0;
      if (bIn !== aIn) return bIn - aIn;
      return CY.MARKET.getItemEffectivePrice(state, b.id) - CY.MARKET.getItemEffectivePrice(state, a.id);
    });
    const saplingCards = perennials.length > 0
      ? perennials.map(c => {
          const inSeason = c.seasons.includes(season.id);
          const owned = state.seeds[c.id] || 0;
          const seasonNames = c.seasons.map(sid => D.SEASONS.find(x => x.id === sid).short).join('、');
          const curPrice = CY.MARKET.getItemEffectivePrice(state, c.id);
          return `
            <div class="card fry-card ${inSeason ? 'in-season' : ''}">
              <div class="fry-top">
                <span class="item-icon-box">${ico(c.iconId, 26)}</span>
                <div>
                  <div class="fry-name">${c.name}</div>
                  <div class="muted small">${seasonNames}季连采（隔${c.regrowDays || 4}天） · 保鲜 ${c.shelfDays}天 · 现收 ${fmtMoney(curPrice)}/${c.unit}</div>
                </div>
                <span class="badge ${inSeason ? 'ok' : 'neutral'}">${inSeason ? '当季' : '休眠季'}</span>
              </div>
              <p class="small desc-text">${c.desc}</p>
              <div class="card-actions">
                <button class="btn-primary btn-sm" data-action="plant-orchard" data-id="${c.id}" ${!hasEmptySpot ? 'disabled' : ''}>
                  ${!hasEmptySpot
                    ? '果林位已满'
                    : (owned > 0 ? `栽入 #${selectedOrchardSlotIdx + 1}（用库存苗 ${owned}）` : `购苗栽入 #${selectedOrchardSlotIdx + 1}（${fmtMoney(c.seedPrice)}）`)}
                </button>
                ${emptySpots >= 3 ? `<button class="btn-secondary btn-sm" data-action="plant-orchard-batch" data-id="${c.id}" data-qty="3">连栽 3 株</button>` : ''}
              </div>
            </div>
          `;
        }).join('')
      : `<div class="empty-box">当前筛选下没有果木苗。<button class="btn-link" data-action="reset-filter" data-scope="orchard">查看全部 ${allPerennials.length} 种果木</button></div>`;

    return `
      <div class="toolbar-row">
        <div class="toolbar-info">
          <p class="muted">专种 8 种多年生果树与花木（青梅、紫葡萄、金桂、砂糖橘、桑葚、杨梅、水蜜桃、石榴），<strong>完全不占菜地</strong>。当季可反复采收，过季后自动休眠养树，来年复花。</p>
        </div>
        <div class="toolbar-actions">
          <button class="btn-secondary btn-sm" data-action="water-all-orchard" ${dryCount === 0 ? 'disabled' : ''}>${ico('ui_water', 14)} 全浇</button>
          <button class="btn-primary btn-sm" data-action="harvest-all-orchard" ${readyCount === 0 ? 'disabled' : ''}>${ico('ui_sickle', 14)} 全采${readyCount > 0 ? `(${readyCount})` : ''}</button>
        </div>
      </div>
      <div class="grid-cards pond-grid">${treeCards}</div>
      <div class="section-filter-head">
        <h4 class="sub-heading">栽种果木花苗（当前选中 #${selectedOrchardSlotIdx + 1} 空位 · 随时可移栽替换）</h4>
        <label class="filter-check">
          <input type="checkbox" data-filter-toggle="orchard-season" ${orchardFilterSeason ? 'checked' : ''} />
          <span>仅看当季（${perennials.length}/${allPerennials.length}）</span>
        </label>
      </div>
      <div class="grid-cards fry-grid">${saplingCards}</div>
    `;
  }

  function ensureValidPondSlot(state) {
    if (!state.pond[selectedPondSlotIdx] || state.pond[selectedPondSlotIdx].speciesId) {
      const emptyIdx = state.pond.findIndex(p => !p.speciesId);
      if (emptyIdx >= 0) selectedPondSlotIdx = emptyIdx;
    }
  }

  function ensureValidVatSlot(state) {
    if (!state.brewingVats[selectedVatIdx] || state.brewingVats[selectedVatIdx].recipeId) {
      const emptyIdx = state.brewingVats.findIndex(v => !v.recipeId);
      if (emptyIdx >= 0) selectedVatIdx = emptyIdx;
    }
  }

  function renderPondBody(state) {
    const D = CY.DATA;
    ensureValidPondSlot(state);
    const hasEmptyPond = state.pond.some(p => !p.speciesId);
    const hasOxygen = !!(state.upgrades.aerator || state.pondAeratedToday);

    const slotCards = state.pond.map((slot, idx) => {
      if (!slot.speciesId) {
        const isSelected = selectedPondSlotIdx === idx;
        return `
          <div class="card pond-card empty ${isSelected ? 'selected-slot' : ''}" data-action="select-pond-slot" data-index="${idx}">
            <div class="plot-head"><span>第 ${idx + 1} 处水域</span><span class="badge neutral">${isSelected ? '已选定' : '空着'}</span></div>
            <div class="plot-empty-body">选中后点击下方鱼苗放入</div>
          </div>
        `;
      }
      const sp = D.ITEMS_BY_ID[slot.speciesId];
      const ready = slot.daysGrown >= sp.growthDays;
      const pct = Math.min(100, Math.round((slot.daysGrown / sp.growthDays) * 100));
      const inIdeal = state.waterTemp >= sp.idealTemp[0] && state.waterTemp <= sp.idealTemp[1];

      return `
        <div class="card pond-card ${ready ? 'ready' : ''}">
          <div class="plot-head">
            <span class="item-inline">${ico(sp.iconId, 20)} <strong>${sp.name}</strong></span>
            <span class="badge ${ready ? 'gold' : (inIdeal ? 'ok' : 'neutral')}">
              ${ready ? '可起网' : (inIdeal ? '水暖快长' : '水凉慢长')}
            </span>
          </div>
          <div class="progress-track"><div class="progress-bar ${ready ? 'gold' : 'water'}" style="width:${pct}%"></div></div>
          <div class="plot-meta">
            <span>已养 ${Math.floor(slot.daysGrown)}/${sp.growthDays} 天</span>
            <span>${slot.fedToday ? '今日已喂' : '未喂食'} · 肥度 ${slot.qualityScore}</span>
          </div>
          <div class="card-actions">
            ${ready
              ? `<button class="btn-primary btn-sm" data-action="catch-fish" data-index="${idx}">起网收鱼</button>`
              : `<span class="muted small">适温 ${sp.idealTemp[0]}–${sp.idealTemp[1]}℃</span>`
            }
          </div>
        </div>
      `;
    }).join('');

    const filteredFish = (pondFilterIdeal
      ? D.FISH_SPECIES.filter(sp => state.waterTemp >= sp.idealTemp[0] && state.waterTemp <= sp.idealTemp[1])
      : D.FISH_SPECIES.slice()
    ).sort((a, b) => {
      const aOk = (state.waterTemp >= a.idealTemp[0] && state.waterTemp <= a.idealTemp[1]) ? 1 : 0;
      const bOk = (state.waterTemp >= b.idealTemp[0] && state.waterTemp <= b.idealTemp[1]) ? 1 : 0;
      if (bOk !== aOk) return bOk - aOk;
      return CY.MARKET.getItemEffectivePrice(state, b.id) - CY.MARKET.getItemEffectivePrice(state, a.id);
    });

    const speciesShop = filteredFish.length > 0
      ? filteredFish.map(sp => {
          const inIdeal = state.waterTemp >= sp.idealTemp[0] && state.waterTemp <= sp.idealTemp[1];
          const marketP = CY.MARKET.getItemEffectivePrice(state, sp.id);
          return `
            <div class="card fry-card ${inIdeal ? 'in-season' : ''}">
              <div class="fry-top">
                <span class="item-icon-box">${ico(sp.iconId, 26)}</span>
                <div>
                  <div class="fry-name">${sp.name}</div>
                  <div class="muted small">适温 ${sp.idealTemp[0]}–${sp.idealTemp[1]}℃ · ${sp.growthDays}天 · 现收 ${fmtMoney(marketP)}/${sp.unit}</div>
                </div>
                <span class="badge ${inIdeal ? 'ok' : 'neutral'}">${inIdeal ? '适温' : '非主季'}</span>
              </div>
              <p class="small desc-text">${sp.desc}</p>
              <div class="card-actions">
                <button class="btn-secondary btn-sm" data-action="stock-fish" data-id="${sp.id}" ${!hasEmptyPond ? 'disabled' : ''}>
                  ${hasEmptyPond ? `放入第 ${selectedPondSlotIdx + 1} 处（${fmtMoney(sp.fryPrice)}）` : '水域已满'}
                </button>
              </div>
            </div>
          `;
        }).join('')
      : `<div class="empty-box">当前水温 ${state.waterTemp}℃ 下暂无完全适温鱼种。<button class="btn-link" data-action="reset-filter" data-scope="pond">查看全部 ${D.FISH_SPECIES.length} 种鱼苗</button></div>`;

    return `
      <div class="toolbar-row">
        <div class="toolbar-info">
          <p class="muted">水温 <strong>${state.waterTemp}℃</strong> · ${hasOxygen ? '溶氧充足' : '溶氧寻常'} · 鱼料库存 <strong>${state.supplies.fish_feed || 0}</strong> 袋</p>
        </div>
        <div class="toolbar-actions">
          <button class="btn-secondary btn-sm" data-action="feed-pond-supply">${ico('fish_feed', 14)} 撒鱼料</button>
          <button class="btn-ghost btn-sm" data-action="aerate-pond" ${hasOxygen ? 'disabled' : ''}>${ico('ui_water', 14)} 换水增氧</button>
        </div>
      </div>
      <div class="grid-cards pond-grid">${slotCards}</div>
      <div class="section-filter-head">
        <h4 class="sub-heading">买苗放塘（当前选中第 ${selectedPondSlotIdx + 1} 处空位）</h4>
        <label class="filter-check">
          <input type="checkbox" data-filter-toggle="pond-ideal" ${pondFilterIdeal ? 'checked' : ''} />
          <span>仅看当前适温（${filteredFish.length}/${D.FISH_SPECIES.length}）</span>
        </label>
      </div>
      <div class="grid-cards fry-grid">${speciesShop}</div>
    `;
  }

  function renderWineryBody(state) {
    const D = CY.DATA;
    ensureValidVatSlot(state);
    const emptyVatCount = state.brewingVats.filter(v => !v.recipeId).length;
    const hasEmptyVat = emptyVatCount > 0;
    const activeVatCount = state.brewingVats.length - emptyVatCount;
    const readyVatCount = state.brewingVats.filter(v => v.recipeId && v.daysBrewed >= D.ITEMS_BY_ID[v.recipeId].brewDays).length;
    const season = D.SEASONS[state.seasonIdx];

    const vatCards = state.brewingVats.map((vat, idx) => {
      const isSelected = selectedVatIdx === idx;
      if (!vat.recipeId) {
        return `
          <div class="card vat-card empty ${isSelected ? 'selected-slot' : ''}" data-action="select-vat-and-brew" data-index="${idx}">
            <div class="plot-head"><span>第 ${idx + 1} 号酿位</span><span class="badge neutral">空缸</span></div>
            <div class="plot-empty-body">点击前往「古法酒谱」选料下缸</div>
          </div>
        `;
      }
      const recipe = D.ITEMS_BY_ID[vat.recipeId];
      const ready = vat.daysBrewed >= recipe.brewDays;
      const pct = Math.min(100, Math.round((vat.daysBrewed / recipe.brewDays) * 100));
      const stageIdx = Math.min(recipe.stages.length - 1, Math.floor((vat.daysBrewed / recipe.brewDays) * recipe.stages.length));
      const stageName = ready ? '已成，待出坛' : recipe.stages[stageIdx];

      return `
        <div class="card vat-card ${ready ? 'ready' : ''}">
          <div class="plot-head">
            <span class="item-inline">${ico(recipe.iconId, 20)} <strong>${recipe.name}</strong></span>
            <span class="badge ${ready ? 'gold' : 'ok'}">${recipe.craftLabel}</span>
          </div>
          <div class="brew-stage-pill">工序：<strong>${stageName}</strong></div>
          <div class="progress-track"><div class="progress-bar ${ready ? 'gold' : 'amber'}" style="width:${pct}%"></div></div>
          <div class="plot-meta">
            <span>第 ${vat.daysBrewed}/${recipe.brewDays} 天 · 约 ${recipe.abv}</span>
            <span>${vat.seasonBonus ? '合时节' : '常味'}${vat.usedSelfBaijiu ? ' · 自酿基酒' : ''}</span>
          </div>
          <div class="card-actions">
            ${ready
              ? `<button class="btn-primary btn-sm" data-action="collect-brew" data-index="${idx}">${recipe.canDistillChoice ? '上甑摘酒' : '启缸装坛'}</button>`
              : `<span class="muted small">静放发酵中</span>`
            }
          </div>
        </div>
      `;
    }).join('');

    const selfBaijiuCount = state.cellar.filter(w => ['sweet_potato_liquor', 'baijiu', 'wuliang_baijiu'].includes(w.recipeId)).length;
    const marketBaseCount = state.supplies.base_liquor || 0;

    const filteredRecipes = D.WINE_RECIPES
      .filter(r => recipeFilterCraft === 'all' || r.craft === recipeFilterCraft)
      .slice()
      .sort((a, b) => {
        if (recipeSortBy === 'fast') return a.brewDays - b.brewDays;
        if (recipeSortBy === 'peak_desc') {
          const aPeak = engine.getWineTierBreakdown(a.id, 2, 'standard').reduce((m, t) => Math.max(m, t.price), 0);
          const bPeak = engine.getWineTierBreakdown(b.id, 2, 'standard').reduce((m, t) => Math.max(m, t.price), 0);
          return bPeak - aPeak;
        }
        // Default: 'ready' -> 料齐可酿优先 -> 合时节优先 -> 满陈估价高优先
        const aOk = engine.hasIngredientsForRecipe(a.id, infuseBaseChoice).ok ? 1 : 0;
        const bOk = engine.hasIngredientsForRecipe(b.id, infuseBaseChoice).ok ? 1 : 0;
        if (bOk !== aOk) return bOk - aOk;
        const aMatch = (a.idealSeason === season.id || (state.airTemp >= a.idealTemp[0] && state.airTemp <= a.idealTemp[1])) ? 1 : 0;
        const bMatch = (b.idealSeason === season.id || (state.airTemp >= b.idealTemp[0] && state.airTemp <= b.idealTemp[1])) ? 1 : 0;
        if (bMatch !== aMatch) return bMatch - aMatch;
        return b.basePrice - a.basePrice;
      });

    const recipeCards = filteredRecipes.map(r => {
      const seasonMatch = r.idealSeason === season.id || (state.airTemp >= r.idealTemp[0] && state.airTemp <= r.idealTemp[1]);
      const check = engine.hasIngredientsForRecipe(r.id, infuseBaseChoice);
      const rawP = (state.market.prices && state.market.prices[r.id]) || r.basePrice;
      const diffPct = Math.round(((rawP / r.basePrice) - 1) * 100);
      const hist = (state.market.history && state.market.history[r.id]) || [rawP];
      const marketTags = ((state.market.breakdowns && state.market.breakdowns[r.id]) || []).slice(0, 2).map(t =>
        `<span class="factor-tag factor-${t.dir}">${t.text}</span>`
      ).join('');

      const ingHtml = r.ingredients.map(ing => {
        const item = D.ITEMS_BY_ID[ing.id];
        const have = item.itemType === 'supply'
          ? (state.supplies[ing.id] || 0)
          : (state.warehouse[ing.id] ? state.warehouse[ing.id].qty : 0);
        const ok = have >= ing.qty;
        return `<span class="ing-pill ${ok ? 'ok' : 'miss'}">${ico(item.iconId, 14)} ${item.shortName || item.name} ${have}/${ing.qty}</span>`;
      }).join('');

      const baseLiqHtml = r.requiresBaseLiquor
        ? `<span class="ing-pill ${(infuseBaseChoice === 'self_baijiu' ? selfBaijiuCount : marketBaseCount) >= 1 ? 'ok' : 'miss'}">
             ${infuseBaseChoice === 'self_baijiu'
               ? `${ico('baijiu', 14)} 地窖自酿白酒 ${selfBaijiuCount}/1（升一等）`
               : `${ico('base_liquor', 14)} 市售基酒 ${marketBaseCount}/1`}
           </span>`
        : '';

      const qPreview = engine.getBrewQualityPreview(r.id, infuseBaseChoice);
      const previewGrade = gradeTag(qPreview.stars);
      const previewReason = qPreview.reasons.length > 0 ? `（${qPreview.reasons.join(' · ')}）` : '（常温普料起酿，另有20%曲菌惊喜升等）';
      const tiers = engine.getWineTierBreakdown(r.id, qPreview.stars, 'standard');
      const tierCells = tiers.map(t => `
        <span class="wine-tier-cell ${t.cappedOut ? 'capped' : ''}" title="${t.name}（${t.minDays}天 · ${t.effMult}倍）">
          <em>${t.shortName}</em>
          <strong>${t.cappedOut ? '已封顶' : fmtMoney(t.price)}</strong>
        </span>
      `).join('');
      const batchMax = Math.min(4, emptyVatCount);

      return `
        <div class="card recipe-card ${check.ok ? 'recipe-ready-highlight' : ''}">
          <div class="recipe-head">
            <div class="item-inline">
              ${ico(r.iconId, 20)}
              <strong>${r.name}</strong>
              <span class="badge neutral">${r.craftLabel}</span>
              <span class="badge neutral">${r.abv}</span>
            </div>
            ${seasonMatch ? `<span class="badge gold">${r.seasonBonusLabel}</span>` : `<span class="muted small">宜 ${r.idealTemp[0]}–${r.idealTemp[1]}℃</span>`}
          </div>
          <p class="small desc-text">${r.desc}</p>
          <div class="wine-trend-row">
            <div class="wine-trend-meta">
              <span>${r.yieldNote} · 需 ${r.brewDays} 天</span>
              <span class="price-diff ${diffPct > 0 ? 'up' : (diffPct < 0 ? 'down' : 'muted')}">
                今日行情 ${diffPct >= 0 ? '+' : ''}${diffPct}%
              </span>
              ${marketTags}
            </div>
            <div class="wine-spark-wrap" title="近 14 日市价走势（虚线为常价 ¥${r.basePrice}）">
              ${CY.MARKET.renderSparklineSVG(hist, r.basePrice, 76, 22)}
            </div>
          </div>
          <div class="wine-tier-strip" title="按当前保底品级（${previewGrade}）折算的各陈酿阶段参考售价">
            ${tierCells}
          </div>
          <div class="small muted">当前下缸保底：<strong>${previewGrade}</strong>${previewReason}</div>
          <div class="ing-row">${ingHtml}${baseLiqHtml}</div>
          <div class="card-actions">
            <button class="btn-primary btn-sm" data-action="start-brew" data-id="${r.id}" ${(!check.ok || !hasEmptyVat) ? 'disabled' : ''}>
              ${hasEmptyVat ? `投入第 ${selectedVatIdx + 1} 号酿位` : '酿位已满'}
            </button>
            ${check.ok && batchMax >= 2 ? `<button class="btn-secondary btn-sm" data-action="start-brew-batch" data-id="${r.id}" data-qty="${batchMax}">连下 ${batchMax} 缸</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    const cellarCap = engine.getCellarCapacity();
    const cellarBonusPct = Math.round((engine.getCellarSpeed() - 1) * 100);
    const peakCellarCount = state.cellar.filter(w => engine.isWineAtPeakAging(w)).length;
    const newCellarCount = state.cellar.filter(w => (w.agedDays || 0) < 18).length;

    // Determine which non-peak jars are actively aging inside cellarCap vs temporarily paused outside
    const activeAgingUids = new Set();
    let agingUsed = 0;
    state.cellar.forEach(w => {
      if (!engine.isWineAtPeakAging(w) && agingUsed < cellarCap) {
        activeAgingUids.add(w.uid);
        agingUsed++;
      }
    });

    const stageCounts = { all: state.cellar.length, peak: peakCellarCount, new: 0, aged1: 0, aged2: 0, aged4: 0, aged8: 0 };
    state.cellar.forEach(w => {
      const t = engine.getAgingTier(w.agedDays || 0);
      if (t && stageCounts[t.id] !== undefined) stageCounts[t.id] += 1;
    });

    const filteredCellar = state.cellar.filter(w => {
      if (cellarFilterStage === 'all') return true;
      if (cellarFilterStage === 'peak') return engine.isWineAtPeakAging(w);
      return engine.getAgingTier(w.agedDays || 0).id === cellarFilterStage;
    });

    const sortedCellar = filteredCellar.slice().sort((a, b) => {
      if (cellarSortBy === 'aged_desc') return (b.agedDays || 0) - (a.agedDays || 0);
      if (cellarSortBy === 'aged_asc') return (a.agedDays || 0) - (b.agedDays || 0);
      return engine.getWineValue(b) - engine.getWineValue(a);
    });

    const cellarCards = sortedCellar.length > 0
      ? sortedCellar.map(w => {
          const r = D.ITEMS_BY_ID[w.recipeId];
          const tier = engine.getAgingTier(w.agedDays || 0);
          const val = engine.getWineValue(w);
          const tiers = engine.getWineTierBreakdown(w.recipeId, w.qualityStars, w.distillingCut);
          const activeTiers = tiers.filter(t => !t.cappedOut);
          const peakTier = activeTiers[activeTiers.length - 1] || tiers[0];
          const atPeak = engine.isWineAtPeakAging(w);
          const pausedOutside = !atPeak && !activeAgingUids.has(w.uid);
          const nextTier = atPeak ? null : activeTiers.find(t => t.minDays > (w.agedDays || 0));
          const rawP = (state.market.prices && state.market.prices[r.id]) || r.basePrice;
          const diffPct = Math.round(((rawP / r.basePrice) - 1) * 100);
          const hist = (state.market.history && state.market.history[r.id]) || [rawP];
          const mTags = ((state.market.breakdowns && state.market.breakdowns[r.id]) || []).slice(0, 1).map(t =>
            `<span class="factor-tag factor-${t.dir}">${t.text}</span>`
          ).join('');
          return `
            <div class="card cellar-vault-card ${atPeak ? 'at-peak' : ''} ${pausedOutside ? 'paused-overflow' : ''}">
              <div class="plot-head">
                <span class="item-inline">${ico(r.iconId, 19)} <strong>${r.name}</strong> <span class="grade-chip">${gradeTag(w.qualityStars)}</span></span>
                <span class="tier-pill" style="background:${tier.badge}">${tier.name}</span>
              </div>
              <div class="cellar-sub-meta small">
                已陈 <strong>${Math.floor(w.agedDays || 0)}</strong> 天${w.distillingCut === 'heart' ? ' · 中段酒心' : ''}
                ${pausedOutside
                  ? ' · <span class="cellar-overflow-note">窖外暂放（未陈酿）</span>'
                  : (nextTier ? ` · 再存 ${Math.ceil(nextTier.minDays - (w.agedDays || 0))} 天成「${nextTier.name}」` : ' · 已老熟至顶')}
              </div>
              <div class="cellar-stage-forecast small">
                ${nextTier
                  ? `下档「${nextTier.shortName}」约 <strong>${fmtMoney(nextTier.price)}</strong> · 顶格「${peakTier.shortName}」约 <strong>${fmtMoney(peakTier.price)}</strong>`
                  : `已达本酒陈酿上限（${peakTier.effMult}倍），适合择机出货`}
              </div>
              <div class="wine-jar-trend">
                <div class="wine-jar-trend-left">
                  <span class="price-diff ${diffPct > 0 ? 'up' : (diffPct < 0 ? 'down' : 'cellar-muted')}">市价 ${diffPct >= 0 ? '+' : ''}${diffPct}%</span>
                  ${mTags}
                </div>
                ${CY.MARKET.renderSparklineSVG(hist, r.basePrice, 68, 20)}
              </div>
              <div class="wine-val-row">
                <span class="cellar-price-val">现估价：<strong>${fmtMoney(val)}</strong></span>
                <button class="btn-cellar-sell btn-sm" data-action="sell-cellar-wine" data-uid="${w.uid}">出窖卖出</button>
              </div>
            </div>
          `;
        }).join('')
      : (state.cellar.length > 0
          ? `<div class="cellar-empty-box">当前陈酿阶段下暂无存酒。<button class="cellar-reset-link" data-action="reset-filter" data-scope="cellar">查看全部 ${state.cellar.length} 坛存酒</button></div>`
          : `<div class="cellar-empty-box">地下陶坛酒窖还空着。车间酿成出坛的新酒会直接泥封入窖陈酿，随时可卖，放得越久越值钱。</div>`);

    const craftCats = [
      { id: 'all', label: '全部工艺' },
      { id: 'ferment', label: '发酵' },
      { id: 'distill', label: '固态蒸馏' },
      { id: 'infuse', label: '花果浸渍' }
    ];
    const cellarStageFilters = [
      { id: 'all', label: '全部' },
      { id: 'peak', label: '已老熟至顶' },
      { id: 'new', label: '新酒' },
      { id: 'aged1', label: '一季陈' },
      { id: 'aged2', label: '半年佳酿' },
      { id: 'aged4', label: '周年珍藏' },
      { id: 'aged8', label: '两年老窖' }
    ];
    const cellarSorts = [
      { id: 'val_desc', label: '估价高→低' },
      { id: 'aged_desc', label: '老熟优先' },
      { id: 'aged_asc', label: '新酒优先' }
    ];
    const recipeSorts = [
      { id: 'ready', label: '可酿优先' },
      { id: 'peak_desc', label: '满陈高价' },
      { id: 'fast', label: '酿期短' }
    ];

    const agingLegendHtml = D.AGING_TIERS.map(t => `
      <button class="aging-legend-pill ${cellarFilterStage === t.id ? 'active' : ''}" data-action="set-filter-cat" data-scope="cellar" data-val="${cellarFilterStage === t.id ? 'all' : t.id}" title="点击筛选「${t.name}」">
        <i style="background:${t.badge}"></i>
        <strong>${t.name}</strong>
        <small>${t.minDays === 0 ? '出坛' : `${t.minDays}天`} · ${t.mult}倍</small>
      </button>
    `).join('');

    const brewableCount = D.WINE_RECIPES.filter(r => engine.hasIngredientsForRecipe(r.id, infuseBaseChoice).ok).length;

    let roomHtml = '';
    if (winerySubTab === 'workshop') {
      roomHtml = `
        <section class="winery-zone winery-zone-workshop">
          <div class="zone-header">
            <div>
              <span class="zone-tag workshop">阳面酿造车间</span>
              <strong>在酿 ${activeVatCount} / ${state.brewingVats.length} 缸</strong>
              <span class="small muted">· 出坛后自动封入地下酒窖</span>
            </div>
            <div class="toolbar-actions">
              ${hasEmptyVat ? `<button class="btn-secondary btn-sm" data-action="set-winerytab" data-sub="recipes">去酒谱下缸（空 ${emptyVatCount}）</button>` : ''}
              ${readyVatCount > 0 ? `<button class="btn-primary btn-sm" data-action="collect-all-brew">一键出坛入窖（${readyVatCount}）</button>` : ''}
            </div>
          </div>
          <div class="grid-cards vat-grid">${vatCards}</div>
        </section>
      `;
    } else if (winerySubTab === 'recipes') {
      roomHtml = `
        <div class="almanac-banner winery-recipe-banner">
          <div>
            <strong>投料酿酒 · 当前空酿位 ${emptyVatCount}/${state.brewingVats.length}（选中 #${selectedVatIdx + 1} 号）</strong>
            <p class="small muted">酒质倍率：寻常 1.0× / 上等 1.15× / 特等 1.35× · 固态蒸馏「中段酒心」再 ×1.35</p>
          </div>
          <div class="base-toggle">
            <span class="small">泡果酒用基酒：</span>
            <button class="btn-chip ${infuseBaseChoice === 'market_base' ? 'active' : ''}" data-action="set-base-choice" data-val="market_base">市售（${marketBaseCount}）</button>
            <button class="btn-chip ${infuseBaseChoice === 'self_baijiu' ? 'active' : ''}" data-action="set-base-choice" data-val="self_baijiu">地窖自酿（${selfBaijiuCount}）</button>
          </div>
        </div>
        <div class="filter-bar">
          <div class="filter-chips">
            ${craftCats.map(c => `<button class="btn-chip btn-chip-sm ${recipeFilterCraft === c.id ? 'active' : ''}" data-action="set-filter-cat" data-scope="recipes" data-val="${c.id}">${c.label}</button>`).join('')}
          </div>
          <div class="sort-group">
            <span class="small muted">排序：</span>
            ${recipeSorts.map(s => `<button class="btn-chip btn-chip-sm ${recipeSortBy === s.id ? 'active' : ''}" data-action="set-sort" data-scope="recipes" data-val="${s.id}">${s.label}</button>`).join('')}
          </div>
        </div>
        <div class="grid-cards recipe-grid">${recipeCards}</div>
      `;
    } else if (winerySubTab === 'cellar') {
      roomHtml = `
        <div class="aging-legend-bar">
          <span class="small muted aging-legend-title">陈酿身价阶梯：</span>
          <div class="aging-legend-pills">${agingLegendHtml}</div>
        </div>
        <section class="winery-zone winery-zone-cellar">
          <div class="zone-header cellar-zone-head">
            <div>
              <span class="zone-tag cellar">阴凉地下陶坛酒窖</span>
              <strong>存酒 ${state.cellar.length} / ${cellarCap} 坛</strong>
              ${cellarBonusPct > 0 ? `<span class="cellar-speed-pill">恒温老熟 +${cellarBonusPct}%</span>` : ''}
              ${state.cellar.length > cellarCap ? `<span class="badge warn">超出 ${state.cellar.length - cellarCap} 坛暂缓陈酿</span>` : ''}
            </div>
            <div class="toolbar-actions">
              ${peakCellarCount > 0 ? `<button class="btn-cellar-sell btn-sm" data-action="sell-peak-cellar">老熟至顶全卖（${peakCellarCount}）</button>` : ''}
              ${newCellarCount > 0 ? `<button class="btn-cellar-ghost btn-sm" data-action="sell-new-cellar">新酒全卖（${newCellarCount}）</button>` : ''}
            </div>
          </div>
          ${state.cellar.length > 0 ? `
            <div class="cellar-controls-bar">
              <div class="cellar-stage-pills">
                <span class="small cellar-muted">阶段：</span>
                ${cellarStageFilters.map(f => {
                  const cnt = stageCounts[f.id] || 0;
                  return `<button class="cellar-sort-btn ${cellarFilterStage === f.id ? 'active' : ''} ${cnt === 0 && f.id !== 'all' ? 'is-zero' : ''}" data-action="set-filter-cat" data-scope="cellar" data-val="${f.id}">${f.label}（${cnt}）</button>`;
                }).join('')}
              </div>
              ${state.cellar.length > 1 ? `
                <div class="cellar-sort-row">
                  <span class="small cellar-muted">排序：</span>
                  ${cellarSorts.map(s => `<button class="cellar-sort-btn ${cellarSortBy === s.id ? 'active' : ''}" data-action="set-sort" data-scope="cellar" data-val="${s.id}">${s.label}</button>`).join('')}
                </div>
              ` : ''}
            </div>
          ` : ''}
          <div class="grid-cards wine-grid">${cellarCards}</div>
        </section>
      `;
    }

    return `
      <div class="winery-room-tabs">
        <button class="winery-room-tab ${winerySubTab === 'workshop' ? 'active tab-workshop' : ''}" data-action="set-winerytab" data-sub="workshop">
          <span class="wrt-title">${ico('tab_winery', 16)} 阳面酿造车间</span>
          <span class="wrt-meta">在酿 ${activeVatCount}/${state.brewingVats.length}${readyVatCount > 0 ? ` · <em class="wrt-alert">可出坛 ${readyVatCount}</em>` : ''}</span>
        </button>
        <button class="winery-room-tab ${winerySubTab === 'recipes' ? 'active tab-recipes' : ''}" data-action="set-winerytab" data-sub="recipes">
          <span class="wrt-title">${ico('maiqu', 16)} 古法酒谱投料</span>
          <span class="wrt-meta">空酿位 ${emptyVatCount} · 料齐 ${brewableCount} 道</span>
        </button>
        <button class="winery-room-tab ${winerySubTab === 'cellar' ? 'active tab-cellar' : ''}" data-action="set-winerytab" data-sub="cellar">
          <span class="wrt-title">${ico('ui_cellar', 16)} 阴凉地下酒窖</span>
          <span class="wrt-meta">存酒 ${state.cellar.length}/${cellarCap}${peakCellarCount > 0 ? ` · <em class="wrt-alert">老熟 ${peakCellarCount}</em>` : ''}</span>
        </button>
      </div>
      <div class="winery-season-strip small">
        <strong>${season.fullName} · ${state.airTemp}℃</strong>
        <span class="muted">${season.brewNote}</span>
      </div>
      ${roomHtml}
    `;
  }

  function renderShopBody(state) {
    const D = CY.DATA;
    const season = D.SEASONS[state.seasonIdx];
    const channelMult = CY.MARKET.getSellChannelMultiplier(state.upgrades);
    const channelPct = Math.round((channelMult - 1) * 100);

    let bodyHtml = '';
    if (shopSubTab === 'ticker') {
      const allItems = CY.MARKET.getTradableItems();
      const wineIdsOwned = new Set((state.cellar || []).map(w => w.recipeId));
      const hasStock = (item) => item.itemType === 'wine'
        ? wineIdsOwned.has(item.id)
        : !!(state.warehouse[item.id] && state.warehouse[item.id].qty > 0);

      const items = allItems
        .filter(item => {
          const cat = item.category || (item.itemType === 'wine' ? 'wine' : 'veg');
          return tickerFilterCat === 'all' || cat === tickerFilterCat;
        })
        .sort((a, b) => {
          const aRaw = state.market.prices[a.id] || a.basePrice;
          const bRaw = state.market.prices[b.id] || b.basePrice;
          const aPct = (aRaw / a.basePrice) - 1;
          const bPct = (bRaw / b.basePrice) - 1;
          if (tickerSortBy === 'owned_first') {
            const ao = hasStock(a) ? 1 : 0;
            const bo = hasStock(b) ? 1 : 0;
            if (bo !== ao) return bo - ao;
            return bPct - aPct;
          }
          if (tickerSortBy === 'price_desc') {
            return CY.MARKET.getItemEffectivePrice(state, b.id) - CY.MARKET.getItemEffectivePrice(state, a.id);
          }
          return bPct - aPct;
        });

      const rows = items.map(item => {
        const rawP = state.market.prices[item.id] || item.basePrice;
        const effP = CY.MARKET.getItemEffectivePrice(state, item.id);
        const diffPct = Math.round(((rawP / item.basePrice) - 1) * 100);
        const hist = state.market.history[item.id] || [rawP];
        const tags = (state.market.breakdowns[item.id] || []).map(t =>
          `<span class="factor-tag factor-${t.dir}">${t.text}</span>`
        ).join('');
        const catMeta = D.CATEGORY_META[item.category || 'wine'];
        const ownedMark = hasStock(item) ? '<span class="badge ok">有货</span>' : '';

        return `
          <div class="ticker-row">
            <div class="ticker-item">
              <span class="item-icon-box">${ico(item.iconId, 24)}</span>
              <div>
                <div class="ticker-name">${item.shortName || item.name} <span class="cat-mini">${catMeta.name}</span> ${ownedMark}</div>
                <div class="factor-list">${tags || '<span class="muted small">价钱平稳</span>'}</div>
              </div>
            </div>
            <div class="ticker-chart">${CY.MARKET.renderSparklineSVG(hist, item.basePrice, 92, 26)}</div>
            <div class="ticker-price">
              <div class="price-main">${fmtMoney(effP)}<span class="unit">/${item.unit}</span></div>
              <div class="price-diff ${diffPct > 0 ? 'up' : (diffPct < 0 ? 'down' : '')}">
                ${diffPct > 0 ? '+' : ''}${diffPct}%（常价 ¥${item.basePrice}）
              </div>
            </div>
          </div>
        `;
      }).join('');

      const tickerCats = [
        { id: 'all', label: '全部' },
        { id: 'veg', label: '蔬菜' },
        { id: 'fruit', label: '鲜果' },
        { id: 'grain', label: '主粮' },
        { id: 'fish', label: '水产' },
        { id: 'wine', label: '自酿酒' }
      ];
      const tickerSorts = [
        { id: 'pct_desc', label: '涨幅高→低' },
        { id: 'owned_first', label: '有货优先' },
        { id: 'price_desc', label: '现价高→低' }
      ];

      bodyHtml = `
        <div class="filter-bar">
          <div class="filter-chips">
            ${tickerCats.map(c => `<button class="btn-chip btn-chip-sm ${tickerFilterCat === c.id ? 'active' : ''}" data-action="set-filter-cat" data-scope="ticker" data-val="${c.id}">${c.label}</button>`).join('')}
          </div>
          <div class="sort-group">
            <span class="small muted">排序：</span>
            ${tickerSorts.map(s => `<button class="btn-chip btn-chip-sm ${tickerSortBy === s.id ? 'active' : ''}" data-action="set-sort" data-scope="ticker" data-val="${s.id}">${s.label}</button>`).join('')}
          </div>
        </div>
        <div class="market-note-box">
          <span>叶菜跟天气走，鲜果看季节与节前，粮食有托底收购价，酒和水产在中秋与年关涨得最明显。</span>
          ${channelPct > 0 ? `<span class="badge ok">直营渠道 +${channelPct}%</span>` : ''}
        </div>
        <div class="ticker-list">${rows}</div>
      `;
    } else if (shopSubTab === 'seeds') {
      const hasGreenhouse = !!state.upgrades.greenhouse;
      const filteredCrops = D.CROPS
        .filter(c => !seedFilterSeason || c.seasons.includes(season.id))
        .slice()
        .sort((a, b) => {
          const aIn = a.seasons.includes(season.id) ? 1 : 0;
          const bIn = b.seasons.includes(season.id) ? 1 : 0;
          if (bIn !== aIn) return bIn - aIn; // 当季始终靠前
          if (seedSortBy === 'fast') return a.growthDays - b.growthDays;
          if (seedSortBy === 'price_desc') return CY.MARKET.getItemEffectivePrice(state, b.id) - CY.MARKET.getItemEffectivePrice(state, a.id);
          if (seedSortBy === 'cost_asc') return a.seedPrice - b.seedPrice;
          // Default: 菜地种子先于果林苗，再按售价高到低
          const aField = a.plantType !== 'perennial' ? 1 : 0;
          const bField = b.plantType !== 'perennial' ? 1 : 0;
          if (bField !== aField) return bField - aField;
          return a.seedPrice - b.seedPrice;
        });

      const cards = filteredCrops.map(c => {
        const inSeason = c.seasons.includes(season.id);
        const owned = state.seeds[c.id] || 0;
        const seasonNames = c.seasons.map(sid => D.SEASONS.find(s => s.id === sid).short).join('、');
        const curPrice = CY.MARKET.getItemEffectivePrice(state, c.id);
        return `
          <div class="card shop-card ${inSeason ? 'in-season' : ''}">
            <div class="plot-head">
              <span class="item-inline">${ico(c.iconId, 20)} <strong>${c.name}</strong>${c.plantType === 'perennial' ? '<span class="grade-chip">果林苗</span>' : ''}</span>
              <span class="badge ${inSeason ? 'ok' : (hasGreenhouse ? 'gold' : 'neutral')}">
                ${inSeason ? '当季' : (hasGreenhouse ? '温室可种' : `${seasonNames}季`)}
              </span>
            </div>
            <p class="small desc-text">${c.desc}</p>
            <div class="muted small">熟期 ${c.growthDays}天 · ${c.shelfDays >= 500 ? '干粮常年耐存' : `常温保鲜 ${c.shelfDays}天`} · 现收 ${fmtMoney(curPrice)}/${c.unit} · 存 ${owned} 包</div>
            <div class="card-actions">
              <button class="btn-secondary btn-sm" data-action="buy-seed" data-id="${c.id}" data-qty="1">买 1 包（${fmtMoney(c.seedPrice)}）</button>
              <button class="btn-primary btn-sm" data-action="buy-seed" data-id="${c.id}" data-qty="5">买 5 包（${fmtMoney(c.seedPrice * 5)}）</button>
            </div>
          </div>
        `;
      }).join('');

      const seedSorts = [
        { id: 'default', label: '默认（菜地优先）' },
        { id: 'fast', label: '熟期短→长' },
        { id: 'price_desc', label: '现收高→低' },
        { id: 'cost_asc', label: '苗价低→高' }
      ];

      bodyHtml = `
        <div class="filter-bar">
          <label class="filter-check">
            <input type="checkbox" data-filter-toggle="seed-season" ${seedFilterSeason ? 'checked' : ''} />
            <span>仅看当季（${filteredCrops.length}/${D.CROPS.length}）</span>
          </label>
          <div class="sort-group">
            <span class="small muted">排序：</span>
            ${seedSorts.map(s => `<button class="btn-chip btn-chip-sm ${seedSortBy === s.id ? 'active' : ''}" data-action="set-sort" data-scope="seeds" data-val="${s.id}">${s.label}</button>`).join('')}
          </div>
        </div>
        <div class="grid-cards shop-grid">${cards}</div>
      `;
    } else if (shopSubTab === 'supplies') {
      const cards = D.SUPPLIES.map(sup => {
        const owned = state.supplies[sup.id] || 0;
        return `
          <div class="card shop-card">
            <div class="plot-head">
              <span class="item-inline">${ico(sup.iconId, 20)} <strong>${sup.name}</strong></span>
              <span class="badge neutral">存 ${owned} ${sup.unit}</span>
            </div>
            <p class="small desc-text">${sup.desc}</p>
            <div class="card-actions">
              <button class="btn-secondary btn-sm" data-action="buy-supply" data-id="${sup.id}" data-qty="1">买 1 ${sup.unit}（${fmtMoney(sup.price)}）</button>
              <button class="btn-primary btn-sm" data-action="buy-supply" data-id="${sup.id}" data-qty="5">买 5 ${sup.unit}（${fmtMoney(sup.price * 5)}）</button>
            </div>
          </div>
        `;
      }).join('');
      bodyHtml = `<div class="grid-cards shop-grid">${cards}</div>`;
    } else if (shopSubTab === 'upgrades') {
      const facilityRank = (u) => {
        if (state.upgrades[u.id]) return 3; // 已落成自动沉底
        const reqMet = !u.requires || !!state.upgrades[u.requires];
        if (reqMet && state.cash >= u.cost) return 0; // 钱够且可立即修建排最前
        if (reqMet) return 1;
        return 2;
      };
      const allFacilities = D.UPGRADES.filter(u => u.category !== 'decor');
      const facilityList = allFacilities
        .filter(u => upgradeFilterCat === 'all' || u.category === upgradeFilterCat)
        .sort((a, b) => {
          const ra = facilityRank(a);
          const rb = facilityRank(b);
          if (ra !== rb) return ra - rb;
          return a.cost - b.cost;
        });

      const cards = facilityList.map(u => {
        const owned = !!state.upgrades[u.id];
        const reqMet = !u.requires || !!state.upgrades[u.requires];
        const reqName = u.requires ? D.UPGRADES.find(x => x.id === u.requires).name : '';
        return `
          <div class="card shop-card ${owned ? 'owned-card' : ''}">
            <div class="plot-head">
              <span class="item-inline">${ico(u.iconId, 19)} <strong>${u.name}</strong></span>
              <span class="badge ${owned ? 'ok' : 'neutral'}">
                ${owned ? '已落成' : '营建'}
              </span>
            </div>
            <p class="small desc-text">${u.desc}</p>
            <div class="card-actions">
              ${owned
                ? `<span class="ok-text">已在园中启用</span>`
                : (!reqMet
                    ? `<span class="muted small">需先完成：${reqName}</span>`
                    : `<button class="btn-primary btn-sm" data-action="buy-upgrade" data-id="${u.id}" ${state.cash < u.cost ? 'disabled' : ''}>出资修建（${fmtMoney(u.cost)}）</button>`)
              }
            </div>
          </div>
        `;
      }).join('');

      const upCats = [
        { id: 'all', label: '全部' },
        { id: 'farm', label: '田园果林' },
        { id: 'pond', label: '鱼塘' },
        { id: 'winery', label: '酒坊' },
        { id: 'market', label: '仓房渠道' }
      ];

      bodyHtml = `
        <div class="filter-bar">
          <div class="filter-chips">
            ${upCats.map(c => `<button class="btn-chip btn-chip-sm ${upgradeFilterCat === c.id ? 'active' : ''}" data-action="set-filter-cat" data-scope="upgrades" data-val="${c.id}">${c.label}</button>`).join('')}
          </div>
          <span class="filter-count small muted">可建优先 · 已落成自动沉底</span>
        </div>
        <div class="grid-cards shop-grid">${cards}</div>
      `;
    } else if (shopSubTab === 'decor') {
      const cs = engine.getCourtyardStatus(state);
      const pct = Math.round((cs.count / Math.max(1, cs.total)) * 100);
      const decorList = D.UPGRADES
        .filter(u => u.category === 'decor')
        .sort((a, b) => {
          const ao = state.upgrades[a.id] ? 1 : 0;
          const bo = state.upgrades[b.id] ? 1 : 0;
          if (ao !== bo) return ao - bo; // 未添置排前，已入画自动沉底
          return a.cost - b.cost;
        });
      const nextHint = cs.nextTier
        ? `再添置 ${cs.nextTier.min - cs.count} 处景致，院貌升为「${cs.nextTier.name}」`
        : '十二处景致齐备，澄园已成世外桃源';
      const cards = decorList.map(u => {
        const owned = !!state.upgrades[u.id];
        return `
          <div class="card shop-card ${owned ? 'owned-card' : ''}">
            <div class="plot-head">
              <span class="item-inline">${ico(u.iconId, 20)} <strong>${u.name}</strong></span>
              <span class="badge ${owned ? 'ok' : 'gold'}">${owned ? '已入画' : '院景'}</span>
            </div>
            <p class="small desc-text">${u.desc}</p>
            <div class="card-actions">
              ${owned
                ? `<span class="ok-text">已摆在院中实景里</span>`
                : `<button class="btn-primary btn-sm" data-action="buy-upgrade" data-id="${u.id}" ${state.cash < u.cost ? 'disabled' : ''}>出资添置（${fmtMoney(u.cost)}）</button>`
              }
            </div>
          </div>
        `;
      }).join('');
      bodyHtml = `
        <div class="courtyard-tier-banner">
          <div class="ctb-top">
            <div>
              <strong>当前院貌：${cs.tier.name}</strong>
              <span class="badge gold">已添置 ${cs.count} / ${cs.total} 处</span>
            </div>
            <span class="small muted">${nextHint}</span>
          </div>
          <p class="small muted ctb-desc">${cs.tier.desc} 每一处装修都会直接呈现在澄园实景中（未添置按价钱排前，已入画自动沉底）。</p>
          <div class="progress-track"><div class="progress-bar gold" style="width:${pct}%"></div></div>
        </div>
        <div class="grid-cards shop-grid">${cards}</div>
      `;
    }

    return `
      <div class="subtab-bar">
        <button class="btn-chip ${shopSubTab === 'ticker' ? 'active' : ''}" data-action="set-shoptab" data-sub="ticker">${ico('ui_chart', 15)} 今日市价</button>
        <button class="btn-chip ${shopSubTab === 'seeds' ? 'active' : ''}" data-action="set-shoptab" data-sub="seeds">${ico('tab_farm', 15)} 种子铺</button>
        <button class="btn-chip ${shopSubTab === 'supplies' ? 'active' : ''}" data-action="set-shoptab" data-sub="supplies">${ico('maiqu', 15)} 酒曲与鱼料</button>
        <button class="btn-chip ${shopSubTab === 'upgrades' ? 'active' : ''}" data-action="set-shoptab" data-sub="upgrades">${ico('ui_house', 15)} 设施营建</button>
        <button class="btn-chip ${shopSubTab === 'decor' ? 'active' : ''}" data-action="set-shoptab" data-sub="decor">${ico('decor_flower', 15)} 小院装修</button>
      </div>
      ${bodyHtml}
    `;
  }

  function renderWarehouseBody(state) {
    const D = CY.DATA;
    const rawKeys = Object.keys(state.warehouse).filter(id => state.warehouse[id] && state.warehouse[id].qty > 0);
    const hasCold = !!state.upgrades.cold_storage;

    const enriched = rawKeys.map(id => {
      const entry = state.warehouse[id];
      const item = D.ITEMS_BY_ID[id];
      const cfg = engine.getItemShelfConfig(state, id);
      const hasStale = (entry.staleQty || 0) > 0;
      const unitPrice = CY.MARKET.getItemEffectivePrice(state, id, {
        fresh: entry.freshQty > 0 && !hasStale,
        qualityMult: hasStale ? 0.7 : 1.0
      });
      const rawP = state.market.prices[id] || item.basePrice;
      const diffPct = Math.round(((rawP / item.basePrice) - 1) * 100);
      const urgencyScore = cfg.isDurable ? 9999 : (hasStale ? -1 : entry.minDaysLeft);
      return { id, entry, item, cfg, hasStale, unitPrice, diffPct, totalVal: unitPrice * entry.qty, urgencyScore };
    });

    enriched.sort((a, b) => {
      if (warehouseSortBy === 'total_desc') return b.totalVal - a.totalVal;
      if (warehouseSortBy === 'pct_desc') return b.diffPct - a.diffPct;
      if (warehouseSortBy === 'qty_desc') return b.entry.qty - a.entry.qty;
      // Default: 'urgent' -> 过保鲜/临期优先 -> 总价高优先
      if (a.urgencyScore !== b.urgencyScore) return a.urgencyScore - b.urgencyScore;
      return b.totalVal - a.totalVal;
    });

    const rows = enriched.length > 0
      ? enriched.map(({ id, entry, item, cfg, hasStale, unitPrice, diffPct }) => {
          const rawP = state.market.prices[id] || item.basePrice;
          const hist = state.market.history[id] || [rawP];
          const tags = (state.market.breakdowns[id] || []).slice(0, 2).map(t =>
            `<span class="factor-tag factor-${t.dir}">${t.text}</span>`
          ).join('');

          let shelfBadge = '';
          if (cfg.isDurable) {
            shelfBadge = `<span class="badge neutral">耐储 · 常年不坏</span>`;
          } else if (hasStale) {
            shelfBadge = `<span class="badge warn">已过保鲜期 ${entry.staleQty}${item.unit}（微蔫 -30%，再放将腐损）</span>`;
          } else if (entry.minDaysLeft <= 2) {
            shelfBadge = `<span class="badge warn">临期 · 保鲜剩 ${entry.minDaysLeft}/${cfg.effShelf} 天</span>`;
          } else {
            shelfBadge = `<span class="badge ok">${hasCold ? '冷库保鲜' : '常温保鲜'} · 剩 ${entry.minDaysLeft}/${cfg.effShelf} 天</span>`;
          }

          return `
            <div class="card warehouse-card">
              <div class="wh-main">
                <div class="wh-left">
                  <span class="item-icon-box">${ico(item.iconId, 24)}</span>
                  <div>
                    <div><strong>${item.shortName || item.name}</strong> · 存 <strong>${entry.qty}</strong> ${item.unit}</div>
                    <div class="small muted wh-tags">
                      ${shelfBadge}
                      ${entry.freshQty > 0 ? `<span class="badge ok">鲜货 +${Math.round(item.freshBonus * 100)}%（${entry.freshQty}）</span>` : ''}
                      ${entry.premiumQty > 0 ? `<span class="badge gold">上等品 +20%（${entry.premiumQty}）</span>` : ''}
                      ${tags}
                    </div>
                  </div>
                </div>
                <div class="wh-mid">
                  ${CY.MARKET.renderSparklineSVG(hist, item.basePrice, 80, 24)}
                  <div class="price-diff ${diffPct > 0 ? 'up' : (diffPct < 0 ? 'down' : '')}">
                    ${fmtMoney(unitPrice)}/${item.unit}（${diffPct >= 0 ? '+' : ''}${diffPct}%）
                  </div>
                </div>
                <div class="wh-actions">
                  <button class="btn-ghost btn-sm" data-action="sell-item" data-id="${id}" data-qty="1">卖 1</button>
                  ${entry.qty >= 2 ? `<button class="btn-secondary btn-sm" data-action="sell-item" data-id="${id}" data-qty="${Math.ceil(entry.qty / 2)}">卖一半</button>` : ''}
                  <button class="btn-primary btn-sm" data-action="sell-item" data-id="${id}" data-qty="${entry.qty}">全卖</button>
                </div>
              </div>
            </div>
          `;
        }).join('')
      : `<div class="empty-box">仓房里还是空的，地里收了菜、塘里起了鱼都会堆在这里。</div>`;

    const whSorts = [
      { id: 'urgent', label: '临期优先' },
      { id: 'total_desc', label: '总价高→低' },
      { id: 'pct_desc', label: '涨幅高→低' },
      { id: 'qty_desc', label: '数量多→少' }
    ];

    return `
      <div class="toolbar-row">
        <p class="muted">${hasCold ? '冷库已启用：果蔬与水产保鲜期延长至 3 倍，并长期维持鲜货溢价。' : '常温库房：主粮晒干常年耐存；果蔬与水产有各自保鲜天数，超期会微蔫折价直至腐损（建冷库可延长 3 倍保鲜期）。'}</p>
      </div>
      ${enriched.length > 1 ? `
        <div class="filter-bar">
          <div class="sort-group">
            <span class="small muted">排序：</span>
            ${whSorts.map(s => `<button class="btn-chip btn-chip-sm ${warehouseSortBy === s.id ? 'active' : ''}" data-action="set-sort" data-scope="warehouse" data-val="${s.id}">${s.label}</button>`).join('')}
          </div>
          <span class="filter-count small muted">共 ${enriched.length} 种存货</span>
        </div>
      ` : ''}
      <div class="warehouse-list">${rows}</div>
    `;
  }

  function renderCodexBody(state) {
    const D = CY.DATA;
    const nw = engine.getNetWorth();

    const cropBadges = D.CROPS.map(c => {
      const cnt = state.codex.crops[c.id] || 0;
      return `<div class="codex-item ${cnt > 0 ? 'done' : ''}">${ico(c.iconId, 26)}<strong>${c.shortName}</strong><small>${cnt > 0 ? `收过 ${cnt}` : '未种'}</small></div>`;
    }).join('');

    const fishBadges = D.FISH_SPECIES.map(f => {
      const cnt = state.codex.fish[f.id] || 0;
      return `<div class="codex-item ${cnt > 0 ? 'done' : ''}">${ico(f.iconId, 26)}<strong>${f.shortName}</strong><small>${cnt > 0 ? `起过 ${cnt}` : '未养'}</small></div>`;
    }).join('');

    const wineBadges = D.WINE_RECIPES.map(w => {
      const rec = state.codex.wines[w.id];
      return `<div class="codex-item ${rec ? 'done' : ''}">${ico(w.iconId, 26)}<strong>${w.name}</strong><small>${rec ? `最久 ${rec.maxAgedDays} 天` : '未酿'}</small></div>`;
    }).join('');

    const milestoneRows = D.MILESTONES.map(m => {
      const reached = !!state.milestonesClaimed[m.id] || nw >= m.target;
      return `
        <div class="milestone-row ${reached ? 'reached' : ''}">
          <div class="item-inline">
            <span class="ms-dot ${reached ? 'done' : ''}"></span>
            <strong>${m.title}</strong>
            <span class="muted small">（${fmtMoney(m.target)}）</span>
          </div>
          <div class="small muted">${m.rewardText}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="codex-stats-bar">
        <div>累计进账：<strong>${fmtMoney(state.stats.totalEarned)}</strong></div>
        <div>收过作物：<strong>${state.stats.totalHarvested}</strong></div>
        <div>起过水产：<strong>${state.stats.totalFishCaught}</strong></div>
        <div>酿成好酒：<strong>${state.stats.totalWineBrewed} 坛</strong></div>
      </div>

      <h4 class="sub-heading">身家阶段</h4>
      <div class="milestone-list">${milestoneRows}</div>

      <h4 class="sub-heading">四季作物（${Object.keys(state.codex.crops).length}/${D.CROPS.length}）</h4>
      <div class="codex-grid">${cropBadges}</div>

      <h4 class="sub-heading">澄潭水产（${Object.keys(state.codex.fish).length}/${D.FISH_SPECIES.length}）</h4>
      <div class="codex-grid">${fishBadges}</div>

      <h4 class="sub-heading">自酿酒谱（${Object.keys(state.codex.wines).length}/${D.WINE_RECIPES.length}）</h4>
      <div class="codex-grid">${wineBadges}</div>
    `;
  }

  function formatRecordDate(state, rec) {
    const cal = CY.DATA.getCalendarInfo(rec.year || state.year, rec.seasonIdx || 0, rec.dayInSeason || 1);
    const isLunar = (state.calendarMode || 'lunar') === 'lunar';
    const base = isLunar ? cal.lunarDate : cal.solarDate;
    return rec.day === state.totalDays ? `${base}（今日）` : base;
  }

  function renderJournalBody(state) {
    const cutoff = (state.totalDays || 1) - 9;
    const trades = (state.tradeHistory || []).filter(t => t && t.day >= cutoff);
    const papers = (state.paperHistory || []).filter(p => p && p.issue >= cutoff);
    const events = (state.eventHistory || []).filter(e => e && e.day >= cutoff);

    let contentHtml = '';
    if (journalSubTab === 'trades') {
      let sumIn = 0;
      let sumOut = 0;
      trades.forEach(t => {
        if (t.dir === 'in') sumIn += t.amount;
        else sumOut += t.amount;
      });
      const net = sumIn - sumOut;

      const listHtml = trades.length > 0
        ? `<div class="journal-trade-list">
            ${trades.map(t => `
              <div class="journal-trade-row">
                <div class="jt-left">
                  <span class="jt-date">${formatRecordDate(state, t)}</span>
                  <span class="badge neutral">${t.kind}</span>
                  <span class="item-inline">${ico(t.iconId, 18)} <strong>${t.label}</strong></span>
                </div>
                <div class="jt-amt ${t.dir === 'in' ? 'up' : 'muted'}">
                  ${t.dir === 'in' ? '+' : '-'}${fmtMoney(t.amount)}
                </div>
              </div>
            `).join('')}
          </div>`
        : `<div class="empty-box">近 10 天还没有买卖进出记录。</div>`;

      contentHtml = `
        <div class="codex-stats-bar journal-summary">
          <div>近10日收入：<strong class="up">+${fmtMoney(sumIn)}</strong></div>
          <div>近10日支出：<strong>-${fmtMoney(sumOut)}</strong></div>
          <div>净结余：<strong class="${net >= 0 ? 'up' : 'down'}">${net >= 0 ? '+' : '-'}${fmtMoney(Math.abs(net))}</strong></div>
          <div>笔数：<strong>${trades.length} 笔</strong></div>
        </div>
        ${listHtml}
      `;
    } else if (journalSubTab === 'papers') {
      if (papers.length === 0) {
        contentHtml = `<div class="empty-box">暂无早报存档。</div>`;
      } else {
        const curPaper = papers.find(p => p.issue === selectedPaperIssue) || papers[0];
        const isLunar = (state.calendarMode || 'lunar') === 'lunar';
        const pCal = curPaper.cal || CY.DATA.getCalendarInfo(curPaper.year, 0, curPaper.dayInSeason);
        const dateHeader = isLunar
          ? `${pCal.lunarFull}（${pCal.solarFull}）· ${curPaper.solarTerm}`
          : `${pCal.solarFull}（${pCal.lunarFull}）· ${curPaper.solarTerm}`;

        const issuePills = papers.map(p => {
          const c = p.cal || CY.DATA.getCalendarInfo(p.year, 0, p.dayInSeason);
          const shortD = isLunar ? c.lunarDate : c.solarDate;
          const active = p.issue === curPaper.issue;
          return `
            <button class="btn-chip ${active ? 'active' : ''}" data-action="select-paper-issue" data-issue="${p.issue}">
              第${p.issue}期 · ${shortD}${p.issue === state.totalDays ? '（今）' : ''}
            </button>
          `;
        }).join('');

        contentHtml = `
          <div class="paper-issue-strip">${issuePills}</div>
          <div class="archive-paper-card">
            <div class="archive-paper-head">
              <strong>《澄园早报》第 ${curPaper.issue} 期</strong>
              <span class="small muted">${dateHeader}</span>
            </div>
            <div class="paper-lead">
              <h3>${curPaper.headline}</h3>
              <p>${curPaper.leadStory}</p>
            </div>
            <div class="paper-cols">
              <div class="paper-box">
                <h4>当日水候</h4>
                <p class="item-inline">${ico(curPaper.weather.iconId, 16)} ${curPaper.weather.name} · 气温 ${curPaper.airTemp}℃ · 塘水 ${curPaper.waterTemp}℃</p>
                <p class="small muted">次日预告：${curPaper.nextWeather.name}</p>
              </div>
              <div class="paper-box">
                <h4>酒坊备忘</h4>
                <p class="small">${curPaper.brewAlmanac.note}</p>
              </div>
            </div>
            <div class="paper-box">
              <h4>当日风向记录</h4>
              <ul class="paper-list">${curPaper.forecasts.map(f => `<li>${f}</li>`).join('')}</ul>
            </div>
            <div class="paper-cols">
              <div class="paper-box">
                <h4>当日高价</h4>
                ${curPaper.topGainers.map(g => `<div class="paper-rank-row"><span class="item-inline">${ico(g.item.iconId, 15)} ${g.item.shortName || g.item.name}</span><strong class="up">${fmtMoney(g.price)}（${g.pct >= 0 ? '+' : ''}${g.pct}%）</strong></div>`).join('')}
              </div>
              <div class="paper-box">
                <h4>当日平价</h4>
                ${curPaper.topDippers.map(g => `<div class="paper-rank-row"><span class="item-inline">${ico(g.item.iconId, 15)} ${g.item.shortName || g.item.name}</span><strong class="down">${fmtMoney(g.price)}（${g.pct >= 0 ? '+' : ''}${g.pct}%）</strong></div>`).join('')}
              </div>
            </div>
          </div>
        `;
      }
    } else if (journalSubTab === 'events') {
      contentHtml = events.length > 0
        ? `<div class="journal-event-list">
            ${events.map(ev => `
              <div class="card journal-event-card">
                <div class="plot-head">
                  <span class="item-inline">${ico(ev.iconId || 'ui_seal', 19)} <strong>${ev.title}</strong></span>
                  <span class="badge neutral">${formatRecordDate(state, ev)}</span>
                </div>
                <p class="small desc-text">${ev.desc}</p>
                <div class="je-outcome">
                  <div><span class="muted">当时选择：</span>${ev.choiceLabel}</div>
                  <div><span class="muted">结果：</span><strong>${ev.outcomeText}</strong></div>
                </div>
              </div>
            `).join('')}
          </div>`
        : `<div class="empty-box">近 10 天院里平平安安，还没有遇到特别的事。</div>`;
    }

    return `
      <div class="subtab-bar">
        <button class="btn-chip ${journalSubTab === 'trades' ? 'active' : ''}" data-action="set-journaltab" data-sub="trades">${ico('ui_coin', 15)} 买卖账目（${trades.length}）</button>
        <button class="btn-chip ${journalSubTab === 'papers' ? 'active' : ''}" data-action="set-journaltab" data-sub="papers">${ico('ui_paper', 15)} 历史早报（${papers.length}）</button>
        <button class="btn-chip ${journalSubTab === 'events' ? 'active' : ''}" data-action="set-journaltab" data-sub="events">${ico('ui_seal', 15)} 往日奇遇（${events.length}）</button>
        <span class="small muted journal-hint">仅保留最近 10 天记录</span>
      </div>
      ${contentHtml}
    `;
  }

  // --- MODALS & FLOATING DRAWERS ---
  function renderActiveModal(state) {
    // 1. Welcome / Avatar Wardrobe (with real hand-painted Male & Female portraits!)
    if (!state.hasCustomizedAvatar || activePanel === 'avatar') {
      const av = state.avatar;
      const genderPortraits = CY.AVATAR.PORTRAITS.filter(p => p.gender === (av.gender || 'female'));
      const curPortrait = CY.AVATAR.resolvePortrait(av);
      const unlocked = state.unlockedCosmetics || {};

      return `
        <div class="modal-backdrop" ${state.hasCustomizedAvatar ? 'data-action="backdrop-close"' : ''}>
          <div class="modal-card modal-avatar">
            <div class="modal-header">
              <h3>${!state.hasCustomizedAvatar ? '初到澄园 · 挑选你的模样' : '澄园衣橱'}</h3>
              ${state.hasCustomizedAvatar ? '<button class="btn-icon" data-action="close-modal">×</button>' : ''}
            </div>

            <div class="avatar-editor-layout">
              <div class="avatar-preview-col">
                ${CY.AVATAR.renderAvatarPortrait(av, 176, 'preview-large')}
                <label class="name-input-label">
                  称呼
                  <input type="text" id="avatar-name-input" maxlength="10" value="${av.name}" placeholder="澄园主"/>
                </label>
                <div class="muted small">${curPortrait.name} · ${curPortrait.desc}</div>
              </div>

              <div class="avatar-controls-col">
                <div class="av-group">
                  <div class="av-label">性别</div>
                  <div class="av-pills">
                    ${CY.AVATAR.AVATAR_OPTIONS.gender.map(g => `
                      <button class="btn-chip ${(av.gender || 'female') === g.id ? 'active' : ''}" data-action="avatar-gender" data-val="${g.id}">${g.name}</button>
                    `).join('')}
                  </div>
                </div>

                <div class="av-group">
                  <div class="av-label">立绘装扮</div>
                  <div class="portrait-picker-grid">
                    ${genderPortraits.map(p => `
                      <button class="portrait-choice ${curPortrait.id === p.id ? 'active' : ''}" data-action="avatar-portrait" data-val="${p.id}">
                        <img src="${p.src}" alt="${p.name}" draggable="false" />
                        <span>${p.name}</span>
                      </button>
                    `).join('')}
                  </div>
                </div>

                <div class="av-group">
                  <div class="av-label">头像框（随身家阶段解锁）</div>
                  <div class="av-pills">
                    ${CY.AVATAR.FRAMES.map(f => {
                      const ok = CY.AVATAR.isFrameUnlocked(f.id, unlocked);
                      const sel = (av.frameId || 'paper') === f.id;
                      return `
                        <button class="btn-chip ${sel ? 'active' : ''}" data-action="avatar-frame" data-val="${f.id}" ${!ok ? 'disabled' : ''} title="${ok ? f.name : f.unlockHint}">
                          <span class="swatch" style="background:${f.border}"></span>${f.name}${!ok ? ` ${ico('ui_lock', 12)}` : ''}
                        </button>
                      `;
                    }).join('')}
                  </div>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button class="btn-primary" data-action="confirm-avatar">${!state.hasCustomizedAvatar ? '进澄园' : '换好了'}</button>
            </div>
          </div>
        </div>
      `;
    }

    // 2. Distillation choice modal
    if (state.pendingDistillVatIdx !== null) {
      return `
        <div class="modal-backdrop">
          <div class="modal-card modal-event">
            <div class="modal-header">
              <h3 class="item-inline">${ico('baijiu', 22)} 甑桶蒸馏 · 看花摘酒</h3>
              <button class="btn-icon" data-action="cancel-distill">×</button>
            </div>
            <p class="event-desc">酒汽顺着天锅滴下来了。老法子蒸白酒讲究掐头去尾：两头杂味重，单截中段「酒心」最干净绵甜。这锅打算怎么接？</p>
            <div class="event-choices">
              <button class="choice-btn" data-action="confirm-distill" data-cut="heart">
                <strong>掐头去尾，只接中段酒心（得 1 坛）</strong>
                <span class="small muted">酒质升一等，单坛估价高 35%，放进地窖长年陈酿最划算。</span>
              </button>
              <button class="choice-btn" data-action="confirm-distill" data-cut="standard">
                <strong>常规摘酒，照常出酒（得 2 坛）</strong>
                <span class="small muted">多出 1 坛，留着泡青梅酒、桂花酿当基酒，或者现卖都合适。</span>
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // 3. Random event modal
    if (state.pendingEvent) {
      const ev = state.pendingEvent;
      return `
        <div class="modal-backdrop">
          <div class="modal-card modal-event">
            <div class="modal-header">
              <h3 class="item-inline">${ico(ev.iconId || 'ui_seal', 22)} ${ev.title}</h3>
            </div>
            <p class="event-desc">${ev.desc}</p>
            <div class="event-choices">
              ${ev.choices.map((c, idx) => `
                <button class="choice-btn" data-action="event-choice" data-index="${idx}">
                  <strong>${c.label}</strong>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      `;
    }

    // 4. Morning Newspaper modal
    if (activePanel === 'paper' && state.dailyPaper) {
      const p = state.dailyPaper;
      const cal = p.cal || CY.DATA.getCalendarInfo(state.year, state.seasonIdx, state.dayInSeason);
      const isLunar = (state.calendarMode || 'lunar') === 'lunar';
      const paperDateStr = isLunar
        ? `${cal.lunarFull}（${cal.solarFull}）· ${p.solarTerm}`
        : `${cal.solarFull}（${cal.lunarFull}）· ${p.solarTerm}`;
      return `
        <div class="modal-backdrop" data-action="backdrop-close">
          <div class="modal-card modal-paper">
            <div class="paper-masthead">
              <div class="paper-meta-top">
                <span>第 ${p.issue} 期</span>
                <span>${paperDateStr}</span>
                <button class="btn-icon" data-action="close-modal">×</button>
              </div>
              <h2 class="paper-title">澄 园 早 报</h2>
              <div class="paper-sub">澄园近郊农时、水候与集市日录</div>
            </div>

            <div class="paper-body">
              <div class="paper-lead">
                <h3>${p.headline}</h3>
                <p>${p.leadStory}</p>
              </div>

              <div class="paper-cols">
                <div class="paper-box">
                  <h4>天时水候</h4>
                  <p class="item-inline">今日：${ico(p.weather.iconId, 16)} ${p.weather.name}，气温 ${p.airTemp}℃，塘水 ${p.waterTemp}℃</p>
                  <p class="item-inline"><strong>明日预告：</strong>${ico(p.nextWeather.iconId, 16)} ${p.nextWeather.name}</p>
                </div>
                <div class="paper-box">
                  <h4>酒坊备忘</h4>
                  <p class="small">${p.brewAlmanac.note}</p>
                  <div class="small muted">${p.brewAlmanac.recommended.join('；') || '四季皆可酿甜米酒、泡果酒'}</div>
                </div>
              </div>

              <div class="paper-box">
                <h4>近几日风向</h4>
                <ul class="paper-list">
                  ${p.forecasts.map(f => `<li>${f}</li>`).join('')}
                </ul>
              </div>

              <div class="paper-cols">
                <div class="paper-box">
                  <h4>今日高价（宜出货）</h4>
                  ${p.topGainers.map(g => `<div class="paper-rank-row"><span class="item-inline">${ico(g.item.iconId, 16)} ${g.item.shortName || g.item.name}</span><strong class="up">${fmtMoney(g.price)}（${g.pct >= 0 ? '+' : ''}${g.pct}%）</strong></div>`).join('')}
                </div>
                <div class="paper-box">
                  <h4>今日平价（可留作原料）</h4>
                  ${p.topDippers.map(g => `<div class="paper-rank-row"><span class="item-inline">${ico(g.item.iconId, 16)} ${g.item.shortName || g.item.name}</span><strong class="down">${fmtMoney(g.price)}（${g.pct >= 0 ? '+' : ''}${g.pct}%）</strong></div>`).join('')}
                </div>
              </div>
            </div>

            <div class="modal-footer paper-footer">
              <label class="checkbox-label">
                <input type="checkbox" id="auto-paper-toggle" ${state.autoOpenPaper ? 'checked' : ''}/>
                手动歇息后自动翻开早报
              </label>
              <button class="btn-primary" data-action="close-modal">知道了</button>
            </div>
          </div>
        </div>
      `;
    }

    // 5. Settings modal
    if (activePanel === 'settings') {
      const isLunar = (state.calendarMode || 'lunar') === 'lunar';
      return `
        <div class="modal-backdrop" data-action="backdrop-close">
          <div class="modal-card modal-settings">
            <div class="modal-header">
              <h3 class="item-inline">${ico('ui_gear', 20)} 存档与设置</h3>
              <button class="btn-icon" data-action="close-modal">×</button>
            </div>
            <div class="settings-row">
              <span class="small">日历历法显示：<strong>${isLunar ? '农历（含干支）' : '公历（阳历）'}</strong></span>
              <button class="btn-secondary btn-sm" data-action="toggle-calendar">切换为${isLunar ? '公历' : '农历'}</button>
            </div>
            <p class="small muted">进度会自动存在当前浏览器本地。换设备或怕清缓存的话，可以随时导出备份。</p>
            <div class="settings-actions">
              <button class="btn-secondary" data-action="export-save">复制存档文本</button>
              <button class="btn-secondary" data-action="download-save">下载存档文件</button>
            </div>
            <div class="import-box">
              <label class="small">导入存档：</label>
              <textarea id="import-save-area" rows="4" placeholder="粘贴之前备份的 JSON 文本..."></textarea>
              <button class="btn-primary btn-sm" data-action="import-save">读取并恢复</button>
            </div>
            <hr/>
            <div class="danger-row">
              <span class="small muted">想从第一年春天重头来过？</span>
              <button class="btn-danger btn-sm" data-action="reset-save">清空重开</button>
            </div>
          </div>
        </div>
      `;
    }

    // 6. Landmark Floating Game Panels (Pond / Winery / Shop / Warehouse / Codex / Journal)
    const panelMeta = {
      orchard: { title: '院畔果林', iconId: 'tab_orchard', render: renderOrchardBody },
      pond: { title: '澄潭鱼塘', iconId: 'tab_pond', render: renderPondBody },
      winery: { title: '澄园酒坊', iconId: 'tab_winery', render: renderWineryBody },
      shop: { title: '镇口集市', iconId: 'tab_shop', render: renderShopBody },
      warehouse: { title: '澄园仓房', iconId: 'tab_warehouse', render: renderWarehouseBody },
      codex: { title: '澄园图鉴与身家', iconId: 'tab_codex', render: renderCodexBody },
      journal: { title: '澄园近十日日志', iconId: 'ui_journal', render: renderJournalBody }
    };

    if (activePanel && panelMeta[activePanel]) {
      const meta = panelMeta[activePanel];
      return `
        <div class="modal-backdrop" data-action="backdrop-close">
          <div class="modal-card modal-panel">
            <div class="modal-header panel-modal-head">
              <h3 class="item-inline">${ico(meta.iconId, 22)} ${meta.title}</h3>
              <button class="btn-icon" data-action="close-modal" title="返回院子 (ESC)">×</button>
            </div>
            <div class="modal-scroll-body">
              ${meta.render(state)}
            </div>
          </div>
        </div>
      `;
    }

    return '';
  }

  function renderApp(state) {
    const root = document.getElementById('app');
    if (!root) return;

    // Preserve scroll positions across UI re-renders (modal, seed bar & mobile panoramic stage)
    const prevModalScroll = root.querySelector('.modal-scroll-body');
    const savedScrollTop = prevModalScroll ? prevModalScroll.scrollTop : 0;
    const prevSeedScroll = root.querySelector('.hb-seed-scroll');
    const savedSeedLeft = prevSeedScroll ? prevSeedScroll.scrollLeft : 0;
    const prevStageScroll = root.querySelector('.stage-frame');
    const savedStageLeft = prevStageScroll ? prevStageScroll.scrollLeft : 0;

    document.body.dataset.season = CY.DATA.SEASONS[state.seasonIdx].id;

    root.innerHTML = `
      <div class="game-viewport">
        ${CY.SCENE.renderWorldStage(state)}
        ${renderTopHud(state)}
        ${renderBottomHotbar(state)}
        ${renderActiveModal(state)}
      </div>
    `;

    if (savedScrollTop > 0) {
      const nextModalScroll = root.querySelector('.modal-scroll-body');
      if (nextModalScroll) nextModalScroll.scrollTop = savedScrollTop;
    }
    if (savedSeedLeft > 0) {
      const nextSeedScroll = root.querySelector('.hb-seed-scroll');
      if (nextSeedScroll) nextSeedScroll.scrollLeft = savedSeedLeft;
    }
    if (savedStageLeft > 0) {
      const nextStageScroll = root.querySelector('.stage-frame');
      if (nextStageScroll) nextStageScroll.scrollLeft = savedStageLeft;
    }
  }

  function bindGlobalEvents() {
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && activePanel && engine && engine.state && engine.state.hasCustomizedAvatar) {
        activePanel = null;
        renderApp(engine.state);
      }
    });

    document.addEventListener('click', (e) => {
      // Close modal ONLY when clicking directly on the dark backdrop itself
      if (e.target && e.target.classList && e.target.classList.contains('modal-backdrop')) {
        if (e.target.dataset.action === 'backdrop-close') {
          activePanel = null;
          renderApp(engine.state);
        }
        return;
      }

      const target = e.target.closest('[data-action]');
      if (!target) return;
      const action = target.dataset.action;
      if (action === 'backdrop-close') return;

      if (action === 'open-panel') {
        const panel = target.dataset.panel;
        if (panel === 'shop' && activePanel === 'shop' && shopSubTab === 'decor') {
          shopSubTab = 'ticker';
        } else {
          activePanel = (activePanel === panel) ? null : panel;
        }
        renderApp(engine.state);
      } else if (action === 'toggle-calendar') {
        engine.toggleCalendarMode();
      } else if (action === 'open-shop-seeds') {
        shopSubTab = 'seeds';
        activePanel = 'shop';
        renderApp(engine.state);
      } else if (action === 'open-shop-decor') {
        if (activePanel === 'shop' && shopSubTab === 'decor') {
          activePanel = null;
        } else {
          shopSubTab = 'decor';
          activePanel = 'shop';
        }
        renderApp(engine.state);
      } else if (action === 'pet-cat') {
        engine.petCat();
      } else if (action === 'set-shoptab') {
        shopSubTab = target.dataset.sub;
        renderApp(engine.state);
      } else if (action === 'set-winerytab') {
        winerySubTab = target.dataset.sub;
        renderApp(engine.state);
        const scrollBox = document.querySelector('.modal-scroll-body');
        if (scrollBox) scrollBox.scrollTop = 0;
      } else if (action === 'select-vat-and-brew') {
        selectedVatIdx = Number(target.dataset.index);
        winerySubTab = 'recipes';
        renderApp(engine.state);
        const scrollBox = document.querySelector('.modal-scroll-body');
        if (scrollBox) scrollBox.scrollTop = 0;
      } else if (action === 'set-journaltab') {
        journalSubTab = target.dataset.sub;
        renderApp(engine.state);
      } else if (action === 'select-paper-issue') {
        selectedPaperIssue = Number(target.dataset.issue);
        renderApp(engine.state);
      } else if (action === 'close-modal') {
        activePanel = null;
        renderApp(engine.state);
      } else if (action === 'set-speed') {
        engine.setSpeedMode(Number(target.dataset.speed));
      } else if (action === 'next-day') {
        engine.nextDay(false);
      } else if (action === 'scene-plot') {
        engine.handleScenePlotClick(Number(target.dataset.index));
      } else if (action === 'select-seed') {
        engine.selectSeed(target.dataset.id);
      } else if (action === 'scroll-seeds') {
        const dir = Number(target.dataset.dir) || 1;
        const scroller = document.querySelector('.hb-seed-scroll');
        if (scroller) {
          if (typeof scroller.scrollBy === 'function') {
            scroller.scrollBy({ left: dir * 180, behavior: 'smooth' });
          } else {
            scroller.scrollLeft = Math.max(0, (scroller.scrollLeft || 0) + dir * 180);
          }
        }
      } else if (action === 'pan-stage') {
        const ratio = Number(target.dataset.pos) || 0;
        const stageFrame = document.querySelector('.stage-frame');
        if (stageFrame) {
          const maxLeft = Math.max(0, (stageFrame.scrollWidth || 0) - (stageFrame.clientWidth || 0));
          const nextLeft = Math.round(maxLeft * ratio);
          if (typeof stageFrame.scrollTo === 'function') {
            stageFrame.scrollTo({ left: nextLeft, behavior: 'smooth' });
          } else {
            stageFrame.scrollLeft = nextLeft;
          }
        }
      } else if (action === 'water-all') {
        engine.waterAllPlots();
      } else if (action === 'harvest-all') {
        engine.harvestAllPlots();
      } else if (action === 'plant-all') {
        engine.plantAllEmptyPlots();
      } else if (action === 'toggle-shovel') {
        engine.toggleShovelMode();
      } else if (action === 'select-orchard-slot') {
        selectedOrchardSlotIdx = Number(target.dataset.index);
        renderApp(engine.state);
      } else if (action === 'plant-orchard') {
        engine.plantOrchard(selectedOrchardSlotIdx, target.dataset.id);
        const nextEmptyTree = (engine.state.orchard || []).findIndex(o => !o.cropId);
        if (nextEmptyTree >= 0) selectedOrchardSlotIdx = nextEmptyTree;
      } else if (action === 'plant-orchard-batch') {
        engine.plantOrchardBatch(target.dataset.id, Number(target.dataset.qty) || 3);
        const nextEmptyTree = (engine.state.orchard || []).findIndex(o => !o.cropId);
        if (nextEmptyTree >= 0) selectedOrchardSlotIdx = nextEmptyTree;
      } else if (action === 'water-orchard') {
        engine.waterOrchard(Number(target.dataset.index));
      } else if (action === 'water-all-orchard') {
        engine.waterAllOrchard();
      } else if (action === 'harvest-orchard') {
        engine.harvestOrchard(Number(target.dataset.index));
      } else if (action === 'harvest-all-orchard') {
        engine.harvestAllOrchard();
      } else if (action === 'clear-orchard') {
        engine.clearOrchard(Number(target.dataset.index));
      } else if (action === 'select-pond-slot') {
        selectedPondSlotIdx = Number(target.dataset.index);
        renderApp(engine.state);
      } else if (action === 'stock-fish') {
        engine.stockFish(selectedPondSlotIdx, target.dataset.id);
        const nextEmpty = engine.state.pond.findIndex(p => !p.speciesId);
        if (nextEmpty >= 0) selectedPondSlotIdx = nextEmpty;
      } else if (action === 'feed-pond-supply') {
        engine.feedPond();
      } else if (action === 'aerate-pond') {
        engine.aeratePond();
      } else if (action === 'catch-fish') {
        engine.catchFish(Number(target.dataset.index));
      } else if (action === 'select-vat') {
        selectedVatIdx = Number(target.dataset.index);
        renderApp(engine.state);
      } else if (action === 'set-base-choice') {
        infuseBaseChoice = target.dataset.val;
        renderApp(engine.state);
      } else if (action === 'start-brew') {
        engine.startBrew(selectedVatIdx, target.dataset.id, infuseBaseChoice);
        const nextEmptyVat = engine.state.brewingVats.findIndex(v => !v.recipeId);
        if (nextEmptyVat >= 0) selectedVatIdx = nextEmptyVat;
      } else if (action === 'start-brew-batch') {
        engine.startBrewBatch(target.dataset.id, infuseBaseChoice, Number(target.dataset.qty) || 3);
        const nextEmptyVat = engine.state.brewingVats.findIndex(v => !v.recipeId);
        if (nextEmptyVat >= 0) selectedVatIdx = nextEmptyVat;
      } else if (action === 'collect-brew') {
        engine.collectBrew(Number(target.dataset.index));
      } else if (action === 'collect-all-brew') {
        engine.collectAllReadyBrews();
      } else if (action === 'confirm-distill') {
        engine.collectBrew(engine.state.pendingDistillVatIdx, target.dataset.cut);
      } else if (action === 'cancel-distill') {
        engine.cancelDistillModal();
      } else if (action === 'move-to-cellar') {
        engine.moveWineToCellar(target.dataset.uid);
      } else if (action === 'move-all-cellar') {
        engine.moveAllWinesToCellar();
      } else if (action === 'take-from-cellar') {
        engine.takeWineFromCellar(target.dataset.uid);
      } else if (action === 'sell-wine') {
        engine.sellWine(target.dataset.uid, false);
      } else if (action === 'sell-all-inventory-wine') {
        engine.sellAllInventoryWines();
      } else if (action === 'sell-cellar-wine') {
        engine.sellWine(target.dataset.uid, true);
      } else if (action === 'sell-peak-cellar') {
        engine.sellPeakCellarWines();
      } else if (action === 'sell-new-cellar') {
        engine.sellNewCellarWines();
      } else if (action === 'buy-seed') {
        engine.buySeed(target.dataset.id, Number(target.dataset.qty));
      } else if (action === 'buy-supply') {
        engine.buySupply(target.dataset.id, Number(target.dataset.qty));
      } else if (action === 'buy-upgrade') {
        engine.buyUpgrade(target.dataset.id);
      } else if (action === 'sell-item') {
        engine.sellWarehouseItem(target.dataset.id, Number(target.dataset.qty));
      } else if (action === 'event-choice') {
        engine.resolveEventChoice(Number(target.dataset.index));
      } else if (action === 'avatar-gender') {
        const g = target.dataset.val;
        const firstForGender = CY.AVATAR.PORTRAITS.find(p => p.gender === g);
        const nameInput = document.getElementById('avatar-name-input');
        const patch = { gender: g, portraitId: firstForGender ? firstForGender.id : 'f_straw' };
        if (nameInput && nameInput.value.trim()) patch.name = nameInput.value.trim();
        engine.updateAvatar(patch, false);
      } else if (action === 'avatar-portrait') {
        const nameInput = document.getElementById('avatar-name-input');
        const patch = { portraitId: target.dataset.val };
        if (nameInput && nameInput.value.trim()) patch.name = nameInput.value.trim();
        engine.updateAvatar(patch, false);
      } else if (action === 'avatar-frame') {
        const nameInput = document.getElementById('avatar-name-input');
        const patch = { frameId: target.dataset.val };
        if (nameInput && nameInput.value.trim()) patch.name = nameInput.value.trim();
        engine.updateAvatar(patch, false);
      } else if (action === 'confirm-avatar') {
        const nameInput = document.getElementById('avatar-name-input');
        const name = (nameInput && nameInput.value.trim()) ? nameInput.value.trim() : '澄园主';
        const isFirst = !engine.state.hasCustomizedAvatar;
        engine.updateAvatar({ name }, true);
        activePanel = isFirst ? 'paper' : null;
        renderApp(engine.state);
        if (isFirst) showToast('安顿好了，先翻翻今天的《澄园早报》吧。', 'success');
      } else if (action === 'export-save') {
        const text = engine.exportSaveJSON();
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(() => showToast('存档已复制到剪贴板。', 'success'));
        } else {
          const area = document.getElementById('import-save-area');
          if (area) { area.value = text; area.select(); }
          showToast('存档已填入下方框内，手动复制即可。', 'info');
        }
      } else if (action === 'download-save') {
        const blob = new Blob([engine.exportSaveJSON()], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chengyuan-save-y${engine.state.year}-d${engine.state.totalDays}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('存档文件开始下载。', 'success');
      } else if (action === 'import-save') {
        const area = document.getElementById('import-save-area');
        if (area && area.value.trim()) {
          if (engine.importSaveJSON(area.value.trim())) {
            activePanel = null;
            renderApp(engine.state);
          }
        }
      } else if (action === 'set-filter-cat') {
        const scope = target.dataset.scope;
        const val = target.dataset.val;
        if (scope === 'upgrades') upgradeFilterCat = val;
        else if (scope === 'ticker') tickerFilterCat = val;
        else if (scope === 'recipes') recipeFilterCraft = val;
        else if (scope === 'cellar') cellarFilterStage = val;
        renderApp(engine.state);
      } else if (action === 'set-sort') {
        const scope = target.dataset.scope;
        const val = target.dataset.val;
        if (scope === 'seeds') seedSortBy = val;
        else if (scope === 'ticker') tickerSortBy = val;
        else if (scope === 'warehouse') warehouseSortBy = val;
        else if (scope === 'cellar') cellarSortBy = val;
        else if (scope === 'recipes') recipeSortBy = val;
        renderApp(engine.state);
      } else if (action === 'reset-filter') {
        const scope = target.dataset.scope;
        if (scope === 'seeds') { seedFilterSeason = false; seedSortBy = 'default'; }
        else if (scope === 'orchard') { orchardFilterSeason = false; }
        else if (scope === 'pond') { pondFilterIdeal = false; }
        else if (scope === 'upgrades') { upgradeFilterCat = 'all'; }
        else if (scope === 'ticker') { tickerFilterCat = 'all'; tickerSortBy = 'pct_desc'; }
        else if (scope === 'recipes') { recipeFilterCraft = 'all'; recipeSortBy = 'ready'; }
        else if (scope === 'cellar') { cellarFilterStage = 'all'; }
        renderApp(engine.state);
      } else if (action === 'reset-save') {
        if (window.confirm('确定清空当前存档，从第一年春季重头开始吗？')) {
          activePanel = null;
          engine.resetSave();
        }
      }
    });

    document.addEventListener('wheel', (e) => {
      const scroller = e.target && e.target.closest ? e.target.closest('.hb-seed-scroll') : null;
      if (scroller && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        scroller.scrollLeft += e.deltaY;
        e.preventDefault();
      }
    }, { passive: false });

    document.addEventListener('change', (e) => {
      if (!e.target) return;
      if (e.target.id === 'auto-paper-toggle') {
        engine.state.autoOpenPaper = !!e.target.checked;
        engine.save();
        return;
      }
      const toggle = e.target.dataset && e.target.dataset.filterToggle;
      if (!toggle) return;
      const checked = !!e.target.checked;
      if (toggle === 'seed-season') seedFilterSeason = checked;
      else if (toggle === 'orchard-season') orchardFilterSeason = checked;
      else if (toggle === 'pond-ideal') pondFilterIdeal = checked;
      renderApp(engine.state);
    });
  }

  function boot() {
    engine = new CY.GameEngine();
    engine.onChange(renderApp);
    engine.onToast(showToast);
    bindGlobalEvents();
    engine.init();
  }

  CY.UI = {
    boot,
    isBlockingModalOpen: () => activePanel === 'paper' || activePanel === 'avatar' || activePanel === 'settings' || activePanel === 'journal',
    openPaperModal: () => {
      activePanel = 'paper';
      if (engine && engine.state) renderApp(engine.state);
    }
  };

  document.addEventListener('DOMContentLoaded', boot);
})(window);
