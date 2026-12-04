(function (global) {
  'use strict';

  const CY = (global.Chengyuan = global.Chengyuan || {});

  function getSolarTerm(seasonIdx, dayInSeason) {
    const season = CY.DATA.SEASONS[seasonIdx];
    const terms = season.solarTerms;
    const idx = Math.min(terms.length - 1, Math.floor(((dayInSeason - 1) / CY.DATA.DAYS_PER_SEASON) * terms.length));
    return terms[idx];
  }

  function generateDailyPaper(gameState) {
    const D = CY.DATA;
    const M = CY.MARKET;
    const season = D.SEASONS[gameState.seasonIdx];
    const weather = D.WEATHERS[gameState.weather];
    const nextWeather = D.WEATHERS[gameState.nextWeather] || D.WEATHERS.sunny;
    const solarTerm = getSolarTerm(gameState.seasonIdx, gameState.dayInSeason);
    const festInfo = M.getActiveFestival(season.id, gameState.dayInSeason);

    const tradables = M.getTradableItems().map(item => {
      const price = gameState.market.prices[item.id] || item.basePrice;
      const ratio = price / item.basePrice;
      return { item, price, ratio, pct: Math.round((ratio - 1) * 100) };
    });
    tradables.sort((a, b) => b.ratio - a.ratio);
    const topGainers = tradables.slice(0, 3);
    const topDippers = tradables.slice(-2).reverse();

    let headline = '';
    let leadStory = '';
    if (festInfo && (festInfo.phase === 'pre' || festInfo.phase === 'today')) {
      headline = festInfo.phase === 'today'
        ? `今日${festInfo.festival.name}，集市节礼价高`
        : `还有 ${festInfo.daysUntil} 天过${festInfo.festival.name}，镇上备货渐旺`;
      leadStory = festInfo.festival.desc + ' 手头有货的话，赶在过节前两天到当天卖最合适，节后价钱会回落。';
    } else if (gameState.market.activeTrends && gameState.market.activeTrends.length > 0) {
      const tr = gameState.market.activeTrends[0];
      headline = tr.title;
      const names = tr.targets.map(id => (D.ITEMS_BY_ID[id] ? D.ITEMS_BY_ID[id].shortName || D.ITEMS_BY_ID[id].name : id)).join('、');
      const pct = Math.round((tr.mult - 1) * 100);
      leadStory = `集市反馈，${names}今日报价变动约 ${pct > 0 ? '+' : ''}${pct}%，大概还会持续 ${tr.daysLeft} 天。`;
    } else {
      headline = `${solarTerm}时节，澄园近郊行情平稳`;
      leadStory = `今日气温 ${gameState.airTemp}℃，塘水 ${gameState.waterTemp}℃。${weather.desc}`;
    }

    const forecasts = [];
    if (gameState.market.upcomingTrends && gameState.market.upcomingTrends.length > 0) {
      gameState.market.upcomingTrends.forEach(u => {
        forecasts.push(`${u.startsIn} 日后动向：${u.forecast}`);
      });
    }
    D.FESTIVALS.forEach(f => {
      if (f.season === season.id) {
        const diff = f.day - gameState.dayInSeason;
        if (diff >= 4 && diff <= 6) {
          forecasts.push(`还有 ${diff} 天就是${f.name}，手里的应节果蔬、活鱼和陈酿可以先留一留。`);
        }
      }
    });
    if (nextWeather.id === 'coldsnap') {
      forecasts.push('明日有冷空气南下（寒潮），外头叶菜收割不便，菜价预计会涨。');
    } else if (nextWeather.id === 'heatwave') {
      forecasts.push('明日转酷暑，西瓜等消暑鲜果会更好卖，鱼塘别忘了增氧。');
    } else if (nextWeather.id === 'rain' || nextWeather.id === 'snow') {
      forecasts.push(`明日有${nextWeather.name}，地里能自然润透，省得自己挑水浇地。`);
    }
    if (forecasts.length === 0) {
      forecasts.push('这几天周边市价没什么大波澜，照常种地、喂鱼或封坛陈酒即可。');
    }

    const bestWinesNow = D.WINE_RECIPES.filter(w => w.idealSeason === season.id);
    const brewAlmanac = {
      note: season.brewNote,
      recommended: bestWinesNow.map(w => `${w.name}（${w.seasonBonusLabel}）`)
    };

    const cal = D.getCalendarInfo(gameState.year, gameState.seasonIdx, gameState.dayInSeason);
    return {
      issue: gameState.totalDays,
      year: gameState.year,
      seasonName: season.fullName,
      seasonIconId: season.iconId,
      dayInSeason: gameState.dayInSeason,
      solarTerm,
      cal,
      weather,
      nextWeather,
      airTemp: gameState.airTemp,
      waterTemp: gameState.waterTemp,
      headline,
      leadStory,
      forecasts,
      topGainers,
      topDippers,
      brewAlmanac
    };
  }

  CY.NEWSPAPER = {
    getSolarTerm,
    generateDailyPaper
  };
})(window);
