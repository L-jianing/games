(function (global) {
  'use strict';

  const CY = (global.Chengyuan = global.Chengyuan || {});

  const EVENT_POOL = [
    {
      id: 'neighbor_seeds',
      minStage: 0,
      maxStage: 2,
      iconId: 'tab_farm',
      title: '邻家林阿婆送来种子',
      desc: '林阿婆挎着竹篮从篱笆外经过，往院里递了两包自家留的种子和小曲：“刚来澄园种地不容易，拿去试试，别客气。”',
      condition: (s) => s.totalDays >= 2,
      choices: [
        {
          label: '道谢收下应季种子和小曲',
          effect: (api) => {
            const seasonId = CY.DATA.SEASONS[api.state.seasonIdx].id;
            const seasonalCrops = CY.DATA.CROPS.filter(c => c.seasons.includes(seasonId));
            const crop = seasonalCrops[0] || CY.DATA.CROPS[0];
            api.addSeed(crop.id, 4);
            api.addSupply('xiaoqu', 2);
            return `收下了 4 包${crop.shortName}种子和 2 包草本小曲。`;
          }
        },
        {
          label: '邀阿婆进院喝口茶，顺便聊聊镇上行情',
          effect: (api) => {
            api.addCash(160);
            api.addSupply('maiqu', 1);
            return '阿婆顺手买走一把院里顺出来的青菜，留下 ¥160 和一块古法麦曲。';
          }
        }
      ]
    },
    {
      id: 'old_boss_call',
      minStage: 0,
      maxStage: 5,
      iconId: 'ui_paper',
      title: '前同事发来消息',
      desc: '傍晚手机亮了一下，从前一个项目组的老领导发微信问：“最近组里人手紧，有空回来帮衬几个月不？”你抬头看了眼院子里的晚霞。',
      condition: (s) => s.totalDays >= 5,
      choices: [
        {
          label: '拍张院子照片发过去：“不回去了，地里活多着呢”',
          effect: (api) => {
            api.boostAllCrops(1);
            api.addCash(120);
            return '心里踏实不少，顺手把地全打理了一遍（作物进度 +1 天）；老同事还顺带转了 ¥120 托你寄点土产。';
          }
        },
        {
          label: '顺口问问公司下午茶要不要订点自家水果',
          effect: (api) => {
            const bonus = 240 + Math.round(api.getNetWorth() * 0.012);
            const capped = Math.min(1800, bonus);
            api.addCash(capped);
            return `没想到真订了两箱，对方直接转来 ¥${capped}。`;
          }
        }
      ]
    },
    {
      id: 'mountain_spring_blessing',
      minStage: 0,
      maxStage: 5,
      iconId: 'ui_water',
      title: '后山泉眼水势转旺',
      desc: '夜里下过一阵山雨，清早去后坡看水，山泉比平时清亮甘甜不少。拿来浇菜或者引去酒坊浸米都很合适。',
      condition: (s) => s.totalDays >= 4,
      choices: [
        {
          label: '引水顺着沟渠浇一遍田',
          effect: (api) => {
            api.boostAllCrops(1);
            return '地里喝足了清泉，所有在种作物生长进度 +1 天。';
          }
        },
        {
          label: '蓄两缸好水留给酒坊',
          effect: (api) => {
            api.addSupply('xiaoqu', 2);
            api.boostBrewing(1);
            return '酒缸借着好水发得顺，在酿进度 +1 天，顺手整理出 2 包备用的小曲。';
          }
        }
      ]
    },
    {
      id: 'brewing_master_visit',
      minStage: 0,
      maxStage: 4,
      iconId: 'tab_winery',
      title: '路过的绍兴老酒师',
      desc: '一位背着帆布包的老师傅在酒坊门口站了一会儿，闻了闻缸里的味道说：“水不错，曲也正。冬天落缸别急，开耙勤一点，酒才醇。”',
      condition: (s) => s.totalDays >= 6,
      choices: [
        {
          label: '留老师傅多聊几句，顺便跟他匀些好酒曲',
          effect: (api) => {
            api.addSupply('maiqu', 2);
            api.addSupply('daqu', 2);
            api.boostBrewing(1);
            return '得了 2 块古法麦曲和 2 块端午大曲，按他说的调了火候，在酿酒缸进度 +1 天。';
          }
        },
        {
          label: '煮碗热面招待他，老师傅回赠两坛陈基酒',
          effect: (api) => {
            api.addSupply('base_liquor', 2);
            api.addSupply('rocksugar', 3);
            return '老师傅临走留下 2 坛清香基酒和 3 斤老黄冰糖，正好留着泡果酒。';
          }
        }
      ]
    },
    {
      id: 'town_reporter',
      minStage: 1,
      maxStage: 5,
      iconId: 'ui_paper',
      title: '县融媒体的年轻人来采风',
      desc: '两个背着相机的年轻人路过澄园，想拍一段乡下种地酿酒的短片，问能不能在院子和酒坊取几个镜头。',
      condition: (s) => s.stats.totalEarned >= 1500,
      choices: [
        {
          label: '让他们拍，顺手倒两杯自酿果酒请他们尝',
          effect: (api) => {
            api.triggerCustomTrend({
              id: 'local_feature_' + api.state.totalDays,
              title: '县里短片播了澄园酒坊，手酿酒和鲜果问的人多了',
              targets: ['plum_wine', 'osmanthus_wine', 'strawberry_wine', 'yellow_wine', 'baijiu', 'strawberry', 'watermelon', 'tangerine'],
              mult: 1.35,
              daysLeft: 4
            });
            api.addCash(380);
            return '收了 ¥380 场地茶水费，接下来 4 天镇上问澄园果酒和鲜果的人明显多了，市价涨了约三成半。';
          }
        },
        {
          label: '只借院子拍空镜，收点场地费图个清静',
          effect: (api) => {
            const reward = Math.min(3600, 650 + Math.round(api.getNetWorth() * 0.03));
            api.addCash(reward);
            return `收了 ¥${reward} 场地费和几箱土特产订金，院子很快又恢复了安静。`;
          }
        }
      ]
    },
    {
      id: 'weekend_visitors',
      minStage: 1,
      maxStage: 5,
      iconId: 'ui_house',
      title: '周末来散心的城里一家人',
      desc: '难得天晴，几户人家开车绕到澄园门口，看着满院菜畦和澄潭，问能不能进来逛逛，带孩子看看鱼。',
      condition: (s) => s.totalDays >= 10 && s.weather !== 'rain' && s.weather !== 'coldsnap',
      choices: [
        {
          label: '让他们进院逛逛，按人头收点茶水体验费',
          effect: (api) => {
            const decorCount = CY.DATA.UPGRADES
              .filter(u => u.category === 'decor' && api.state.upgrades[u.id]).length;
            const bonus = decorCount * 180;
            const income = 420 + bonus;
            api.addCash(income);
            return `客人逛得很舒心，留下 ¥${income}${decorCount > 0 ? `（院里添置了 ${decorCount} 处景致，多给了 ¥${bonus} 茶水费）` : ''}。`;
          }
        },
        {
          label: '不收钱，让小朋友帮忙往塘里撒把鱼食',
          effect: (api) => {
            api.addSupply('fish_feed', 4);
            api.boostPond(1);
            return '塘里鱼吃得欢实（鱼塘成长进度 +1 天），家长临走还塞了 4 袋鱼料给你。';
          }
        }
      ]
    },
    {
      id: 'tavern_order',
      minStage: 1,
      maxStage: 5,
      iconId: 'ui_lantern',
      title: '古镇醉月楼掌柜上门收酒',
      desc: '古镇老酒馆的掌柜寻到院门口：“听熟客说你这儿照古法酿的酒干净，店里正缺压轴的好酒。手里要是有现货，我按市价一倍四五收。”',
      condition: (s) => s.cellar.length > 0 || (s.wineInventory && s.wineInventory.length > 0),
      choices: [
        {
          label: '挑一坛最值钱的，按 1.45 倍价钱卖给他',
          effect: (api) => {
            const res = api.sellBestWineAtMultiplier(1.45);
            if (!res) {
              api.addCash(300);
              return '架上酒刚巧卖完，掌柜先留下 ¥300 定金，嘱咐下次出坛留给他。';
            }
            return `把「${res.label}」以 ¥${res.price} 卖给了醉月楼掌柜。`;
          }
        },
        {
          label: '这批还想多陈些日子，留掌柜喝杯茶约下次',
          effect: (api) => {
            api.addCash(320);
            api.boostCellar(6);
            return '掌柜先付了 ¥320 预约定金；你顺手检点了地窖封泥，陈酿进度整体 +6 天。';
          }
        }
      ]
    },
    {
      id: 'vintage_collector',
      minStage: 2,
      maxStage: 5,
      iconId: 'ui_cellar',
      title: '爱藏老酒的老先生登门',
      desc: '一位提着布袋的老先生在院外打听：“听说这儿地窖里存着陶坛老熟的纯粮酒？要是有放得住年头的，我愿出市价一倍七五收一坛。”',
      condition: (s) => s.cellar.some(w => w.agedDays >= 18),
      choices: [
        {
          label: '从地窖抱出年份最久的那坛成交（1.75 倍价）',
          effect: (api) => {
            const res = api.sellOldestCellarWine(1.75);
            if (!res) {
              api.addCash(600);
              return '老先生留了张名片和 ¥600 订金，说过些日子再来。';
            }
            return `「${res.label}」卖出了 ¥${res.price}，老先生小心抱上了车。`;
          }
        },
        {
          label: '舍不得卖，倒小半杯请他品品，顺便求幅字',
          effect: (api) => {
            api.boostCellar(14);
            api.addCash(880);
            return '老先生喝完兴致很高，留下 ¥880 品酒礼金，地窖里存酒状态也更稳（陈酿 +14 天）。';
          }
        }
      ]
    },
    {
      id: 'county_agri_award',
      minStage: 2,
      maxStage: 5,
      iconId: 'ui_seal',
      title: '县农林站来发补助',
      desc: '县里年底摸排本地规范种养的家庭农场，你这片地按节气轮作、酒坊又做得实在，被评上了今年的示范园。',
      condition: (s) => s.stats.totalEarned >= 12000,
      choices: [
        {
          label: '直接领示范园补贴款',
          effect: (api) => {
            const grant = Math.min(8000, 1500 + Math.round(api.getNetWorth() * 0.04));
            api.addCash(grant);
            return `拿到了 ¥${grant} 农林补贴，直接打进了账上。`;
          }
        },
        {
          label: '借着名头在镇口摆三天开坛试喝摊',
          effect: (api) => {
            api.triggerCustomTrend({
              id: 'open_jar_fest_' + api.state.totalDays,
              title: '澄园开坛试喝引来不少熟客，全园货品价钱走高',
              targets: CY.MARKET.getTradableItems().map(i => i.id),
              mult: 1.25,
              daysLeft: 3
            });
            return '试喝摊围了不少街坊和外地客，未来 3 天全品类收价抬升 25%。';
          }
        }
      ]
    },
    {
      id: 'seasonal_harvest_fair',
      minStage: 0,
      maxStage: 5,
      iconId: 'tab_shop',
      title: '镇上逢九赶大集',
      desc: '今天镇口赶大集，十里八乡卖菜卖曲的都出来了，吆喝声隔着半条街都能听见。',
      condition: (s) => s.dayInSeason === 9 || s.dayInSeason === 15,
      choices: [
        {
          label: '趁便宜淘些酒曲、冰糖和鱼料',
          effect: (api) => {
            api.addSupply('xiaoqu', 2);
            api.addSupply('maiqu', 1);
            api.addSupply('rocksugar', 3);
            api.addSupply('fish_feed', 3);
            return '低价淘回草本小曲 2 包、古法麦曲 1 块、老黄冰糖 3 斤、鱼料 3 袋。';
          }
        },
        {
          label: '在集市口支个小桌卖鲜果茶，挣点零花',
          effect: (api) => {
            const gain = 260 + api.state.year * 180;
            api.addCash(gain);
            return `忙活了半天，收摊清点共赚了 ¥${gain}。`;
          }
        }
      ]
    },
    {
      id: 'lucky_koi_omen',
      minStage: 1,
      maxStage: 5,
      iconId: 'koi',
      title: '晨雾起，澄潭鱼跃',
      desc: '清早水面浮着一层薄雾，几条鱼接连跃出水面，水花落下来碎了一塘晨光。',
      condition: (s) => s.pond.some(p => p.speciesId),
      choices: [
        {
          label: '趁鱼口好，多撒一把鱼食',
          effect: (api) => {
            api.boostPond(2);
            return '塘里鱼抢食很积极，成长进度整体 +2 天。';
          }
        },
        {
          label: '在岸边站着看了会儿，顺手接个熟客订货电话',
          effect: (api) => {
            api.addCash(388);
            return '老熟客提前订了一批时令鲜货，先转来 ¥388。';
          }
        }
      ]
    }
  ];

  function getProgressStage(netWorth) {
    if (netWorth >= 200000) return 4;
    if (netWorth >= 60000) return 3;
    if (netWorth >= 15000) return 2;
    if (netWorth >= 3000) return 1;
    return 0;
  }

  function rollDailyEvent(gameState, netWorth) {
    const daysSince = gameState.totalDays - (gameState.lastEventDay || 0);
    if (daysSince < 3) return null;
    const chance = daysSince >= 6 ? 0.65 : 0.28;
    if (Math.random() > chance) return null;

    const stage = getProgressStage(netWorth);
    const candidates = EVENT_POOL.filter(ev => {
      if (stage < ev.minStage || stage > ev.maxStage) return false;
      if (gameState.recentEventIds && gameState.recentEventIds.includes(ev.id)) return false;
      if (ev.condition && !ev.condition(gameState)) return false;
      return true;
    });
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  CY.EVENTS = {
    EVENT_POOL,
    getProgressStage,
    rollDailyEvent
  };
})(window);
