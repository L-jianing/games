extends Control

signal return_to_lobby
signal return_to_menu

const UpgradeModalScript = preload("res://scripts/ui/upgrade_modal.gd")
const HelpModalScript = preload("res://scripts/ui/help_modal.gd")
const SettingsModalScript = preload("res://scripts/ui/settings_modal.gd")

const TILE_SIZE := 48
const GRID_W := 24
const GRID_H := 14
const WORLD_W := TILE_SIZE * GRID_W # 1152
const WORLD_H := TILE_SIZE * GRID_H # 672

# World state
var _world_origin := Vector2.ZERO
var _grid: Array = [] # [y][x] = {type, hp}
var _mutators: Array = []
var _map_data: Dictionary = {}
var _diff_mult := 1.0

# Player state
var _p: Dictionary = {}
var _fire_cd := 0.0
var _aux_cd := 0.0
var _ram_cd := 0.0
var _skill_cd := 0.0
var _skill_uses := 0
var _items_used := 0
var _recoil := 0.0
var _tread_timer := 0.0
var _shake := 0.0
var _rerolls_left := 3
var _active_synergies: Dictionary = {}

# Entities
var _enemies: Array[Dictionary] = []
var _bullets: Array[Dictionary] = []
var _beams: Array[Dictionary] = []
var _drones: Array[Dictionary] = []
var _pickups: Array[Dictionary] = []
var _particles: Array[Dictionary] = []
var _floats: Array[Dictionary] = []
var _craters: Array[Dictionary] = []
var _tread_marks: Array[Dictionary] = []
var _rings: Array[Dictionary] = [] # Expanding visual shockwave rings (frost shatter, scorched fire, citadel pulse)
var _citadel_cd := 4.0

# Boss UI Nodes
var _boss_bar_panel: PanelContainer
var _lbl_boss_name: Label
var _bar_boss_ar: ProgressBar
var _bar_boss_hp: ProgressBar
var _lbl_skill: Label
var _lbl_hud_synergy: Label
var _settings_overlay: Control = null

# Combat assist & Timed buffs/debuffs
var _auto_fire := false
var _locked_enemy: Dictionary = {}
var _lock_spin := 0.0
var _buffs: Dictionary = {
	"fury": 0.0,
	"haste": 0.0,
	"invuln": 0.0,
	"enemy_frost": 0.0,
	"enemy_jam": 0.0,
	"enemy_slowfire": 0.0
}

# Wave & Mode
var _mode := "歼灭战"
var _wave := 1
var _total_waves := 5
var _enemies_to_spawn := 0
var _spawn_timer := 0.0
var _pickup_timer := 6.0
var _kills := 0
var _tower_hp := 300.0
var _tower_max_hp := 300.0
var _game_over := false
var _paused_overlay: Node = null
var _upgrade_overlay: Node = null
var _help_overlay: Control = null

# HUD Nodes
var _lbl_wave: Label
var _lbl_kills: Label
var _lbl_tower: Label
var _lbl_buffs: Label
var _btn_autofire: Button
var _lbl_lv: Label
var _lbl_hp: Label
var _bar_hp: ProgressBar
var _lbl_sh: Label
var _bar_sh: ProgressBar
var _lbl_xp: Label
var _bar_xp: ProgressBar
var _hud_slots: Dictionary = {}
var _radar_ctrl: Control
var _world_canvas: Control

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_world_canvas = Control.new()
	_world_canvas.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_world_canvas.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	_world_canvas.show_behind_parent = true
	_world_canvas.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_world_canvas.draw.connect(_draw_world_pixels)
	add_child(_world_canvas)
	_init_match()
	_build_hud()
	_set_battle_cursor(true)
	_start_wave(1)

func _exit_tree() -> void:
	_set_battle_cursor(false)

func _set_battle_cursor(active: bool) -> void:
	if active:
		Input.set_custom_mouse_cursor(PixelArt.get_crosshair_cursor(not _locked_enemy.is_empty()), Input.CURSOR_ARROW, Vector2(12, 12))
	else:
		Input.set_custom_mouse_cursor(null)

func _init_match() -> void:
	var cfg := GameData.match_config
	_mode = cfg["mode"]
	_mutators = cfg["mutators"].duplicate()
	_map_data = GameData.get_map(cfg["map_id"])

	match cfg["difficulty"]:
		"新兵": _diff_mult = 0.75
		"老兵": _diff_mult = 1.0
		"王牌": _diff_mult = 1.35
		"噩梦": _diff_mult = 1.75

	var total_e: int = int(cfg["enemy_count"])
	_total_waves = maxi(3, int(round(total_e / 5.0)))

	var ch := GameData.get_chassis(cfg["tank_id"])
	_p = {
		"pos": Vector2(WORLD_W * 0.5, WORLD_H * 0.5 + (64.0 if _mode == "死守塔台" else 0.0)),
		"vel": Vector2.ZERO,
		"body_ang": -PI * 0.5,
		"turret_ang": 0.0,
		"chassis_id": ch.id,
		"turret_id": "single",
		"aux_id": "",
		"chassis_mod": "",
		"ammo_id": "",
		"core_id": "",
		"slot_turret": "单管主炮",
		"slot_aux": "空槽位",
		"slot_chassis": "标准装甲",
		"slot_ammo": "标准弹",
		"slot_core": "标准核心",
		"slot_tier": {"turret": 0, "aux": 0, "chassis": 0, "ammo": 0, "core": 0},
		"slot_card_id": {},
		"shot_counter": 0,
		"bullet_spd_mult": 1.0,
		"hp": float(ch.hp),
		"max_hp": float(ch.hp),
		"shield": float(ch.armor),
		"max_shield": float(ch.armor),
		"shield_regen": float(ch.shield_regen),
		"speed": float(ch.speed),
		"ignore_terrain": bool(ch.ignore_terrain),
		"dmg_mult": 1.0,
		"cd_mult": 1.0,
		"level": 1,
		"xp": 0,
		"xp_next": 60,
		"in_bush": false,
		"stats": {
			"firepower": int(ch.firepower),
			"firerate": int(ch.firerate),
			"armor": int(ch.armor_stat),
			"speed": int(ch.speed_stat)
		}
	}
	_generate_map()

func _generate_map() -> void:
	_grid.clear()
	var weights: Dictionary = _map_data.weights
	var keys := weights.keys()
	var total_w := 0.0
	for k in keys:
		total_w += float(weights[k])

	for y in range(GRID_H):
		var row := []
		for x in range(GRID_W):
			var cell := {"type": "ground", "hp": 0}
			var is_border := (x == 0 or y == 0 or x == GRID_W - 1 or y == GRID_H - 1)
			var dist_center := Vector2(x - GRID_W * 0.5, y - GRID_H * 0.5).length()
			var is_corner_spawn := (x <= 2 and y <= 2) or (x >= GRID_W - 3 and y <= 2) or (x <= 2 and y >= GRID_H - 3) or (x >= GRID_W - 3 and y >= GRID_H - 3)

			if is_border:
				cell.type = "steel"
			elif dist_center < 2.6 or is_corner_spawn:
				cell.type = "ground"
			elif randf() < 0.27:
				var r := randf() * total_w
				var acc := 0.0
				var picked := "brick"
				for k in keys:
					acc += float(weights[k])
					if r <= acc:
						picked = k
						break
				cell.type = picked
				if picked == "brick":
					cell.hp = 45
				elif picked == "barrel":
					cell.hp = 15
			row.append(cell)
		_grid.append(row)

func _start_wave(w: int) -> void:
	_wave = w
	if _wave >= 5:
		Achievements.unlock("wave_5")
	if _mode == "无尽狂潮" and _wave >= 10:
		Achievements.unlock("endless_10")
	var base_n := int(ceil(float(GameData.match_config["enemy_count"]) / float(_total_waves)))
	_enemies_to_spawn = base_n + (_wave - 1)
	_spawn_timer = 0.6
	_add_float(Vector2(WORLD_W * 0.5, WORLD_H * 0.35), "第 %d 波来袭!" % _wave, UITheme.COL_BRASS)

func _build_hud() -> void:
	var hud := CanvasLayer.new()
	hud.layer = 10
	add_child(hud)

	# Top Left: Wave & Kills
	var tl := PanelContainer.new()
	tl.theme = UITheme.get_root_theme()
	tl.position = Vector2(18, 14)
	tl.add_theme_stylebox_override("panel", UITheme.make_cast_panel(12, 10))
	hud.add_child(tl)

	var tlh := HBoxContainer.new()
	tlh.add_theme_constant_override("separation", 14)
	tl.add_child(tlh)

	_lbl_wave = Label.new()
	_lbl_wave.add_theme_font_size_override("font_size", 14)
	_lbl_wave.add_theme_color_override("font_color", UITheme.COL_BRASS)
	tlh.add_child(_lbl_wave)

	var sk := TextureRect.new()
	sk.texture = PixelArt.get_icon("skull")
	sk.custom_minimum_size = Vector2(16, 16)
	sk.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	tlh.add_child(sk)

	_lbl_kills = Label.new()
	_lbl_kills.add_theme_font_size_override("font_size", 14)
	_lbl_kills.add_theme_color_override("font_color", UITheme.COL_GREEN)
	tlh.add_child(_lbl_kills)

	_lbl_tower = Label.new()
	_lbl_tower.visible = (_mode == "死守塔台")
	_lbl_tower.add_theme_font_size_override("font_size", 13)
	_lbl_tower.add_theme_color_override("font_color", UITheme.COL_CYAN)
	tlh.add_child(_lbl_tower)

	# Active timed buffs indicator (top center)
	_lbl_buffs = Label.new()
	_lbl_buffs.theme = UITheme.get_root_theme()
	_lbl_buffs.set_anchors_preset(Control.PRESET_TOP_WIDE)
	_lbl_buffs.position = Vector2(0, 14)
	_lbl_buffs.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl_buffs.add_theme_font_size_override("font_size", 12)
	_lbl_buffs.add_theme_color_override("font_color", UITheme.COL_BRASS)
	_lbl_buffs.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud.add_child(_lbl_buffs)

	# Boss Health & Armor Banner (Top Center, hidden until Boss spawns)
	_boss_bar_panel = PanelContainer.new()
	_boss_bar_panel.theme = UITheme.get_root_theme()
	_boss_bar_panel.set_anchors_preset(Control.PRESET_CENTER_TOP)
	_boss_bar_panel.position = Vector2(-210, 38)
	_boss_bar_panel.custom_minimum_size = Vector2(420, 52)
	var bstyle := UITheme.make_cast_panel(12, 8)
	bstyle.bg_color = Color(0.14, 0.07, 0.08, 0.88)
	bstyle.border_color = UITheme.COL_RED
	_boss_bar_panel.add_theme_stylebox_override("panel", bstyle)
	_boss_bar_panel.visible = false
	_boss_bar_panel.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud.add_child(_boss_bar_panel)

	var bv := VBoxContainer.new()
	bv.add_theme_constant_override("separation", 4)
	bv.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_boss_bar_panel.add_child(bv)

	_lbl_boss_name = Label.new()
	_lbl_boss_name.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_lbl_boss_name.add_theme_font_size_override("font_size", 12)
	_lbl_boss_name.add_theme_color_override("font_color", UITheme.COL_BRASS)
	bv.add_child(_lbl_boss_name)

	_bar_boss_ar = UITheme.make_bar(100, 100, UITheme.COL_CYAN, 6)
	bv.add_child(_bar_boss_ar)
	_bar_boss_hp = UITheme.make_bar(100, 100, UITheme.COL_RED, 9)
	bv.add_child(_bar_boss_hp)

	# Top Right: Auto-fire + Pause + Radar
	var tr := HBoxContainer.new()
	tr.theme = UITheme.get_root_theme()
	tr.set_anchors_preset(Control.PRESET_TOP_RIGHT)
	tr.position = Vector2(-310, 14)
	tr.add_theme_constant_override("separation", 6)
	hud.add_child(tr)

	_btn_autofire = Button.new()
	_btn_autofire.text = "自动射击:关"
	_btn_autofire.custom_minimum_size = Vector2(92, 28)
	_btn_autofire.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	_btn_autofire.add_theme_font_size_override("font_size", 11)
	UITheme.style_option_chip(_btn_autofire, false)
	_btn_autofire.pressed.connect(_toggle_autofire)
	tr.add_child(_btn_autofire)

	var btn_pause := Button.new()
	btn_pause.text = "暂停"
	btn_pause.custom_minimum_size = Vector2(52, 28)
	btn_pause.size_flags_vertical = Control.SIZE_SHRINK_BEGIN
	btn_pause.add_theme_font_size_override("font_size", 11)
	UITheme.style_option_chip(btn_pause, false)
	btn_pause.pressed.connect(_toggle_pause)
	tr.add_child(btn_pause)

	var radar_box := PanelContainer.new()
	radar_box.add_theme_stylebox_override("panel", UITheme.make_cast_panel(10, 6))
	tr.add_child(radar_box)

	_radar_ctrl = Control.new()
	_radar_ctrl.custom_minimum_size = Vector2(120, 70)
	_radar_ctrl.draw.connect(_draw_radar)
	radar_box.add_child(_radar_ctrl)

	# Bottom Left: Compact semi-transparent Player HP / Shield / XP / Skill (non-blocking!)
	var bl := PanelContainer.new()
	bl.theme = UITheme.get_root_theme()
	bl.set_anchors_preset(Control.PRESET_BOTTOM_LEFT)
	bl.position = Vector2(12, -96)
	bl.custom_minimum_size = Vector2(216, 84)
	var bl_style := UITheme.make_cast_panel(10, 8)
	bl_style.bg_color = Color(0.11, 0.13, 0.17, 0.78)
	bl_style.shadow_size = 4
	bl.add_theme_stylebox_override("panel", bl_style)
	bl.mouse_filter = Control.MOUSE_FILTER_IGNORE
	hud.add_child(bl)

	var blv := VBoxContainer.new()
	blv.add_theme_constant_override("separation", 3)
	blv.mouse_filter = Control.MOUSE_FILTER_IGNORE
	bl.add_child(blv)

	var row1 := HBoxContainer.new()
	blv.add_child(row1)
	_lbl_lv = Label.new()
	_lbl_lv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_lbl_lv.add_theme_font_size_override("font_size", 11)
	_lbl_lv.add_theme_color_override("font_color", UITheme.COL_TEXT)
	row1.add_child(_lbl_lv)
	_lbl_hp = Label.new()
	_lbl_hp.add_theme_font_size_override("font_size", 10)
	_lbl_hp.add_theme_color_override("font_color", UITheme.COL_GREEN)
	row1.add_child(_lbl_hp)

	_bar_hp = UITheme.make_bar(100, 100, UITheme.COL_GREEN, 6)
	blv.add_child(_bar_hp)

	var row2 := HBoxContainer.new()
	blv.add_child(row2)
	_lbl_sh = Label.new()
	_lbl_sh.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_lbl_sh.add_theme_font_size_override("font_size", 10)
	_lbl_sh.add_theme_color_override("font_color", UITheme.COL_CYAN)
	row2.add_child(_lbl_sh)
	_lbl_xp = Label.new()
	_lbl_xp.add_theme_font_size_override("font_size", 10)
	_lbl_xp.add_theme_color_override("font_color", UITheme.COL_BRASS)
	row2.add_child(_lbl_xp)

	var bars_row := HBoxContainer.new()
	bars_row.add_theme_constant_override("separation", 6)
	blv.add_child(bars_row)
	_bar_sh = UITheme.make_bar(50, 50, UITheme.COL_CYAN, 5)
	_bar_sh.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bars_row.add_child(_bar_sh)
	_bar_xp = UITheme.make_bar(0, 60, UITheme.COL_BRASS, 5)
	_bar_xp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	bars_row.add_child(_bar_xp)

	_lbl_skill = Label.new()
	_lbl_skill.add_theme_font_size_override("font_size", 10)
	_lbl_skill.add_theme_color_override("font_color", UITheme.COL_BRASS)
	blv.add_child(_lbl_skill)

	# Active Synergies Strip right above Bottom-Right 5 Mod Slots
	_lbl_hud_synergy = Label.new()
	_lbl_hud_synergy.theme = UITheme.get_root_theme()
	_lbl_hud_synergy.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	_lbl_hud_synergy.position = Vector2(-500, -90)
	_lbl_hud_synergy.custom_minimum_size = Vector2(486, 20)
	_lbl_hud_synergy.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	_lbl_hud_synergy.add_theme_font_size_override("font_size", 11)
	_lbl_hud_synergy.add_theme_color_override("font_color", UITheme.COL_BRASS)
	_lbl_hud_synergy.mouse_filter = Control.MOUSE_FILTER_PASS
	hud.add_child(_lbl_hud_synergy)

	# Bottom Right: 5 Mod Slots
	var br := PanelContainer.new()
	br.theme = UITheme.get_root_theme()
	br.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	br.position = Vector2(-500, -68)
	br.add_theme_stylebox_override("panel", UITheme.make_cast_panel(12, 8))
	hud.add_child(br)

	var brh := HBoxContainer.new()
	brh.add_theme_constant_override("separation", 6)
	br.add_child(brh)

	for sdef in [
		["turret", "slot_turret", UITheme.COL_CYAN],
		["aux", "slot_aux", UITheme.COL_ROSE],
		["chassis", "slot_chassis", UITheme.COL_GREEN],
		["ammo", "slot_ammo", UITheme.COL_PURPLE],
		["core", "slot_core", UITheme.COL_BRASS]
	]:
		var well := PanelContainer.new()
		well.add_theme_stylebox_override("panel", UITheme.make_cast_well(8, 5))
		brh.add_child(well)
		var sh := HBoxContainer.new()
		sh.add_theme_constant_override("separation", 5)
		well.add_child(sh)
		var ic := TextureRect.new()
		ic.texture = PixelArt.get_icon(sdef[1])
		ic.custom_minimum_size = Vector2(14, 14)
		ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		sh.add_child(ic)
		var l := Label.new()
		l.custom_minimum_size = Vector2(62, 0)
		l.clip_text = true
		l.add_theme_font_size_override("font_size", 11)
		l.add_theme_color_override("font_color", sdef[2])
		sh.add_child(l)
		_hud_slots[sdef[0]] = l

	_update_hud()

func _trigger_active_skill() -> void:
	if _skill_cd > 0.0:
		return
	var ch := GameData.get_chassis(_p.chassis_id)
	_skill_cd = float(ch.skill_cd)
	_skill_uses += 1
	if _skill_uses >= 3:
		Achievements.unlock("skill_user")
	Sfx.play("skill", -3.0)

	if _p.chassis_id == "scout":
		var dash_dir: Vector2 = _p.vel.normalized() if _p.vel.length() > 10.0 else Vector2.RIGHT.rotated(float(_p.turret_ang))
		for step in range(8):
			var next_p: Vector2 = _p.pos + dash_dir * 16.0
			if not _is_solid_for_tank(next_p, 14.0):
				_p.pos = next_p
				_spawn_particles(_p.pos, UITheme.COL_CYAN, 2)
		_buffs["invuln"] = maxf(float(_buffs["invuln"]), 0.85)
		_add_float(_p.pos - Vector2(0, 24), "烟雾疾冲!", UITheme.COL_CYAN)
	elif _p.chassis_id == "standard":
		_buffs["fury"] = maxf(float(_buffs["fury"]), 3.5)
		_add_float(_p.pos - Vector2(0, 24), "火力全开!", UITheme.COL_ORANGE)
	elif _p.chassis_id == "heavy":
		_p.shield = minf(_p.max_shield, _p.shield + _p.max_shield * 0.6)
		_buffs["invuln"] = maxf(float(_buffs["invuln"]), 2.5)
		_spawn_particles(_p.pos, UITheme.COL_BRASS, 16)
		_add_float(_p.pos - Vector2(0, 24), "堡垒硬盾!", UITheme.COL_BRASS)
	elif _p.chassis_id == "hover":
		var dir := Vector2.RIGHT.rotated(float(_p.turret_ang))
		var target_p: Vector2 = _p.pos + dir * 170.0
		target_p.x = clampf(target_p.x, TILE_SIZE * 1.4, WORLD_W - TILE_SIZE * 1.4)
		target_p.y = clampf(target_p.y, TILE_SIZE * 1.4, WORLD_H - TILE_SIZE * 1.4)
		if not _is_solid_for_tank(target_p, 14.0):
			_spawn_particles(_p.pos, UITheme.COL_PURPLE, 10)
			_p.pos = target_p
			_spawn_particles(_p.pos, UITheme.COL_PURPLE, 14)
			for en in _enemies.duplicate():
				if en.pos.distance_to(_p.pos) < 120.0:
					_damage_enemy(en, 35.0 * float(_p.dmg_mult), true, false)
			_add_float(_p.pos - Vector2(0, 24), "相位闪现!", UITheme.COL_PURPLE)
		else:
			_skill_cd = 1.0
			_add_float(_p.pos - Vector2(0, 24), "落点受阻!", UITheme.COL_RED)

func _recalc_synergies() -> void:
	var active_ids := GameData.evaluate_synergies(_p, _mutators.has("跳弹法则"))
	for s in GameData.SYNERGIES:
		var sid: String = s.id
		var is_on := active_ids.has(sid)
		if is_on and not _active_synergies.get(sid, false):
			_active_synergies[sid] = true
			Sfx.play("synergy", -2.0)
			Achievements.unlock("synergy_first")
			_rings.append({"pos": _p.pos, "r": 12.0, "max_r": 120.0, "color": UITheme.COL_BRASS, "life": 0.45, "max_life": 0.45})
			_add_float(_p.pos - Vector2(0, 38), "羁绊激活: " + s.name + "!", UITheme.COL_BRASS)
		elif not is_on:
			_active_synergies[sid] = false

func _toggle_autofire() -> void:
	_auto_fire = not _auto_fire
	Sfx.play("click")
	_btn_autofire.text = "自动射击:开" if _auto_fire else "自动射击:关"
	UITheme.style_option_chip(_btn_autofire, _auto_fire)

func _cycle_lock_target() -> void:
	if _enemies.is_empty():
		_locked_enemy = {}
		_set_battle_cursor(true)
		return
	var idx := _enemies.find(_locked_enemy)
	_locked_enemy = _enemies[(idx + 1) % _enemies.size()]
	Sfx.play("lock")
	_set_battle_cursor(true)

func _unhandled_input(event: InputEvent) -> void:
	if event.is_action_pressed("ui_cancel") and not _game_over and _upgrade_overlay == null:
		if _help_overlay != null:
			_help_overlay.queue_free()
			_help_overlay = null
		else:
			_toggle_pause()
		return
	if _game_over or get_tree().paused:
		return
	if event is InputEventKey and event.pressed and not event.echo:
		if event.keycode == KEY_F:
			_toggle_autofire()
		elif event.keycode == KEY_SPACE:
			_trigger_active_skill()
			get_viewport().set_input_as_handled()
		elif event.keycode == KEY_TAB:
			_cycle_lock_target()
			get_viewport().set_input_as_handled()
	elif event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_RIGHT:
		var click_w := get_local_mouse_position() - _world_origin
		var best := _find_nearest_enemy(click_w, 72.0)
		if not best.is_empty():
			_locked_enemy = best
			Sfx.play("lock")
			_add_float(best.pos - Vector2(0, 32), "目标锁定!", UITheme.COL_BRASS)
		else:
			_locked_enemy = {}
		_set_battle_cursor(true)

func _process(delta: float) -> void:
	_world_origin = (size - Vector2(WORLD_W, WORLD_H)) * 0.5
	if _game_over or get_tree().paused:
		return

	_shake = maxf(0.0, _shake - delta * 24.0)
	_recoil = maxf(0.0, _recoil - delta * 28.0)
	_skill_cd = maxf(0.0, _skill_cd - delta)
	_lock_spin += delta * 2.8
	for bk in _buffs:
		if float(_buffs[bk]) > 0.0:
			_buffs[bk] = maxf(0.0, float(_buffs[bk]) - delta)
	if not _locked_enemy.is_empty() and not _enemies.has(_locked_enemy):
		_locked_enemy = {}
		_set_battle_cursor(true)

	_update_player(delta)
	_update_spawner(delta)
	_update_enemies(delta)
	_update_bullets(delta)
	_update_drones(delta)
	_update_pickups(delta)
	_update_vfx(delta)
	_update_hud()
	queue_redraw()
	if _world_canvas != null:
		_world_canvas.queue_redraw()
	if _radar_ctrl != null:
		_radar_ctrl.queue_redraw()

func _cell_at(world_pos: Vector2) -> Dictionary:
	var gx := int(floor(world_pos.x / TILE_SIZE))
	var gy := int(floor(world_pos.y / TILE_SIZE))
	if gx < 0 or gy < 0 or gx >= GRID_W or gy >= GRID_H:
		return {"type": "steel", "hp": 999}
	return _grid[gy][gx]

func _is_solid_for_tank(world_pos: Vector2, radius: float = 16.0) -> bool:
	for off in [Vector2(-radius, -radius), Vector2(radius, -radius), Vector2(-radius, radius), Vector2(radius, radius)]:
		var t: String = _cell_at(world_pos + off).type
		if t == "brick" or t == "steel" or t == "barrel" or t == "water":
			return true
	return false

func _update_player(delta: float) -> void:
	var move := Vector2.ZERO
	if Input.is_key_pressed(KEY_W) or Input.is_key_pressed(KEY_UP): move.y -= 1.0
	if Input.is_key_pressed(KEY_S) or Input.is_key_pressed(KEY_DOWN): move.y += 1.0
	if Input.is_key_pressed(KEY_A) or Input.is_key_pressed(KEY_LEFT): move.x -= 1.0
	if Input.is_key_pressed(KEY_D) or Input.is_key_pressed(KEY_RIGHT): move.x += 1.0
	if move.length() > 0.0:
		move = move.normalized()

	var under: String = _cell_at(_p.pos).type
	_p.in_bush = (under == "bush")
	var spd_mult := 1.0
	var on_ice: bool = (under == "ice" and not bool(_p.ignore_terrain))
	if under == "mud" and not bool(_p.ignore_terrain):
		spd_mult = 0.6
	if float(_buffs["haste"]) > 0.0:
		spd_mult *= 1.42

	var target_vel: Vector2 = move * float(_p.speed) * spd_mult
	var accel := 3.2 if on_ice else 16.0
	_p.vel = _p.vel.lerp(target_vel, clampf(accel * delta, 0.0, 1.0))

	if _p.vel.length() > 8.0:
		var target_ang: float = _p.vel.angle() + PI * 0.5
		_p.body_ang = lerp_angle(_p.body_ang, target_ang, clampf(10.0 * delta, 0.0, 1.0))

	# Slide movement X/Y
	var next_x := Vector2(_p.pos.x + _p.vel.x * delta, _p.pos.y)
	if not _is_solid_for_tank(next_x, 15.0):
		_p.pos.x = next_x.x
	else:
		_p.vel.x = 0.0
	var ny := Vector2(_p.pos.x, _p.pos.y + _p.vel.y * delta)
	if not _is_solid_for_tank(ny, 15.0):
		_p.pos.y = ny.y
	else:
		_p.vel.y = 0.0

	# Leave subtle tread marks when moving (except hover tank)
	if not bool(_p.ignore_terrain) and _p.vel.length() > 35.0:
		_tread_timer -= delta
		if _tread_timer <= 0.0:
			_tread_timer = 0.09
			var perp := Vector2.RIGHT.rotated(float(_p.body_ang)) * 7.0
			_tread_marks.append({"pos": _p.pos + perp, "life": 4.0})
			_tread_marks.append({"pos": _p.pos - perp, "life": 4.0})
			if _tread_marks.size() > 90:
				_tread_marks.pop_front()
				_tread_marks.pop_front()

	# Shield regen (+8/s bonus from Iron Citadel 3-piece synergy)
	var bonus_regen := 8.0 if _active_synergies.get("iron_citadel", false) else 0.0
	_p.shield = minf(_p.max_shield, _p.shield + (float(_p.shield_regen) + bonus_regen) * delta)

	# Iron Citadel 3-piece periodic golden shockwave pulse
	if _active_synergies.get("iron_citadel", false):
		_citadel_cd -= delta
		if _citadel_cd <= 0.0:
			_citadel_cd = 4.0
			_rings.append({"pos": _p.pos, "r": 16.0, "max_r": 175.0, "color": UITheme.COL_BRASS, "life": 0.42, "max_life": 0.42})
			Sfx.play("skill", -6.0)
			for en in _enemies.duplicate():
				if en.pos.distance_to(_p.pos) < 175.0:
					_damage_enemy(en, 32.0 * float(_p.dmg_mult), true, false)
					en.pos += (en.pos - _p.pos).normalized() * 34.0

	# Aim turret: auto-aim locked enemy if auto-fire & locked, else aim toward mouse
	var mpos := get_local_mouse_position() - _world_origin
	if _auto_fire and not _locked_enemy.is_empty():
		_p.turret_ang = (_locked_enemy.pos - _p.pos).angle()
	else:
		_p.turret_ang = (mpos - _p.pos).angle()

	# Firing (Left click OR Auto-fire toggle)
	_fire_cd = maxf(0.0, _fire_cd - delta)
	var want_fire := Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT) or _auto_fire
	if want_fire and _fire_cd <= 0.0:
		_fire_player_weapon()

	# Aux weapon (CIWS / Drone / EMP / Swarm / Sniper Aux)
	_aux_cd = maxf(0.0, _aux_cd - delta)
	if _p.aux_id == "ciws" and _aux_cd <= 0.0 and not _enemies.is_empty():
		var nearest := _find_nearest_enemy(_p.pos, 310.0)
		if not nearest.is_empty():
			var dir: Vector2 = (nearest.pos - _p.pos).normalized()
			_bullets.append({
				"pos": _p.pos + dir * 18.0, "vel": dir * 560.0, "from_player": true,
				"dmg": 12.0 * float(_p.dmg_mult), "bounces": 0, "pierce": 0, "splash": 0.0,
				"color": UITheme.COL_ROSE, "size": 3.0, "cryo": false, "pierce_armor": false, "cluster": false, "homing": false
			})
			Sfx.play("shoot_fast", -9.0)
			_aux_cd = 0.42
	elif _p.aux_id == "sniper_aux" and _aux_cd <= 0.0 and not _enemies.is_empty():
		var target := _locked_enemy if not _locked_enemy.is_empty() else _find_nearest_enemy(_p.pos, 560.0)
		if not target.is_empty():
			var dir: Vector2 = (target.pos - _p.pos).normalized()
			var bcol := UITheme.COL_BRASS if _active_synergies.get("overclock_beam", false) else UITheme.COL_PURPLE
			_fire_laser_beam(_p.pos + dir * 16.0, dir, (38.0 if _active_synergies.get("overclock_beam", false) else 26.0) * float(_p.dmg_mult), 2, bcol, true, false)
			_aux_cd = 0.55 if _active_synergies.get("overclock_beam", false) else 0.85
	elif _p.aux_id == "drone" and _aux_cd <= 0.0 and _drones.size() < 4:
		var launch_ang: float = float(_p.turret_ang) + randf_range(-0.6, 0.6)
		_drones.append({"pos": _p.pos + Vector2.RIGHT.rotated(launch_ang) * 26.0, "vel": Vector2.RIGHT.rotated(launch_ang) * 150.0, "ang": launch_ang, "life": 8.0, "warmup": 0.35})
		Sfx.play("shoot_fast", -7.0)
		_aux_cd = 1.2 if _active_synergies.get("skynet_swarm", false) else 2.4
	elif _p.aux_id == "swarm" and _aux_cd <= 0.0 and _drones.size() < 6:
		for side in [-0.65, 0.65]:
			var la: float = float(_p.turret_ang) + side
			_drones.append({"pos": _p.pos + Vector2.RIGHT.rotated(la) * 26.0, "vel": Vector2.RIGHT.rotated(la) * 165.0, "ang": la, "life": 8.0, "warmup": 0.35})
		Sfx.play("shoot_fast", -6.0)
		_aux_cd = 1.2 if _active_synergies.get("skynet_swarm", false) else 2.4
	elif _p.aux_id == "emp" and _aux_cd <= 0.0 and not _enemies.is_empty():
		var hit_emp := false
		for en in _enemies.duplicate():
			if en.pos.distance_to(_p.pos) < 185.0:
				hit_emp = true
				_damage_enemy(en, 22.0 * float(_p.dmg_mult), true, true)
		if hit_emp:
			_spawn_particles(_p.pos, UITheme.COL_CYAN, 20)
			_add_float(_p.pos - Vector2(0, 24), "EMP 震荡!", UITheme.COL_CYAN)
			Sfx.play("laser", -6.0)
			_aux_cd = 3.4

	# Ram chassis collision (boosted by Iron Juggernaut synergy)
	_ram_cd = maxf(0.0, _ram_cd - delta)
	if (_p.chassis_mod == "ram" or _active_synergies.get("iron_juggernaut", false)) and _ram_cd <= 0.0:
		for en in _enemies:
			if _p.pos.distance_to(en.pos) < 34.0:
				var ram_dmg := (65.0 if _active_synergies.get("iron_juggernaut", false) else 34.0) * float(_p.dmg_mult)
				_damage_enemy(en, ram_dmg, false, false)
				en.pos += (en.pos - _p.pos).normalized() * 26.0
				if _active_synergies.get("iron_juggernaut", false):
					_p.hp = minf(_p.max_hp, _p.hp + 12.0)
					_p.shield = minf(_p.max_shield, _p.shield + 10.0)
					_rings.append({"pos": en.pos, "r": 10.0, "max_r": 70.0, "color": UITheme.COL_BRASS, "life": 0.25, "max_life": 0.25})
				_spawn_particles(en.pos, UITheme.COL_BRASS, 10)
				_ram_cd = 0.35 if _active_synergies.get("iron_juggernaut", false) else 0.6
				break

func _fire_laser_beam(start_pos: Vector2, dir: Vector2, dmg: float, max_pierce: int, beam_col: Color, pierce_armor: bool, is_cryo: bool) -> void:
	var end_pos := start_pos
	var hit_enemies: Array = []
	for step in range(1, 78):
		var pt := start_pos + dir * float(step * 12)
		end_pos = pt
		if pt.x < 0 or pt.y < 0 or pt.x > WORLD_W or pt.y > WORLD_H:
			break
		var gx := int(floor(pt.x / TILE_SIZE))
		var gy := int(floor(pt.y / TILE_SIZE))
		if gx >= 0 and gy >= 0 and gx < GRID_W and gy < GRID_H:
			var cell: Dictionary = _grid[gy][gx]
			if cell.type == "steel":
				_spawn_particles(pt, beam_col, 8)
				break
			elif cell.type == "brick":
				cell.hp -= int(dmg)
				_spawn_particles(pt, Color("#c9714b"), 6)
				if cell.hp <= 0:
					cell.type = "ground"
				else:
					break
			elif cell.type == "barrel":
				_explode_barrel(gx, gy)
				break
		for en in _enemies.duplicate():
			if hit_enemies.has(en):
				continue
			var hr := 26.0 if bool(en.is_boss) else 20.0
			if pt.distance_to(en.pos) < hr:
				hit_enemies.append(en)
				_damage_enemy(en, dmg, pierce_armor, is_cryo)
				_spawn_particles(en.pos, beam_col, 10)
				if hit_enemies.size() >= max_pierce:
					break
		if hit_enemies.size() >= max_pierce:
			break

	var beam_w := 18.0 if _active_synergies.get("overclock_beam", false) else 10.0
	_beams.append({"from": start_pos, "to": end_pos, "color": beam_col, "life": 0.22 if _active_synergies.get("overclock_beam", false) else 0.18, "max_life": 0.22 if _active_synergies.get("overclock_beam", false) else 0.18, "width": beam_w})
	Sfx.play("laser", -4.0)

func _fire_player_weapon() -> void:
	var tu := GameData.get_turret(_p.turret_id)
	var fury_mult := 1.55 if float(_buffs["fury"]) > 0.0 else 1.0
	_fire_cd = (float(tu.cooldown) * float(_p.cd_mult)) / fury_mult
	_recoil = 5.5 if (_p.turret_id == "howitzer" or _p.turret_id == "battleship") else 3.0
	_p.shot_counter = int(_p.shot_counter) + 1
	var volleys := 2 if (str(_p.core_id) == "overdrive" and int(_p.shot_counter) % 3 == 0) else 1

	var bounces := (2 if (_p.ammo_id == "ricochet" or _mutators.has("跳弹法则")) else 0) + (2 if _active_synergies.get("ricochet_storm", false) else 0)
	var is_cryo: bool = (_p.ammo_id == "cryo")
	var is_pierce_armor: bool = (_p.ammo_id == "pierce" or _p.ammo_id == "thermite" or _p.ammo_id == "homing_heat")
	var is_cluster: bool = (_p.ammo_id == "cluster_homing")
	var is_homing: bool = (_p.ammo_id == "homing" or _p.ammo_id == "homing_heat" or _p.ammo_id == "cluster_homing")
	var splash_mult := 1.55 if _active_synergies.get("scorched_earth", false) else 1.0
	var extra_splash := (44.0 if (_p.ammo_id == "thermite" or _p.ammo_id == "homing_heat") else 0.0) * splash_mult

	# True instant beam for Laser Turret & Railgun
	if _p.turret_id == "laser" or _p.turret_id == "railgun":
		var beam_col := Color("#e879f9") if _p.turret_id == "laser" else Color("#7cc4e4")
		if _active_synergies.get("overclock_beam", false):
			beam_col = UITheme.COL_BRASS
		elif is_cryo:
			beam_col = UITheme.COL_CYAN
		var beam_dmg := float(tu.damage) * float(_p.dmg_mult) * fury_mult * (1.6 if _active_synergies.get("overclock_beam", false) else 1.0)
		for v_idx in range(volleys):
			var dir := Vector2.RIGHT.rotated(float(_p.turret_ang) + (0.04 if v_idx == 1 else 0.0))
			_fire_laser_beam(_p.pos + dir * 22.0, dir, beam_dmg, int(tu.pierce) + 1, beam_col, true, is_cryo)
		_shake = maxf(_shake, 3.2)
		return

	var pellets: int = int(tu.pellets)
	var spread: float = float(tu.spread)
	var bcol := Color(tu.color)
	if is_cryo:
		bcol = UITheme.COL_CYAN
	elif _p.ammo_id == "pierce":
		bcol = UITheme.COL_PURPLE
	elif _p.ammo_id == "thermite" or _p.ammo_id == "homing_heat":
		bcol = UITheme.COL_ORANGE
	elif is_homing:
		bcol = UITheme.COL_BRASS

	for v_idx in range(volleys):
		for i in range(pellets):
			var ang_off := 0.0
			if pellets > 1:
				ang_off = lerpf(-spread * 0.5, spread * 0.5, float(i) / float(pellets - 1))
			if v_idx == 1:
				ang_off += 0.05
			var dir := Vector2.RIGHT.rotated(float(_p.turret_ang) + ang_off)
			var lateral := dir.orthogonal() * ((i - 0.5) * 6.0 if (_p.turret_id == "twin" or _p.turret_id == "battleship") else 0.0)
			_bullets.append({
				"pos": _p.pos + dir * (22.0 + v_idx * 6.0) + lateral,
				"vel": dir * float(tu.bullet_speed) * float(_p.bullet_spd_mult),
				"from_player": true,
				"dmg": float(tu.damage) * float(_p.dmg_mult) * fury_mult,
				"bounces": bounces,
				"pierce": int(tu.pierce),
				"splash": maxf(float(tu.splash), extra_splash),
				"color": bcol,
				"size": 5.0 if (_p.turret_id == "howitzer" or _p.turret_id == "battleship") else 3.6,
				"cryo": is_cryo,
				"pierce_armor": is_pierce_armor,
				"cluster": is_cluster,
				"homing": is_homing
			})

	if _p.turret_id == "howitzer" or _p.turret_id == "battleship" or _p.turret_id == "mortar":
		Sfx.play("shoot_heavy", -4.0)
	elif _p.turret_id == "gatling" or _p.turret_id == "twin":
		Sfx.play("shoot_fast", -6.0)
	else:
		Sfx.play("shoot", -5.0)
	_shake = maxf(_shake, 4.5 if (_p.turret_id == "howitzer" or _p.turret_id == "battleship") else 1.8)
	_spawn_particles(_p.pos + Vector2.RIGHT.rotated(float(_p.turret_ang)) * 24.0, UITheme.COL_BRASS, 5)

func _update_spawner(delta: float) -> void:
	# Pickups
	if _mutators.has("空投争夺"):
		_pickup_timer -= delta
		if _pickup_timer <= 0.0 and _pickups.size() < 2:
			_pickup_timer = 11.0
			var px := randf_range(TILE_SIZE * 2, WORLD_W - TILE_SIZE * 2)
			var py := randf_range(TILE_SIZE * 2, WORLD_H - TILE_SIZE * 2)
			if not _is_solid_for_tank(Vector2(px, py), 12.0):
				_pickups.append({"pos": Vector2(px, py), "pulse": 0.0})

	if _enemies_to_spawn > 0:
		_spawn_timer -= delta
		if _spawn_timer <= 0.0 and _enemies.size() < 9:
			_spawn_enemy(_enemies_to_spawn == 1 and _wave == _total_waves and _mode != "无尽狂潮")
			_enemies_to_spawn -= 1
			_spawn_timer = maxf(0.85, 2.2 - _wave * 0.14)
	elif _enemies.is_empty():
		if _mode == "无尽狂潮":
			_start_wave(_wave + 1)
		elif _wave < _total_waves:
			_start_wave(_wave + 1)
		else:
			_finish_match(true)

func _spawn_enemy(is_boss: bool) -> void:
	var corners := [
		Vector2(TILE_SIZE * 1.8, TILE_SIZE * 1.8),
		Vector2(WORLD_W - TILE_SIZE * 1.8, TILE_SIZE * 1.8),
		Vector2(TILE_SIZE * 1.8, WORLD_H - TILE_SIZE * 1.8),
		Vector2(WORLD_W - TILE_SIZE * 1.8, WORLD_H - TILE_SIZE * 1.8)
	]
	var pos: Vector2 = corners[randi() % corners.size()]
	var comp: String = GameData.match_config["composition"]
	var ch_id := "standard"
	var tu_id := "single"
	if is_boss:
		ch_id = "heavy"
		tu_id = "battleship"
		Sfx.play("boss_warn", -1.0)
		_shake = maxf(_shake, 9.0)
		var btitle: String = GameData.BOSS_TITLES.get(_map_data.id, "战区终极领主")
		_add_float(Vector2(WORLD_W * 0.5, WORLD_H * 0.28), "警告! " + btitle + " 降临!", UITheme.COL_RED)
	elif comp == "轻坦蜂群":
		ch_id = "scout"
		tu_id = "twin" if randf() < 0.4 else "single"
	elif comp == "重甲铁壁":
		ch_id = "heavy"
		tu_id = "howitzer" if randf() < 0.35 else "single"
	elif comp == "远程炮阵":
		ch_id = "hover" if randf() < 0.5 else "standard"
		tu_id = "laser"
	else:
		var ids := ["scout", "standard", "heavy", "hover"]
		ch_id = ids[randi() % ids.size()]
		tu_id = "twin" if ch_id == "scout" else ("howitzer" if ch_id == "heavy" else "single")

	var lv := _wave + (2 if is_boss else (1 if randf() < 0.3 else 0))
	var ch := GameData.get_chassis(ch_id)
	var hp_val := float(ch.hp) * (0.48 + lv * 0.14) * _diff_mult * (2.6 if is_boss else 1.0)
	var ar_val := float(ch.armor) * (0.55 + lv * 0.18) * _diff_mult * (2.4 if is_boss else 1.0)
	if comp == "重甲铁壁":
		ar_val *= 1.45

	_enemies.append({
		"pos": pos, "body_ang": 0.0, "turret_ang": 0.0,
		"chassis_id": ch_id, "turret_id": tu_id, "level": lv, "is_boss": is_boss,
		"hp": hp_val, "max_hp": hp_val, "armor": ar_val, "max_armor": ar_val,
		"speed": float(ch.speed) * (0.48 if is_boss else 0.58) * minf(1.25, 0.9 + _diff_mult * 0.15),
		"fire_cd": randf_range(0.8, 1.8), "slow_timer": 0.0, "wander_dir": Vector2.RIGHT.rotated(randf() * TAU),
		"wander_t": randf_range(1.0, 2.5),
		"path": [], "repath_t": 0.0, "last_pos": pos, "stuck_t": 0.0,
		"strafe_sign": 1.0 if randf() < 0.5 else -1.0,
		"boss_skill_cd": 3.8, "boss_charge_t": 0.0, "boss_charge_ang": 0.0, "boss_summoned": false
	})

func _world_to_grid(p: Vector2) -> Vector2i:
	return Vector2i(clampi(int(floor(p.x / TILE_SIZE)), 0, GRID_W - 1), clampi(int(floor(p.y / TILE_SIZE)), 0, GRID_H - 1))

func _grid_to_world(g: Vector2i) -> Vector2:
	return Vector2((g.x + 0.5) * TILE_SIZE, (g.y + 0.5) * TILE_SIZE)

func _tile_move_cost(g: Vector2i, allow_brick: bool) -> int:
	if g.x <= 0 or g.y <= 0 or g.x >= GRID_W - 1 or g.y >= GRID_H - 1:
		return -1
	var t: String = _grid[g.y][g.x].type
	if t == "steel" or t == "water" or t == "barrel":
		return -1
	if t == "brick":
		return 6 if allow_brick else -1
	if t == "mud":
		return 2
	return 1

func _find_grid_path(from_w: Vector2, to_w: Vector2, allow_brick: bool) -> Array[Vector2i]:
	var start := _world_to_grid(from_w)
	var goal := _world_to_grid(to_w)
	if start == goal:
		return []

	var open: Array[Vector2i] = [start]
	var came_from: Dictionary = {}
	var g_score: Dictionary = {start: 0}
	var f_score: Dictionary = {start: absi(goal.x - start.x) + absi(goal.y - start.y)}
	var closed: Dictionary = {}
	var dirs: Array[Vector2i] = [Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1)]

	var best_node := start
	var best_h := absi(goal.x - start.x) + absi(goal.y - start.y)
	var iters := 0

	while not open.is_empty() and iters < 260:
		iters += 1
		var best_idx := 0
		var best_f: int = int(f_score.get(open[0], 999999))
		for i in range(1, open.size()):
			var f: int = int(f_score.get(open[i], 999999))
			if f < best_f:
				best_f = f
				best_idx = i
		var cur: Vector2i = open[best_idx]
		open.remove_at(best_idx)

		if cur == goal:
			best_node = cur
			break
		closed[cur] = true

		var cur_h := absi(goal.x - cur.x) + absi(goal.y - cur.y)
		if cur_h < best_h:
			best_h = cur_h
			best_node = cur

		for d in dirs:
			var nb := cur + d
			if closed.has(nb):
				continue
			var cost := _tile_move_cost(nb, allow_brick)
			if cost < 0 and nb != goal:
				continue
			var ng: int = int(g_score.get(cur, 999999)) + maxi(1, cost)
			if ng < int(g_score.get(nb, 999999)):
				came_from[nb] = cur
				g_score[nb] = ng
				f_score[nb] = ng + absi(goal.x - nb.x) + absi(goal.y - nb.y)
				if not open.has(nb):
					open.append(nb)

	var path: Array[Vector2i] = []
	var step := best_node
	while step != start and came_from.has(step):
		path.push_front(step)
		step = came_from[step]
	return path

func _line_of_sight_state(from_w: Vector2, to_w: Vector2) -> String:
	var dist := from_w.distance_to(to_w)
	var steps := maxi(2, int(dist / 16.0))
	for i in range(1, steps):
		var pt := from_w.lerp(to_w, float(i) / float(steps))
		var t: String = _cell_at(pt).type
		if t == "steel":
			return "steel"
		elif t == "brick":
			return "brick"
	return "clear"

func _update_enemies(delta: float) -> void:
	for en in _enemies:
		en.slow_timer = maxf(0.0, float(en.slow_timer) - delta)
		var target_pos: Vector2 = _p.pos
		if _mode == "死守塔台" and en.pos.distance_to(Vector2(WORLD_W * 0.5, WORLD_H * 0.5)) < en.pos.distance_to(_p.pos) + 120.0:
			target_pos = Vector2(WORLD_W * 0.5, WORLD_H * 0.5)

		var dist: float = en.pos.distance_to(target_pos)
		var can_see: bool = (not bool(_p.in_bush)) or dist < 170.0 or target_pos != _p.pos
		var los := _line_of_sight_state(en.pos, target_pos) if can_see else "steel"

		# Preferred combat distance by chassis archetype
		var pref_min := 120.0
		var pref_max := 220.0
		if str(en.chassis_id) == "scout":
			pref_min = 90.0
			pref_max = 175.0
		elif str(en.chassis_id) == "hover":
			pref_min = 190.0
			pref_max = 310.0

		# Stuck detection
		en.stuck_t = float(en.stuck_t) + delta
		if float(en.stuck_t) >= 0.55:
			if en.pos.distance_to(en.last_pos) < 5.0:
				en.repath_t = 0.0
				en.strafe_sign = -float(en.strafe_sign)
				# Nudge slightly toward own grid cell center to unstick corners
				var cell_c := _grid_to_world(_world_to_grid(en.pos))
				en.pos = en.pos.move_toward(cell_c, 6.0)
			en.last_pos = en.pos
			en.stuck_t = 0.0

		# Periodic A* grid pathfinding (first try clean path, fallback to breaking bricks)
		en.repath_t = float(en.repath_t) - delta
		if can_see and float(en.repath_t) <= 0.0:
			var new_path := _find_grid_path(en.pos, target_pos, false)
			if new_path.is_empty() and _world_to_grid(en.pos) != _world_to_grid(target_pos):
				new_path = _find_grid_path(en.pos, target_pos, true)
			en.path = new_path
			en.repath_t = randf_range(0.42, 0.68)

		var desired_dir := Vector2.ZERO
		var aim_target := target_pos
		var should_shoot := false

		if can_see:
			if los == "clear" and dist <= pref_max and dist >= pref_min:
				# Tactical flanking strafe around player
				var to_t: Vector2 = (target_pos - en.pos).normalized()
				desired_dir = to_t.orthogonal() * float(en.strafe_sign)
				if _is_solid_for_tank(en.pos + desired_dir * 22.0, 14.0):
					en.strafe_sign = -float(en.strafe_sign)
					desired_dir = -desired_dir
				should_shoot = true
			elif los == "clear" and dist < pref_min:
				var away: Vector2 = (en.pos - target_pos).normalized()
				desired_dir = away
				should_shoot = true
			else:
				# Follow A* waypoints around walls & rivers
				var path_arr: Array = en.path
				while not path_arr.is_empty():
					var wp := _grid_to_world(path_arr[0])
					if en.pos.distance_to(wp) < 14.0:
						path_arr.pop_front()
					else:
						break
				if not path_arr.is_empty():
					var next_cell: Vector2i = path_arr[0]
					var next_wp := _grid_to_world(next_cell)
					if _grid[next_cell.y][next_cell.x].type == "brick":
						# Stop and blast the blocking brick wall open!
						aim_target = next_wp
						should_shoot = true
						desired_dir = Vector2.ZERO
					else:
						desired_dir = (next_wp - en.pos).normalized()
						if los == "clear" and dist < 420.0:
							should_shoot = true
				else:
					desired_dir = (target_pos - en.pos).normalized()
					if los != "steel" and dist < 420.0:
						should_shoot = true
		else:
			en.wander_t = float(en.wander_t) - delta
			if float(en.wander_t) <= 0.0:
				en.wander_dir = Vector2.RIGHT.rotated(randf() * TAU)
				en.wander_t = randf_range(1.2, 2.4)
			desired_dir = en.wander_dir

		# Soft separation between enemies so they don't clump/block each other
		var sep := Vector2.ZERO
		for other in _enemies:
			if other == en:
				continue
			var d_other: float = en.pos.distance_to(other.pos)
			if d_other > 0.1 and d_other < 38.0:
				sep += (en.pos - other.pos).normalized() * ((38.0 - d_other) / 38.0)
		if sep.length() > 0.01:
			desired_dir = (desired_dir + sep * 0.7).normalized()

		var to_aim: Vector2 = (aim_target - en.pos).normalized()
		if to_aim.length() > 0.01:
			en.turret_ang = lerp_angle(float(en.turret_ang), to_aim.angle(), clampf(7.0 * delta, 0.0, 1.0))

		var spd: float = float(en.speed) * (0.45 if (float(en.slow_timer) > 0.0 or float(_buffs["enemy_frost"]) > 0.0 or float(_buffs["enemy_jam"]) > 0.0) else 1.0)
		var vel: Vector2 = desired_dir * spd
		if vel.length() > 4.0:
			en.body_ang = lerp_angle(float(en.body_ang), vel.angle() + PI * 0.5, clampf(8.0 * delta, 0.0, 1.0))

		var nx := Vector2(en.pos.x + vel.x * delta, en.pos.y)
		if not _is_solid_for_tank(nx, 14.0):
			en.pos.x = nx.x
		var ny := Vector2(en.pos.x, en.pos.y + vel.y * delta)
		if not _is_solid_for_tank(ny, 14.0):
			en.pos.y = ny.y

		# Boss Signature Skills (Telegraphed Red Laser Cannon + 10-Bullet Ring + Half-HP Minions)
		if bool(en.is_boss) and float(_buffs["enemy_jam"]) <= 0.0:
			if not bool(en.boss_summoned) and float(en.hp) <= float(en.max_hp) * 0.55:
				en.boss_summoned = true
				_add_float(en.pos - Vector2(0, 42), "呼叫护卫!", UITheme.COL_RED)
				_spawn_enemy(false)
				_spawn_enemy(false)
			if float(en.boss_charge_t) > 0.0:
				en.boss_charge_t = float(en.boss_charge_t) - delta
				if float(en.boss_charge_t) <= 0.0:
					var bdir := Vector2.RIGHT.rotated(float(en.boss_charge_ang))
					_beams.append({"from": en.pos + bdir * 26.0, "to": en.pos + bdir * 620.0, "color": UITheme.COL_RED, "life": 0.24, "max_life": 0.24, "width": 16.0})
					Sfx.play("shoot_heavy", -1.0)
					_shake = maxf(_shake, 7.0)
					# Check beam hit on player
					var to_p: Vector2 = _p.pos - en.pos
					var proj := to_p.dot(bdir)
					if proj > 0.0 and proj < 620.0:
						var perp_d := absf(to_p.cross(bdir))
						if perp_d < 22.0:
							_damage_player(36.0 * _diff_mult)
			else:
				en.boss_skill_cd = float(en.boss_skill_cd) - delta
				if float(en.boss_skill_cd) <= 0.0:
					if randf() < 0.55:
						# Start telegraphed red laser charge!
						en.boss_charge_t = 1.15
						en.boss_charge_ang = (_p.pos - en.pos).angle()
						_add_float(en.pos - Vector2(0, 40), "重炮蓄力!", UITheme.COL_RED)
						Sfx.play("boss_warn", -5.0)
					else:
						# 10-way radial barrage
						for bi in range(10):
							var rdir := Vector2.RIGHT.rotated(bi * TAU / 10.0)
							_bullets.append({
								"pos": en.pos + rdir * 26.0, "vel": rdir * 235.0, "from_player": false,
								"dmg": 14.0 * _diff_mult, "bounces": 0, "pierce": 0, "splash": 0.0,
								"color": UITheme.COL_ORANGE, "size": 4.5, "cryo": false, "pierce_armor": false, "cluster": false, "homing": false
							})
						Sfx.play("shoot_heavy", -2.0)
					en.boss_skill_cd = 4.6

		# Enemy fire (suppressed if jammed; slowed if enemy_slowfire)
		en.fire_cd = float(en.fire_cd) - delta
		if should_shoot and float(en.fire_cd) <= 0.0 and float(_buffs["enemy_jam"]) <= 0.0:
			var dir := Vector2.RIGHT.rotated(float(en.turret_ang))
			_bullets.append({
				"pos": en.pos + dir * 20.0, "vel": dir * (270.0 + int(en.level) * 12.0), "from_player": false,
				"dmg": (10.0 + int(en.level) * 2.5) * _diff_mult, "bounces": 1 if _mutators.has("跳弹法则") else 0,
				"pierce": 0, "splash": 0.0, "color": UITheme.COL_RED, "size": 4.0 if bool(en.is_boss) else 3.2,
				"cryo": false, "pierce_armor": false, "cluster": false, "homing": false
			})
			var cd_base := maxf(0.8, (2.1 - int(en.level) * 0.08) / _diff_mult)
			en.fire_cd = cd_base * (1.85 if float(_buffs["enemy_slowfire"]) > 0.0 else 1.0)

func _update_bullets(delta: float) -> void:
	for i in range(_bullets.size() - 1, -1, -1):
		var b: Dictionary = _bullets[i]
		# Homing missile steering (prefers locked enemy, else nearest enemy)
		if bool(b.from_player) and bool(b.get("homing", false)) and not _enemies.is_empty():
			var h_target := _locked_enemy if not _locked_enemy.is_empty() else _find_nearest_enemy(b.pos, 520.0)
			if not h_target.is_empty():
				var cur_spd: float = b.vel.length()
				var desired_ang: float = (h_target.pos - b.pos).angle()
				var next_ang := lerp_angle(b.vel.angle(), desired_ang, clampf(7.5 * delta, 0.0, 1.0))
				b.vel = Vector2.RIGHT.rotated(next_ang) * cur_spd
				if randf() < 0.35:
					_particles.append({"pos": b.pos, "vel": -b.vel * 0.08, "life": 0.14, "color": b.color})

		var prev_pos: Vector2 = b.pos
		b.pos += b.vel * delta

		if b.pos.x < 0 or b.pos.y < 0 or b.pos.x > WORLD_W or b.pos.y > WORLD_H:
			_bullets.remove_at(i)
			continue

		# Tile hit check (water does NOT block bullets!)
		var gx := int(floor(b.pos.x / TILE_SIZE))
		var gy := int(floor(b.pos.y / TILE_SIZE))
		if gx >= 0 and gy >= 0 and gx < GRID_W and gy < GRID_H:
			var cell: Dictionary = _grid[gy][gx]
			if cell.type == "brick":
				cell.hp -= int(b.dmg)
				_spawn_particles(b.pos, Color("#c9714b"), 6)
				if cell.hp <= 0:
					cell.type = "ground"
					_spawn_particles(Vector2((gx + 0.5) * TILE_SIZE, (gy + 0.5) * TILE_SIZE), Color("#a85332"), 12)
				if b.splash > 0.0:
					_do_splash(b.pos, b.splash, b.dmg * 0.65)
				_bullets.remove_at(i)
				continue
			elif cell.type == "barrel":
				_explode_barrel(gx, gy)
				_bullets.remove_at(i)
				continue
			elif cell.type == "steel":
				if b.bounces > 0:
					b.bounces -= 1
					b.dmg *= (1.30 if _active_synergies.get("ricochet_storm", false) else 1.20)
					var pgx := int(floor(prev_pos.x / TILE_SIZE))
					if pgx != gx:
						b.vel.x *= -1.0
					else:
						b.vel.y *= -1.0
					b.pos = prev_pos
					_spawn_particles(b.pos, UITheme.COL_BRASS, 9 if _active_synergies.get("ricochet_storm", false) else 5)
				else:
					_spawn_particles(b.pos, Color("#cfd6e0"), 5)
					_bullets.remove_at(i)
					continue

		# Entity hits
		var removed := false
		if b.from_player:
			for en in _enemies:
				var hit_r := 26.0 if en.is_boss else 19.0
				if b.pos.distance_to(en.pos) < hit_r:
					_damage_enemy(en, b.dmg, b.pierce_armor, b.cryo)
					if b.splash > 0.0:
						_do_splash(b.pos, b.splash, b.dmg * 0.6)
					if bool(b.get("cluster", false)):
						for ci in range(4):
							var cdir := Vector2.RIGHT.rotated(ci * PI * 0.5 + randf_range(-0.3, 0.3))
							_bullets.append({
								"pos": b.pos + cdir * 14.0, "vel": cdir * 380.0, "from_player": true,
								"dmg": b.dmg * 0.45, "bounces": 0, "pierce": 0, "splash": 32.0,
								"color": UITheme.COL_BRASS, "size": 3.0, "cryo": false, "pierce_armor": false, "cluster": false, "homing": true
							})
					if b.pierce > 0:
						b.pierce -= 1
					else:
						_bullets.remove_at(i)
						removed = true
					break
		else:
			if b.pos.distance_to(_p.pos) < 18.0:
				_damage_player(b.dmg)
				_bullets.remove_at(i)
				removed = true
			elif _mode == "死守塔台" and b.pos.distance_to(Vector2(WORLD_W * 0.5, WORLD_H * 0.5)) < 26.0:
				_tower_hp = maxf(0.0, _tower_hp - b.dmg)
				_spawn_particles(b.pos, UITheme.COL_CYAN, 6)
				_bullets.remove_at(i)
				removed = true
				if _tower_hp <= 0.0:
					_finish_match(false)
		if removed:
			continue

func _explode_barrel(gx: int, gy: int) -> void:
	_grid[gy][gx].type = "ground"
	var center := Vector2((gx + 0.5) * TILE_SIZE, (gy + 0.5) * TILE_SIZE)
	_shake = maxf(_shake, 8.0)
	Sfx.play("barrel", -2.0)
	_craters.append({"pos": center, "r": 22.0})
	if _craters.size() > 35:
		_craters.pop_front()
	_spawn_particles(center, UITheme.COL_ORANGE, 22)
	_spawn_particles(center, UITheme.COL_BRASS, 14)
	_add_float(center, "殉爆!", UITheme.COL_ORANGE)
	var hit_any_enemy := false
	for en in _enemies.duplicate():
		if en.pos.distance_to(center) < 115.0:
			hit_any_enemy = true
			_damage_enemy(en, 65.0, true, false)
	if hit_any_enemy:
		Achievements.record_barrel_hit()
	# Destroy adjacent bricks / chain barrels
	for oy in range(-1, 2):
		for ox in range(-1, 2):
			var nx := gx + ox
			var ny := gy + oy
			if nx > 0 and ny > 0 and nx < GRID_W - 1 and ny < GRID_H - 1:
				if _grid[ny][nx].type == "brick":
					_grid[ny][nx].type = "ground"

func _do_splash(center: Vector2, radius: float, dmg: float) -> void:
	var final_dmg := dmg * (1.25 if _active_synergies.get("scorched_earth", false) else 1.0)
	_spawn_particles(center, UITheme.COL_ORANGE, 14)
	if _active_synergies.get("scorched_earth", false):
		_rings.append({"pos": center, "r": 10.0, "max_r": radius, "color": UITheme.COL_ORANGE, "life": 0.28, "max_life": 0.28})
	for en in _enemies.duplicate():
		if en.pos.distance_to(center) <= radius:
			_damage_enemy(en, final_dmg, false, false)

func _damage_enemy(en: Dictionary, dmg: float, pierce_armor: bool, is_cryo: bool) -> void:
	if not _enemies.has(en):
		return
	if is_cryo:
		if _active_synergies.get("shatter_ice", false) and float(en.slow_timer) > 0.0:
			dmg *= 2.0
			_rings.append({"pos": en.pos, "r": 10.0, "max_r": 110.0, "color": UITheme.COL_CYAN, "life": 0.30, "max_life": 0.30})
			_spawn_particles(en.pos, UITheme.COL_CYAN, 16)
			for nb in _enemies.duplicate():
				if nb != en and nb.pos.distance_to(en.pos) <= 110.0:
					nb.slow_timer = 2.5
					nb.hp -= dmg * 0.35
		en.slow_timer = 2.5
	if en.armor > 0.0:
		var admg := dmg * (2.0 if pierce_armor else 1.0)
		en.armor = maxf(0.0, en.armor - admg)
		_spawn_particles(en.pos, UITheme.COL_CYAN, 7)
		if en.armor <= 0.0:
			Sfx.play("armor_break", -4.0)
			_add_float(en.pos - Vector2(0, 26), "破甲!", UITheme.COL_CYAN)
			Achievements.record_armor_break()
		else:
			Sfx.play("hit_armor", -9.0)
	else:
		en.hp -= dmg
		_spawn_particles(en.pos, UITheme.COL_RED, 7)
		if en.hp <= 0.0:
			Sfx.play("explode", -3.0)
			_craters.append({"pos": en.pos, "r": 24.0 if bool(en.is_boss) else 14.0})
			if _craters.size() > 35:
				_craters.pop_front()
			var was_locked := (_locked_enemy == en)
			_enemies.erase(en)
			if was_locked:
				Achievements.unlock("lock_kill")
				_locked_enemy = {}
				_set_battle_cursor(true)
			if bool(en.is_boss):
				Achievements.unlock("boss_slayer")
			_kills += 1
			_shake = maxf(_shake, 5.0 if en.is_boss else 2.5)
			_spawn_particles(en.pos, UITheme.COL_BRASS, 16)
			Achievements.record_kill(_kills)
			var xp_gain: int = (55 if bool(en.is_boss) else 24 + int(en.level) * 4) * (2 if _mutators.has("极速爽局") else 1)
			_add_float(en.pos - Vector2(0, 18), "+%d XP" % xp_gain, UITheme.COL_BRASS)
			if _p.core_id == "nano":
				_p.hp = minf(_p.max_hp, _p.hp + 12.0)
				_p.shield = minf(_p.max_shield, _p.shield + 10.0)
			_gain_xp(xp_gain)
		else:
			Sfx.play("hit_hp", -9.0)

func _damage_player(dmg: float) -> void:
	if float(_buffs["invuln"]) > 0.0:
		_spawn_particles(_p.pos, UITheme.COL_BRASS, 6)
		return
	if _active_synergies.get("iron_citadel", false):
		dmg *= 0.75
	_shake = maxf(_shake, 4.0)
	if _p.chassis_mod == "reactive":
		_spawn_particles(_p.pos, UITheme.COL_PURPLE, 12)
		for en in _enemies.duplicate():
			if en.pos.distance_to(_p.pos) < 110.0:
				_damage_enemy(en, 24.0, false, false)

	if _p.shield > 0.0:
		var absorb := minf(_p.shield, dmg)
		_p.shield -= absorb
		dmg -= absorb
		_spawn_particles(_p.pos, UITheme.COL_CYAN, 6)
	if dmg > 0.0:
		_p.hp = maxf(0.0, _p.hp - dmg)
		_spawn_particles(_p.pos, UITheme.COL_RED, 8)
	if _p.hp <= 0.0:
		_finish_match(false)

func _gain_xp(amount: int) -> void:
	_p.xp += amount
	if _p.xp >= _p.xp_next:
		_p.xp -= _p.xp_next
		_p.level += 1
		_p.xp_next = int(round(_p.xp_next * 1.35))
		if _p.level >= 5:
			Achievements.unlock("level_5")
		if _p.level >= 8:
			Achievements.unlock("level_8")
		_open_upgrade_modal()

func _open_upgrade_modal() -> void:
	if _upgrade_overlay != null:
		return
	Sfx.play("levelup", -3.0)
	_set_battle_cursor(false)
	get_tree().paused = true
	var modal: Control = UpgradeModalScript.new()
	modal.theme = UITheme.get_root_theme()
	modal.setup(_p, _rerolls_left, _map_data.bias_slots)
	modal.card_chosen.connect(func(card: Dictionary):
		_apply_upgrade_card(card)
		_rerolls_left = modal._rerolls_left
		modal.queue_free()
		_upgrade_overlay = null
		get_tree().paused = false
		_set_battle_cursor(true)
	)
	var layer := CanvasLayer.new()
	layer.layer = 30
	layer.process_mode = Node.PROCESS_MODE_ALWAYS
	layer.add_child(modal)
	add_child(layer)
	_upgrade_overlay = layer

func _apply_upgrade_card(card: Dictionary) -> void:
	var slot_key: String = str(card.slot)
	if slot_key == "item":
		_items_used += 1
		if _items_used >= 2:
			Achievements.unlock("item_master")
		_apply_tactical_item(str(card.get("item_id", "")), str(card.title))
		return

	if str(card.rarity) == "传说":
		Achievements.unlock("legendary_get")

	var new_tier: int = int(GameData.RARITY_RANK.get(str(card.rarity), 1))
	_p.slot_tier[slot_key] = maxi(int(_p.slot_tier.get(slot_key, 0)), new_tier)
	_p.slot_card_id[slot_key] = str(card.id)

	if slot_key == "turret":
		_p.turret_id = card.get("turret_id", _p.turret_id)
		_p.slot_turret = card.title
	elif slot_key == "aux":
		_p.aux_id = card.get("aux_id", "")
		_p.slot_aux = card.title
		# Immediately launch visible drone(s) upon equipping so player sees them right away!
		if _p.aux_id == "drone":
			_drones.append({"pos": _p.pos + Vector2(26, 0), "vel": Vector2(140, -60), "ang": 0.0, "life": 8.0, "warmup": 0.35})
		elif _p.aux_id == "swarm":
			_drones.append({"pos": _p.pos + Vector2(26, -12), "vel": Vector2(140, -80), "ang": -0.4, "life": 8.0, "warmup": 0.35})
			_drones.append({"pos": _p.pos + Vector2(26, 12), "vel": Vector2(140, 80), "ang": 0.4, "life": 8.0, "warmup": 0.35})
	elif slot_key == "chassis":
		_p.chassis_mod = card.get("chassis_mod", "")
		_p.slot_chassis = card.title
		if _p.chassis_mod == "composite":
			_p.max_hp += 35.0
			_p.hp = minf(_p.max_hp, _p.hp + 35.0)
		elif _p.chassis_mod == "titan":
			_p.max_hp += 75.0
			_p.hp = minf(_p.max_hp, _p.hp + 75.0)
		elif _p.chassis_mod == "phase":
			_p.shield_regen += 6.0
			_p.speed *= 1.15
		elif _p.chassis_mod == "light_track":
			_p.speed *= 1.1
	elif slot_key == "ammo":
		_p.ammo_id = card.get("ammo_id", "")
		_p.slot_ammo = card.title
	elif slot_key == "core":
		_p.core_id = card.get("core_id", "")
		_p.slot_core = card.title
		if _p.core_id == "turbo":
			_p.speed *= 1.22
			_p.cd_mult *= 0.85
		elif _p.core_id == "optics":
			_p.bullet_spd_mult *= 1.25
			_p.dmg_mult += 0.15
		elif _p.core_id == "capacitor":
			_p.max_shield += 30.0
			_p.shield_regen += 3.5
		elif _p.core_id == "autoloader":
			_p.cd_mult *= 0.82
		elif _p.core_id == "fusion":
			_p.dmg_mult += 0.18
			_p.cd_mult *= 0.84
			_p.shield_regen += 4.0
			_p.speed *= 1.12

	var d: Dictionary = card.delta
	_p.dmg_mult += float(d.get("firepower", 0)) * 0.008
	_p.cd_mult = maxf(0.42, _p.cd_mult - float(d.get("firerate", 0)) * 0.006)
	var ar_add := float(d.get("armor", 0)) * 1.4
	if ar_add > 0.0:
		_p.max_shield += ar_add
		_p.shield = minf(_p.max_shield, _p.shield + ar_add)
	_p.speed = maxf(95.0, _p.speed + float(d.get("speed", 0)) * 1.8)
	_p.hp = minf(_p.max_hp, _p.hp + 20.0)

	for k in d:
		_p.stats[k] = clampi(int(_p.stats[k]) + int(d[k]), 10, 100)

	if _p.slot_aux != "空槽位" and _p.slot_chassis != "标准装甲" and _p.slot_ammo != "标准弹" and _p.slot_core != "标准核心":
		Achievements.unlock("full_loadout")

	_recalc_synergies()
	_add_float(_p.pos - Vector2(0, 26), "装配: " + card.title, UITheme.COL_GREEN)

func _apply_tactical_item(item_id: String, title: String) -> void:
	match item_id:
		"melt_armor":
			for en in _enemies.duplicate():
				en.armor = 0.0
				_damage_enemy(en, 35.0, true, false)
			Sfx.play("armor_break", -2.0)
		"enemy_jam":
			_buffs["enemy_jam"] = 8.0
			Sfx.play("laser", -4.0)
		"invuln_10":
			_buffs["invuln"] = 10.0
			_p.shield = _p.max_shield
			Sfx.play("pickup", -3.0)
		"fury_12":
			_buffs["fury"] = 12.0
		"fury_8":
			_buffs["fury"] = 8.0
		"frost_12":
			_buffs["enemy_frost"] = 12.0
		"frost_8":
			_buffs["enemy_frost"] = 8.0
		"haste_12":
			_buffs["haste"] = 12.0
		"haste_8":
			_buffs["haste"] = 8.0
		"enemy_slowfire":
			_buffs["enemy_slowfire"] = 12.0
		"big_repair":
			_p.hp = minf(_p.max_hp, _p.hp + _p.max_hp * 0.8)
			_p.shield = _p.max_shield
			_p.xp += int(_p.xp_next * 0.35)
		"small_repair":
			_p.hp = minf(_p.max_hp, _p.hp + 45.0)
			_p.shield = minf(_p.max_shield, _p.shield + _p.max_shield * 0.5)
		"shield_full":
			_p.max_shield += 15.0
			_p.shield = _p.max_shield
		"xp_boost":
			_p.xp += int(_p.xp_next * 0.5)
			_rerolls_left += 1
		"clear_bullets":
			for i in range(_bullets.size() - 1, -1, -1):
				if not bool(_bullets[i].from_player):
					_spawn_particles(_bullets[i].pos, UITheme.COL_CYAN, 3)
					_bullets.remove_at(i)
			for en in _enemies.duplicate():
				if en.pos.distance_to(_p.pos) < 220.0:
					_damage_enemy(en, 25.0, false, false)
			Sfx.play("explode", -4.0)
	_add_float(_p.pos - Vector2(0, 28), "激活: " + title, UITheme.COL_BRASS)

func _update_drones(delta: float) -> void:
	for i in range(_drones.size() - 1, -1, -1):
		var dr: Dictionary = _drones[i]
		dr.life = float(dr.life) - delta
		dr.warmup = maxf(0.0, float(dr.get("warmup", 0.0)) - delta)
		var target := _locked_enemy if not _locked_enemy.is_empty() else _find_nearest_enemy(dr.pos, 720.0)
		if float(dr.warmup) <= 0.0 and not target.is_empty():
			var desired: Vector2 = (target.pos - dr.pos).normalized() * 275.0
			dr.vel = dr.vel.lerp(desired, clampf(6.5 * delta, 0.0, 1.0))
			if dr.pos.distance_to(target.pos) < 22.0:
				var dr_dmg := (48.0 if _active_synergies.get("skynet_swarm", false) else 34.0) * float(_p.dmg_mult)
				_damage_enemy(target, dr_dmg, false, false)
				_spawn_particles(dr.pos, UITheme.COL_ROSE, 14)
				Sfx.play("explode", -6.0)
				_drones.remove_at(i)
				continue
		dr.pos += dr.vel * delta
		if dr.vel.length() > 5.0:
			dr.ang = dr.vel.angle()
		if randf() < 0.45:
			_particles.append({"pos": dr.pos - dr.vel.normalized() * 8.0, "vel": Vector2.ZERO, "life": 0.16, "color": UITheme.COL_ROSE})
		if float(dr.life) <= 0.0:
			_drones.remove_at(i)

func _update_pickups(delta: float) -> void:
	for i in range(_pickups.size() - 1, -1, -1):
		var pk: Dictionary = _pickups[i]
		pk.pulse += delta * 5.0
		if _p.pos.distance_to(pk.pos) < 28.0:
			Sfx.play("pickup", -4.0)
			_p.hp = minf(_p.max_hp, _p.hp + 40.0)
			_p.shield = minf(_p.max_shield, _p.shield + 25.0)
			_add_float(pk.pos, "空投补给 +HP +XP", UITheme.COL_BRASS)
			_pickups.remove_at(i)
			_gain_xp(25)

func _update_vfx(delta: float) -> void:
	for i in range(_tread_marks.size() - 1, -1, -1):
		_tread_marks[i].life = float(_tread_marks[i].life) - delta
		if float(_tread_marks[i].life) <= 0.0:
			_tread_marks.remove_at(i)
	for i in range(_rings.size() - 1, -1, -1):
		var rg: Dictionary = _rings[i]
		rg.life = float(rg.life) - delta
		var ratio := 1.0 - clampf(float(rg.life) / float(rg.max_life), 0.0, 1.0)
		rg.r = lerpf(10.0, float(rg.max_r), ratio)
		if float(rg.life) <= 0.0:
			_rings.remove_at(i)
	for i in range(_beams.size() - 1, -1, -1):
		var bm: Dictionary = _beams[i]
		bm.life = float(bm.life) - delta
		if float(bm.life) <= 0.0:
			_beams.remove_at(i)
	for i in range(_particles.size() - 1, -1, -1):
		var pt: Dictionary = _particles[i]
		pt.pos += pt.vel * delta
		pt.life -= delta
		if pt.life <= 0.0:
			_particles.remove_at(i)
	for i in range(_floats.size() - 1, -1, -1):
		var ft: Dictionary = _floats[i]
		ft.pos.y -= 28.0 * delta
		ft.life -= delta
		if ft.life <= 0.0:
			_floats.remove_at(i)

func _find_nearest_enemy(from: Vector2, max_dist: float) -> Dictionary:
	var best := {}
	var best_d := max_dist
	for en in _enemies:
		var d := from.distance_to(en.pos)
		if d < best_d:
			best_d = d
			best = en
	return best

func _spawn_particles(pos: Vector2, col: Color, count: int) -> void:
	for i in range(count):
		_particles.append({
			"pos": pos, "vel": Vector2.RIGHT.rotated(randf() * TAU) * randf_range(35.0, 145.0),
			"life": randf_range(0.18, 0.42), "color": col
		})

func _add_float(pos: Vector2, text: String, col: Color) -> void:
	_floats.append({"pos": pos, "text": text, "color": col, "life": 0.95})

func _update_hud() -> void:
	if _mode == "无尽狂潮":
		_lbl_wave.text = "WAVE %02d" % _wave
	else:
		_lbl_wave.text = "WAVE %02d / %02d" % [_wave, _total_waves]
	_lbl_kills.text = str(_kills)
	if _mode == "死守塔台":
		_lbl_tower.text = "|  信号塔 %d%%" % int(round(_tower_hp / _tower_max_hp * 100.0))

	_lbl_lv.text = "LV.%d %s" % [_p.level, GameData.get_chassis(_p.chassis_id).name]
	_lbl_hp.text = "%d/%d" % [int(ceil(_p.hp)), int(_p.max_hp)]
	_bar_hp.max_value = _p.max_hp
	_bar_hp.value = _p.hp
	_lbl_sh.text = "护盾 %d" % int(ceil(_p.shield))
	_bar_sh.max_value = _p.max_shield
	_bar_sh.value = _p.shield
	_lbl_xp.text = "XP %d/%d" % [int(_p.xp), int(_p.xp_next)]
	_bar_xp.max_value = _p.xp_next
	_bar_xp.value = _p.xp

	var ch_info := GameData.get_chassis(_p.chassis_id)
	if _skill_cd <= 0.0:
		_lbl_skill.text = "[空格] %s · 就绪" % ch_info.skill_name
		_lbl_skill.add_theme_color_override("font_color", UITheme.COL_BRASS)
	else:
		_lbl_skill.text = "[空格] %s · %.1fs" % [ch_info.skill_name, _skill_cd]
		_lbl_skill.add_theme_color_override("font_color", UITheme.COL_MUTED)

	# Boss Top Banner update
	var active_boss := {}
	for en in _enemies:
		if bool(en.is_boss):
			active_boss = en
			break
	if not active_boss.is_empty():
		_boss_bar_panel.visible = true
		var bname: String = GameData.BOSS_TITLES.get(_map_data.id, "战区领主")
		_lbl_boss_name.text = "BOSS · %s (LV.%d)" % [bname, int(active_boss.level)]
		_bar_boss_ar.max_value = maxf(1.0, float(active_boss.max_armor))
		_bar_boss_ar.value = float(active_boss.armor)
		_bar_boss_hp.max_value = maxf(1.0, float(active_boss.max_hp))
		_bar_boss_hp.value = float(active_boss.hp)
	else:
		_boss_bar_panel.visible = false

	_hud_slots["turret"].text = _p.slot_turret
	_hud_slots["aux"].text = _p.slot_aux
	_hud_slots["chassis"].text = _p.slot_chassis
	_hud_slots["ammo"].text = _p.slot_ammo
	_hud_slots["core"].text = _p.slot_core
	var stiers: Dictionary = _p.slot_tier
	for sk in _hud_slots:
		_hud_slots[sk].add_theme_color_override("font_color", UITheme.get_tier_color(int(stiers.get(sk, 0))))

	var syn_names: Array[String] = []
	var syn_tips: Array[String] = []
	for sid in _active_synergies:
		if bool(_active_synergies[sid]):
			var sd := GameData.get_synergy(sid)
			if not sd.is_empty():
				syn_names.append("★ %s [%s]" % [sd.name, sd.req])
				syn_tips.append("%s【%s】：%s" % [sd.name, sd.req, sd.desc])
	_lbl_hud_synergy.text = "  ".join(syn_names)
	_lbl_hud_synergy.tooltip_text = "\n".join(syn_tips)

	var buff_tags: Array[String] = []
	if float(_buffs["invuln"]) > 0.0: buff_tags.append("无敌 %.1fs" % float(_buffs["invuln"]))
	if float(_buffs["fury"]) > 0.0: buff_tags.append("狂暴火力 %.1fs" % float(_buffs["fury"]))
	if float(_buffs["haste"]) > 0.0: buff_tags.append("极速 %.1fs" % float(_buffs["haste"]))
	if float(_buffs["enemy_jam"]) > 0.0: buff_tags.append("敌军瘫痪 %.1fs" % float(_buffs["enemy_jam"]))
	if float(_buffs["enemy_frost"]) > 0.0: buff_tags.append("全图冰冻 %.1fs" % float(_buffs["enemy_frost"]))
	if float(_buffs["enemy_slowfire"]) > 0.0: buff_tags.append("敌军降速 %.1fs" % float(_buffs["enemy_slowfire"]))
	_lbl_buffs.text = "  |  ".join(buff_tags)

func _draw_world_pixels() -> void:
	_world_canvas.draw_rect(Rect2(Vector2.ZERO, size), Color("#101318"))
	var shake_off := Vector2(randf_range(-_shake, _shake), randf_range(-_shake, _shake))
	var org := _world_origin + shake_off

	# 1. Ground & Tiles
	for y in range(GRID_H):
		for x in range(GRID_W):
			var t: String = _grid[y][x].type
			var rect := Rect2(org + Vector2(x * TILE_SIZE, y * TILE_SIZE), Vector2(TILE_SIZE, TILE_SIZE))
			_world_canvas.draw_texture_rect(PixelArt.get_tile_texture(t), rect, false)

	# 1.2 Tread Marks & Scorched Craters
	for tm in _tread_marks:
		var a: float = clampf(float(tm.life) / 4.0, 0.0, 1.0) * 0.35
		_world_canvas.draw_rect(Rect2(org + tm.pos - Vector2(2, 2), Vector2(4, 4)), Color(0.05, 0.06, 0.08, a))
	for cr in _craters:
		var cpos: Vector2 = org + cr.pos
		_world_canvas.draw_circle(cpos, float(cr.r), Color(0.06, 0.06, 0.07, 0.55))
		_world_canvas.draw_circle(cpos, float(cr.r) * 0.55, Color(0.03, 0.03, 0.04, 0.7))

	# Tower in Defense mode
	if _mode == "死守塔台":
		var tc := org + Vector2(WORLD_W * 0.5, WORLD_H * 0.5)
		_world_canvas.draw_circle(tc, 22.0, Color("#24364a"))
		_world_canvas.draw_circle(tc, 14.0, UITheme.COL_CYAN)
		_world_canvas.draw_rect(Rect2(tc + Vector2(-22, -32), Vector2(44, 5)), Color("#0d1016"))
		_world_canvas.draw_rect(Rect2(tc + Vector2(-21, -31), Vector2(42 * (_tower_hp / _tower_max_hp), 3)), UITheme.COL_CYAN)

	# 2. Pickups
	for pk in _pickups:
		var ppos: Vector2 = org + pk.pos
		var r := 10.0 + sin(pk.pulse) * 2.0
		_world_canvas.draw_rect(Rect2(ppos - Vector2(r, r), Vector2(r * 2, r * 2)), UITheme.COL_BRASS)
		_world_canvas.draw_rect(Rect2(ppos - Vector2(2, 6), Vector2(4, 12)), Color("#fff4d2"))
		_world_canvas.draw_rect(Rect2(ppos - Vector2(6, 2), Vector2(12, 4)), Color("#fff4d2"))

	# 3. Enemies (Pixels + Boss Aura/Telegraph + Dual Armor/HP Bars)
	for en in _enemies:
		var epos: Vector2 = org + en.pos
		var sc := 2.55 if bool(en.is_boss) else 1.55
		if bool(en.is_boss):
			var pulse_r := 38.0 + sin(_lock_spin * 2.5) * 4.0
			_world_canvas.draw_arc(epos, pulse_r, 0.0, TAU, 36, Color(0.95, 0.32, 0.25, 0.75), 3.0)
			_world_canvas.draw_arc(epos, pulse_r - 6.0, 0.0, TAU, 32, Color(0.90, 0.72, 0.41, 0.55), 1.5)
			if float(en.boss_charge_t) > 0.0:
				var cdir := Vector2.RIGHT.rotated(float(en.boss_charge_ang))
				var flash := 0.5 + 0.5 * sin(float(en.boss_charge_t) * 28.0)
				_world_canvas.draw_line(epos + cdir * 24.0, epos + cdir * 620.0, Color(1.0, 0.22, 0.18, 0.35 + flash * 0.55), 3.0)
		if en.armor > 0.0:
			var ar_sz := Vector2(36, 36) * (sc / 1.55)
			_world_canvas.draw_rect(Rect2(epos - ar_sz * 0.5, ar_sz), Color(0.48, 0.77, 0.89, 0.24))
			_world_canvas.draw_rect(Rect2(epos - ar_sz * 0.5, ar_sz), UITheme.COL_CYAN, false, 1.5)

		var mod := Color("#88d4f2") if en.slow_timer > 0.0 else Color.WHITE
		var ch_tex := PixelArt.get_chassis_texture(en.chassis_id, true)
		var tu_tex := PixelArt.get_turret_texture(en.turret_id)
		_world_canvas.draw_set_transform(epos, en.body_ang, Vector2(sc, sc))
		_world_canvas.draw_texture(ch_tex, -ch_tex.get_size() * 0.5, mod)
		_world_canvas.draw_set_transform(epos, en.turret_ang, Vector2(sc, sc))
		_world_canvas.draw_texture(tu_tex, -tu_tex.get_size() * 0.5, mod)
		_world_canvas.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

		var bar_w := 48.0 if en.is_boss else 34.0
		var top_y := epos.y - (36.0 if en.is_boss else 26.0)
		_world_canvas.draw_rect(Rect2(epos.x - bar_w * 0.5 - 1, top_y - 1, bar_w + 2, 9), Color("#0b0e14"))
		_world_canvas.draw_rect(Rect2(epos.x - bar_w * 0.5, top_y, bar_w, 3), Color("#252c38"))
		if en.armor > 0.0:
			_world_canvas.draw_rect(Rect2(epos.x - bar_w * 0.5, top_y, bar_w * (en.armor / en.max_armor), 3), UITheme.COL_CYAN)
		_world_canvas.draw_rect(Rect2(epos.x - bar_w * 0.5, top_y + 4, bar_w, 3), Color("#252c38"))
		_world_canvas.draw_rect(Rect2(epos.x - bar_w * 0.5, top_y + 4, bar_w * maxf(0.05, en.hp / en.max_hp), 3), UITheme.COL_RED)

	# 4. Player Tank (+ Invulnerability Golden Aura if active)
	var ppos: Vector2 = org + _p.pos
	if float(_buffs["invuln"]) > 0.0:
		_world_canvas.draw_arc(ppos, 28.0, 0.0, TAU, 32, UITheme.COL_BRASS, 3.0)
	var p_mod := Color(1, 1, 1, 0.52) if _p.in_bush else Color.WHITE
	var pch := PixelArt.get_chassis_texture(_p.chassis_id, false)
	var ptu := PixelArt.get_turret_texture(_p.turret_id)
	var recoil_vec := -Vector2.RIGHT.rotated(float(_p.turret_ang)) * _recoil
	_world_canvas.draw_set_transform(ppos, _p.body_ang, Vector2(1.65, 1.65))
	_world_canvas.draw_texture(pch, -pch.get_size() * 0.5, p_mod)
	_world_canvas.draw_set_transform(ppos + recoil_vec, _p.turret_ang, Vector2(1.65, 1.65))
	_world_canvas.draw_texture(ptu, -ptu.get_size() * 0.5, p_mod)
	_world_canvas.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

	# 4.5 Locked Target Reticle
	if not _locked_enemy.is_empty() and _enemies.has(_locked_enemy):
		var lpos: Vector2 = org + _locked_enemy.pos
		var lr := 28.0 if bool(_locked_enemy.is_boss) else 22.0
		_world_canvas.draw_arc(lpos, lr, _lock_spin, _lock_spin + 1.1, 12, UITheme.COL_BRASS, 2.5)
		_world_canvas.draw_arc(lpos, lr, _lock_spin + PI, _lock_spin + PI + 1.1, 12, UITheme.COL_BRASS, 2.5)
		_world_canvas.draw_arc(lpos, lr, _lock_spin + PI * 0.5, _lock_spin + PI * 0.5 + 0.6, 8, UITheme.COL_RED, 2.0)
		_world_canvas.draw_arc(lpos, lr, _lock_spin + PI * 1.5, _lock_spin + PI * 1.5 + 0.6, 8, UITheme.COL_RED, 2.0)

	# 5. Visible Armed Pixel Drones
	var drone_tex := PixelArt.get_drone_texture()
	for dr in _drones:
		var dpos: Vector2 = org + dr.pos
		_world_canvas.draw_set_transform(dpos, float(dr.get("ang", 0.0)), Vector2(1.6, 1.6))
		_world_canvas.draw_texture(drone_tex, -drone_tex.get_size() * 0.5)
	_world_canvas.draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

	# 5.5 True Laser / Railgun Beams
	for bm in _beams:
		var ratio: float = clampf(float(bm.life) / float(bm.max_life), 0.0, 1.0)
		var fpos: Vector2 = org + bm.from
		var tpos: Vector2 = org + bm.to
		var col: Color = bm.color
		_world_canvas.draw_line(fpos, tpos, Color(col.r, col.g, col.b, 0.35 * ratio), float(bm.width) * 1.6 * ratio)
		_world_canvas.draw_line(fpos, tpos, Color(col.r, col.g, col.b, 0.85 * ratio), float(bm.width) * 0.75 * ratio)
		_world_canvas.draw_line(fpos, tpos, Color(1, 1, 1, ratio), maxf(1.5, float(bm.width) * 0.28 * ratio))

	# 6. Bullets
	for b in _bullets:
		var bpos: Vector2 = org + b.pos
		var sz: float = b.size
		_world_canvas.draw_rect(Rect2(bpos - Vector2(sz, sz), Vector2(sz * 2.0, sz * 2.0)), b.color)
		_world_canvas.draw_rect(Rect2(bpos - Vector2(sz * 0.4, sz * 0.4), Vector2(sz * 0.8, sz * 0.8)), Color.WHITE)

	# 7. Particles & Expanding Synergy Shockwave Rings
	for pt in _particles:
		_world_canvas.draw_rect(Rect2(org + pt.pos - Vector2(2, 2), Vector2(4, 4)), pt.color)
	for rg in _rings:
		var a: float = clampf(float(rg.life) / float(rg.max_life), 0.0, 1.0)
		var rc: Color = rg.color
		_world_canvas.draw_arc(org + rg.pos, float(rg.r), 0.0, TAU, 36, Color(rc.r, rc.g, rc.b, a * 0.85), 3.0)

	# 8. Fog of War mutator
	if _mutators.has("战争迷雾"):
		_world_canvas.draw_arc(ppos, 260.0, 0.0, TAU, 48, Color(0.05, 0.06, 0.09, 0.72), 180.0)

func _draw() -> void:
	# Smooth Linear Text Overlay (Enemy LV badges & floating combat text)
	var font := UITheme.get_font()
	var org := _world_origin
	for en in _enemies:
		var epos: Vector2 = org + en.pos
		var bar_w := 60.0 if en.is_boss else 42.0
		var top_y := epos.y - (36.0 if en.is_boss else 26.0)
		var lv_str := ("BOSS LV.%d" % en.level) if en.is_boss else ("LV.%d" % en.level)
		draw_string(font, Vector2(epos.x - bar_w * 0.5, top_y - 4), lv_str, HORIZONTAL_ALIGNMENT_CENTER, bar_w, 12, UITheme.COL_BRASS if en.is_boss else Color("#f4efe6"))

	for ft in _floats:
		var fp: Vector2 = org + ft.pos
		draw_string(font, fp + Vector2(1, 1), ft.text, HORIZONTAL_ALIGNMENT_CENTER, -1, 14, Color("#0a0c10"))
		draw_string(font, fp, ft.text, HORIZONTAL_ALIGNMENT_CENTER, -1, 14, ft.color)

func _draw_radar() -> void:
	var rsz := _radar_ctrl.size
	_radar_ctrl.draw_rect(Rect2(Vector2.ZERO, rsz), Color("#0e1117"))
	var sx := rsz.x / float(WORLD_W)
	var sy := rsz.y / float(WORLD_H)
	for pk in _pickups:
		_radar_ctrl.draw_rect(Rect2(pk.pos.x * sx - 2, pk.pos.y * sy - 2, 4, 4), UITheme.COL_BRASS)
	for en in _enemies:
		_radar_ctrl.draw_rect(Rect2(en.pos.x * sx - 2, en.pos.y * sy - 2, 4, 4), UITheme.COL_RED)
	_radar_ctrl.draw_rect(Rect2(_p.pos.x * sx - 2.5, _p.pos.y * sy - 2.5, 5, 5), UITheme.COL_GREEN)

func _toggle_pause() -> void:
	if _paused_overlay != null:
		_paused_overlay.queue_free()
		_paused_overlay = null
		get_tree().paused = false
		_set_battle_cursor(true)
		return
	_set_battle_cursor(false)
	get_tree().paused = true
	var layer := CanvasLayer.new()
	layer.layer = 40
	layer.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(layer)
	_paused_overlay = layer

	var bg := ColorRect.new()
	bg.color = Color(0.05, 0.06, 0.09, 0.78)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(center)

	var panel := PanelContainer.new()
	panel.theme = UITheme.get_root_theme()
	panel.custom_minimum_size = Vector2(320, 0)
	panel.add_theme_stylebox_override("panel", UITheme.make_cast_panel(16, 22))
	center.add_child(panel)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 12)
	panel.add_child(v)

	var t := Label.new()
	t.text = "暂停"
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	t.add_theme_font_size_override("font_size", 22)
	t.add_theme_color_override("font_color", UITheme.COL_TEXT)
	v.add_child(t)

	var b_res := Button.new()
	b_res.text = "继续战斗"
	UITheme.style_button(b_res, true, 10)
	b_res.pressed.connect(_toggle_pause)
	v.add_child(b_res)

	var b_help := Button.new()
	b_help.text = "战地手册（帮助）"
	UITheme.style_button(b_help, false, 10)
	b_help.pressed.connect(func():
		var hm: Control = HelpModalScript.new()
		hm.theme = UITheme.get_root_theme()
		hm.closed.connect(func():
			hm.queue_free()
			_help_overlay = null
		)
		layer.add_child(hm)
		_help_overlay = hm
	)
	v.add_child(b_help)

	var b_set := Button.new()
	b_set.text = "设置"
	UITheme.style_button(b_set, false, 10)
	b_set.pressed.connect(func():
		var sm: Control = SettingsModalScript.new()
		sm.theme = UITheme.get_root_theme()
		sm.closed.connect(func():
			sm.queue_free()
			_settings_overlay = null
		)
		layer.add_child(sm)
		_settings_overlay = sm
	)
	v.add_child(b_set)

	var b_lobby := Button.new()
	b_lobby.text = "返回备战大厅"
	UITheme.style_button(b_lobby, false, 10)
	b_lobby.pressed.connect(func():
		get_tree().paused = false
		return_to_lobby.emit()
	)
	v.add_child(b_lobby)

	var b_menu := Button.new()
	b_menu.text = "返回主菜单"
	UITheme.style_button(b_menu, false, 10)
	b_menu.pressed.connect(func():
		get_tree().paused = false
		return_to_menu.emit()
	)
	v.add_child(b_menu)

func _finish_match(victory: bool) -> void:
	_game_over = true
	_set_battle_cursor(false)
	get_tree().paused = true
	if victory:
		Achievements.stats["games_won"] = int(Achievements.stats.get("games_won", 0)) + 1
		Achievements.unlock("victory")
		if GameData.match_config["difficulty"] == "噩梦":
			Achievements.unlock("nightmare_clear")
		if _mode == "死守塔台" and _tower_hp >= _tower_max_hp * 0.7:
			Achievements.unlock("tower_guard")
		if _mutators.has("战争迷雾"):
			Achievements.unlock("fog_walker")
		if str(_p.chassis_id) == "hover":
			Achievements.unlock("hover_ace")
		Achievements.save_data()

	var layer := CanvasLayer.new()
	layer.layer = 50
	layer.process_mode = Node.PROCESS_MODE_ALWAYS
	add_child(layer)

	var bg := ColorRect.new()
	bg.color = Color(0.05, 0.06, 0.09, 0.84)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	layer.add_child(center)

	var panel := PanelContainer.new()
	panel.theme = UITheme.get_root_theme()
	panel.custom_minimum_size = Vector2(400, 0)
	panel.add_theme_stylebox_override("panel", UITheme.make_cast_panel(16, 24))
	center.add_child(panel)

	var v := VBoxContainer.new()
	v.add_theme_constant_override("separation", 14)
	panel.add_child(v)

	var t := Label.new()
	t.text = "战役胜利" if victory else "战车阵亡"
	t.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	t.add_theme_font_size_override("font_size", 28)
	t.add_theme_color_override("font_color", UITheme.COL_BRASS if victory else UITheme.COL_RED)
	v.add_child(t)

	var summary := Label.new()
	summary.text = "战区：%s\n推进波次：第 %d 波\n击毁敌坦：%d 辆\n战车等级：LV.%d" % [_map_data.name, _wave, _kills, _p.level]
	summary.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	summary.add_theme_font_size_override("font_size", 14)
	summary.add_theme_color_override("font_color", Color("#c5ccd6"))
	v.add_child(summary)

	var b_again := Button.new()
	b_again.text = "返回备战大厅"
	UITheme.style_button(b_again, true, 10)
	b_again.pressed.connect(func():
		get_tree().paused = false
		return_to_lobby.emit()
	)
	v.add_child(b_again)

	var b_menu := Button.new()
	b_menu.text = "返回主菜单"
	UITheme.style_button(b_menu, false, 10)
	b_menu.pressed.connect(func():
		get_tree().paused = false
		return_to_menu.emit()
	)
	v.add_child(b_menu)
