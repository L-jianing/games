(function (global) {
  'use strict';

  const CY = (global.Chengyuan = global.Chengyuan || {});

  function getProtagonistWhisper(state) {
    const season = CY.DATA.SEASONS[state.seasonIdx];
    const readyCrops = state.plots.filter(p => p.cropId && !p.dormant && p.stage >= 3).length;
    const readyOrchard = (state.orchard || []).filter(o => o.cropId && !o.dormant && o.stage >= 3).length;
    const readyFish = state.pond.filter(p => p.speciesId && p.daysGrown >= CY.DATA.ITEMS_BY_ID[p.speciesId].growthDays).length;
    const readyBrew = state.brewingVats.filter(v => v.recipeId && v.daysBrewed >= CY.DATA.ITEMS_BY_ID[v.recipeId].brewDays).length;

    if (readyBrew > 0) return `酒坊有 ${readyBrew} 缸酒成了，去启缸看看吧。`;
    if (readyOrchard > 0) return `院畔果林有 ${readyOrchard} 株花果熟了，快去采摘。`;
    if (readyCrops > 0) return `地里有 ${readyCrops} 块菜熟了，趁新鲜摘下来。`;
    if (readyFish > 0) return `塘里 ${readyFish} 批鱼长得差不多了，可以起网。`;
    if (state.weather === 'rain') return '今天下雨，地里不用浇水，歇着翻翻早报。';
    if (state.weather === 'snow') return '下雪了，天冷杂菌少，正好酿一缸冬黄酒。';
    if (season.id === 'autumn') return '秋凉了，高粱和桂花都赶上了好时候。';
    if (season.id === 'summer') return '伏天水暖，鱼长得快，记得常换水增氧。';
    return `${season.fullName}的日子不紧不慢，先把眼前的地种好。`;
  }

  function renderWeatherOverlay(weatherId, seasonId) {
    if (weatherId === 'rain') {
      let lines = '';
      for (let i = 0; i < 34; i++) {
        const x = (i * 49 + 20) % 1580;
        const y = (i * 43) % 450;
        const dur = (0.75 + (i % 4) * 0.16).toFixed(2);
        lines += `<line x1="${x}" y1="${y}" x2="${x - 16}" y2="${y + 42}" stroke="#d5ebf5" stroke-width="2" opacity="0.55">
          <animateTransform attributeName="transform" type="translate" from="0 -80" to="-90 520" dur="${dur}s" repeatCount="indefinite"/>
        </line>`;
      }
      return `<svg class="weather-layer" viewBox="0 0 1600 900" preserveAspectRatio="none">${lines}</svg>`;
    }
    if (weatherId === 'snow') {
      let flakes = '';
      for (let i = 0; i < 32; i++) {
        const x = (i * 53 + 25) % 1560;
        const y = (i * 31) % 380;
        const r = 2.6 + (i % 3) * 1.4;
        const dur = (4.2 + (i % 4) * 1.0).toFixed(1);
        flakes += `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="0.82">
          <animateTransform attributeName="transform" type="translate" from="0 -40" to="${(i % 2 === 0 ? 55 : -55)} 560" dur="${dur}s" repeatCount="indefinite"/>
        </circle>`;
      }
      return `<svg class="weather-layer" viewBox="0 0 1600 900" preserveAspectRatio="none">${flakes}</svg>`;
    }
    if (seasonId === 'spring' || seasonId === 'autumn') {
      const color = seasonId === 'spring' ? '#f7c5d0' : '#e6a23c';
      let petals = '';
      for (let i = 0; i < 16; i++) {
        const x = (i * 103 + 40) % 1540;
        const y = 40 + (i * 37) % 300;
        const dur = (5.5 + (i % 4) * 1.3).toFixed(1);
        petals += `<ellipse cx="${x}" cy="${y}" rx="6.5" ry="3.4" fill="${color}" opacity="0.72">
          <animateTransform attributeName="transform" type="translate" from="0 0" to="140 380" dur="${dur}s" repeatCount="indefinite"/>
        </ellipse>`;
      }
      return `<svg class="weather-layer" viewBox="0 0 1600 900" preserveAspectRatio="none">${petals}</svg>`;
    }
    // Summer gentle floating golden sunlight motes
    let motes = '';
    for (let i = 0; i < 12; i++) {
      const x = (i * 131 + 80) % 1500;
      const y = 140 + (i * 59) % 580;
      const dur = (4.0 + (i % 3) * 1.2).toFixed(1);
      motes += `<circle cx="${x}" cy="${y}" r="3.2" fill="#fff7c2" opacity="0.55">
        <animate attributeName="opacity" values="0.15;0.7;0.15" dur="${dur}s" repeatCount="indefinite"/>
      </circle>`;
    }
    return `<svg class="weather-layer" viewBox="0 0 1600 900" preserveAspectRatio="none">${motes}</svg>`;
  }

  function renderPlotTile(plot, idx, hasSprinkler, shovelMode, isDense) {
    const D = CY.DATA;
    const crop = plot.cropId ? D.ITEMS_BY_ID[plot.cropId] : null;
    const isReady = crop && !plot.dormant && plot.stage >= 3;

    if (!crop) {
      return `
        <button class="plot-tile empty" data-action="scene-plot" data-index="${idx}" title="点击播种当前选中的种子">
          <span class="plot-empty-hint">${shovelMode ? '空地' : '播种'}</span>
        </button>
      `;
    }

    if (plot.dormant) {
      const seasonNames = crop.seasons.map(sid => D.SEASONS.find(x => x.id === sid).short).join('/');
      return `
        <button class="plot-tile dormant" data-action="scene-plot" data-index="${idx}" title="${shovelMode ? '点击铲除' + crop.shortName : crop.shortName + '休眠养树中，' + seasonNames + '季复花结果'}">
          <span class="plot-name-tag">${shovelMode ? '铲除' : crop.shortName + '·休眠'}</span>
          <svg class="sprout-svg" viewBox="0 0 32 32" width="${isDense ? 20 : 26}" height="${isDense ? 20 : 26}">
            <path d="M16 26 V13 M16 19 L11 14 M16 16 L21 12" stroke="#6b5038" stroke-width="2.2" stroke-linecap="round"/>
            <circle cx="11" cy="13.5" r="2" fill="#8d9e6f"/>
            <circle cx="21" cy="11.5" r="2" fill="#8d9e6f"/>
          </svg>
          <span class="plot-dormant-sub">${seasonNames}季复花</span>
        </button>
      `;
    }

    const pct = Math.min(100, Math.round((plot.daysGrown / crop.growthDays) * 100));
    const daysLeft = Math.max(0, Math.ceil(crop.growthDays - plot.daysGrown));
    const batchSuffix = crop.maxHarvests
      ? ` ${(plot.harvestsDone || 0) + 1}/${crop.maxHarvests}`
      : '';

    let visual = '';
    if (plot.stage === 0) {
      const sz = isDense ? 18 : 24;
      visual = `
        <svg class="sprout-svg" viewBox="0 0 32 32" width="${sz}" height="${sz}">
          <path d="M16 25 V15" stroke="#4f8243" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M16 17 Q10 15 10 10 Q15 10 16 17 Z" fill="#77b362" stroke="#3b342b" stroke-width="1.2"/>
          <path d="M16 18 Q22 16 22 12 Q17 12 16 18 Z" fill="#639e50" stroke="#3b342b" stroke-width="1.2"/>
        </svg>
      `;
    } else if (plot.stage === 1) {
      const sz = isDense ? 21 : 28;
      visual = `
        <svg class="sprout-svg" viewBox="0 0 32 32" width="${sz}" height="${sz}">
          <path d="M16 26 V10" stroke="#487a3d" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M16 19 Q8 17 8 11 Q14 11 16 19 Z" fill="#6aa657" stroke="#3b342b" stroke-width="1.2"/>
          <path d="M16 15 Q24 13 24 8 Q18 8 16 15 Z" fill="#5b9649" stroke="#3b342b" stroke-width="1.2"/>
          <path d="M16 22 Q23 21 24 16 Q18 16 16 22 Z" fill="#78b564" stroke="#3b342b" stroke-width="1.2"/>
        </svg>
      `;
    } else {
      const iconSz = isDense ? (isReady ? 25 : 20) : (isReady ? 34 : 25);
      visual = `<span class="plot-crop-art ${isReady ? 'ripe-bounce' : 'stage-mid'}">${CY.ICONS.icon(crop.iconId, iconSz)}</span>`;
    }

    const titleTip = shovelMode
      ? `点击铲除${crop.shortName}`
      : (isReady
          ? `${crop.shortName}已熟${batchSuffix ? '（第' + ((plot.harvestsDone || 0) + 1) + '茬）' : ''}，点击采收`
          : (!plot.watered ? `${crop.shortName}偏干，点击浇水（剩约${daysLeft}天）` : `${crop.shortName}生长中，约剩${daysLeft}天`));

    return `
      <button class="plot-tile ${plot.watered ? 'watered' : 'dry'} ${isReady ? 'ready' : ''}" data-action="scene-plot" data-index="${idx}" title="${titleTip}">
        ${!plot.watered && !isReady ? `<span class="plot-dry-dot">${CY.ICONS.icon('ui_water', 13)}</span>` : ''}
        ${shovelMode
          ? `<span class="plot-shovel-tag">铲除</span>`
          : (isReady ? `<span class="plot-ready-tag">可收${batchSuffix}</span>` : `<span class="plot-name-tag">${crop.shortName}${batchSuffix}</span>`)}
        ${visual}
        <span class="plot-bar-track"><span class="plot-bar-fill ${isReady ? 'ready' : ''}" style="width:${pct}%"></span></span>
        ${hasSprinkler ? '<span class="sprinkler-dot" title="竹筒自动滴灌"></span>' : ''}
      </button>
    `;
  }

  function getCourtyardTierSummary(upgrades) {
    const up = upgrades || {};
    const decorList = CY.DATA.UPGRADES.filter(u => u.category === 'decor');
    const count = decorList.filter(u => !!up[u.id]).length;
    const tiers = CY.DATA.COURTYARD_TIERS || [{ min: 0, name: '质朴农舍' }];
    let tier = tiers[0];
    for (let i = 0; i < tiers.length; i++) {
      if (count >= tiers[i].min) tier = tiers[i];
    }
    return { count, total: decorList.length, tier };
  }

  function renderCourtyardDecorSVG(state) {
    const up = state.upgrades || {};
    const seasonId = CY.DATA.SEASONS[state.seasonIdx].id;
    const parts = [];

    // Shared soft watercolor drop shadow & warm lantern glow definitions
    const defs = `
      <defs>
        <filter id="cy-soft-shadow" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#2a2218" flood-opacity="0.24"/>
        </filter>
        <radialGradient id="cy-warm-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#ffe89e" stop-opacity="0.72"/>
          <stop offset="55%" stop-color="#f6b95c" stop-opacity="0.26"/>
          <stop offset="100%" stop-color="#f6b95c" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="cy-glass-sheen" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>
          <stop offset="50%" stop-color="#dff4fa" stop-opacity="0.08"/>
          <stop offset="100%" stop-color="#ffffff" stop-opacity="0.22"/>
        </linearGradient>
      </defs>
    `;

    // 1. 竹影歇脚茶亭 (distant hill pavilion)
    if (up.decor_pavilion) {
      parts.push(`
        <g transform="translate(1215, 248)" filter="url(#cy-soft-shadow)">
          <ellipse cx="0" cy="64" rx="74" ry="13" fill="#4f6b47" opacity="0.45"/>
          <!-- Bamboo silhouette accents -->
          <path d="M-64 60 Q-66 25 -60 -12 M-54 62 Q-52 30 -48 0 M58 60 Q62 28 66 -8" stroke="#53784c" stroke-width="3" fill="none" stroke-linecap="round"/>
          <path d="M-60 8 L-74 2 M-60 22 L-72 20 M64 12 L78 6 M62 28 L75 26" stroke="#66915c" stroke-width="2.5" stroke-linecap="round"/>
          <!-- Stone terrace base -->
          <rect x="-56" y="48" width="112" height="14" rx="3" fill="#cfc7b4" stroke="#4a4033" stroke-width="1.6"/>
          <!-- Pillars & timber balustrade -->
          <rect x="-44" y="-6" width="7" height="54" fill="#7c4f31" stroke="#3d3024" stroke-width="1.3"/>
          <rect x="37" y="-6" width="7" height="54" fill="#7c4f31" stroke="#3d3024" stroke-width="1.3"/>
          <rect x="-14" y="-6" width="5" height="54" fill="#6b4329" opacity="0.8"/>
          <rect x="9" y="-6" width="5" height="54" fill="#6b4329" opacity="0.8"/>
          <path d="M-44 36 H-12 M12 36 H44 M-44 43 H-12 M12 43 H44" stroke="#965637" stroke-width="2.6"/>
          <!-- Inner warm hanging lamp -->
          <circle cx="0" cy="14" r="18" fill="url(#cy-warm-glow)"/>
          <line x1="0" y1="-6" x2="0" y2="7" stroke="#4a3728" stroke-width="1.4"/>
          <rect x="-5" y="7" width="10" height="12" rx="4" fill="#e87a48" stroke="#522c1b" stroke-width="1.2"/>
          <!-- Upturned Jiangnan grey-tile roof -->
          <path d="M-74 -2 Q-40 -14 0 -42 Q40 -14 74 -2 Q38 -6 0 -8 Q-38 -6 -74 -2 Z" fill="#5e6970" stroke="#33383c" stroke-width="1.8" stroke-linejoin="round"/>
          <path d="M-54 -14 Q-26 -24 0 -48 Q26 -24 54 -14 Q26 -19 0 -20 Q-26 -19 -54 -14 Z" fill="#6f7b82" stroke="#33383c" stroke-width="1.6"/>
          <circle cx="0" cy="-50" r="4" fill="#c9a558" stroke="#4a3c20" stroke-width="1.2"/>
        </g>
      `);
    }

    // 2. 粉墙月亮门 (whitewashed Jiangnan moon gate framing village entrance)
    if (up.decor_moon_gate) {
      parts.push(`
        <g transform="translate(1098, 326)" filter="url(#cy-soft-shadow)">
          <ellipse cx="0" cy="64" rx="76" ry="10" fill="#3a3328" opacity="0.22"/>
          <!-- Whitewashed wall with circular moon-gate cutout -->
          <path d="M-70 -26 H70 V62 H34 A36 36 0 1 0 -34 62 H-70 Z" fill="#f5f0e4" stroke="#474036" stroke-width="1.8"/>
          <!-- Dark stone threshold & circular arch trim -->
          <path d="M-34 62 A36 36 0 1 1 34 62" fill="none" stroke="#857f73" stroke-width="4"/>
          <rect x="-38" y="59" width="76" height="6" rx="2" fill="#9a9386" stroke="#474036" stroke-width="1.2"/>
          <!-- Curved dark grey tile roof coping -->
          <path d="M-78 -24 Q0 -38 78 -24 L74 -16 Q0 -28 -74 -16 Z" fill="#555e64" stroke="#30363a" stroke-width="1.6"/>
          <path d="M-76 -26 Q-80 -30 -72 -32 M76 -26 Q80 -30 72 -32" stroke="#30363a" stroke-width="2" fill="none" stroke-linecap="round"/>
          <!-- Subtle plum/bamboo branch peeking over wall -->
          <path d="M44 -28 Q56 -44 68 -40 M54 -36 Q60 -50 72 -52" stroke="#5c4936" stroke-width="2" fill="none" stroke-linecap="round"/>
          <circle cx="66" cy="-42" r="3.2" fill="${seasonId === 'winter' ? '#d95b6b' : '#79a867'}"/>
          <circle cx="72" cy="-50" r="2.8" fill="${seasonId === 'winter' ? '#e67d8a' : '#8cb878'}"/>
        </g>
      `);
    }

    // 3. 百年古桂树 (grand gnarled osmanthus tree beside courtyard wall)
    if (up.decor_osmanthus_tree) {
      const blossomColor = seasonId === 'autumn' ? '#f5be3d' : (seasonId === 'spring' ? '#e7d27c' : '#d6c67c');
      const blossomOpacity = seasonId === 'autumn' ? '0.96' : '0.45';
      const leafMain = seasonId === 'winter' ? '#587856' : '#4d7c4c';
      const leafLight = seasonId === 'winter' ? '#6d8f69' : '#6a9b61';
      parts.push(`
        <g transform="translate(888, 342)" filter="url(#cy-soft-shadow)">
          <ellipse cx="0" cy="68" rx="48" ry="11" fill="#2d3b27" opacity="0.28"/>
          <!-- Gnarled aged trunk -->
          <path d="M-12 66 Q-9 32 -4 4 Q-16 -10 -32 -18 M8 66 Q6 34 8 6 Q24 -8 38 -14 M-4 4 Q2 -16 4 -30" stroke="#634832" stroke-width="12" fill="none" stroke-linecap="round"/>
          <path d="M-10 66 Q-7 32 -2 4 M6 66 Q4 34 7 6" stroke="#7d5d43" stroke-width="4" fill="none" stroke-linecap="round"/>
          <!-- Layered watercolor canopy -->
          <circle cx="-36" cy="-22" r="34" fill="${leafMain}" stroke="#395236" stroke-width="1.5"/>
          <circle cx="34" cy="-20" r="32" fill="${leafMain}" stroke="#395236" stroke-width="1.5"/>
          <circle cx="0" cy="-42" r="40" fill="${leafLight}" stroke="#395236" stroke-width="1.5"/>
          <circle cx="-18" cy="-16" r="28" fill="${leafLight}" opacity="0.88"/>
          <circle cx="20" cy="-14" r="26" fill="#77a96d" opacity="0.82"/>
          <!-- Golden osmanthus clusters -->
          <g fill="${blossomColor}" opacity="${blossomOpacity}">
            <circle cx="-38" cy="-26" r="4.2"/><circle cx="-26" cy="-44" r="3.8"/><circle cx="-8" cy="-58" r="4.5"/>
            <circle cx="14" cy="-50" r="4.2"/><circle cx="34" cy="-30" r="4.6"/><circle cx="22" cy="-14" r="3.8"/>
            <circle cx="-16" cy="-14" r="4.0"/><circle cx="4" cy="-28" r="4.4"/><circle cx="44" cy="-16" r="3.5"/>
            <circle cx="-48" cy="-14" r="3.4"/><circle cx="-2" cy="-42" r="3.6"/><circle cx="26" cy="-42" r="3.4"/>
          </g>
          ${seasonId === 'autumn' ? `
            <g fill="#f5be3d" opacity="0.88">
              <circle cx="-18" cy="14" r="2.6"><animateTransform attributeName="transform" type="translate" from="0 0" to="-14 54" dur="3.6s" repeatCount="indefinite"/></circle>
              <circle cx="16" cy="8" r="2.4"><animateTransform attributeName="transform" type="translate" from="0 0" to="18 58" dur="4.2s" repeatCount="indefinite"/></circle>
              <circle cx="0" cy="2" r="2.5"><animateTransform attributeName="transform" type="translate" from="0 0" to="6 64" dur="3.9s" repeatCount="indefinite"/></circle>
            </g>
          ` : ''}
        </g>
      `);
    }

    // 4. 紫藤花架秋千 (wisteria pergola & wooden swing by left courtyard wall)
    if (up.decor_wisteria) {
      const bloomActive = seasonId === 'spring' || seasonId === 'summer';
      const wisteriaA = bloomActive ? '#9b7ec7' : '#7b996f';
      const wisteriaB = bloomActive ? '#bfa6e3' : '#94b086';
      parts.push(`
        <g transform="translate(122, 386)" filter="url(#cy-soft-shadow)">
          <ellipse cx="0" cy="74" rx="56" ry="10" fill="#2f2a22" opacity="0.25"/>
          <!-- Timber pergola posts & overhead beams -->
          <rect x="-46" y="-44" width="8" height="118" rx="2" fill="#7d5638" stroke="#3f2d1d" stroke-width="1.5"/>
          <rect x="38" y="-44" width="8" height="118" rx="2" fill="#7d5638" stroke="#3f2d1d" stroke-width="1.5"/>
          <rect x="-58" y="-50" width="116" height="10" rx="3" fill="#8b6140" stroke="#3f2d1d" stroke-width="1.5"/>
          <rect x="-52" y="-58" width="104" height="7" rx="2" fill="#6f4c30" stroke="#3f2d1d" stroke-width="1.3"/>
          <!-- Gently swinging wooden swing -->
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-2.5 0 -44;2.5 0 -44;-2.5 0 -44" dur="4.4s" repeatCount="indefinite"/>
            <line x1="-22" y1="-40" x2="-22" y2="38" stroke="#b99c6e" stroke-width="2.2"/>
            <line x1="22" y1="-40" x2="22" y2="38" stroke="#b99c6e" stroke-width="2.2"/>
            <rect x="-28" y="36" width="56" height="9" rx="3" fill="#a8764a" stroke="#452f1c" stroke-width="1.5"/>
          </g>
          <!-- Cascading wisteria foliage & blossom racemes -->
          <path d="M-56 -52 Q-25 -72 0 -64 Q28 -74 56 -52 Q36 -38 0 -42 Q-34 -38 -56 -52 Z" fill="#5e8755" stroke="#385233" stroke-width="1.4"/>
          <g opacity="0.92">
            <path d="M-40 -44 Q-45 -18 -38 2 Q-32 -16 -34 -44 Z" fill="${wisteriaA}"/>
            <path d="M-24 -46 Q-28 -12 -20 12 Q-14 -14 -18 -46 Z" fill="${wisteriaB}"/>
            <path d="M-4 -46 Q-8 -18 0 6 Q6 -16 2 -46 Z" fill="${wisteriaA}"/>
            <path d="M18 -46 Q14 -14 22 10 Q28 -14 24 -46 Z" fill="${wisteriaB}"/>
            <path d="M36 -44 Q32 -18 39 2 Q44 -16 42 -44 Z" fill="${wisteriaA}"/>
          </g>
        </g>
      `);
    }

    // 5. 酒旗「澄园老酒」 (fluttering cloth winery banner)
    if (up.decor_flag) {
      parts.push(`
        <g transform="translate(274, 372)" filter="url(#cy-soft-shadow)">
          <!-- Diagonal bamboo pole mounted to winery porch -->
          <line x1="28" y1="30" x2="-22" y2="-48" stroke="#6f5a38" stroke-width="4.5" stroke-linecap="round"/>
          <line x1="-22" y1="-48" x2="10" y2="-48" stroke="#6f5a38" stroke-width="3" stroke-linecap="round"/>
          <!-- Swaying indigo & cream cloth wine banner -->
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-2.5 -10 -48;3 -10 -48;-2.5 -10 -48" dur="3.8s" repeatCount="indefinite"/>
            <path d="M-20 -46 H6 V14 L-7 24 L-20 14 Z" fill="#f3ead2" stroke="#3e4b5c" stroke-width="2"/>
            <rect x="-17" y="-42" width="20" height="52" fill="none" stroke="#47617a" stroke-width="1.2"/>
            <text x="-7" y="-21" text-anchor="middle" font-size="14" font-weight="700" fill="#2e3e52" font-family="Songti SC, STSong, serif">澄</text>
            <text x="-7" y="-4" text-anchor="middle" font-size="14" font-weight="700" fill="#2e3e52" font-family="Songti SC, STSong, serif">园</text>
            <text x="-7" y="13" text-anchor="middle" font-size="15" font-weight="800" fill="#a83e2b" font-family="Songti SC, STSong, serif">酒</text>
          </g>
        </g>
      `);
    }

    // 6. 酒坊暖红灯笼 (pair of warm glowing vermilion lanterns under winery eaves)
    if (up.decor_lanterns) {
      const renderLantern = (x, y, phase) => `
        <g transform="translate(${x}, ${y})">
          <circle cx="0" cy="18" r="36" fill="url(#cy-warm-glow)">
            <animate attributeName="opacity" values="0.72;1;0.72" dur="${phase}s" repeatCount="indefinite"/>
          </circle>
          <g>
            <animateTransform attributeName="transform" type="rotate" values="-3 0 0;3 0 0;-3 0 0" dur="${phase}s" repeatCount="indefinite"/>
            <line x1="0" y1="0" x2="0" y2="8" stroke="#453324" stroke-width="2"/>
            <rect x="-7" y="7" width="14" height="4" rx="1.5" fill="#d4a246" stroke="#4a331d" stroke-width="1.1"/>
            <ellipse cx="0" cy="21" rx="14" ry="13" fill="#cf4532" stroke="#5e1f16" stroke-width="1.5"/>
            <ellipse cx="0" cy="21" rx="6" ry="12.5" fill="none" stroke="#f09a68" stroke-width="1" opacity="0.7"/>
            <rect x="-6" y="32" width="12" height="3.5" rx="1" fill="#d4a246" stroke="#4a331d" stroke-width="1"/>
            <line x1="0" y1="36" x2="0" y2="48" stroke="#d14934" stroke-width="2.2" stroke-linecap="round"/>
          </g>
        </g>
      `;
      parts.push(renderLantern(368, 336, 3.6) + renderLantern(604, 336, 4.1));
    }

    // 7. 村口直营小铺 (functional upgrade visual: striped-awning farm produce stall)
    if (up.direct_shop) {
      parts.push(`
        <g transform="translate(1162, 446)" filter="url(#cy-soft-shadow)">
          <ellipse cx="0" cy="38" rx="54" ry="9" fill="#322a20" opacity="0.24"/>
          <!-- Timber frame & counter -->
          <rect x="-42" y="-14" width="5" height="50" fill="#7a5335" stroke="#3d2a1b" stroke-width="1.2"/>
          <rect x="37" y="-14" width="5" height="50" fill="#7a5335" stroke="#3d2a1b" stroke-width="1.2"/>
          <rect x="-44" y="10" width="88" height="26" rx="3" fill="#b7885a" stroke="#47321f" stroke-width="1.5"/>
          <line x1="-44" y1="18" x2="44" y2="18" stroke="#855d39" stroke-width="1.2"/>
          <!-- Baskets of produce & wine jar on counter -->
          <ellipse cx="-24" cy="9" rx="11" ry="5" fill="#d9b272" stroke="#574124" stroke-width="1.2"/>
          <circle cx="-27" cy="6" r="3.5" fill="#d65a47"/><circle cx="-21" cy="6" r="3.5" fill="#6aa459"/>
          <ellipse cx="2" cy="9" rx="11" ry="5" fill="#d9b272" stroke="#574124" stroke-width="1.2"/>
          <circle cx="0" cy="6" r="3.6" fill="#eb9f3c"/><circle cx="6" cy="7" r="3.2" fill="#e67e45"/>
          <rect x="20" y="-1" width="12" height="13" rx="4" fill="#9c6a43" stroke="#452e1c" stroke-width="1.2"/>
          <rect x="22" y="-3" width="8" height="3" fill="#c74736"/>
          <!-- Striped cloth awning -->
          <path d="M-50 -10 L-42 -28 H42 L50 -10 Z" fill="#f3ebd8" stroke="#473a2c" stroke-width="1.5"/>
          <path d="M-34 -28 L-38 -10 H-24 L-22 -28 Z M-8 -28 L-10 -10 H6 L4 -28 Z M18 -28 L20 -10 H36 L32 -28 Z" fill="#4f6d82" opacity="0.88"/>
        </g>
      `);
    }

    // 8. 庭院石灯笼 (pair of warm mossy stone path lamps)
    if (up.decor_stone_lamps) {
      const renderStoneLamp = (x, y, scale) => `
        <g transform="translate(${x}, ${y}) scale(${scale})" filter="url(#cy-soft-shadow)">
          <ellipse cx="0" cy="30" rx="15" ry="5" fill="#2c261d" opacity="0.28"/>
          <circle cx="0" cy="-2" r="24" fill="url(#cy-warm-glow)">
            <animate attributeName="opacity" values="0.68;0.95;0.68" dur="3.5s" repeatCount="indefinite"/>
          </circle>
          <rect x="-11" y="22" width="22" height="8" rx="2" fill="#a8a192" stroke="#4d473d" stroke-width="1.4"/>
          <rect x="-5" y="6" width="10" height="17" fill="#b8b1a1" stroke="#4d473d" stroke-width="1.4"/>
          <rect x="-9" y="-9" width="18" height="15" rx="2" fill="#c9c2b2" stroke="#4d473d" stroke-width="1.4"/>
          <rect x="-5" y="-5" width="10" height="8" rx="1.5" fill="#ffd97d"/>
          <path d="M-16 -9 Q0 -21 16 -9 Z" fill="#9a9385" stroke="#4d473d" stroke-width="1.5"/>
          <circle cx="0" cy="-19" r="3" fill="#a8a192" stroke="#4d473d" stroke-width="1.2"/>
        </g>
      `;
      parts.push(renderStoneLamp(756, 476, 1.0) + renderStoneLamp(958, 456, 0.92));
    }

    // 9. 四季花境篱笆 (seasonal flower border hugging upper farm fence rim)
    if (up.decor_flowerbed) {
      const palettes = {
        spring: ['#f29db2', '#f7df8b', '#f5b8c8'],
        summer: ['#7ea8dd', '#e3707f', '#f4d978'],
        autumn: ['#e8a638', '#d66e46', '#f2cf72'],
        winter: ['#d45565', '#faf5eb', '#e68c97']
      };
      const cols = palettes[seasonId] || palettes.spring;
      let blooms = '';
      for (let i = 0; i < 20; i++) {
        const bx = 76 + i * 34 + ((i % 2) * 4);
        const by = 502 + ((i % 3) - 1) * 3;
        const c1 = cols[i % cols.length];
        const c2 = cols[(i + 1) % cols.length];
        blooms += `
          <ellipse cx="${bx}" cy="${by + 5}" rx="13" ry="6" fill="#5e8c54" opacity="0.86"/>
          <circle cx="${bx - 5}" cy="${by}" r="4.2" fill="${c1}" stroke="#4c3e33" stroke-width="0.8"/>
          <circle cx="${bx + 4}" cy="${by - 2}" r="3.6" fill="${c2}" stroke="#4c3e33" stroke-width="0.8"/>
          <circle cx="${bx + 1}" cy="${by + 3}" r="2.6" fill="#fff6d6"/>
        `;
      }
      parts.push(`<g filter="url(#cy-soft-shadow)">${blooms}</g>`);
    }

    // 10. 竹筒自动滴灌 (functional upgrade visual: bamboo drip trough along farm top edge)
    if (up.sprinkler) {
      parts.push(`
        <g opacity="0.92">
          <rect x="66" y="512" width="670" height="7" rx="3.5" fill="#779e5e" stroke="#3f5732" stroke-width="1.3"/>
          <line x1="185" y1="512" x2="185" y2="519" stroke="#3f5732" stroke-width="1.6"/>
          <line x1="315" y1="512" x2="315" y2="519" stroke="#3f5732" stroke-width="1.6"/>
          <line x1="445" y1="512" x2="445" y2="519" stroke="#3f5732" stroke-width="1.6"/>
          <line x1="575" y1="512" x2="575" y2="519" stroke="#3f5732" stroke-width="1.6"/>
          <g fill="#bfe7f5">
            <circle cx="150" cy="523" r="2.2"><animate attributeName="opacity" values="0.2;0.9;0.2" dur="2.1s" repeatCount="indefinite"/></circle>
            <circle cx="310" cy="523" r="2.2"><animate attributeName="opacity" values="0.2;0.9;0.2" dur="2.4s" repeatCount="indefinite"/></circle>
            <circle cx="480" cy="523" r="2.2"><animate attributeName="opacity" values="0.2;0.9;0.2" dur="1.9s" repeatCount="indefinite"/></circle>
            <circle cx="635" cy="523" r="2.2"><animate attributeName="opacity" values="0.2;0.9;0.2" dur="2.3s" repeatCount="indefinite"/></circle>
          </g>
        </g>
      `);
    }

    // 11. 玻璃恒温温室 (functional upgrade visual: delicate arched conservatory ribs framing the farm)
    if (up.greenhouse) {
      parts.push(`
        <g opacity="0.82">
          <path d="M58 525 Q402 478 746 525 L746 762 H58 Z" fill="url(#cy-glass-sheen)" stroke="#d9f0f7" stroke-width="2.2"/>
          <path d="M58 525 Q402 478 746 525" fill="none" stroke="#8ab7c4" stroke-width="3"/>
          <line x1="230" y1="507" x2="230" y2="762" stroke="#d9f0f7" stroke-width="1.4" opacity="0.65"/>
          <line x1="402" y1="502" x2="402" y2="762" stroke="#d9f0f7" stroke-width="1.4" opacity="0.65"/>
          <line x1="574" y1="507" x2="574" y2="762" stroke="#d9f0f7" stroke-width="1.4" opacity="0.65"/>
        </g>
      `);
    }

    // 12. 院中石桌茶席 (courtyard stone tea table & steaming celadon teapot between farm & pond)
    if (up.decor_tea_table) {
      parts.push(`
        <g transform="translate(838, 566)" filter="url(#cy-soft-shadow)">
          <ellipse cx="0" cy="24" rx="46" ry="12" fill="#2e291f" opacity="0.24"/>
          <!-- Two stone stools -->
          <ellipse cx="-38" cy="14" rx="12" ry="7" fill="#bbb4a4" stroke="#4d473d" stroke-width="1.4"/>
          <rect x="-46" y="14" width="16" height="10" rx="3" fill="#a8a090" stroke="#4d473d" stroke-width="1.3"/>
          <ellipse cx="38" cy="14" rx="12" ry="7" fill="#bbb4a4" stroke="#4d473d" stroke-width="1.4"/>
          <rect x="30" y="14" width="16" height="10" rx="3" fill="#a8a090" stroke="#4d473d" stroke-width="1.3"/>
          <!-- Central round stone table -->
          <rect x="-10" y="4" width="20" height="22" rx="3" fill="#9f9889" stroke="#4d473d" stroke-width="1.4"/>
          <ellipse cx="0" cy="0" rx="28" ry="13" fill="#d3ccbc" stroke="#4d473d" stroke-width="1.6"/>
          <!-- Celadon teapot & two teacups -->
          <ellipse cx="-4" cy="-3" rx="7.5" ry="6" fill="#7da592" stroke="#394d44" stroke-width="1.2"/>
          <path d="M-11 -4 Q-15 -6 -13 -1 M3 -4 Q8 -6 6 -1" stroke="#394d44" stroke-width="1.3" fill="none"/>
          <circle cx="-4" cy="-9" r="2" fill="#9bc2af" stroke="#394d44" stroke-width="1"/>
          <circle cx="11" cy="1" r="3.4" fill="#ece6d6" stroke="#4d473d" stroke-width="1.1"/>
          <circle cx="17" cy="-4" r="3.2" fill="#ece6d6" stroke="#4d473d" stroke-width="1.1"/>
          <!-- Rising tea steam -->
          <path d="M-4 -13 Q-8 -22 -2 -30" stroke="#ffffff" stroke-width="1.8" fill="none" opacity="0.65" stroke-linecap="round">
            <animateTransform attributeName="transform" type="translate" values="0 2;0 -8;0 2" dur="3.4s" repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0.15;0.75;0.15" dur="3.4s" repeatCount="indefinite"/>
          </path>
        </g>
      `);
    }

    // 13. 青石小拱桥 (graceful bluestone arch bridge over pond inlet)
    if (up.decor_bridge) {
      parts.push(`
        <g transform="translate(1388, 636)" filter="url(#cy-soft-shadow)">
          <!-- Soft reflection in jade water -->
          <path d="M-54 22 Q0 -4 54 22" fill="none" stroke="#85a9a2" stroke-width="8" opacity="0.35"/>
          <!-- Stone arch body -->
          <path d="M-64 16 Q0 -26 64 16 L60 28 Q0 -6 -60 28 Z" fill="#b4b0a4" stroke="#47443c" stroke-width="1.7" stroke-linejoin="round"/>
          <!-- Stone railings & balusters -->
          <path d="M-60 4 Q0 -36 60 4" fill="none" stroke="#c8c3b6" stroke-width="4.5" stroke-linecap="round"/>
          <path d="M-60 4 Q0 -36 60 4" fill="none" stroke="#47443c" stroke-width="1.4"/>
          <line x1="-42" y1="-2" x2="-42" y2="10" stroke="#5e594f" stroke-width="2.4"/>
          <line x1="-20" y1="-11" x2="-20" y2="1" stroke="#5e594f" stroke-width="2.4"/>
          <line x1="0" y1="-14" x2="0" y2="-2" stroke="#5e594f" stroke-width="2.6"/>
          <line x1="20" y1="-11" x2="20" y2="1" stroke="#5e594f" stroke-width="2.4"/>
          <line x1="42" y1="-2" x2="42" y2="10" stroke="#5e594f" stroke-width="2.4"/>
          <circle cx="-60" cy="4" r="3.5" fill="#d3cec0" stroke="#47443c" stroke-width="1.2"/>
          <circle cx="60" cy="4" r="3.5" fill="#d3cec0" stroke="#47443c" stroke-width="1.2"/>
        </g>
      `);
    }

    // 14. 荷风莲灯池景 (floating lotus pads, pink blossoms & softly glowing river lanterns)
    if (up.decor_koi_lotus) {
      const renderLotusCluster = (x, y, flip) => `
        <g transform="translate(${x}, ${y}) scale(${flip ? -1 : 1}, 1)">
          <ellipse cx="-14" cy="4" rx="22" ry="9" fill="#568c64" stroke="#2d5238" stroke-width="1.3"/>
          <ellipse cx="18" cy="10" rx="18" ry="7.5" fill="#639c70" stroke="#2d5238" stroke-width="1.2"/>
          <!-- Pink lotus blossom -->
          <path d="M-18 2 Q-26 -10 -14 -14 Q-10 -2 -18 2 Z" fill="#f09cb0" stroke="#6b3b49" stroke-width="1"/>
          <path d="M-10 2 Q-14 -14 -4 -16 Q0 -4 -10 2 Z" fill="#f7b8c6" stroke="#6b3b49" stroke-width="1"/>
          <path d="M-4 2 Q4 -12 8 -6 Q2 2 -4 2 Z" fill="#f09cb0" stroke="#6b3b49" stroke-width="1"/>
          <!-- Warm floating river lantern -->
          <g>
            <animateTransform attributeName="transform" type="translate" values="0 0;0 -2.5;0 0" dur="3.6s" repeatCount="indefinite"/>
            <circle cx="20" cy="4" r="20" fill="url(#cy-warm-glow)"/>
            <path d="M10 8 Q20 14 30 8 Q25 0 20 -2 Q15 0 10 8 Z" fill="#f7d594" stroke="#855b26" stroke-width="1.1"/>
            <circle cx="20" cy="4" r="3.2" fill="#fff5c0"/>
          </g>
        </g>
      `;
      parts.push(renderLotusCluster(990, 796, false) + renderLotusCluster(1426, 706, true));
    }

    // 15. 活水增氧水车 (functional upgrade visual: spinning wooden waterwheel at right pond bank)
    if (up.aerator) {
      parts.push(`
        <g transform="translate(1488, 766)" filter="url(#cy-soft-shadow)">
          <!-- Support A-frame -->
          <path d="M-24 22 L0 -6 L24 22" fill="none" stroke="#6b482c" stroke-width="5" stroke-linecap="round"/>
          <!-- Spinning wooden wheel -->
          <g>
            <animateTransform attributeName="transform" type="rotate" from="0 0 -6" to="360 0 -6" dur="6.5s" repeatCount="indefinite"/>
            <circle cx="0" cy="-6" r="26" fill="none" stroke="#8c5f38" stroke-width="4.5"/>
            <line x1="0" y1="-32" x2="0" y2="20" stroke="#7a502d" stroke-width="3"/>
            <line x1="-26" y1="-6" x2="26" y2="-6" stroke="#7a502d" stroke-width="3"/>
            <line x1="-18" y1="-24" x2="18" y2="12" stroke="#7a502d" stroke-width="2.6"/>
            <line x1="-18" y1="12" x2="18" y2="-24" stroke="#7a502d" stroke-width="2.6"/>
            <circle cx="0" cy="-6" r="5" fill="#4f331d"/>
          </g>
          <!-- White water splash ripples -->
          <ellipse cx="0" cy="22" rx="28" ry="6" fill="none" stroke="#e8f7fa" stroke-width="2" opacity="0.72">
            <animate attributeName="rx" values="22;32;22" dur="2.2s" repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0.78;0.2;0.78" dur="2.2s" repeatCount="indefinite"/>
          </ellipse>
        </g>
      `);
    }

    // 16. 院中小橘猫 (clickable sunbathing orange tabby cat on courtyard flagstones!)
    if (up.decor_cat) {
      parts.push(`
        <g class="decor-clickable" data-action="pet-cat" transform="translate(656, 474)" filter="url(#cy-soft-shadow)">
          <title>院中小橘猫（点击摸摸它）</title>
          <!-- Larger invisible hit circle for easy clicking -->
          <circle cx="0" cy="0" r="32" fill="transparent"/>
          <ellipse cx="0" cy="14" rx="22" ry="7" fill="#2e261c" opacity="0.26"/>
          <!-- Wagging striped tail -->
          <path d="M16 10 Q28 4 24 -7" stroke="#db893d" stroke-width="5.5" fill="none" stroke-linecap="round">
            <animateTransform attributeName="transform" type="rotate" values="-6 16 10;8 16 10;-6 16 10" dur="3.4s" repeatCount="indefinite"/>
          </path>
          <!-- Plump curled orange tabby body -->
          <ellipse cx="2" cy="6" rx="18" ry="12" fill="#e59748" stroke="#52351b" stroke-width="1.5"/>
          <path d="M-4 -4 Q2 1 6 -4 M4 -1 Q9 4 13 0" stroke="#b86624" stroke-width="2" fill="none" stroke-linecap="round"/>
          <!-- White chest tuft & paws -->
          <ellipse cx="-8" cy="12" rx="7" ry="4" fill="#faf3e3"/>
          <!-- Round head & pointed ears -->
          <circle cx="-12" cy="-2" r="11" fill="#ec9f50" stroke="#52351b" stroke-width="1.5"/>
          <path d="M-21 -8 L-19 -18 L-11 -12 Z" fill="#e59748" stroke="#52351b" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M-9 -12 L-2 -18 L-1 -8 Z" fill="#e59748" stroke="#52351b" stroke-width="1.4" stroke-linejoin="round"/>
          <!-- Cozy closed smiling eyes & pink nose -->
          <path d="M-17 -2 Q-15 -5 -13 -2 M-10 -2 Q-8 -5 -6 -2" stroke="#472d16" stroke-width="1.4" fill="none" stroke-linecap="round"/>
          <circle cx="-11.5" cy="1.5" r="1.4" fill="#d9757a"/>
        </g>
      `);
    }

    if (parts.length === 0) return '';
    return `<svg class="decor-layer" viewBox="0 0 1600 900" preserveAspectRatio="none">${defs}${parts.join('')}</svg>`;
  }

  function renderWorldStage(state) {
    const D = CY.DATA;
    const season = D.SEASONS[state.seasonIdx];
    const up = state.upgrades || {};

    const activeBrewCount = state.brewingVats.filter(v => v.recipeId).length;
    const readyBrewCount = state.brewingVats.filter(v => v.recipeId && v.daysBrewed >= D.ITEMS_BY_ID[v.recipeId].brewDays).length;
    const orchardArr = state.orchard || [];
    const plantedOrchardCount = orchardArr.filter(o => o.cropId).length;
    const readyOrchardCount = orchardArr.filter(o => o.cropId && !o.dormant && o.stage >= 3).length;
    const readyFishCount = state.pond.filter(p => p.speciesId && p.daysGrown >= D.ITEMS_BY_ID[p.speciesId].growthDays).length;
    const stockedFish = state.pond.filter(p => p.speciesId);
    const warehouseCount = Object.values(state.warehouse).reduce((s, e) => s + (e.qty || 0), 0);

    // Choose tidy plot grid columns based on unlocked count (9->3x3, 12->4x3, 16->4x4, 20->5x4, 24->6x4)
    const pLen = state.plots.length;
    const colsClass = pLen > 20 ? 'cols-6 dense-4'
      : (pLen > 16 ? 'cols-5 dense-4'
        : (pLen > 12 ? 'cols-4 dense-4'
          : (pLen >= 12 ? 'cols-4' : 'cols-3')));
    const isDense = pLen > 12;
    const plotsHtml = state.plots.map((p, i) => renderPlotTile(p, i, !!up.sprinkler, !!state.shovelMode, isDense)).join('');

    // Swimming fish markers positioned cleanly inside the lower-right painted pond
    const fishPositions = [
      { left: 62, top: 77 },
      { left: 74, top: 73 },
      { left: 84, top: 79 },
      { left: 66, top: 86 },
      { left: 77, top: 85 },
      { left: 87, top: 88 }
    ];
    const fishSpritesHtml = stockedFish.map((slot, i) => {
      const sp = D.ITEMS_BY_ID[slot.speciesId];
      const ready = slot.daysGrown >= sp.growthDays;
      const pos = fishPositions[i % fishPositions.length];
      return `
        <div class="pond-fish-node ${ready ? 'ready' : ''}" data-action="open-panel" data-panel="pond" style="left:${pos.left}%;top:${pos.top}%;animation-delay:${(i * 0.7).toFixed(1)}s">
          ${ready ? '<span class="fish-ready-seal">可捞</span>' : ''}
          ${CY.ICONS.icon(sp.iconId, ready ? 32 : 25)}
          <span class="water-ripple"></span>
        </div>
      `;
    }).join('');

    const courtyard = getCourtyardTierSummary(up);
    const whisper = getProtagonistWhisper(state);

    return `
      <div class="world-backdrop" style="background-image:url('${season.bgImage}')"></div>
      <div class="stage-frame">
        <div class="stage-canvas">
          <img class="stage-bg" src="${season.bgImage}" alt="澄园${season.fullName}" draggable="false" />
          ${renderWeatherOverlay(state.weather, season.id)}
          ${renderCourtyardDecorSVG(state)}

          <!-- Interactive Farm Terrace Overlay (lower-left bamboo-fenced ground) -->
          <div class="farm-zone ${colsClass} ${up.greenhouse ? 'has-greenhouse' : ''}">
            ${plotsHtml}
          </div>

          <!-- Winery Landmark Plaque (upper-left Jiangnan house) -->
          <button class="world-plaque plaque-winery ${readyBrewCount > 0 ? 'has-alert' : ''}" data-action="open-panel" data-panel="winery">
            ${activeBrewCount > 0 ? '<span class="steam-wisp"></span>' : ''}
            <span class="plaque-icon">${CY.ICONS.icon('tab_winery', 18)}</span>
            <span class="plaque-text">
              <strong>澄园酒坊</strong>
              <small>${readyBrewCount > 0 ? `${readyBrewCount} 缸可出坛` : (activeBrewCount > 0 ? `在酿 ${activeBrewCount} 缸` : `地窖 ${state.cellar.length} 坛`)}</small>
            </span>
            ${readyBrewCount > 0 ? `<span class="plaque-seal">${readyBrewCount}</span>` : ''}
          </button>

          <!-- Storehouse Landmark Plaque -->
          <button class="world-plaque plaque-warehouse" data-action="open-panel" data-panel="warehouse">
            <span class="plaque-icon">${CY.ICONS.icon('tab_warehouse', 17)}</span>
            <span class="plaque-text">
              <strong>仓房</strong>
              <small>${warehouseCount > 0 ? `存货 ${warehouseCount}` : '空仓'}</small>
            </span>
          </button>

          <!-- Village Market Gate Plaque -->
          <button class="world-plaque plaque-shop" data-action="open-panel" data-panel="shop">
            <span class="plaque-icon">${CY.ICONS.icon('tab_shop', 18)}</span>
            <span class="plaque-text">
              <strong>镇口集市</strong>
              <small>市价 · 采买 · 营建装修</small>
            </span>
          </button>

          <!-- Orchard Landmark Plaque (right-side garden trees, dedicated perennial fruit/flower trees!) -->
          <button class="world-plaque plaque-orchard ${readyOrchardCount > 0 ? 'has-alert' : ''}" data-action="open-panel" data-panel="orchard">
            <span class="plaque-icon">${CY.ICONS.icon('tab_orchard', 18)}</span>
            <span class="plaque-text">
              <strong>院畔果林</strong>
              <small>${readyOrchardCount > 0 ? `${readyOrchardCount} 株可采摘` : `果木 ${plantedOrchardCount}/${orchardArr.length}`}</small>
            </span>
            ${readyOrchardCount > 0 ? `<span class="plaque-seal">${readyOrchardCount}</span>` : ''}
          </button>

          <!-- Pond Interactive Hit Zone + Swimming Fish -->
          <div class="pond-hit-zone">
            <div class="pond-water-area" data-action="open-panel" data-panel="pond" title="点击打理澄潭鱼塘"></div>
            ${fishSpritesHtml}
            <button class="world-plaque plaque-pond ${readyFishCount > 0 ? 'has-alert' : ''}" data-action="open-panel" data-panel="pond">
              <span class="plaque-icon">${CY.ICONS.icon('tab_pond', 18)}</span>
              <span class="plaque-text">
                <strong>澄潭鱼塘</strong>
                <small>水温 ${state.waterTemp}℃ · ${readyFishCount > 0 ? `${readyFishCount} 批可起网` : `养鱼 ${stockedFish.length}/${state.pond.length}`}</small>
              </span>
              ${readyFishCount > 0 ? `<span class="plaque-seal">${readyFishCount}</span>` : ''}
            </button>
          </div>

          <!-- Subtle courtyard whispers bubble + courtyard renovation tier status -->
          <div class="courtyard-whisper" data-action="open-panel" data-panel="avatar" title="点击打开衣橱">
            ${CY.AVATAR.renderAvatarPortrait(state.avatar, 42)}
            <div class="whisper-body">
              <div class="whisper-text">${whisper}</div>
              <div class="decor-strip" data-action="open-shop-decor" title="点击打开小院装修">院貌：${courtyard.tier.name}（景致 ${courtyard.count}/${courtyard.total}）</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  CY.SCENE = {
    renderWorldStage,
    renderSceneSVG: renderWorldStage
  };
})(window);
