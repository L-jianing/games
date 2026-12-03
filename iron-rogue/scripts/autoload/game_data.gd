extends Node

# ==============================================================================
# IRON ROGUE - Central Game Data & Match Configuration
# ==============================================================================

var match_config: Dictionary = {
	"tank_id": "standard",
	"map_id": "factory",
	"mode": "歼灭战",
	"difficulty": "老兵",
	"enemy_count": 24,
	"composition": "均衡混编",
	"mutators": ["空投争夺", "跳弹法则"]
}

const CHASSIS_LIST: Array[Dictionary] = [
	{
		"id": "scout", "name": "疾风轻坦",
		"desc": "贴地疾走，打完就跑，别被重炮蹭到就行。",
		"skill_name": "烟雾疾冲", "skill_cd": 7.0, "skill_desc": "高速冲刺并短暂无敌 0.8 秒",
		"hp": 110, "armor": 35, "speed": 225.0, "firepower": 45, "firerate": 78, "armor_stat": 35, "speed_stat": 94,
		"width": 14, "height": 18, "shield_regen": 1.0, "ignore_terrain": false,
		"colors": {"main": "#5ba8c8", "dark": "#2c647d", "light": "#b8e1f2", "track": "#1e242e", "tread": "#525d6e"}
	},
	{
		"id": "standard", "name": "铁拳主战",
		"desc": "耐造老伙计，能扛能打，什么改装路子都接得住。",
		"skill_name": "火力全开", "skill_cd": 10.0, "skill_desc": "3.5 秒内主炮射速与伤害暴涨 60%",
		"hp": 150, "armor": 50, "speed": 175.0, "firepower": 65, "firerate": 62, "armor_stat": 68, "speed_stat": 65,
		"width": 16, "height": 20, "shield_regen": 1.5, "ignore_terrain": false,
		"colors": {"main": "#5b8c5a", "dark": "#355734", "light": "#a9d4a8", "track": "#1e242e", "tread": "#525d6e"}
	},
	{
		"id": "heavy", "name": "重装堡垒",
		"desc": "两层钢板焊死，正面硬接炮弹不带眨眼，就是转弯慢。",
		"skill_name": "堡垒硬盾", "skill_cd": 11.0, "skill_desc": "瞬间回复 60% 护盾并展开 2.5 秒无敌力场",
		"hp": 220, "armor": 85, "speed": 132.0, "firepower": 82, "firerate": 42, "armor_stat": 96, "speed_stat": 38,
		"width": 20, "height": 22, "shield_regen": 2.0, "ignore_terrain": false,
		"colors": {"main": "#c8923e", "dark": "#7d561c", "light": "#f0d29c", "track": "#171b22", "tread": "#6b7585"}
	},
	{
		"id": "hover", "name": "磁浮幽灵",
		"desc": "无视流沙和冰面，贴地横移戏耍重炮，自带回盾。",
		"skill_name": "相位闪现", "skill_cd": 8.0, "skill_desc": "朝鼠标方向穿墙瞬移 170px 并震伤落点敌坦",
		"hp": 130, "armor": 65, "speed": 205.0, "firepower": 58, "firerate": 70, "armor_stat": 52, "speed_stat": 84,
		"width": 18, "height": 18, "shield_regen": 5.0, "ignore_terrain": true,
		"colors": {"main": "#9573b8", "dark": "#563c73", "light": "#d8c3ed", "track": "#151922", "tread": "#7cc4e4"}
	}
]

const TURRET_LIST: Array[Dictionary] = [
	{"id": "single", "name": "单管主炮", "color": "#d8dee8", "accent": "#7c8798", "damage": 24, "cooldown": 0.42, "bullet_speed": 460.0, "pellets": 1, "spread": 0.02, "pierce": 0, "splash": 0.0},
	{"id": "twin", "name": "双联速射", "color": "#7cc4e4", "accent": "#3a7ca5", "damage": 15, "cooldown": 0.24, "bullet_speed": 500.0, "pellets": 2, "spread": 0.04, "pierce": 0, "splash": 0.0},
	{"id": "gatling", "name": "加特林转管", "color": "#94d4f0", "accent": "#3a7ca5", "damage": 11, "cooldown": 0.11, "bullet_speed": 560.0, "pellets": 1, "spread": 0.10, "pierce": 0, "splash": 0.0},
	{"id": "howitzer", "name": "重型榴弹", "color": "#d97b43", "accent": "#8f471d", "damage": 48, "cooldown": 0.82, "bullet_speed": 370.0, "pellets": 1, "spread": 0.01, "pierce": 0, "splash": 72.0},
	{"id": "mortar", "name": "迫击连射", "color": "#e08b55", "accent": "#8f471d", "damage": 26, "cooldown": 0.72, "bullet_speed": 390.0, "pellets": 3, "spread": 0.24, "pierce": 0, "splash": 48.0},
	{"id": "shotgun", "name": "三联霰弹", "color": "#e5b769", "accent": "#9c6c24", "damage": 16, "cooldown": 0.58, "bullet_speed": 440.0, "pellets": 5, "spread": 0.34, "pierce": 0, "splash": 0.0},
	{"id": "laser", "name": "等离子炮", "color": "#c9a3e8", "accent": "#7a4da1", "damage": 40, "cooldown": 0.52, "bullet_speed": 740.0, "pellets": 1, "spread": 0.0, "pierce": 3, "splash": 0.0},
	{"id": "railgun", "name": "电磁轨道炮", "color": "#f4d597", "accent": "#b8822e", "damage": 62, "cooldown": 0.78, "bullet_speed": 920.0, "pellets": 1, "spread": 0.0, "pierce": 4, "splash": 0.0},
	{"id": "battleship", "name": "双管舰炮", "color": "#e5b769", "accent": "#8f471d", "damage": 38, "cooldown": 0.68, "bullet_speed": 480.0, "pellets": 2, "spread": 0.05, "pierce": 1, "splash": 52.0}
]

const TERRAIN_TILES: Array[Dictionary] = [
	{"id": "brick", "name": "废墟红砖", "effect": "可被炮弹逐步轰碎，打穿掩体开辟进攻路线。"},
	{"id": "steel", "name": "合金钢墙", "effect": "无法摧毁的硬掩体，携带跳弹时可借墙反弹盲射。"},
	{"id": "barrel", "name": "易燃油桶", "effect": "击中立刻剧烈殉爆，对周围敌我与砖墙造成高额范围伤害。"},
	{"id": "ice", "name": "极地坚冰", "effect": "低摩擦冰面，战车驶过会惯性飘移甩尾（磁浮底盘无视）。"},
	{"id": "bush", "name": "隐蔽草丛", "effect": "驶入后车身半透明隐蔽，敌方视野锁定距离大幅缩短。"},
	{"id": "water", "name": "深水河道", "effect": "阻挡战车通行但不阻挡炮弹，适合隔岸对轰与卡点。"},
	{"id": "mud", "name": "沼泽泥潭", "effect": "履带陷入后移速降低 40%（磁浮底盘无视减速）。"},
	{"id": "sand", "name": "荒漠沙地", "effect": "开阔沙地，视野通透，适合高速拉扯与远程对射。"}
]

const MAPS: Array[Dictionary] = [
	{
		"id": "factory", "name": "废弃兵工厂", "accent": "#d97b43",
		"tiles": ["brick", "ground", "steel", "ground", "brick", "barrel", "brick", "ground", "brick"],
		"weights": {"brick": 0.50, "steel": 0.18, "barrel": 0.16, "bush": 0.08, "mud": 0.08},
		"bias_slots": ["turret", "ammo"],
		"brief": "砖墙占大头但夹杂承重钢梁和零星油桶。能轰穿掩体硬推，也能卡钢梁换血，重炮与高爆图纸出货率最高。"
	},
	{
		"id": "alley", "name": "旧城巷道", "accent": "#a8b3c4",
		"tiles": ["steel", "ground", "steel", "brick", "ground", "bush", "steel", "ground", "brick"],
		"weights": {"steel": 0.52, "brick": 0.28, "bush": 0.12, "barrel": 0.08},
		"bias_slots": ["aux", "ammo"],
		"brief": "巷道以砸不烂的钢墙为主，夹杂能轰开的砖墙暗道和草丛死角。最适合跳弹盲射、贴脸霰弹和自动副炮。"
	},
	{
		"id": "oilfield", "name": "红沙油田", "accent": "#e5b769",
		"tiles": ["sand", "barrel", "sand", "brick", "sand", "steel", "barrel", "sand", "brick"],
		"weights": {"barrel": 0.34, "sand": 0.30, "brick": 0.24, "steel": 0.12},
		"bias_slots": ["core", "turret"],
		"brief": "开阔沙地配成片易燃油桶与残破矮墙，一炮点着直接连环炸飞一窝敌坦！盛产涡轮引擎与远程火力。"
	},
	{
		"id": "glacier", "name": "冰封港口", "accent": "#7cc4e4",
		"tiles": ["ice", "steel", "ice", "ice", "ground", "barrel", "steel", "ice", "ice"],
		"weights": {"ice": 0.48, "steel": 0.28, "barrel": 0.12, "brick": 0.12},
		"bias_slots": ["chassis", "ammo"],
		"brief": "大片打滑冰面穿插铁皮集装箱和油桶，甩尾漂移手感极爽！资源偏向高额护盾与液氮冰冻控场。"
	},
	{
		"id": "swamp", "name": "黑水湿地", "accent": "#7ec699",
		"tiles": ["bush", "mud", "bush", "brick", "bush", "mud", "bush", "brick", "ground"],
		"weights": {"bush": 0.42, "mud": 0.28, "brick": 0.22, "barrel": 0.08},
		"bias_slots": ["aux", "core"],
		"brief": "钻进大片草丛隐蔽打黑枪，但踩进泥潭会变慢！混搭砖墙可拆掩体，极易出无人机与游击套件。"
	},
	{
		"id": "bridge", "name": "断桥河谷", "accent": "#8fa8c8",
		"tiles": ["water", "ground", "water", "brick", "ground", "brick", "water", "steel", "water"],
		"weights": {"water": 0.36, "brick": 0.34, "steel": 0.20, "bush": 0.10},
		"bias_slots": ["ammo", "aux"],
		"brief": "炮弹能跨过河道但车开不过去，全靠中间通道拉扯卡点！两侧砖墙与钢柱混搭，专出破盾与哨戒。"
	},
	{
		"id": "mine", "name": "深井矿坑", "accent": "#d4a359",
		"tiles": ["brick", "brick", "steel", "ground", "barrel", "ground", "steel", "brick", "barrel"],
		"weights": {"brick": 0.44, "barrel": 0.26, "steel": 0.22, "mud": 0.08},
		"bias_slots": ["chassis", "turret"],
		"brief": "窄矿道配满地炸药桶与厚重岩壁，迎面相逢勇者胜！资源偏向冲撞铲、重榴弹和击杀自修核心。"
	},
	{
		"id": "scrapyard", "name": "报废车场", "accent": "#c9a3e8",
		"tiles": ["steel", "bush", "brick", "barrel", "ground", "ice", "brick", "mud", "steel"],
		"weights": {"steel": 0.22, "brick": 0.22, "bush": 0.16, "barrel": 0.16, "ice": 0.12, "mud": 0.12},
		"bias_slots": ["turret", "aux", "chassis", "ammo", "core"],
		"brief": "什么地形墙体都有一点的混搭乱斗场！没有单一套路限制，高稀有度传说改装卡爆率全面拉高！"
	}
]

const RARITY_RANK: Dictionary = {
	"初始": 0,
	"普通": 1,
	"稀有": 2,
	"史诗": 3,
	"传说": 4
}

# Total 74 Cards: 传说(6) + 史诗(12) + 稀有(24) + 普通(32)
# ~77% Tank Equipment (5 slots) + ~23% Tactical Timed/Debuff Items (slot="item")
const UPGRADE_CARDS: Array[Dictionary] = [
	# ==================== 传说 (6: 五大槽位全覆盖) ====================
	{"id": "leg_laser", "code": "LG-01", "title": "等离子激光塔", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "传说", "art": "laser", "turret_id": "laser", "desc": "瞬发高能穿透光束，一束光烤穿整排重甲！", "delta": {"firepower": 28, "firerate": 4, "armor": 0, "speed": 0}},
	{"id": "leg_battleship", "code": "LG-02", "title": "双管重型舰炮", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "传说", "art": "howitzer", "turret_id": "battleship", "desc": "双联大口径穿甲爆破炮，把战列舰主炮焊在车顶！", "delta": {"firepower": 34, "firerate": -2, "armor": 8, "speed": -2}},
	{"id": "leg_swarm", "code": "LG-03", "title": "蜂群微导巢", "slot": "aux", "slot_label": "副挂", "slot_icon": "slot_aux", "rarity": "传说", "art": "drone", "aux_id": "swarm", "desc": "定时放出两架武装自爆飞行器，双线追杀敌坦！", "delta": {"firepower": 24, "firerate": 14, "armor": 0, "speed": 0}},
	{"id": "leg_titan", "code": "LG-04", "title": "泰坦重甲壳", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "传说", "art": "armor", "chassis_mod": "titan", "desc": "巨幅扩容车体耐久与护盾上限，正面硬扛万炮！", "delta": {"firepower": 6, "firerate": 0, "armor": 36, "speed": 0}},
	{"id": "leg_cluster", "code": "LG-05", "title": "裂变追踪子母弹", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "传说", "art": "shotgun", "ammo_id": "cluster_homing", "desc": "自带锁定追踪，命中敌坦当场分裂 4 枚追踪破片！", "delta": {"firepower": 28, "firerate": 6, "armor": 0, "speed": 0}},
	{"id": "leg_fusion", "code": "LG-06", "title": "聚变超频炉", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "传说", "art": "nano", "core_id": "fusion", "desc": "全维度超频！火力、射速、移速与回盾全面暴涨！", "delta": {"firepower": 20, "firerate": 20, "armor": 14, "speed": 14}},

	# ==================== 史诗 (12: 5槽各2张 + 2张强力道具) ====================
	{"id": "ep_shotgun", "code": "EP-01", "title": "三联霰弹炮", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "史诗", "art": "shotgun", "turret_id": "shotgun", "desc": "贴脸五连喷，重甲也得碎成一地零件！", "delta": {"firepower": 22, "firerate": 6, "armor": 0, "speed": 4}},
	{"id": "ep_howitzer", "code": "EP-02", "title": "重型榴弹炮", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "史诗", "art": "howitzer", "turret_id": "howitzer", "desc": "一发入魂，方圆十米寸草不生，连砖墙一起掀翻！", "delta": {"firepower": 28, "firerate": -8, "armor": 4, "speed": 0}},
	{"id": "ep_sniper_aux", "code": "EP-03", "title": "激光拦截哨", "slot": "aux", "slot_label": "副挂", "slot_icon": "slot_aux", "rarity": "史诗", "art": "laser", "aux_id": "sniper_aux", "desc": "车顶全自动破甲激光副塔，超远距离自动点杀！", "delta": {"firepower": 18, "firerate": 16, "armor": 0, "speed": 0}},
	{"id": "ep_emp", "code": "EP-04", "title": "高压电磁脉冲塔", "slot": "aux", "slot_label": "副挂", "slot_icon": "slot_aux", "rarity": "史诗", "art": "cryo", "aux_id": "emp", "desc": "周期释放高压 EMP 冲击环，震伤并瘫痪周围敌坦！", "delta": {"firepower": 14, "firerate": 4, "armor": 14, "speed": 4}},
	{"id": "ep_phase", "code": "EP-05", "title": "幽灵相位甲", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "史诗", "art": "turbo", "chassis_mod": "phase", "desc": "超轻能量装甲，移速飙升且护盾高速自动再生！", "delta": {"firepower": 0, "firerate": 8, "armor": 20, "speed": 18}},
	{"id": "ep_ram", "code": "EP-06", "title": "重型冲撞铲", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "史诗", "art": "ram", "chassis_mod": "ram", "desc": "车头焊死重型撞角！踩油门直接把敌坦顶飞撞碎！", "delta": {"firepower": 14, "firerate": 0, "armor": 24, "speed": 8}},
	{"id": "ep_homing_heat", "code": "EP-07", "title": "热寻追踪弹", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "史诗", "art": "pierce", "ammo_id": "homing_heat", "desc": "强力拐弯追踪锁定目标，附带高爆灼烧溅射！", "delta": {"firepower": 20, "firerate": 6, "armor": 0, "speed": 0}},
	{"id": "ep_thermite", "code": "EP-08", "title": "铝热爆燃弹", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "史诗", "art": "howitzer", "ammo_id": "thermite", "desc": "每发炮弹附带大范围爆燃溅射与双倍破甲！", "delta": {"firepower": 22, "firerate": 4, "armor": 0, "speed": 0}},
	{"id": "ep_overdrive", "code": "EP-09", "title": "过载双发核心", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "史诗", "art": "laser", "core_id": "overdrive", "desc": "每开 3 炮自动触发一次双倍齐射，爆发拉满！", "delta": {"firepower": 16, "firerate": 16, "armor": 0, "speed": 4}},
	{"id": "ep_nano", "code": "EP-10", "title": "战地纳米自修", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "史诗", "art": "nano", "core_id": "nano", "desc": "越打越硬！每击毁一辆敌坦立刻回复耐久与护盾！", "delta": {"firepower": 0, "firerate": 6, "armor": 18, "speed": 8}},
	{"id": "ep_item_melt", "code": "IT-E1", "title": "全图护甲熔解", "slot": "item", "slot_label": "道具", "slot_icon": "crosshair", "rarity": "史诗", "art": "pierce", "item_id": "melt_armor", "desc": "立刻融毁全场所有敌坦护甲并造成重创！", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "ep_item_jam", "code": "IT-E2", "title": "EMP 敌军瘫痪", "slot": "item", "slot_label": "道具", "slot_icon": "slot_core", "rarity": "史诗", "art": "cryo", "item_id": "enemy_jam", "desc": "释放强干扰波：全场敌坦 8 秒内无法开火且减速！", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},

	# ==================== 稀有 (24: 18 均衡装备 + 6 道具) ====================
	{"id": "ra_twin", "code": "RA-01", "title": "双联速射炮", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "稀有", "art": "turbo", "turret_id": "twin", "desc": "双管交替泼水压制，打断敌方走位节奏！", "delta": {"firepower": 10, "firerate": 20, "armor": 0, "speed": 0}},
	{"id": "ra_gatling", "code": "RA-02", "title": "加特林转管炮", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "稀有", "art": "ciws", "turret_id": "gatling", "desc": "六管高速旋转扫射，把前方淹没在金属风暴里！", "delta": {"firepower": 12, "firerate": 28, "armor": 0, "speed": -2}},
	{"id": "ra_mortar", "code": "RA-03", "title": "迫击连射炮", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "稀有", "art": "howitzer", "turret_id": "mortar", "desc": "扇形齐射三枚小型高爆榴弹，群体洗地利器！", "delta": {"firepower": 18, "firerate": -4, "armor": 0, "speed": 0}},
	{"id": "ra_railgun", "code": "RA-04", "title": "电磁轨道狙", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "稀有", "art": "pierce", "turret_id": "railgun", "desc": "超音速电磁光柱贯穿整排敌坦，一枪串烧！", "delta": {"firepower": 26, "firerate": -6, "armor": 0, "speed": 0}},
	{"id": "ra_drone", "code": "RA-05", "title": "巡飞自爆蜂", "slot": "aux", "slot_label": "副挂", "slot_icon": "slot_aux", "rarity": "稀有", "art": "drone", "aux_id": "drone", "desc": "定时放出醒目武装飞行器，自动巡航追击爆破！", "delta": {"firepower": 14, "firerate": 8, "armor": 0, "speed": 0}},
	{"id": "ra_ciws", "code": "RA-06", "title": "近防自动机炮", "slot": "aux", "slot_label": "副挂", "slot_icon": "slot_aux", "rarity": "稀有", "art": "ciws", "aux_id": "ciws", "desc": "车顶加装自动哨戒机枪，近身敌坦露头就点射！", "delta": {"firepower": 10, "firerate": 16, "armor": 0, "speed": 0}},
	{"id": "ra_guard_laser", "code": "RA-07", "title": "护卫激光副塔", "slot": "aux", "slot_label": "副挂", "slot_icon": "slot_aux", "rarity": "稀有", "art": "laser", "aux_id": "sniper_aux", "desc": "自动锁定远程目标发射细束破甲激光点射！", "delta": {"firepower": 14, "firerate": 10, "armor": 0, "speed": 0}},
	{"id": "ra_reactive", "code": "RA-08", "title": "爆反装甲侧裙", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "稀有", "art": "armor", "chassis_mod": "reactive", "desc": "挨打瞬间反向炸开冲击波，震伤近身敌坦！", "delta": {"firepower": 0, "firerate": 0, "armor": 22, "speed": -2}},
	{"id": "ra_composite", "code": "RA-09", "title": "倾斜复合装甲", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "稀有", "art": "armor", "chassis_mod": "composite", "desc": "加焊复合钢板，车体耐久与护盾同步加厚！", "delta": {"firepower": 0, "firerate": 0, "armor": 20, "speed": 2}},
	{"id": "ra_light_ch", "code": "RA-10", "title": "碳纤竞速底盘", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "稀有", "art": "turbo", "chassis_mod": "light_track", "desc": "大幅减轻车体自重，移速飙升轻松绕后！", "delta": {"firepower": 0, "firerate": 6, "armor": 10, "speed": 18}},
	{"id": "ra_homing", "code": "RA-11", "title": "微导追踪弹", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "稀有", "art": "drone", "ammo_id": "homing", "desc": "炮弹自动拐弯追踪锁定目标，甩枪也能百发百中！", "delta": {"firepower": 12, "firerate": 6, "armor": 0, "speed": 0}},
	{"id": "ra_pierce", "code": "RA-12", "title": "穿甲破盾弹", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "稀有", "art": "pierce", "ammo_id": "pierce", "desc": "专治重甲铁疙瘩！打敌方护甲直接双倍破甲！", "delta": {"firepower": 16, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "ra_ricochet", "code": "RA-13", "title": "高爆跳弹核心", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "稀有", "art": "ricochet", "ammo_id": "ricochet", "desc": "管他躲哪，墙弹两下照样点名，越弹越疼！", "delta": {"firepower": 12, "firerate": 6, "armor": 0, "speed": 0}},
	{"id": "ra_cryo", "code": "RA-14", "title": "液氮冰冻弹", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "稀有", "art": "cryo", "ammo_id": "cryo", "desc": "炮弹带寒霜，打中就冻成慢动作靶子！", "delta": {"firepower": 8, "firerate": 8, "armor": 0, "speed": 0}},
	{"id": "ra_turbo", "code": "RA-15", "title": "涡轮增压引擎", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "稀有", "art": "turbo", "core_id": "turbo", "desc": "把油门焊死！走位快到敌炮锁不住！", "delta": {"firepower": 0, "firerate": 12, "armor": 0, "speed": 20}},
	{"id": "ra_optics", "code": "RA-16", "title": "光学火控芯片", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "稀有", "art": "pierce", "core_id": "optics", "desc": "精准火控校准，全武器伤害与弹速显著提升！", "delta": {"firepower": 18, "firerate": 10, "armor": 0, "speed": 0}},
	{"id": "ra_capacitor", "code": "RA-17", "title": "超导护盾电容", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "稀有", "art": "armor", "core_id": "capacitor", "desc": "护盾上限与自动充能速度大幅强化！", "delta": {"firepower": 0, "firerate": 6, "armor": 22, "speed": 4}},
	{"id": "ra_autoloader", "code": "RA-18", "title": "液压装弹机", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "稀有", "art": "ciws", "core_id": "autoloader", "desc": "机械臂极限供弹，全主炮装填时间大幅缩减！", "delta": {"firepower": 6, "firerate": 22, "armor": 0, "speed": 0}},
	{"id": "ra_item_invuln", "code": "IT-R1", "title": "超频无敌护盾", "slot": "item", "slot_label": "道具", "slot_icon": "shield", "rarity": "稀有", "art": "armor", "item_id": "invuln_10", "desc": "激活 10 秒绝对无敌力场并瞬间拉满全部护盾！", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "ra_item_fury", "code": "IT-R2", "title": "狂暴火力插件", "slot": "item", "slot_label": "道具", "slot_icon": "slot_turret", "rarity": "稀有", "art": "howitzer", "item_id": "fury_12", "desc": "限时 12 秒：全武器伤害与射速飙升 50%！", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "ra_item_frost", "code": "IT-R3", "title": "全图冰霜风暴", "slot": "item", "slot_label": "道具", "slot_icon": "slot_ammo", "rarity": "稀有", "art": "cryo", "item_id": "frost_12", "desc": "限时 12 秒：冻结全场敌坦，移速暴跌 60%！", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "ra_item_haste", "code": "IT-R4", "title": "氮气加速罐", "slot": "item", "slot_label": "道具", "slot_icon": "slot_core", "rarity": "稀有", "art": "turbo", "item_id": "haste_12", "desc": "限时 12 秒：战车移速 +45%，穿梭弹幕如入无人之境！", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "ra_item_repair", "code": "IT-R5", "title": "空投大修包", "slot": "item", "slot_label": "道具", "slot_icon": "shield", "rarity": "稀有", "art": "nano", "item_id": "big_repair", "desc": "立刻回复 80% 车体耐久与全部护盾，并附赠经验！", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "ra_item_weaken", "code": "IT-R6", "title": "火控干扰弹", "slot": "item", "slot_label": "道具", "slot_icon": "crosshair", "rarity": "稀有", "art": "ricochet", "item_id": "enemy_slowfire", "desc": "限时 12 秒：干扰敌方雷达，敌坦射速减半！", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},

	# ==================== 普通 (32: 24 装备 + 8 道具) ====================
	{"id": "cm_t1", "code": "CM-01", "title": "精炼炮管", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "普通", "art": "pierce", "turret_id": "single", "desc": "打磨内膛膛线，主炮伤害小幅提升。", "delta": {"firepower": 10, "firerate": 2, "armor": 0, "speed": 0}},
	{"id": "cm_t2", "code": "CM-02", "title": "轻型速射炮", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "普通", "art": "turbo", "turret_id": "single", "desc": "减轻炮闩重量，装填节奏更顺手。", "delta": {"firepower": 4, "firerate": 10, "armor": 0, "speed": 0}},
	{"id": "cm_t3", "code": "CM-03", "title": "加厚炮盾", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "普通", "art": "armor", "turret_id": "single", "desc": "炮塔正面加焊防盾，攻防兼顾。", "delta": {"firepower": 6, "firerate": 0, "armor": 8, "speed": 0}},
	{"id": "cm_t4", "code": "CM-04", "title": "稳像仪炮塔", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "普通", "art": "ricochet", "turret_id": "single", "desc": "移动中炮口更稳，伤害与射速均衡提升。", "delta": {"firepower": 7, "firerate": 7, "armor": 0, "speed": 0}},
	{"id": "cm_t5", "code": "CM-05", "title": "制退器主炮", "slot": "turret", "slot_label": "主炮", "slot_icon": "slot_turret", "rarity": "普通", "art": "howitzer", "turret_id": "single", "desc": "炮口加装制退器，装药更足威力更大。", "delta": {"firepower": 12, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "cm_x1", "code": "CM-06", "title": "轻型机枪塔", "slot": "aux", "slot_label": "副挂", "slot_icon": "slot_aux", "rarity": "普通", "art": "ciws", "aux_id": "ciws", "desc": "车顶装配小型自动机枪，补充近身火力。", "delta": {"firepower": 5, "firerate": 8, "armor": 0, "speed": 0}},
	{"id": "cm_x2", "code": "CM-07", "title": "侦察小蜂", "slot": "aux", "slot_label": "副挂", "slot_icon": "slot_aux", "rarity": "普通", "art": "drone", "aux_id": "drone", "desc": "定时放出一架轻型自爆飞行器袭扰敌坦。", "delta": {"firepower": 6, "firerate": 4, "armor": 0, "speed": 2}},
	{"id": "cm_x3", "code": "CM-08", "title": "近程脉冲器", "slot": "aux", "slot_label": "副挂", "slot_icon": "slot_aux", "rarity": "普通", "art": "cryo", "aux_id": "emp", "desc": "周期释放小型电磁环，推开并减速贴脸敌坦。", "delta": {"firepower": 4, "firerate": 0, "armor": 6, "speed": 2}},
	{"id": "cm_x4", "code": "CM-09", "title": "同轴副机枪", "slot": "aux", "slot_label": "副挂", "slot_icon": "slot_aux", "rarity": "普通", "art": "ciws", "aux_id": "ciws", "desc": "自动锁定近距敌坦连续点射。", "delta": {"firepower": 6, "firerate": 6, "armor": 0, "speed": 0}},
	{"id": "cm_c1", "code": "CM-10", "title": "铆接钢板", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "普通", "art": "armor", "chassis_mod": "composite", "desc": "车身铆接额外钢板，提升护盾与耐久。", "delta": {"firepower": 0, "firerate": 0, "armor": 12, "speed": 0}},
	{"id": "cm_c2", "code": "CM-11", "title": "宽幅履带", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "普通", "art": "turbo", "chassis_mod": "light_track", "desc": "增大履带抓地力，机动速度更轻快。", "delta": {"firepower": 0, "firerate": 0, "armor": 4, "speed": 10}},
	{"id": "cm_c3", "code": "CM-12", "title": "简易防撞杠", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "普通", "art": "ram", "chassis_mod": "ram", "desc": "车头加焊工字钢，近距离可撞伤敌坦。", "delta": {"firepower": 5, "firerate": 0, "armor": 10, "speed": 0}},
	{"id": "cm_c4", "code": "CM-13", "title": "减重铝合金架", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "普通", "art": "turbo", "chassis_mod": "light_track", "desc": "车体轻量化改造，走位更灵活。", "delta": {"firepower": 0, "firerate": 4, "armor": 0, "speed": 12}},
	{"id": "cm_c5", "code": "CM-14", "title": "沙袋围挡", "slot": "chassis", "slot_label": "底盘", "slot_icon": "slot_chassis", "rarity": "普通", "art": "armor", "chassis_mod": "composite", "desc": "土法防炮沙袋，扎实加厚车体护甲。", "delta": {"firepower": 0, "firerate": 0, "armor": 14, "speed": -2}},
	{"id": "cm_a1", "code": "CM-15", "title": "钨芯弹头", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "普通", "art": "pierce", "ammo_id": "pierce", "desc": "换装钨合金弹芯，破甲效率大幅提升。", "delta": {"firepower": 10, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "cm_a2", "code": "CM-16", "title": "橡胶跳弹壳", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "普通", "art": "ricochet", "ammo_id": "ricochet", "desc": "炮弹撞钢墙可反弹，拐角也能蹭伤害。", "delta": {"firepower": 6, "firerate": 4, "armor": 0, "speed": 0}},
	{"id": "cm_a3", "code": "CM-17", "title": "冷气减速弹", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "普通", "art": "cryo", "ammo_id": "cryo", "desc": "命中敌坦附带短时寒气减速效果。", "delta": {"firepower": 4, "firerate": 6, "armor": 0, "speed": 0}},
	{"id": "cm_a4", "code": "CM-18", "title": "简易导引弹", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "普通", "art": "drone", "ammo_id": "homing", "desc": "基础自动追踪弹头，可轻微拐弯咬住目标。", "delta": {"firepower": 6, "firerate": 4, "armor": 0, "speed": 0}},
	{"id": "cm_a5", "code": "CM-19", "title": "加量发射药", "slot": "ammo", "slot_label": "弹药", "slot_icon": "slot_ammo", "rarity": "普通", "art": "howitzer", "ammo_id": "thermite", "desc": "多塞两勺火药，弹头落地带小范围火星溅射。", "delta": {"firepower": 10, "firerate": 2, "armor": 0, "speed": 0}},
	{"id": "cm_k1", "code": "CM-20", "title": "散热风扇", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "普通", "art": "ciws", "core_id": "autoloader", "desc": "加速炮管冷却，射击频率更流畅。", "delta": {"firepower": 0, "firerate": 12, "armor": 0, "speed": 0}},
	{"id": "cm_k2", "code": "CM-21", "title": "高标号柴油", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "普通", "art": "turbo", "core_id": "turbo", "desc": "引擎动力微涨，行进与转向更轻快。", "delta": {"firepower": 0, "firerate": 4, "armor": 0, "speed": 12}},
	{"id": "cm_k3", "code": "CM-22", "title": "机械瞄准镜", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "普通", "art": "pierce", "core_id": "optics", "desc": "校准弹道，炮弹初速与伤害同步提升。", "delta": {"firepower": 10, "firerate": 4, "armor": 0, "speed": 0}},
	{"id": "cm_k4", "code": "CM-23", "title": "备用蓄电池", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "普通", "art": "armor", "core_id": "capacitor", "desc": "扩充护盾容量，加快脱离战斗后的回盾速度。", "delta": {"firepower": 0, "firerate": 0, "armor": 12, "speed": 2}},
	{"id": "cm_k5", "code": "CM-24", "title": "战地工具箱", "slot": "core", "slot_label": "核心", "slot_icon": "slot_core", "rarity": "普通", "art": "nano", "core_id": "nano", "desc": "击毁敌坦顺手捡零件，微量回复耐久与护盾。", "delta": {"firepower": 0, "firerate": 2, "armor": 8, "speed": 4}},
	{"id": "cm_item_1", "code": "IT-C1", "title": "应急焊枪", "slot": "item", "slot_label": "道具", "slot_icon": "wrench", "rarity": "普通", "art": "nano", "item_id": "small_repair", "desc": "立刻修复 45 点车体耐久并补满 50% 护盾。", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "cm_item_2", "code": "IT-C2", "title": "护盾电池组", "slot": "item", "slot_label": "道具", "slot_icon": "shield", "rarity": "普通", "art": "armor", "item_id": "shield_full", "desc": "瞬间拉满全部护盾并永久增加 15 点护盾上限。", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "cm_item_3", "code": "IT-C3", "title": "速射药剂", "slot": "item", "slot_label": "道具", "slot_icon": "slot_turret", "rarity": "普通", "art": "ciws", "item_id": "fury_8", "desc": "限时 8 秒：主炮火力与射速提升 35%。", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "cm_item_4", "code": "IT-C4", "title": "烟雾减速幕", "slot": "item", "slot_label": "道具", "slot_icon": "slot_ammo", "rarity": "普通", "art": "cryo", "item_id": "frost_8", "desc": "限时 8 秒：全场敌坦移速降低 45%。", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "cm_item_5", "code": "IT-C5", "title": "燃油助推器", "slot": "item", "slot_label": "道具", "slot_icon": "slot_core", "rarity": "普通", "art": "turbo", "item_id": "haste_8", "desc": "限时 8 秒：战车移速提升 35%。", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "cm_item_6", "code": "IT-C6", "title": "经验数据盘", "slot": "item", "slot_label": "道具", "slot_icon": "card", "rarity": "普通", "art": "laser", "item_id": "xp_boost", "desc": "立刻获得 50% 升级经验并永久增加 1 次重抽。", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "cm_item_7", "code": "IT-C7", "title": "信号杂波器", "slot": "item", "slot_label": "道具", "slot_icon": "crosshair", "rarity": "普通", "art": "ricochet", "item_id": "enemy_slowfire", "desc": "限时 10 秒：降低全场敌坦射击频率。", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}},
	{"id": "cm_item_8", "code": "IT-C8", "title": "震荡闪光雷", "slot": "item", "slot_label": "道具", "slot_icon": "slot_aux", "rarity": "普通", "art": "howitzer", "item_id": "clear_bullets", "desc": "清除当前屏幕内所有敌方炮弹并震伤近敌。", "delta": {"firepower": 0, "firerate": 0, "armor": 0, "speed": 0}}
]

const BRIEF_TIPS: Dictionary = {
	"歼灭战": "清空全部波次再干翻终极 Boss，干脆利落！",
	"无尽狂潮": "敌人越刷越疯，看你的终极改装车能扛几波！",
	"死守塔台": "守住中央基地信号塔，敌坦会分路包抄强拆！",
	"新兵": "敌坦反应慢、护甲薄，进来爽割草找手感。",
	"老兵": "标准硬仗！敌坦自带护甲，会找掩体卡视角。",
	"王牌": "敌坦射速与护甲大幅提高，高等级精英成群出动！",
	"噩梦": "全员厚甲+高火力，没成型神装活不过三分钟！",
	"均衡混编": "轻重坦搭配出场，什么套路都能试。",
	"轻坦蜂群": "满屏高速小车贴脸冲锋，带霰弹和副炮爽清屏！",
	"重甲铁壁": "全是双层厚甲铁疙瘩，不拿破甲弹打不动！",
	"远程炮阵": "敌坦偏爱远距离齐射狙击，逼你绕后突袭。",
	"空投争夺": "战场定时刷出军火维修箱，撞上即补血加经验！",
	"跳弹法则": "全场炮弹撞墙必反弹，拐角盲射一发入魂。",
	"战争迷雾": "视野外昏暗难辨，全靠雷达红点听声辨位！",
	"极速爽局": "经验翻倍、升级飞快，迅速焊出究极怪兽车！"
}

const SYNERGIES: Array[Dictionary] = [
	{"id": "ricochet_storm", "tier": 2, "name": "弹幕风暴", "req": "三联霰弹/加特林 + 跳弹弹药", "desc": "子弹弹射 +2 次，每次弹射伤害额外 +30% 并迸发金火花！"},
	{"id": "shatter_ice", "tier": 2, "name": "碎冰爆破", "req": "等离子激光/轨道狙 + 液氮冰冻弹", "desc": "命中冰冻敌坦造成 2 倍伤害并触发 110px 冰霜爆破环！"},
	{"id": "scorched_earth", "tier": 2, "name": "焦土洗地", "req": "榴弹/迫击/舰炮 + 铝热爆燃弹", "desc": "爆炸溅射范围 +55%、爆炸伤害 +25% 并引燃火环！"},
	{"id": "skynet_swarm", "tier": 2, "name": "天网蜂群", "req": "巡飞蜂/蜂群巢 + 任意追踪弹", "desc": "飞行器冷却 -50%、移速提升且爆炸伤害 +45%！"},
	{"id": "iron_juggernaut", "tier": 2, "name": "重装战神", "req": "冲撞铲/泰坦重甲 + 战地纳米自修", "desc": "冲撞伤害翻倍，撞击敌坦炸开冲击波并回复 12 血 + 10 盾！"},
	{"id": "overclock_beam", "tier": 3, "name": "超频湮灭", "req": "激光/轨道狙 + 激光副塔 + 过载/聚变核心", "desc": "【3件套】激光加粗为紫金毁灭光柱，伤害 +60%，副塔冷却 -35%！"},
	{"id": "iron_citadel", "tier": 3, "name": "钢铁堡垒", "req": "榴弹/舰炮 + 泰坦/爆反底盘 + 电容/聚变核心", "desc": "【3件套】承伤 -25%、回盾 +8/s，每 4 秒释放护盾震荡波！"}
]

const BOSS_TITLES: Dictionary = {
	"factory": "铁砧领主 · MK-IX",
	"alley": "暗巷屠夫 · MK-IX",
	"oilfield": "赤焰巨兽 · MK-IX",
	"glacier": "极光战舰 · MK-IX",
	"swamp": "黑水魔像 · MK-IX",
	"bridge": "断桥要塞 · MK-IX",
	"mine": "深井钻机 · MK-IX",
	"scrapyard": "废土霸王 · MK-IX"
}

const ACHIEVEMENTS_LIST: Array[Dictionary] = [
	{"id": "first_blood", "name": "首战告捷", "desc": "击毁第 1 辆敌方坦克", "icon": "skull"},
	{"id": "kill_15", "name": "钢铁收割机", "desc": "单局内击毁 15 辆敌方坦克", "icon": "skull"},
	{"id": "kill_40", "name": "战区梦魇", "desc": "单局内击毁 40 辆敌方坦克", "icon": "skull"},
	{"id": "total_100", "name": "百战老兵", "desc": "历史累计击毁 100 辆敌方坦克", "icon": "skull"},
	{"id": "armor_breaker", "name": "铁皮罐头", "desc": "累计击碎 5 辆敌方坦克的护甲", "icon": "shield"},
	{"id": "armor_50", "name": "开罐大师", "desc": "历史累计击碎 50 次敌方护甲", "icon": "shield"},
	{"id": "barrel_artist", "name": "油桶艺术家", "desc": "引爆易燃油桶并炸伤敌方坦克", "icon": "crosshair"},
	{"id": "skill_user", "name": "王牌操作", "desc": "在战斗中使用 3 次战车专属主动技能", "icon": "slot_core"},
	{"id": "lock_kill", "name": "精准点名", "desc": "击毁 1 辆已被锁定的敌方坦克", "icon": "crosshair"},
	{"id": "synergy_first", "name": "化学反应", "desc": "单局内成功激活任意 1 项装备羁绊", "icon": "card"},
	{"id": "full_loadout", "name": "五槽满改", "desc": "单局内将主炮/副挂/底盘/弹药/核心全部装满", "icon": "wrench"},
	{"id": "legendary_get", "name": "神装出炉", "desc": "装备任意 1 件传说品质改装件", "icon": "trophy"},
	{"id": "collector_3", "name": "军火商", "desc": "使用重抽并装备 1 张传说改装卡", "icon": "card"},
	{"id": "item_master", "name": "战术大师", "desc": "单局内使用 2 次随机战地道具卡", "icon": "slot_aux"},
	{"id": "level_5", "name": "王牌车长", "desc": "单局内战车升级达到 LV.5", "icon": "levelup_dark"},
	{"id": "level_8", "name": "终极战车", "desc": "单局内战车升级达到 LV.8", "icon": "levelup_dark"},
	{"id": "wave_5", "name": "屹立不倒", "desc": "在任意战区推进到第 5 波", "icon": "tank_mini"},
	{"id": "endless_10", "name": "无尽传奇", "desc": "在无尽狂潮模式推进到第 10 波", "icon": "tank_mini"},
	{"id": "boss_slayer", "name": "巨兽终结者", "desc": "击毁 1 辆战区终极 Boss 坦克", "icon": "trophy"},
	{"id": "victory", "name": "战区清道夫", "desc": "赢得一场歼灭战或死守塔台胜利", "icon": "trophy"},
	{"id": "tower_guard", "name": "铜墙铁壁", "desc": "赢得死守塔台胜利且信号塔耐久高于 70%", "icon": "shield"},
	{"id": "nightmare_clear", "name": "噩梦征服者", "desc": "在噩梦难度下赢得一场对局", "icon": "trophy"},
	{"id": "fog_walker", "name": "暗夜猎手", "desc": "开启「战争迷雾」赢得一场胜利", "icon": "map"},
	{"id": "hover_ace", "name": "磁浮舞者", "desc": "驾驶磁浮幽灵赢得一场胜利", "icon": "tank_mini"}
]

func get_chassis(id: String) -> Dictionary:
	for c in CHASSIS_LIST:
		if c.id == id:
			return c
	return CHASSIS_LIST[1]

func get_turret(id: String) -> Dictionary:
	for t in TURRET_LIST:
		if t.id == id:
			return t
	return TURRET_LIST[0]

func get_map(id: String) -> Dictionary:
	for m in MAPS:
		if m.id == id:
			return m
	return MAPS[0]

func get_card(id: String) -> Dictionary:
	for c in UPGRADE_CARDS:
		if c.id == id:
			return c
	return UPGRADE_CARDS[0]

func get_synergy(id: String) -> Dictionary:
	for s in SYNERGIES:
		if s.id == id:
			return s
	return {}

func evaluate_synergies(p_state: Dictionary, has_ricochet_mut: bool = false) -> Array[String]:
	var tu: String = str(p_state.get("turret_id", ""))
	var am: String = str(p_state.get("ammo_id", ""))
	var au: String = str(p_state.get("aux_id", ""))
	var chm: String = str(p_state.get("chassis_mod", ""))
	var co: String = str(p_state.get("core_id", ""))
	var active: Array[String] = []
	if (tu == "shotgun" or tu == "gatling") and (am == "ricochet" or has_ricochet_mut):
		active.append("ricochet_storm")
	if (tu == "laser" or tu == "railgun") and am == "cryo":
		active.append("shatter_ice")
	if (tu == "howitzer" or tu == "mortar" or tu == "battleship") and (am == "thermite" or am == "homing_heat"):
		active.append("scorched_earth")
	if (au == "drone" or au == "swarm") and (am == "homing" or am == "homing_heat" or am == "cluster_homing"):
		active.append("skynet_swarm")
	if (chm == "ram" or chm == "titan") and co == "nano":
		active.append("iron_juggernaut")
	# 3-piece ultimate synergies
	if (tu == "laser" or tu == "railgun") and au == "sniper_aux" and (co == "overdrive" or co == "fusion"):
		active.append("overclock_beam")
	if (tu == "howitzer" or tu == "battleship") and (chm == "titan" or chm == "reactive") and (co == "capacitor" or co == "fusion"):
		active.append("iron_citadel")
	return active

func simulate_card_synergies(card: Dictionary, p_state: Dictionary, has_ricochet_mut: bool = false) -> Dictionary:
	var before := evaluate_synergies(p_state, has_ricochet_mut)
	if str(card.slot) == "item":
		return {"newly_activated": [], "broken": []}
	var sim := p_state.duplicate(true)
	if card.has("turret_id"): sim["turret_id"] = card["turret_id"]
	if card.has("ammo_id"): sim["ammo_id"] = card["ammo_id"]
	if card.has("aux_id"): sim["aux_id"] = card["aux_id"]
	if card.has("chassis_mod"): sim["chassis_mod"] = card["chassis_mod"]
	if card.has("core_id"): sim["core_id"] = card["core_id"]
	var after := evaluate_synergies(sim, has_ricochet_mut)
	var newly: Array[String] = []
	for sid in after:
		if not before.has(sid):
			newly.append(sid)
	var broken: Array[String] = []
	for sid in before:
		if not after.has(sid):
			broken.append(sid)
	return {"newly_activated": newly, "broken": broken}
