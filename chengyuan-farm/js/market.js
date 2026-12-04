(function (global) {
  'use strict';

  const CY = (global.Chengyuan = global.Chengyuan || {});

  const MARKET_TREND_POOL = [
    {
      id: 'wedding_banquet',
      title: '邻镇近日喜酒多，传统老酒紧俏',
      forecast: '听镇上酒行说，这几天办婚宴寿酒的多，黄酒、高粱白酒和桂花酿收价大概要涨两三成。',
      targets: ['yellow_wine', 'daughter_red', 'baijiu', 'wuliang_baijiu', 'osmanthus_wine'],
      mult: 1.28,
      duration: 4,
      seasons: ['spring', 'autumn', 'winter']
    },
    {
      id: 'summer_fruit_fresh',
      title: '初夏杨梅水蜜桃尝鲜季，江浙鲜果热卖',
      forecast: '城里熟客专挑现摘杨梅、水蜜桃和杨梅烧，接下来几天这几样行情看涨。',
      targets: ['bayberry', 'peach', 'bayberry_wine', 'peach_wine', 'watermelon'],
      mult: 1.28,
      duration: 4,
      seasons: ['summer']
    },
    {
      id: 'winter_cured_fish',
      title: '入冬腌腊滋补潮，青鱼甲鱼与花雕走俏',
      forecast: '江浙人家开始腌青鱼干、炖甲鱼烫花雕，乌青鱼、甲鱼和老黄酒收价明显抬升。',
      targets: ['blackcarp', 'softshell', 'daughter_red', 'yellow_wine', 'spinach'],
      mult: 1.26,
      duration: 4,
      seasons: ['autumn', 'winter']
    },
    {
      id: 'garlic_hoard_wave',
      title: '外地冷库客商下来收干蒜与秋薯',
      forecast: '今年耐储干货紧俏，紫皮大蒜、红心蜜薯和红石榴收价普遍走强。',
      targets: ['garlic', 'sweet_potato', 'pomegranate', 'apple'],
      mult: 1.26,
      duration: 4,
      seasons: ['spring', 'autumn', 'winter']
    },
    {
      id: 'spring_bamboo_shrimp',
      title: '清明春鲜季，春笋与太湖青虾紧俏',
      forecast: '饭馆换春季时令菜单，春雷笋、太湖青虾、桑葚和桑葚酒收价走高。',
      targets: ['bamboo_shoot', 'river_shrimp', 'mulberry', 'mulberry_wine'],
      mult: 1.27,
      duration: 4,
      seasons: ['spring']
    },
    {
      id: 'night_market_boom',
      title: '县城大排档生意旺，小龙虾和西瓜走得快',
      forecast: '天黑后街上乘凉吃宵夜的人多，小龙虾、西瓜和番茄收价都看涨。',
      targets: ['crayfish', 'watermelon', 'tomato'],
      mult: 1.26,
      duration: 4,
      seasons: ['summer']
    },
    {
      id: 'neighbor_bumper_veg',
      title: '隔壁村露地菜集中上市，叶菜价格回落',
      forecast: '邻村今年菜长得好，扎堆拉到集市上卖，这几天青菜萝卜价钱偏低，不急的话可以先压一压。',
      targets: ['bokchoy', 'radish', 'tomato'],
      mult: 0.78,
      duration: 3,
      seasons: ['spring', 'summer', 'autumn', 'winter']
    },
    {
      id: 'tea_house_fruit_wine',
      title: '城里几家小酒馆来乡下收手工果酒',
      forecast: '城西几家小馆子换季上新，托人下来收青梅酒、草莓甜露、干红葡萄酒和甜米酒。',
      targets: ['plum_wine', 'strawberry_wine', 'grape_wine', 'rice_wine'],
      mult: 1.32,
      duration: 4,
      seasons: ['spring', 'summer', 'autumn']
    },
    {
      id: 'restaurant_fish_order',
      title: '老字号饭馆急收活水鲜鱼',
      forecast: '城东饭馆这周接了几桌大席，鳜鱼、草鱼、大闸蟹和土鲫鱼收价都有抬升。',
      targets: ['mandarin', 'grasscarp', 'crab', 'crucian'],
      mult: 1.25,
      duration: 4,
      seasons: ['spring', 'summer', 'autumn', 'winter']
    },
    {
      id: 'collector_koi_fair',
      title: '临县花鸟集开市，锦鲤与鲜果好卖',
      forecast: '临县开了春季花鸟会，不少玩院子的来挑锦鲤，顺带把草莓、苹果和砂糖橘的行情也带高了。',
      targets: ['koi', 'strawberry', 'apple', 'tangerine'],
      mult: 1.30,
      duration: 3,
      seasons: ['spring', 'autumn', 'winter']
    },
    {
      id: 'grain_distillery_buy',
      title: '周边大作坊集中收粮备曲',
      forecast: '镇外几家老酒坊开始囤原料了，糯米、红高粱和冬小麦这几天收价稳步往上走。',
      targets: ['spring_glutinous', 'sorghum', 'wheat'],
      mult: 1.18,
      duration: 5,
      seasons: ['autumn', 'winter', 'spring']
    },
    {
      id: 'gift_fruit_surge',
      title: '城里商超下来直采时令鲜果',
      forecast: '几辆冷链车进村直收精品果，草莓、紫葡萄、苹果和砂糖橘这几天价钱不错。',
      targets: ['strawberry', 'grape', 'apple', 'tangerine'],
      mult: 1.24,
      duration: 4,
      seasons: ['spring', 'summer', 'autumn', 'winter']
    }
  ];

  function getTradableItems() {
    const D = CY.DATA;
    return [].concat(D.CROPS, D.FISH_SPECIES, D.WINE_RECIPES).map(x => D.ITEMS_BY_ID[x.id] || x);
  }

  function getActiveFestival(seasonId, dayInSeason) {
    const D = CY.DATA;
    for (let i = 0; i < D.FESTIVALS.length; i++) {
      const f = D.FESTIVALS[i];
      if (f.season === seasonId) {
        const diff = f.day - dayInSeason;
        if (diff >= 0 && diff <= 3) {
          return { festival: f, daysUntil: diff, phase: diff === 0 ? 'today' : 'pre' };
        }
        if (diff === -1) {
          return { festival: f, daysUntil: -1, phase: 'post' };
        }
      }
    }
    return null;
  }

  function initMarketState() {
    const state = {
      prices: {},
      breakdowns: {},
      history: {},
      noise: {},
      activeTrends: [],     // { id, title, targets, mult, daysLeft }
      upcomingTrends: []    // { id, title, forecast, targets, mult, duration, startsIn }
    };
    const items = getTradableItems();
    items.forEach(item => {
      state.prices[item.id] = item.basePrice;
      state.noise[item.id] = 0;
      state.history[item.id] = [item.basePrice];
      state.breakdowns[item.id] = [];
    });
    return state;
  }

  function pickWeatherForSeason(seasonId) {
    const r = Math.random();
    if (seasonId === 'spring') {
      if (r < 0.36) return 'sunny';
      if (r < 0.65) return 'breeze';
      if (r < 0.94) return 'rain';
      return 'coldsnap';
    }
    if (seasonId === 'summer') {
      if (r < 0.30) return 'sunny';
      if (r < 0.56) return 'heatwave';
      if (r < 0.86) return 'rain';
      return 'breeze';
    }
    if (seasonId === 'autumn') {
      if (r < 0.42) return 'sunny';
      if (r < 0.78) return 'breeze';
      if (r < 0.92) return 'rain';
      return 'coldsnap';
    }
    // winter
    if (r < 0.30) return 'sunny';
    if (r < 0.55) return 'breeze';
    if (r < 0.78) return 'coldsnap';
    return 'snow';
  }

  function computeTemperatures(seasonId, weatherId) {
    const season = CY.DATA.SEASONS.find(s => s.id === seasonId) || CY.DATA.SEASONS[0];
    const weather = CY.DATA.WEATHERS[weatherId] || CY.DATA.WEATHERS.sunny;
    const baseAir = Math.round((season.tempRange[0] + season.tempRange[1]) / 2 + (Math.random() * 4 - 2));
    const airTemp = Math.max(-2, Math.min(38, baseAir + weather.tempDelta));
    const baseWater = Math.round((season.waterTempRange[0] + season.waterTempRange[1]) / 2 + (Math.random() * 2 - 1));
    const waterTemp = Math.max(2, Math.min(34, baseWater + Math.round(weather.tempDelta * 0.4)));
    return { airTemp, waterTemp };
  }

  function advanceMarketDay(gameState) {
    const D = CY.DATA;
    const m = gameState.market;
    const seasonId = D.SEASONS[gameState.seasonIdx].id;
    const dayInSeason = gameState.dayInSeason;
    const weather = D.WEATHERS[gameState.weather];

    // 1. Progress active trends & promote upcoming trends
    m.activeTrends = (m.activeTrends || [])
      .map(t => Object.assign({}, t, { daysLeft: t.daysLeft - 1 }))
      .filter(t => t.daysLeft > 0);

    const stillUpcoming = [];
    (m.upcomingTrends || []).forEach(u => {
      const next = Object.assign({}, u, { startsIn: u.startsIn - 1 });
      if (next.startsIn <= 0) {
        m.activeTrends.push({
          id: next.id,
          title: next.title,
          targets: next.targets,
          mult: next.mult,
          daysLeft: next.duration
        });
      } else {
        stillUpcoming.push(next);
      }
    });
    m.upcomingTrends = stillUpcoming;

    // Schedule a new foreshadowed trend if none upcoming and active count < 2
    if (m.upcomingTrends.length === 0 && m.activeTrends.length < 2 && Math.random() < 0.48) {
      const eligible = MARKET_TREND_POOL.filter(t =>
        t.seasons.includes(seasonId) &&
        !m.activeTrends.some(a => a.id === t.id)
      );
      if (eligible.length > 0) {
        const chosen = eligible[Math.floor(Math.random() * eligible.length)];
        m.upcomingTrends.push(Object.assign({}, chosen, { startsIn: Math.random() < 0.5 ? 1 : 2 }));
      }
    }

    // 2. Festival pulse
    const festInfo = getActiveFestival(seasonId, dayInSeason);

    // 3. Recompute each tradable item's realistic price & factor breakdown
    const items = getTradableItems();
    items.forEach(item => {
      const cat = item.category || (item.itemType === 'wine' ? 'wine' : 'veg');
      const meta = D.CATEGORY_META[cat] || D.CATEGORY_META.veg;
      const tags = [];
      let mult = 1.0;

      // (a) Seasonal supply-demand cycle
      if (item.itemType === 'crop') {
        const inSeason = item.seasons.includes(seasonId);
        if (cat === 'grain') {
          if (seasonId === 'autumn') {
            mult *= 0.92;
            tags.push({ text: '秋收新粮上市 -8%', dir: 'down' });
          } else if (seasonId === 'spring' || seasonId === 'summer') {
            mult *= 1.08;
            tags.push({ text: '跨季仓储溢价 +8%', dir: 'up' });
          }
        } else {
          if (inSeason) {
            // Mid-to-late season peak supply dips lower
            const supplyDip = dayInSeason >= 6 ? (1 - meta.seasonSwing * 0.58) : (1 - meta.seasonSwing * 0.25);
            mult *= supplyDip;
            const pct = Math.round((supplyDip - 1) * 100);
            tags.push({ text: `应季集中上市 ${pct}%`, dir: 'down' });
          } else {
            const offBoost = 1 + meta.seasonSwing;
            mult *= offBoost;
            const pct = Math.round((offBoost - 1) * 100);
            tags.push({ text: `反季稀缺 +${pct}%`, dir: 'up' });
          }
        }
      } else if (item.itemType === 'fish') {
        const peakFish = item.bestSeasons.includes(seasonId);
        if (item.id === 'crab' && seasonId === 'autumn') {
          mult *= 1.22;
          tags.push({ text: '秋风蟹肥旺销 +22%', dir: 'up' });
        } else if (item.id === 'crayfish' && seasonId === 'summer') {
          mult *= 1.18;
          tags.push({ text: '盛夏夜宵旺季 +18%', dir: 'up' });
        } else if (!peakFish) {
          mult *= 1.18;
          tags.push({ text: '非主产季稀缺 +18%', dir: 'up' });
        } else {
          mult *= 0.94;
          tags.push({ text: '当季供货充足 -6%', dir: 'down' });
        }
      } else if (item.itemType === 'wine') {
        if (seasonId === 'winter' || seasonId === 'autumn') {
          mult *= 1.08;
          tags.push({ text: '秋冬饮酒旺季 +8%', dir: 'up' });
        }
      }

      // (b) Weather shock
      if (weather && weather.marketEffect && weather.marketEffect.category === cat) {
        mult *= weather.marketEffect.mult;
        const pct = Math.round((weather.marketEffect.mult - 1) * 100);
        tags.push({ text: `${weather.marketEffect.label} ${pct > 0 ? '+' : ''}${pct}%`, dir: pct >= 0 ? 'up' : 'down' });
      }

      // (c) Festival demand pulse
      if (festInfo) {
        const boost = festInfo.festival.demandBoost[cat];
        if (boost) {
          if (festInfo.phase === 'pre' || festInfo.phase === 'today') {
            const factor = festInfo.phase === 'today' ? boost : 1 + (boost - 1) * 0.72;
            mult *= factor;
            const pct = Math.round((factor - 1) * 100);
            tags.push({ text: `${festInfo.festival.name}备货 +${pct}%`, dir: 'up' });
          } else if (festInfo.phase === 'post') {
            mult *= 0.93;
            tags.push({ text: '节后需求回落 -7%', dir: 'down' });
          }
        }
      }

      // (d) Active newspaper market trends
      m.activeTrends.forEach(tr => {
        if (tr.targets.includes(item.id)) {
          mult *= tr.mult;
          const pct = Math.round((tr.mult - 1) * 100);
          tags.push({ text: `早报行情 ${pct > 0 ? '+' : ''}${pct}%`, dir: pct >= 0 ? 'up' : 'down' });
        }
      });

      // (e) Mean-reverting stochastic noise (Ornstein-Uhlenbeck style so prices move smoothly, not chaotic)
      const prevNoise = m.noise[item.id] || 0;
      const shock = (Math.random() * 2 - 1) * meta.volatility * 0.45;
      const nextNoise = Math.max(-meta.volatility * 0.75, Math.min(meta.volatility * 0.75, prevNoise * 0.62 + shock));
      m.noise[item.id] = nextNoise;
      mult *= (1 + nextNoise);

      // (f) Grain policy floor protection (真实最低收购价托底!)
      if (cat === 'grain' && mult < meta.floorRatio) {
        mult = meta.floorRatio;
        tags.push({ text: '政策最低收购价托底', dir: 'neutral' });
      } else {
        mult = Math.max(meta.floorRatio, Math.min(meta.ceilingRatio, mult));
      }

      const finalPrice = Math.max(5, Math.round(item.basePrice * mult));
      m.prices[item.id] = finalPrice;
      m.breakdowns[item.id] = tags;
      const hist = m.history[item.id] || [];
      hist.push(finalPrice);
      if (hist.length > 14) hist.shift();
      m.history[item.id] = hist;
    });
  }

  // Compute effective sell price including direct-sales channel upgrades (价格传导：减少中间环节)
  function getSellChannelMultiplier(upgrades) {
    let mult = 1.0;
    if (upgrades && upgrades.direct_shop) mult += 0.18;
    if (upgrades && upgrades.cold_chain) mult += 0.22;
    if (upgrades && upgrades.decor_moon_gate) mult += 0.06;
    return mult;
  }

  function getItemEffectivePrice(gameState, itemId, options) {
    const D = CY.DATA;
    const item = D.ITEMS_BY_ID[itemId];
    if (!item) return 0;
    const marketBase = (gameState.market.prices && gameState.market.prices[itemId]) || item.basePrice || 10;
    let price = marketBase * getSellChannelMultiplier(gameState.upgrades);

    const opts = options || {};
    if (opts.fresh && item.freshBonus) {
      price *= (1 + item.freshBonus);
    }
    if (opts.qualityMult) {
      price *= opts.qualityMult;
    }
    if (item.itemType === 'wine' && gameState.upgrades && gameState.upgrades.decor_lanterns) {
      price *= 1.05;
    }
    return Math.max(1, Math.round(price));
  }

  function renderSparklineSVG(history, basePrice, width, height) {
    const pts = (history && history.length >= 2) ? history : [basePrice, basePrice];
    const w = width || 96;
    const h = height || 28;
    const min = Math.min.apply(null, pts.concat([basePrice * 0.85]));
    const max = Math.max.apply(null, pts.concat([basePrice * 1.15]));
    const span = Math.max(1, max - min);
    const stepX = w / Math.max(1, pts.length - 1);

    const coords = pts.map((v, idx) => {
      const x = (idx * stepX).toFixed(1);
      const y = (h - 3 - ((v - min) / span) * (h - 6)).toFixed(1);
      return `${x},${y}`;
    }).join(' ');

    const baseY = (h - 3 - ((basePrice - min) / span) * (h - 6)).toFixed(1);
    const last = pts[pts.length - 1];
    const prev = pts[pts.length - 2];
    const strokeColor = last > prev ? '#c9563c' : (last < prev ? '#4e8a62' : '#8a7e6b');

    return `
      <svg class="sparkline" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
        <line x1="0" y1="${baseY}" x2="${w}" y2="${baseY}" stroke="#cbbda4" stroke-width="1" stroke-dasharray="2,2"/>
        <polyline fill="none" stroke="${strokeColor}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${coords}"/>
      </svg>
    `;
  }

  CY.MARKET = {
    MARKET_TREND_POOL,
    getTradableItems,
    getActiveFestival,
    initMarketState,
    pickWeatherForSeason,
    computeTemperatures,
    advanceMarketDay,
    getSellChannelMultiplier,
    getItemEffectivePrice,
    renderSparklineSVG
  };
})(window);
