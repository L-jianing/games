(function (global) {
  'use strict';

  const CY = (global.Chengyuan = global.Chengyuan || {});

  const DAYS_PER_SEASON = 18;
  const FREEDOM_GOAL = 1000000;

  const SEASONS = [
    {
      id: 'spring',
      name: '春',
      fullName: '春季',
      short: '春',
      iconId: 'spring',
      bgImage: 'assets/bg-spring.jpg',
      tempRange: [12, 22],
      waterTempRange: [11, 20],
      solarTerms: ['立春', '雨水', '惊蛰', '春分', '清明', '谷雨'],
      brewNote: '气温转暖，小曲甜米酒糖化快，味道清甜。',
      skyTop: '#cbe9f5',
      skyBottom: '#f7f2df',
      hillFar: '#a8cca9',
      hillNear: '#7db37e',
      ground: '#c8d99a',
      pondTop: '#74bfd1',
      pondBottom: '#4b98ad'
    },
    {
      id: 'summer',
      name: '夏',
      fullName: '夏季',
      short: '夏',
      iconId: 'summer',
      bgImage: 'assets/bg-summer.jpg',
      tempRange: [25, 35],
      waterTempRange: [24, 32],
      solarTerms: ['立夏', '小满', '芒种', '夏至', '小暑', '大暑'],
      brewNote: '天热易生杂菌，发酵酒不太合时宜，适合泡青梅酒。',
      skyTop: '#95d2f2',
      skyBottom: '#eef7e6',
      hillFar: '#72b082',
      hillNear: '#4d9364',
      ground: '#a7c976',
      pondTop: '#4eb3c4',
      pondBottom: '#2d7f91'
    },
    {
      id: 'autumn',
      name: '秋',
      fullName: '秋季',
      short: '秋',
      iconId: 'autumn',
      bgImage: 'assets/bg-autumn.jpg',
      tempRange: [14, 24],
      waterTempRange: [15, 24],
      solarTerms: ['立秋', '处暑', '白露', '秋分', '寒露', '霜降'],
      brewNote: '秋凉二十度上下，正好重阳下沙酿高粱酒，也适合发葡萄酒、泡桂花酿。',
      skyTop: '#f1caa0',
      skyBottom: '#fbf0d9',
      hillFar: '#c89b6e',
      hillNear: '#b57d50',
      ground: '#d9c087',
      pondTop: '#6aa4b2',
      pondBottom: '#467a8a'
    },
    {
      id: 'winter',
      name: '冬',
      fullName: '冬季',
      short: '冬',
      iconId: 'winter',
      bgImage: 'assets/bg-winter.jpg',
      tempRange: [0, 10],
      waterTempRange: [4, 11],
      solarTerms: ['立冬', '小雪', '大雪', '冬至', '小寒', '大寒'],
      brewNote: '冬日低温压得住杂菌，江南老法子都在立冬后开酿黄酒。',
      skyTop: '#c4d5e3',
      skyBottom: '#eff3f6',
      hillFar: '#9eb1bf',
      hillNear: '#7d92a0',
      ground: '#d7dfe2',
      pondTop: '#7ca2b5',
      pondBottom: '#52778a'
    }
  ];

  const FESTIVALS = [
    {
      id: 'qingming',
      season: 'spring',
      day: 13,
      name: '清明',
      desc: '清明前后祭祖踏青，春菜、时令鲜果和甜米酒走得快。',
      demandBoost: { veg: 1.18, wine: 1.15, fruit: 1.12 }
    },
    {
      id: 'duanwu',
      season: 'summer',
      day: 8,
      name: '端午',
      desc: '端午包粽子、喝黄酒、吃虾蟹，糯米、水产和老酒收价都抬了些。',
      demandBoost: { grain: 1.12, fish: 1.22, wine: 1.24 }
    },
    {
      id: 'midautumn',
      season: 'autumn',
      day: 10,
      name: '中秋',
      desc: '中秋走亲访友，大闸蟹、水果礼箱和桂花酿最抢手。',
      demandBoost: { fruit: 1.28, fish: 1.32, wine: 1.38 }
    },
    {
      id: 'chongyang',
      season: 'autumn',
      day: 16,
      name: '重阳',
      desc: '重阳登高敬老，各家酒坊也忙着下沙，白酒和桂花酿行情看涨。',
      demandBoost: { wine: 1.25, grain: 1.1 }
    },
    {
      id: 'newyear',
      season: 'winter',
      day: 16,
      name: '年关',
      desc: '临近过年，家家户户置办年货，砂糖橘、活鱼和年份老酒卖得最好。',
      demandBoost: { veg: 1.25, fruit: 1.35, fish: 1.38, wine: 1.45, grain: 1.1 }
    }
  ];

  const WEATHERS = {
    sunny: {
      id: 'sunny',
      name: '晴',
      iconId: 'w_sunny',
      tempDelta: 2,
      autoWater: false,
      marketEffect: null,
      desc: '日头足，适合下地干活。'
    },
    breeze: {
      id: 'breeze',
      name: '多云',
      iconId: 'w_breeze',
      tempDelta: 0,
      autoWater: false,
      marketEffect: null,
      desc: '风凉云淡，不晒人。'
    },
    rain: {
      id: 'rain',
      name: '细雨',
      iconId: 'w_rain',
      tempDelta: -2,
      autoWater: true,
      marketEffect: { category: 'veg', mult: 1.14, label: '阴雨菜价略涨' },
      desc: '地里淋透了，今天省了浇水；菜贩子不好采摘，叶菜略涨。'
    },
    heatwave: {
      id: 'heatwave',
      name: '酷暑',
      iconId: 'w_heatwave',
      tempDelta: 5,
      autoWater: false,
      marketEffect: { category: 'fruit', mult: 1.18, label: '天热鲜果走俏' },
      desc: '伏天闷热，西瓜这类解暑水果好卖；池塘水暖，记得换水增氧。'
    },
    coldsnap: {
      id: 'coldsnap',
      name: '寒潮',
      iconId: 'w_coldsnap',
      tempDelta: -5,
      autoWater: false,
      marketEffect: { category: 'veg', mult: 1.28, label: '寒潮菜价上涨' },
      desc: '冷空气下来了，外头露地菜减产，菜价涨得明显。'
    },
    snow: {
      id: 'snow',
      name: '落雪',
      iconId: 'w_snow',
      tempDelta: -4,
      autoWater: true,
      marketEffect: { category: 'wine', mult: 1.18, label: '天冷温酒畅销' },
      desc: '雪水润土，今天不用浇水；天冷大家爱烫壶老酒暖身。'
    }
  };

  const CROPS = [
    // SPRING
    {
      id: 'bokchoy',
      name: '上海青',
      shortName: '小白菜',
      category: 'veg',
      plantType: 'annual',
      seasons: ['spring', 'autumn'],
      growthDays: 3,
      multiHarvest: false,
      seedPrice: 12,
      basePrice: 28,
      yield: [2, 3],
      unit: '斤',
      freshBonus: 0.15,
      shelfDays: 3,
      iconId: 'bokchoy',
      desc: '三天一茬。叶菜常温只耐放 3 天，价格跟天气走得紧。'
    },
    {
      id: 'strawberry',
      name: '奶油草莓',
      shortName: '草莓',
      category: 'fruit',
      plantType: 'herb_multi',
      maxHarvests: 3,
      seasons: ['spring'],
      growthDays: 5,
      multiHarvest: true,
      regrowDays: 3,
      seedPrice: 55,
      basePrice: 68,
      yield: [2, 3],
      unit: '斤',
      freshBonus: 0.18,
      shelfDays: 3,
      iconId: 'strawberry',
      desc: '草本果苗，当季可连摘 3 茬（头茬最甜），过季或摘满拔秧清畦；浆果常温仅耐放 3 天。'
    },
    {
      id: 'greenplum',
      name: '江南青梅',
      shortName: '青梅',
      category: 'fruit',
      plantType: 'perennial',
      seasons: ['spring', 'summer'],
      growthDays: 6,
      multiHarvest: true,
      regrowDays: 4,
      seedPrice: 65,
      basePrice: 56,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.12,
      shelfDays: 5,
      iconId: 'greenplum',
      desc: '多年生果树，春夏当季隔 4 天可持续采摘，过季后休眠养树、来年复花；鲜梅泡酒香气最足。'
    },
    {
      id: 'spring_glutinous',
      name: '早熟糯稻',
      shortName: '糯米',
      category: 'grain',
      plantType: 'annual',
      seasons: ['spring', 'autumn'],
      growthDays: 7,
      multiHarvest: false,
      seedPrice: 36,
      basePrice: 32,
      yield: [4, 5],
      unit: '斤',
      freshBonus: 0,
      shelfDays: 999,
      iconId: 'spring_glutinous',
      desc: '米粒黏软，做甜米酒和冬酿黄酒都靠它；晒干入仓常年耐储不坏。'
    },

    // SUMMER
    {
      id: 'tomato',
      name: '沙瓤番茄',
      shortName: '番茄',
      category: 'veg',
      plantType: 'herb_multi',
      maxHarvests: 3,
      seasons: ['summer'],
      growthDays: 5,
      multiHarvest: true,
      regrowDays: 3,
      seedPrice: 32,
      basePrice: 36,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.15,
      shelfDays: 5,
      iconId: 'tomato',
      desc: '草本果菜，一季分穗连摘 3 茬后拉秧清地；常温耐放 5 天。'
    },
    {
      id: 'watermelon',
      name: '8424 西瓜',
      shortName: '西瓜',
      category: 'fruit',
      plantType: 'annual',
      seasons: ['summer'],
      growthDays: 6,
      multiHarvest: false,
      seedPrice: 52,
      basePrice: 95,
      yield: [2, 3],
      unit: '颗',
      freshBonus: 0.15,
      shelfDays: 7,
      iconId: 'watermelon',
      desc: '皮薄起沙，伏天酷暑好卖；整瓜阴凉处能放 7 天左右。'
    },
    {
      id: 'lotusroot',
      name: '粉糯莲藕',
      shortName: '莲藕',
      category: 'veg',
      plantType: 'annual',
      seasons: ['summer', 'autumn'],
      growthDays: 6,
      multiHarvest: false,
      seedPrice: 44,
      basePrice: 54,
      yield: [2, 3],
      unit: '斤',
      freshBonus: 0.1,
      shelfDays: 6,
      iconId: 'lotusroot',
      desc: '夏秋两季可种，带泥常温能存 6 天，本地人炖汤爱买。'
    },
    {
      id: 'grape',
      name: '紫葡萄',
      shortName: '紫葡萄',
      category: 'fruit',
      plantType: 'perennial',
      seasons: ['summer', 'autumn'],
      growthDays: 7,
      multiHarvest: true,
      regrowDays: 4,
      seedPrice: 78,
      basePrice: 76,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.15,
      shelfDays: 4,
      iconId: 'grape',
      desc: '多年生果藤，夏秋当季隔 4 天可持续剪穗，入冬休眠越冬；果皮带天然酵母，趁鲜酿葡萄酒最佳。'
    },

    // AUTUMN
    {
      id: 'sorghum',
      name: '红缨子高粱',
      shortName: '红高粱',
      category: 'grain',
      plantType: 'annual',
      seasons: ['autumn'],
      growthDays: 7,
      multiHarvest: false,
      seedPrice: 45,
      basePrice: 38,
      yield: [4, 5],
      unit: '斤',
      freshBonus: 0,
      shelfDays: 999,
      iconId: 'sorghum',
      desc: '壳厚耐蒸煮，固态蒸馏纯粮白酒主料；干粮入仓常年不坏，有托底收购价。'
    },
    {
      id: 'osmanthus',
      name: '金桂花',
      shortName: '金桂',
      category: 'fruit',
      plantType: 'perennial',
      seasons: ['autumn'],
      growthDays: 5,
      multiHarvest: true,
      regrowDays: 3,
      seedPrice: 70,
      basePrice: 88,
      yield: [2, 3],
      unit: '两',
      freshBonus: 0.12,
      shelfDays: 3,
      iconId: 'osmanthus',
      desc: '多年生花木，秋季花期隔 3 天可反复打花，过季休眠养树；鲜花只耐放 3 天，宜趁鲜糖渍泡酒。'
    },
    {
      id: 'apple',
      name: '冰糖心苹果',
      shortName: '苹果',
      category: 'fruit',
      plantType: 'annual',
      seasons: ['autumn'],
      growthDays: 7,
      multiHarvest: false,
      seedPrice: 60,
      basePrice: 66,
      yield: [3, 4],
      unit: '斤',
      freshBonus: 0.08,
      shelfDays: 14,
      iconId: 'apple',
      desc: '最耐存的硬果，常温可放 14 天，进冷库能跨两季存到冬春卖高价。'
    },

    // WINTER
    {
      id: 'wheat',
      name: '冬小麦',
      shortName: '冬小麦',
      category: 'grain',
      plantType: 'annual',
      seasons: ['winter', 'spring'],
      growthDays: 7,
      multiHarvest: false,
      seedPrice: 30,
      basePrice: 28,
      yield: [4, 5],
      unit: '斤',
      freshBonus: 0,
      shelfDays: 999,
      iconId: 'wheat',
      desc: '耐寒主粮，干粮常年耐存，酿黄酒和高粱白酒都要搭着它配料。'
    },
    {
      id: 'radish',
      name: '霜打白萝卜',
      shortName: '白萝卜',
      category: 'veg',
      plantType: 'annual',
      seasons: ['winter'],
      growthDays: 4,
      multiHarvest: false,
      seedPrice: 18,
      basePrice: 38,
      yield: [2, 3],
      unit: '斤',
      freshBonus: 0.12,
      shelfDays: 9,
      iconId: 'radish',
      desc: '经霜发甜，根菜耐放（常温 9 天），冬天菜少时回本稳当。'
    },
    {
      id: 'tangerine',
      name: '砂糖橘',
      shortName: '砂糖橘',
      category: 'fruit',
      plantType: 'perennial',
      seasons: ['winter'],
      growthDays: 6,
      multiHarvest: true,
      regrowDays: 4,
      seedPrice: 75,
      basePrice: 82,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.14,
      shelfDays: 8,
      iconId: 'tangerine',
      desc: '多年生果树，冬季当季隔 4 天可持续采收，开春休眠养树；常温耐放 8 天，年关涨得最欢。'
    },

    // --- EXPANDED FIELD CROPS & ORCHARD TREES ---
    {
      id: 'bamboo_shoot',
      name: '春雷笋',
      shortName: '春笋',
      category: 'veg',
      plantType: 'annual',
      seasons: ['spring'],
      growthDays: 4,
      multiHarvest: false,
      seedPrice: 28,
      basePrice: 52,
      yield: [2, 3],
      unit: '斤',
      freshBonus: 0.16,
      shelfDays: 4,
      iconId: 'bamboo_shoot',
      desc: '惊蛰春雨后破土而出，嫩脆鲜甜，清明前后镇上最认这口春鲜。常温保鲜 4 天。'
    },
    {
      id: 'corn',
      name: '黄金甜玉米',
      shortName: '甜玉米',
      category: 'grain',
      plantType: 'annual',
      seasons: ['summer'],
      growthDays: 6,
      multiHarvest: false,
      seedPrice: 34,
      basePrice: 30,
      yield: [4, 5],
      unit: '斤',
      freshBonus: 0,
      shelfDays: 999,
      iconId: 'corn',
      desc: '夏播耐晒主粮，晒干入仓常年不坏；配高粱糯米小麦可合酿「五粮澄园春」。'
    },
    {
      id: 'cucumber',
      name: '旱黄瓜',
      shortName: '黄瓜',
      category: 'veg',
      plantType: 'herb_multi',
      maxHarvests: 3,
      seasons: ['summer'],
      growthDays: 4,
      multiHarvest: true,
      regrowDays: 2,
      seedPrice: 24,
      basePrice: 30,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.15,
      shelfDays: 4,
      iconId: 'cucumber',
      desc: '草本瓜藤，三伏天结得勤，连摘 3 茬后拉秧腾地；常温保鲜 4 天。'
    },
    {
      id: 'sweet_potato',
      name: '红心蜜薯',
      shortName: '蜜薯',
      category: 'veg',
      plantType: 'annual',
      seasons: ['autumn'],
      growthDays: 6,
      multiHarvest: false,
      seedPrice: 32,
      basePrice: 44,
      yield: [3, 5],
      unit: '斤',
      freshBonus: 0.08,
      shelfDays: 16,
      iconId: 'sweet_potato',
      desc: '沙地秋薯甜软耐放（常温 16 天），既能冬日卖高价，又能蒸熟酿「农家红薯烧」。'
    },
    {
      id: 'spinach',
      name: '霜打菠菜',
      shortName: '菠菜',
      category: 'veg',
      plantType: 'annual',
      seasons: ['winter', 'spring'],
      growthDays: 4,
      multiHarvest: false,
      seedPrice: 16,
      basePrice: 35,
      yield: [2, 3],
      unit: '斤',
      freshBonus: 0.15,
      shelfDays: 4,
      iconId: 'spinach',
      desc: '耐寒冬菜，寒潮冻过反而带甜味；常温保鲜 4 天。'
    },
    {
      id: 'garlic',
      name: '紫皮大蒜',
      shortName: '紫皮蒜',
      category: 'veg',
      plantType: 'annual',
      seasons: ['winter', 'spring'],
      growthDays: 5,
      multiHarvest: false,
      seedPrice: 26,
      basePrice: 42,
      yield: [3, 4],
      unit: '斤',
      freshBonus: 0.06,
      shelfDays: 20,
      iconId: 'garlic',
      desc: '辫晒入仓极耐放（常温 20 天），常有行情起伏，最适合囤着等高价。'
    },
    {
      id: 'mulberry',
      name: '紫玉桑葚',
      shortName: '桑葚',
      category: 'fruit',
      plantType: 'perennial',
      seasons: ['spring'],
      growthDays: 5,
      multiHarvest: true,
      regrowDays: 3,
      seedPrice: 68,
      basePrice: 74,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.18,
      shelfDays: 2,
      iconId: 'mulberry',
      desc: '多年生桑树，春季当季隔 3 天可持续采摘，入夏休眠养树；果娇极易化水（常温仅 2 天），最宜趁鲜酿桑葚酒。'
    },
    {
      id: 'bayberry',
      name: '东魁杨梅',
      shortName: '杨梅',
      category: 'fruit',
      plantType: 'perennial',
      seasons: ['summer'],
      growthDays: 6,
      multiHarvest: true,
      regrowDays: 4,
      seedPrice: 88,
      basePrice: 96,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.2,
      shelfDays: 2,
      iconId: 'bayberry',
      desc: '江南初夏珍果，夏季隔 4 天可持续采摘，入秋休眠；离枝仅耐放 2 天，趁鲜泡一坛「古法杨梅烧」才不浪费。'
    },
    {
      id: 'peach',
      name: '阳山水蜜桃',
      shortName: '水蜜桃',
      category: 'fruit',
      plantType: 'perennial',
      seasons: ['summer'],
      growthDays: 6,
      multiHarvest: true,
      regrowDays: 4,
      seedPrice: 84,
      basePrice: 92,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.18,
      shelfDays: 3,
      iconId: 'peach',
      desc: '多年生桃树，盛夏当季隔 4 天可持续采收，过季养树休眠；皮薄多汁常温 3 天，可鲜卖也可泡蜜桃酒。'
    },
    {
      id: 'pomegranate',
      name: '软籽红石榴',
      shortName: '石榴',
      category: 'fruit',
      plantType: 'perennial',
      seasons: ['autumn'],
      growthDays: 7,
      multiHarvest: true,
      regrowDays: 4,
      seedPrice: 82,
      basePrice: 86,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.1,
      shelfDays: 10,
      iconId: 'pomegranate',
      desc: '多年生果木，秋季当季隔 4 天可持续采摘，入冬落叶休眠；厚皮耐存 10 天，中秋送礼与发酵石榴酒皆佳。'
    }
  ];

  const FISH_SPECIES = [
    {
      id: 'crucian',
      name: '土鲫鱼',
      shortName: '鲫鱼',
      category: 'fish',
      idealTemp: [12, 28],
      bestSeasons: ['spring', 'summer', 'autumn', 'winter'],
      fryPrice: 35,
      growthDays: 5,
      basePrice: 75,
      yield: [2, 3],
      unit: '尾',
      freshBonus: 0.12,
      shelfDays: 3,
      iconId: 'crucian',
      desc: '皮实耐寒，四季可养；起水活鱼常温暂养 3 天，宜趁鲜出手。'
    },
    {
      id: 'grasscarp',
      name: '青水草鱼',
      shortName: '草鱼',
      category: 'fish',
      idealTemp: [20, 30],
      bestSeasons: ['spring', 'summer', 'autumn'],
      fryPrice: 55,
      growthDays: 6,
      basePrice: 108,
      yield: [2, 3],
      unit: '尾',
      freshBonus: 0.12,
      shelfDays: 3,
      iconId: 'grasscarp',
      desc: '春夏水温二十多度长得快，起网后常温保鲜 3 天。'
    },
    {
      id: 'crayfish',
      name: '荷塘小龙虾',
      shortName: '小龙虾',
      category: 'fish',
      idealTemp: [20, 31],
      bestSeasons: ['spring', 'summer'],
      fryPrice: 85,
      growthDays: 5,
      basePrice: 128,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.14,
      shelfDays: 3,
      iconId: 'crayfish',
      desc: '天暖蜕壳快，端午和三伏天大排档收得最多；常温保鲜 3 天。'
    },
    {
      id: 'mandarin',
      name: '桂花鱼',
      shortName: '鳜鱼',
      category: 'fish',
      idealTemp: [15, 28],
      bestSeasons: ['spring', 'autumn'],
      fryPrice: 130,
      growthDays: 7,
      basePrice: 245,
      yield: [2, 3],
      unit: '尾',
      freshBonus: 0.15,
      shelfDays: 3,
      iconId: 'mandarin',
      desc: '刺少肉嫩，春秋适温，饭馆常收；活鲜离塘常温保鲜 3 天。'
    },
    {
      id: 'crab',
      name: '大闸蟹',
      shortName: '大闸蟹',
      category: 'fish',
      idealTemp: [15, 26],
      bestSeasons: ['autumn'],
      fryPrice: 160,
      growthDays: 8,
      basePrice: 310,
      yield: [2, 3],
      unit: '对',
      freshBonus: 0.15,
      shelfDays: 4,
      iconId: 'crab',
      desc: '秋风起蟹黄满，捆扎湿布阴凉处可存 4 天，赶中秋出手最划算。'
    },
    {
      id: 'koi',
      name: '红白锦鲤',
      shortName: '锦鲤',
      category: 'fish',
      idealTemp: [14, 27],
      bestSeasons: ['spring', 'summer', 'autumn'],
      fryPrice: 220,
      growthDays: 9,
      basePrice: 480,
      yield: [1, 2],
      unit: '尾',
      freshBonus: 0,
      shelfDays: 999,
      iconId: 'koi',
      desc: '观赏活鱼，木盆活水暂养不掉价，水清氧足养出来的花色能卖高价。'
    },
    {
      id: 'loach',
      name: '稻田泥鳅',
      shortName: '泥鳅',
      category: 'fish',
      idealTemp: [10, 30],
      bestSeasons: ['spring', 'summer', 'autumn', 'winter'],
      fryPrice: 28,
      growthDays: 4,
      basePrice: 64,
      yield: [2, 4],
      unit: '斤',
      freshBonus: 0.1,
      shelfDays: 5,
      iconId: 'loach',
      desc: '耐寒耐低氧，四季都能养且周转快，带水桶可暂养 5 天。'
    },
    {
      id: 'silvercarp',
      name: '胖头花鲢',
      shortName: '花鲢',
      category: 'fish',
      idealTemp: [22, 32],
      bestSeasons: ['summer', 'autumn'],
      fryPrice: 48,
      growthDays: 5,
      basePrice: 96,
      yield: [2, 3],
      unit: '尾',
      freshBonus: 0.12,
      shelfDays: 3,
      iconId: 'silvercarp',
      desc: '四大家鱼之一，夏秋暖水长得快，大鱼头炖汤家常极抢手；常温保鲜 3 天。'
    },
    {
      id: 'river_shrimp',
      name: '太湖青虾',
      shortName: '青虾',
      category: 'fish',
      idealTemp: [16, 28],
      bestSeasons: ['spring', 'summer', 'autumn'],
      fryPrice: 92,
      growthDays: 5,
      basePrice: 158,
      yield: [2, 3],
      unit: '斤',
      freshBonus: 0.18,
      shelfDays: 2,
      iconId: 'river_shrimp',
      desc: '江南油爆虾与清炒虾仁的上等鲜货，清明前后籽虾价高；离水娇贵仅保鲜 2 天。'
    },
    {
      id: 'bass',
      name: '加州鲈鱼',
      shortName: '鲈鱼',
      category: 'fish',
      idealTemp: [15, 28],
      bestSeasons: ['spring', 'autumn'],
      fryPrice: 112,
      growthDays: 6,
      basePrice: 205,
      yield: [2, 3],
      unit: '尾',
      freshBonus: 0.14,
      shelfDays: 3,
      iconId: 'bass',
      desc: '无小刺、清蒸最鲜，春秋水温最合适，酒楼常年高价收购；常温保鲜 3 天。'
    },
    {
      id: 'blackcarp',
      name: '螺蛳乌青鱼',
      shortName: '青鱼',
      category: 'fish',
      idealTemp: [18, 30],
      bestSeasons: ['summer', 'autumn', 'winter'],
      fryPrice: 145,
      growthDays: 7,
      basePrice: 275,
      yield: [2, 3],
      unit: '尾',
      freshBonus: 0.12,
      shelfDays: 4,
      iconId: 'blackcarp',
      desc: '四大家鱼里最厚实的一种，江南冬至家家腌青鱼干，秋冬入冬行情极旺。'
    },
    {
      id: 'softshell',
      name: '澄潭生态甲鱼',
      shortName: '甲鱼',
      category: 'fish',
      idealTemp: [22, 32],
      bestSeasons: ['summer', 'autumn'],
      fryPrice: 240,
      growthDays: 10,
      basePrice: 540,
      yield: [1, 2],
      unit: '只',
      freshBonus: 0.12,
      shelfDays: 6,
      iconId: 'softshell',
      desc: '周期长但单价极高的滋补珍品，夏秋暖水育肥，重阳和年关礼赠需求最旺。'
    }
  ];

  const SUPPLIES = [
    {
      id: 'xiaoqu',
      name: '草本小曲',
      category: 'supply',
      price: 20,
      unit: '包',
      iconId: 'xiaoqu',
      desc: '带根霉和酵母的酒药，拌进蒸好的糯米里做甜米酒。'
    },
    {
      id: 'maiqu',
      name: '古法麦曲',
      category: 'supply',
      price: 38,
      unit: '块',
      iconId: 'maiqu',
      desc: '小麦制成的生麦曲，酿江南冬酿黄酒用它起香。'
    },
    {
      id: 'daqu',
      name: '端午大曲',
      category: 'supply',
      price: 58,
      unit: '块',
      iconId: 'daqu',
      desc: '端午高温踩出来的曲块，固态发酵高粱白酒离不了它。'
    },
    {
      id: 'rocksugar',
      name: '老黄冰糖',
      category: 'supply',
      price: 22,
      unit: '斤',
      iconId: 'rocksugar',
      desc: '熬出来的土冰糖，泡青梅酒、桂花酿、草莓果露都要放。'
    },
    {
      id: 'base_liquor',
      name: '市售清香基酒',
      category: 'supply',
      price: 110,
      unit: '坛',
      iconId: 'base_liquor',
      desc: '45度纯粮基酒。手头有自家蒸馏的高粱白酒也可以直接拿来泡果酒。'
    },
    {
      id: 'fish_feed',
      name: '鱼料',
      category: 'supply',
      price: 25,
      unit: '袋',
      iconId: 'fish_feed',
      desc: '浮性颗粒鱼料，每天撒一把，鱼长得快、出塘品质也好。'
    }
  ];

  const WINE_RECIPES = [
    {
      id: 'rice_wine',
      name: '甜米酒',
      craftType: 'ferment',
      craftLabel: '小曲糖化',
      abv: '10°',
      ingredients: [
        { id: 'spring_glutinous', qty: 4 },
        { id: 'xiaoqu', qty: 1 }
      ],
      brewDays: 3,
      yieldCount: 2,
      yieldNote: '出酒率约 200%：4 斤糯米配小曲，出 2 坛原浆',
      stages: ['浸米蒸饭', '拌曲糖化', '滤清装坛'],
      idealSeason: 'spring',
      idealTemp: [18, 28],
      seasonBonusLabel: '春暖糖化正合时',
      canDistillChoice: false,
      agingMultiplierCap: 1.8,
      basePrice: 135,
      iconId: 'rice_wine',
      desc: '糯米蒸熟冲凉，拌小曲保温发三天就能喝。出酒多、周转快，适合起步。'
    },
    {
      id: 'yellow_wine',
      name: '冬酿黄酒',
      craftType: 'ferment',
      craftLabel: '复式发酵·煎酒',
      abv: '16°',
      ingredients: [
        { id: 'spring_glutinous', qty: 5 },
        { id: 'wheat', qty: 2 },
        { id: 'maiqu', qty: 1 }
      ],
      brewDays: 6,
      yieldCount: 2,
      yieldNote: '复式发酵：5 斤糯米加 2 斤小麦配麦曲，出 2 坛',
      stages: ['浸米蒸饭', '落缸加麦曲', '开耙发酵', '压榨煎酒'],
      idealSeason: 'winter',
      idealTemp: [5, 15],
      seasonBonusLabel: '立冬低温慢发',
      canDistillChoice: false,
      agingMultiplierCap: 4.5,
      basePrice: 280,
      iconId: 'yellow_wine',
      desc: '照江南老法子，立冬后低温落缸，杂菌少、慢发酵，压榨煎酒后封入陶坛，越放越醇。'
    },
    {
      id: 'grape_wine',
      name: '干红葡萄酒',
      craftType: 'ferment',
      craftLabel: '鲜果自然发酵',
      abv: '13°',
      ingredients: [
        { id: 'grape', qty: 6 }
      ],
      brewDays: 5,
      yieldCount: 2,
      yieldNote: '带皮自然发酵：6 斤紫葡萄，出 2 坛',
      stages: ['择果破碎', '野生酵母起发', '皮渣压榨', '澄清转坛'],
      idealSeason: 'autumn',
      idealTemp: [16, 24],
      seasonBonusLabel: '秋凉慢发果香净',
      canDistillChoice: false,
      agingMultiplierCap: 3.6,
      basePrice: 320,
      iconId: 'grape_wine',
      desc: '借葡萄皮上的野生酵母自然起发，不用买酒曲。秋凉二十度左右酿出来单宁最顺。'
    },
    {
      id: 'baijiu',
      name: '纯粮高粱白酒',
      craftType: 'distill',
      craftLabel: '固态发酵·蒸馏',
      abv: '52°',
      ingredients: [
        { id: 'sorghum', qty: 6 },
        { id: 'wheat', qty: 2 },
        { id: 'daqu', qty: 1 }
      ],
      brewDays: 7,
      yieldCount: 1,
      yieldNote: '固态法出酒率约 40%：8 斤原粮出 1–2 坛高度原浆',
      stages: ['润粮蒸煮', '拌曲入窖', '固态发酵', '甑桶蒸馏'],
      idealSeason: 'autumn',
      idealTemp: [15, 23],
      seasonBonusLabel: '重阳下沙好时节',
      canDistillChoice: true,
      agingMultiplierCap: 5.5,
      basePrice: 560,
      iconId: 'baijiu',
      desc: '老法子纯粮固态蒸馏，费粮、出酒少，胜在酒体厚实最耐陈酿，也能当基酒泡果酒。'
    },
    {
      id: 'plum_wine',
      name: '青梅酒',
      craftType: 'infuse',
      craftLabel: '基酒浸渍',
      abv: '20°',
      ingredients: [
        { id: 'greenplum', qty: 5 },
        { id: 'rocksugar', qty: 2 }
      ],
      requiresBaseLiquor: true,
      brewDays: 5,
      yieldCount: 2,
      yieldNote: '泡制果酒：青梅加冰糖配 1 坛基酒，析汁成 2 坛',
      stages: ['去蒂晾干', '梅糖入坛', '倒酒封口浸渍'],
      idealSeason: 'summer',
      idealTemp: [20, 30],
      seasonBonusLabel: '初夏梅熟酸甜匀',
      canDistillChoice: false,
      agingMultiplierCap: 3.4,
      basePrice: 295,
      iconId: 'plum_wine',
      desc: '青梅扎孔晾干，一层梅一层黄冰糖，灌满高度纯粮酒封起来。用自酿白酒泡更香。'
    },
    {
      id: 'osmanthus_wine',
      name: '桂花陈酿',
      craftType: 'infuse',
      craftLabel: '花酿浸渍',
      abv: '16°',
      ingredients: [
        { id: 'osmanthus', qty: 4 },
        { id: 'rocksugar', qty: 2 }
      ],
      requiresBaseLiquor: true,
      brewDays: 4,
      yieldCount: 2,
      yieldNote: '花酿浸渍：4 两金桂配冰糖与 1 坛基酒，出 2 坛',
      stages: ['筛花阴干', '糖渍锁香', '基酒浸润'],
      idealSeason: 'autumn',
      idealTemp: [14, 24],
      seasonBonusLabel: '秋桂初落香气足',
      canDistillChoice: false,
      agingMultiplierCap: 3.8,
      basePrice: 360,
      iconId: 'osmanthus_wine',
      desc: '趁金桂刚落筛净阴干，糖渍后浸进好酒里，中秋前后送礼的客人特别认这口。'
    },
    {
      id: 'strawberry_wine',
      name: '草莓甜露',
      craftType: 'infuse',
      craftLabel: '鲜果冷浸',
      abv: '12°',
      ingredients: [
        { id: 'strawberry', qty: 5 },
        { id: 'rocksugar', qty: 2 }
      ],
      requiresBaseLiquor: true,
      brewDays: 4,
      yieldCount: 2,
      yieldNote: '鲜果浸渍：5 斤草莓配冰糖与 1 坛基酒，出 2 坛',
      stages: ['洗净控水', '冰糖腌渍', '冷浸滤渣'],
      idealSeason: 'spring',
      idealTemp: [12, 22],
      seasonBonusLabel: '春果鲜嫩色泽亮',
      canDistillChoice: false,
      agingMultiplierCap: 2.2,
      basePrice: 265,
      iconId: 'strawberry_wine',
      desc: '度数低、果味鲜，色泽粉红讨喜，现喝或微存一季口感最好，不宜久放。'
    },
    {
      id: 'mulberry_wine',
      name: '紫玉桑葚酒',
      craftType: 'ferment',
      craftLabel: '鲜果发酵',
      abv: '12°',
      ingredients: [
        { id: 'mulberry', qty: 6 },
        { id: 'xiaoqu', qty: 1 }
      ],
      brewDays: 4,
      yieldCount: 2,
      yieldNote: '鲜果发酵：6 斤紫桑葚配小曲，出 2 坛深紫果酿',
      stages: ['洗果控水', '轻捣下小曲', '控温发酵', '纱布滤清'],
      idealSeason: 'spring',
      idealTemp: [15, 25],
      seasonBonusLabel: '春桑新熟果香浓',
      canDistillChoice: false,
      agingMultiplierCap: 2.8,
      basePrice: 290,
      iconId: 'mulberry_wine',
      desc: '暮春桑葚极易化水，趁鲜加小曲发酵成紫红果酒，花青素厚、酸甜顺口，不用额外基酒。'
    },
    {
      id: 'bayberry_wine',
      name: '古法杨梅烧',
      craftType: 'infuse',
      craftLabel: '高度基酒浸渍',
      abv: '22°',
      ingredients: [
        { id: 'bayberry', qty: 5 },
        { id: 'rocksugar', qty: 2 }
      ],
      requiresBaseLiquor: true,
      brewDays: 5,
      yieldCount: 2,
      yieldNote: '浸渍工艺：5 斤东魁杨梅加冰糖配 1 坛基酒，出 2 坛',
      stages: ['淡盐水轻浸', '晾干入坛', '倒高度白酒封口'],
      idealSeason: 'summer',
      idealTemp: [22, 32],
      seasonBonusLabel: '初夏梅红正入坛',
      canDistillChoice: false,
      agingMultiplierCap: 3.6,
      basePrice: 385,
      iconId: 'bayberry_wine',
      desc: '江浙人家初夏必泡的传统果酒。杨梅经高度纯粮酒浸出深红宝石色，三伏天冰饮解暑，放陈后更是醇香。'
    },
    {
      id: 'peach_wine',
      name: '阳山蜜桃酒',
      craftType: 'infuse',
      craftLabel: '鲜果浸渍',
      abv: '14°',
      ingredients: [
        { id: 'peach', qty: 5 },
        { id: 'rocksugar', qty: 2 }
      ],
      requiresBaseLiquor: true,
      brewDays: 4,
      yieldCount: 2,
      yieldNote: '鲜果浸渍：5 斤水蜜桃加冰糖配 1 坛基酒，出 2 坛',
      stages: ['去绒洗净切片', '冰糖轻腌', '基酒冷浸'],
      idealSeason: 'summer',
      idealTemp: [20, 30],
      seasonBonusLabel: '盛夏桃熟甜香足',
      canDistillChoice: false,
      agingMultiplierCap: 2.4,
      basePrice: 340,
      iconId: 'peach_wine',
      desc: '桃香扑鼻、酒色淡粉清亮，微醺好入口，夏天熟客常一箱箱订走。'
    },
    {
      id: 'pomegranate_wine',
      name: '红石榴果酿',
      craftType: 'ferment',
      craftLabel: '鲜果自然发酵',
      abv: '13°',
      ingredients: [
        { id: 'pomegranate', qty: 5 },
        { id: 'rocksugar', qty: 1 }
      ],
      brewDays: 5,
      yieldCount: 2,
      yieldNote: '籽粒发酵：5 斤红石榴配 1 斤冰糖，出 2 坛宝石红果酿',
      stages: ['剥籽去白膜', '轻压出汁', '秋凉慢发酵', '虹吸澄清'],
      idealSeason: 'autumn',
      idealTemp: [15, 24],
      seasonBonusLabel: '秋凉慢发色如红玉',
      canDistillChoice: false,
      agingMultiplierCap: 3.2,
      basePrice: 365,
      iconId: 'pomegranate_wine',
      desc: '去净涩口白膜后单用饱满石榴籽发酵，酸甜回甘，中秋宴席礼赠十分体面。'
    },
    {
      id: 'sweet_potato_liquor',
      name: '农家红薯烧',
      craftType: 'distill',
      craftLabel: '薯类固态蒸馏',
      abv: '46°',
      ingredients: [
        { id: 'sweet_potato', qty: 6 },
        { id: 'daqu', qty: 1 }
      ],
      brewDays: 6,
      yieldCount: 1,
      yieldNote: '传统地瓜烧：6 斤蜜薯配大曲，固态发酵蒸馏出 1–2 坛',
      stages: ['蒸熟捣泥', '摊凉拌大曲', '入缸糖化发酵', '甑桶蒸馏摘酒'],
      idealSeason: 'autumn',
      idealTemp: [14, 24],
      seasonBonusLabel: '秋薯糖足窖香甜',
      canDistillChoice: true,
      agingMultiplierCap: 4.4,
      basePrice: 440,
      iconId: 'sweet_potato_liquor',
      desc: '北方与江南乡间都常见的老地瓜烧，带淡淡蜜薯甜香，成本比高粱低，可摘酒心也可拿来泡果酒。'
    },
    {
      id: 'wuliang_baijiu',
      name: '五粮澄园春',
      craftType: 'distill',
      craftLabel: '多粮固态蒸馏',
      abv: '53°',
      ingredients: [
        { id: 'sorghum', qty: 3 },
        { id: 'spring_glutinous', qty: 2 },
        { id: 'wheat', qty: 2 },
        { id: 'corn', qty: 2 },
        { id: 'daqu', qty: 1 }
      ],
      brewDays: 8,
      yieldCount: 1,
      yieldNote: '多粮浓香古法：高粱糯米小麦玉米配大曲，出 1–2 坛顶级原浆',
      stages: ['五粮润蒸', '重阳拌大曲', '老窖深发酵', '甑桶慢蒸·看花摘酒'],
      idealSeason: 'autumn',
      idealTemp: [14, 22],
      seasonBonusLabel: '重阳多粮窖香幽雅',
      canDistillChoice: true,
      agingMultiplierCap: 6.0,
      basePrice: 920,
      iconId: 'wuliang_baijiu',
      desc: '集齐高粱香、玉米甜、糯米绵、小麦冲的多粮纯粮固态大酒！极其耐陈酿，地窖封存两年身价惊人。'
    },
    {
      id: 'daughter_red',
      name: '封坛花雕老黄酒',
      craftType: 'ferment',
      craftLabel: '双曲冬酿·长陈',
      abv: '17°',
      ingredients: [
        { id: 'spring_glutinous', qty: 6 },
        { id: 'wheat', qty: 3 },
        { id: 'maiqu', qty: 2 }
      ],
      brewDays: 8,
      yieldCount: 2,
      yieldNote: '双曲厚酿：糯米冬小麦配双份麦曲，出 2 坛专为长年陈酿的原酒',
      stages: ['冬水浸米蒸饭', '双麦曲落缸', '低温勤开耙', '压榨煎酒泥封'],
      idealSeason: 'winter',
      idealTemp: [2, 14],
      seasonBonusLabel: '大寒冬水慢酿至醇',
      canDistillChoice: false,
      agingMultiplierCap: 5.2,
      basePrice: 460,
      iconId: 'daughter_red',
      desc: '绍兴花雕古法升级版，加倍麦曲与冬水低温慢酿，刚出坛已极厚重，封坛入地窖越陈越值钱。'
    }
  ];

  const AGING_TIERS = [
    { id: 'new', name: '新酒', minDays: 0, mult: 1.0, badge: '#7c8277', desc: '刚出坛，还带着点新酒燥气，急用钱也能直接卖。' },
    { id: 'aged1', name: '一季陈', minDays: 18, mult: 1.48, badge: '#5d845f', desc: '陶坛微微透气，辣口褪去不少，喝着顺了。' },
    { id: 'aged2', name: '半年佳酿', minDays: 36, mult: 2.15, badge: '#b87d35', desc: '醇酸慢慢酯化出香，拿去待客送礼都体面。' },
    { id: 'aged4', name: '周年珍藏', minDays: 72, mult: 3.3, badge: '#a64d38', desc: '放满一整年，香气沉下来了，酒馆掌柜愿意出高价收。' },
    { id: 'aged8', name: '两年老窖', minDays: 144, mult: 5.0, badge: '#6f427d', desc: '挂杯留香的老酒，留着遇上行家能卖个大价钱。' }
  ];

  const UPGRADES = [
    {
      id: 'plots_9',
      name: '东坡开荒（扩至 12 块地）',
      category: 'farm',
      cost: 1200,
      iconId: 'tab_farm',
      desc: '把东边荒地翻出来，多出 3 块可种菜畦。'
    },
    {
      id: 'plots_12',
      name: '南岸扩田（扩至 16 块地）',
      category: 'farm',
      cost: 3600,
      requires: 'plots_9',
      iconId: 'tab_farm',
      desc: '地扩到 16 块，鲜菜、瓜果和酿酒用的粮就能同时种开了。'
    },
    {
      id: 'plots_20',
      name: '溪畔良田（扩至 20 块地）',
      category: 'farm',
      cost: 8500,
      requires: 'plots_12',
      iconId: 'tab_farm',
      desc: '沿溪再开 4 块肥沃田畦，高粱糯米小麦可以整片轮作。'
    },
    {
      id: 'plots_24',
      name: '连片大田（扩至 24 块地）',
      category: 'farm',
      cost: 18000,
      requires: 'plots_20',
      iconId: 'tab_farm',
      desc: '二十四块连片规整大田，时令鲜蔬与酿酒主粮都能放开手脚种。'
    },
    {
      id: 'orchard_6',
      name: '后坡扩林（果林扩至 10 处树位）',
      category: 'farm',
      cost: 2600,
      iconId: 'tab_orchard',
      desc: '沿后坡多辟出 4 处果木位，可以多栽青梅、葡萄、杨梅、水蜜桃等果树，不占菜地。'
    },
    {
      id: 'orchard_8',
      name: '半山果园（果林扩至 16 处树位）',
      category: 'farm',
      cost: 6800,
      requires: 'orchard_6',
      iconId: 'tab_orchard',
      desc: '果林扩至 16 处树位，8 种四季花果都能各栽两株，酿果酒原料管够。'
    },
    {
      id: 'orchard_24',
      name: '漫山百果林（果林扩至 24 处树位）',
      category: 'farm',
      cost: 16000,
      requires: 'orchard_8',
      iconId: 'tab_orchard',
      desc: '整片后山修成二十四株规模化果林，春夏秋冬皆有满树繁花鲜果可采。'
    },
    {
      id: 'sprinkler',
      name: '竹筒引水滴灌',
      category: 'farm',
      cost: 2800,
      iconId: 'ui_water',
      desc: '接竹管引山泉入田，每天清早自动把地浇透，省心不少。'
    },
    {
      id: 'greenhouse',
      name: '玻璃温室大棚',
      category: 'farm',
      cost: 9500,
      iconId: 'ui_house',
      desc: '搭起透光温室后不再受季节限制，冬天种西瓜、夏天种萝卜都行。'
    },
    {
      id: 'aerator',
      name: '池塘水车增氧',
      category: 'pond',
      cost: 2400,
      iconId: 'tab_pond',
      desc: '天热也不闷水，鱼长得快些，捞上来都是特级活鲜（售价加两成）。'
    },
    {
      id: 'pond_expand',
      name: '拓宽澄潭（扩至 6 处水域）',
      category: 'pond',
      cost: 5500,
      iconId: 'tab_pond',
      desc: '把塘边清宽些，能同时养 6 批不同的鱼虾蟹。'
    },
    {
      id: 'vats_4',
      name: '酒坊添缸加甑（扩至 6 处酿位）',
      category: 'winery',
      cost: 3200,
      iconId: 'tab_winery',
      desc: '多置几套陶缸和甑桶，发黄酒、蒸白酒、泡果酒能同时开着。'
    },
    {
      id: 'vats_10',
      name: '连排大酿坊（扩至 10 处酿位）',
      category: 'winery',
      cost: 8800,
      requires: 'vats_4',
      iconId: 'tab_winery',
      desc: '扩建连排酿造车间，十处陶缸甑桶并排作业，整季收成能成批入缸。'
    },
    {
      id: 'vats_16',
      name: '百坛大作坊（扩至 16 处酿位）',
      category: 'winery',
      cost: 22000,
      requires: 'vats_10',
      iconId: 'tab_winery',
      desc: '十六处满规模酿造工位，黄酒、固态白酒、时令花果酒流水线般齐开。'
    },
    {
      id: 'cellar_12',
      name: '扩建地下酒窖（24 坛 · 老熟 +25%）',
      category: 'winery',
      cost: 6200,
      iconId: 'ui_cellar',
      desc: '地下常年二十度上下，陈酿位扩到 24 坛，老熟还快四分之一。'
    },
    {
      id: 'cellar_48',
      name: '深挖青砖大酒窖（48 坛 · 老熟 +40%）',
      category: 'winery',
      cost: 16500,
      requires: 'cellar_12',
      iconId: 'ui_cellar',
      desc: '青砖拱顶双层恒温地窖，陈酿位扩到 48 坛，老熟速度提升 40%。'
    },
    {
      id: 'cellar_80',
      name: '澄园百年藏酒洞（80 坛 · 老熟 +60%）',
      category: 'winery',
      cost: 36000,
      requires: 'cellar_48',
      iconId: 'ui_cellar',
      desc: '依后山凿出八十坛天然藏酒洞，恒温微氧，成批养出两年老窖珍品（老熟 +60%）。'
    },
    {
      id: 'cold_storage',
      name: '小型冷藏保鲜库',
      category: 'market',
      cost: 4800,
      iconId: 'tab_warehouse',
      desc: '果蔬与活鲜入冷库后保鲜期延长至 3 倍，并长期维持鲜货溢价，方便囤着等反季高价。'
    },
    {
      id: 'direct_shop',
      name: '村口直营小铺',
      category: 'market',
      cost: 12000,
      iconId: 'tab_shop',
      desc: '自己摆摊直卖给过路客人，少过一道批发贩子的手，全品类售价涨 18%。'
    },
    {
      id: 'cold_chain',
      name: '冷链寄卖渠道',
      category: 'market',
      cost: 38000,
      requires: 'direct_shop',
      iconId: 'ui_chart',
      desc: '谈妥了城里生鲜寄卖，全园出产售价再涨 22%。'
    },
    {
      id: 'decor_flag',
      name: '酒旗「澄园老酒」',
      category: 'decor',
      cost: 1200,
      iconId: 'decor_flag',
      desc: '酒坊门廊立起一面青布酒旗，风里一飘，隔着田埂就能认出澄园酒坊。'
    },
    {
      id: 'decor_cat',
      name: '院中小橘猫',
      category: 'decor',
      cost: 1500,
      iconId: 'decor_cat',
      desc: '收养一只爱晒太阳的胖橘猫，常卧在院坝青石上打盹，点它还会咕噜噜蹭手。'
    },
    {
      id: 'decor_lanterns',
      name: '酒坊暖红灯笼',
      category: 'decor',
      cost: 1600,
      iconId: 'ui_lantern',
      desc: '酒坊檐下挂对红灯笼，买酒的熟客认得门面，自酿酒售价稳涨 5%。'
    },
    {
      id: 'decor_stone_lamps',
      name: '庭院石灯笼',
      category: 'decor',
      cost: 2200,
      iconId: 'decor_lamp',
      desc: '院中青石径两侧立起两盏暖黄石灯，微风起时院落温柔透亮。'
    },
    {
      id: 'decor_flowerbed',
      name: '四季花境篱笆',
      category: 'decor',
      cost: 2400,
      iconId: 'decor_flower',
      desc: '沿菜畦竹篱种上一溜时令花草，春夏秋冬随季节换色盛放。'
    },
    {
      id: 'decor_bridge',
      name: '青石小拱桥',
      category: 'decor',
      cost: 3200,
      iconId: 'decor_bridge',
      desc: '在澄潭水湾架座弯弯青石拱桥，扶栏看鱼格外舒心。'
    },
    {
      id: 'decor_tea_table',
      name: '院中石桌茶席',
      category: 'decor',
      cost: 3800,
      iconId: 'decor_tea',
      desc: '菜地与鱼塘间的空地摆一套石桌茶具，歇脚时陶壶正袅袅冒着热气。'
    },
    {
      id: 'decor_koi_lotus',
      name: '荷风莲灯池景',
      category: 'decor',
      cost: 4200,
      iconId: 'koi',
      desc: '澄潭水面添几簇粉荷翠叶与暖光莲灯，水波映花影愈发清雅。'
    },
    {
      id: 'decor_wisteria',
      name: '紫藤花架秋千',
      category: 'decor',
      cost: 5600,
      iconId: 'decor_flower',
      desc: '西墙边搭起木质花架，紫藤串串垂落，下悬双绳木秋千轻轻摇晃。'
    },
    {
      id: 'decor_pavilion',
      name: '竹影歇脚茶亭',
      category: 'decor',
      cost: 7500,
      iconId: 'ui_house',
      desc: '后坡搭间飞檐小茶亭，干完活坐着喝口茶，来散心的游客也更爱留步。'
    },
    {
      id: 'decor_osmanthus_tree',
      name: '百年古桂树',
      category: 'decor',
      cost: 8800,
      iconId: 'osmanthus',
      desc: '移栽一棵枝干苍劲的老桂树在院侧，往后每年入秋都能白收 4 两头茬金桂。'
    },
    {
      id: 'decor_moon_gate',
      name: '粉墙月亮门',
      category: 'decor',
      cost: 15000,
      iconId: 'decor_gate',
      desc: '院口砌起江南粉墙黛瓦月亮门，门面清雅气派，全园出产售价稳涨 6%。'
    }
  ];

  const COURTYARD_TIERS = [
    { min: 0, name: '质朴农舍', desc: '白墙素瓦刚安顿下来，院里还敞亮着，正适合慢慢拾掇添景。' },
    { min: 2, name: '雅致田居', desc: '酒旗灯笼一挂，院子顿时有了烟火气，街坊路过都要多看两眼。' },
    { min: 5, name: '江南小筑', desc: '石桥花境、茶席灯影错落有致，已是十里八乡数得上的好院子。' },
    { min: 8, name: '诗画澄园', desc: '紫藤古桂、荷风亭影映成一画，周末常有城里人专程慕名来逛。' },
    { min: 12, name: '世外桃源', desc: '十二处景致齐备，四季风物皆入画中，真成了人人向往的澄园。' }
  ];

  const MILESTONES = [
    { id: 'm1', target: 3000, title: '站稳脚跟', rewardText: '解锁头像框「青竹纹框」', unlockCosmetic: { slot: 'frame', id: 'bamboo' } },
    { id: 'm2', target: 15000, title: '手头宽裕', rewardText: '解锁头像框「青瓷釉框」', unlockCosmetic: { slot: 'frame', id: 'celadon' } },
    { id: 'm3', target: 60000, title: '小有积蓄', rewardText: '解锁头像框「金桂暖框」', unlockCosmetic: { slot: 'frame', id: 'osmanthus' } },
    { id: 'm4', target: 200000, title: '澄园酒坊主', rewardText: '解锁头像框「酒坊朱印框」', unlockCosmetic: { slot: 'frame', id: 'crimson' } },
    { id: 'm5', target: 500000, title: '半步自由', rewardText: '澄园名声远播', unlockCosmetic: null },
    { id: 'm6', target: FREEDOM_GOAL, title: '财务自由', rewardText: '解锁头像框「庄主鎏金框」', unlockCosmetic: { slot: 'frame', id: 'gold' } }
  ];

  const CATEGORY_META = {
    veg: { name: '蔬菜', volatility: 0.24, seasonSwing: 0.28, floorRatio: 0.55, ceilingRatio: 1.85, note: '受天气影响大，起伏快' },
    fruit: { name: '鲜果', volatility: 0.16, seasonSwing: 0.34, floorRatio: 0.65, ceilingRatio: 1.95, note: '应季价平，反季与节前走高' },
    grain: { name: '主粮', volatility: 0.06, seasonSwing: 0.12, floorRatio: 0.88, ceilingRatio: 1.32, note: '耐存放，有最低收购价托底' },
    fish: { name: '水产', volatility: 0.14, seasonSwing: 0.26, floorRatio: 0.72, ceilingRatio: 1.85, note: '看水温时令，中秋年关走俏' },
    wine: { name: '自酿酒', volatility: 0.08, seasonSwing: 0.16, floorRatio: 0.90, ceilingRatio: 1.75, note: '越陈越值钱，过节需求旺' },
    supply: { name: '农资酒曲', volatility: 0, seasonSwing: 0, floorRatio: 1, ceilingRatio: 1, note: '平价常备物料' }
  };

  const ITEMS_BY_ID = {};
  CROPS.forEach(c => { ITEMS_BY_ID[c.id] = Object.assign({ itemType: 'crop' }, c); });
  FISH_SPECIES.forEach(f => { ITEMS_BY_ID[f.id] = Object.assign({ itemType: 'fish' }, f); });
  SUPPLIES.forEach(s => { ITEMS_BY_ID[s.id] = Object.assign({ itemType: 'supply' }, s); });
  WINE_RECIPES.forEach(w => { ITEMS_BY_ID[w.id] = Object.assign({ itemType: 'wine', category: 'wine', unit: '坛' }, w); });

  const GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  const ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];

  // 4 seasons x 18 days = 72-day monotonic Lunar & Solar calendar table aligned with real festivals
  const CALENDAR_TABLE = {
    spring: [
      { lunar: '正月初一', solar: '2月4日' },
      { lunar: '正月初六', solar: '2月9日' },
      { lunar: '正月十一', solar: '2月14日' },
      { lunar: '正月十五', solar: '2月18日' },
      { lunar: '正月廿一', solar: '2月24日' },
      { lunar: '正月廿六', solar: '3月1日' },
      { lunar: '二月初二', solar: '3月6日' },
      { lunar: '二月初七', solar: '3月11日' },
      { lunar: '二月十二', solar: '3月16日' },
      { lunar: '二月十七', solar: '3月21日' },
      { lunar: '二月廿二', solar: '3月26日' },
      { lunar: '二月廿七', solar: '3月31日' },
      { lunar: '三月初三', solar: '4月5日' },
      { lunar: '三月初八', solar: '4月10日' },
      { lunar: '三月十三', solar: '4月15日' },
      { lunar: '三月十八', solar: '4月20日' },
      { lunar: '三月廿三', solar: '4月25日' },
      { lunar: '三月廿八', solar: '4月30日' }
    ],
    summer: [
      { lunar: '四月初四', solar: '5月5日' },
      { lunar: '四月初九', solar: '5月10日' },
      { lunar: '四月十四', solar: '5月15日' },
      { lunar: '四月十九', solar: '5月20日' },
      { lunar: '四月廿四', solar: '5月25日' },
      { lunar: '四月廿九', solar: '5月30日' },
      { lunar: '五月初三', solar: '6月4日' },
      { lunar: '五月初五', solar: '6月6日' },
      { lunar: '五月十一', solar: '6月12日' },
      { lunar: '五月十六', solar: '6月17日' },
      { lunar: '五月廿一', solar: '6月22日' },
      { lunar: '五月廿六', solar: '6月27日' },
      { lunar: '六月初二', solar: '7月2日' },
      { lunar: '六月初七', solar: '7月7日' },
      { lunar: '六月十二', solar: '7月12日' },
      { lunar: '六月十七', solar: '7月17日' },
      { lunar: '六月廿二', solar: '7月22日' },
      { lunar: '六月廿七', solar: '7月27日' }
    ],
    autumn: [
      { lunar: '七月初四', solar: '8月3日' },
      { lunar: '七月初七', solar: '8月6日' },
      { lunar: '七月十二', solar: '8月11日' },
      { lunar: '七月十七', solar: '8月16日' },
      { lunar: '七月廿二', solar: '8月21日' },
      { lunar: '七月廿七', solar: '8月26日' },
      { lunar: '八月初三', solar: '9月1日' },
      { lunar: '八月初七', solar: '9月5日' },
      { lunar: '八月十一', solar: '9月9日' },
      { lunar: '八月十五', solar: '9月13日' },
      { lunar: '八月廿一', solar: '9月19日' },
      { lunar: '八月廿六', solar: '9月24日' },
      { lunar: '九月初二', solar: '9月30日' },
      { lunar: '九月初五', solar: '10月3日' },
      { lunar: '九月初七', solar: '10月5日' },
      { lunar: '九月初九', solar: '10月7日' },
      { lunar: '九月十七', solar: '10月15日' },
      { lunar: '九月廿五', solar: '10月23日' }
    ],
    winter: [
      { lunar: '十月初三', solar: '11月1日' },
      { lunar: '十月初九', solar: '11月7日' },
      { lunar: '十月十四', solar: '11月12日' },
      { lunar: '十月十九', solar: '11月17日' },
      { lunar: '十月廿四', solar: '11月22日' },
      { lunar: '十月廿九', solar: '11月27日' },
      { lunar: '冬月初五', solar: '12月3日' },
      { lunar: '冬月初十', solar: '12月8日' },
      { lunar: '冬月十五', solar: '12月13日' },
      { lunar: '冬月廿一', solar: '12月19日' },
      { lunar: '冬月廿四', solar: '12月22日' },
      { lunar: '冬月廿九', solar: '12月27日' },
      { lunar: '腊月初五', solar: '1月2日' },
      { lunar: '腊月初八', solar: '1月5日' },
      { lunar: '腊月十五', solar: '1月12日' },
      { lunar: '腊月廿八', solar: '1月25日' },
      { lunar: '腊月廿九', solar: '1月26日' },
      { lunar: '腊月三十', solar: '1月27日' }
    ]
  };

  function getGanZhiYear(yearNum) {
    // Year 1 = 丙午年 (2026)
    const idx = (42 + Math.max(0, (yearNum || 1) - 1)) % 60;
    return GAN[idx % 10] + ZHI[idx % 12] + '年';
  }

  function getCalendarInfo(yearNum, seasonIdx, dayInSeason) {
    const season = SEASONS[seasonIdx] || SEASONS[0];
    const list = CALENDAR_TABLE[season.id] || CALENDAR_TABLE.spring;
    const entry = list[Math.max(0, Math.min(list.length - 1, (dayInSeason || 1) - 1))];
    const solarYear = 2025 + (yearNum || 1) + (season.id === 'winter' && dayInSeason >= 13 ? 1 : 0);
    const ganZhi = getGanZhiYear(yearNum);
    return {
      ganZhi,
      lunarDate: entry.lunar,
      lunarFull: `${ganZhi} ${entry.lunar}`,
      solarYear,
      solarDate: entry.solar,
      solarFull: `${solarYear}年${entry.solar}`
    };
  }

  CY.DATA = {
    DAYS_PER_SEASON,
    FREEDOM_GOAL,
    SEASONS,
    FESTIVALS,
    WEATHERS,
    CROPS,
    FISH_SPECIES,
    SUPPLIES,
    WINE_RECIPES,
    AGING_TIERS,
    UPGRADES,
    COURTYARD_TIERS,
    MILESTONES,
    CATEGORY_META,
    ITEMS_BY_ID,
    getGanZhiYear,
    getCalendarInfo
  };
})(window);
