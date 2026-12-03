extends Control

signal card_chosen(card: Dictionary)

var _cards_row: HBoxContainer
var _reroll_btn: Button
var _tank_preview: TextureRect
var _tank_label: Label
var _slot_boxes: Dictionary = {}
var _slot_vals: Dictionary = {}
var _stats_box: VBoxContainer
var _synergy_lbl: Label
var _has_ricochet_mut := false

var _current_cards: Array[Dictionary] = []
var _rerolls_left := 3
var _used_reroll := false
var _player_state: Dictionary = {}
var _hovered_card: Dictionary = {}
var _input_lock_timer := 0.55
var _wait_mouse_release := false

func setup(player_state: Dictionary, rerolls: int, map_bias_slots: Array) -> void:
	_player_state = player_state.duplicate(true)
	_rerolls_left = rerolls
	_used_reroll = false
	_has_ricochet_mut = GameData.match_config["mutators"].has("跳弹法则")
	_input_lock_timer = 0.55
	_wait_mouse_release = Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)
	_deal_cards(map_bias_slots)

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	process_mode = Node.PROCESS_MODE_ALWAYS
	_build_ui()
	_refresh_cards()
	_refresh_footer()
	modulate.a = 0.0
	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(self, "modulate:a", 1.0, 0.22)

func _process(delta: float) -> void:
	if _input_lock_timer > 0.0:
		_input_lock_timer = maxf(0.0, _input_lock_timer - delta)
	if _wait_mouse_release and not Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		_wait_mouse_release = false

func _can_accept_click() -> bool:
	return _input_lock_timer <= 0.0 and not _wait_mouse_release

func _deal_cards(bias_slots: Array) -> void:
	var slot_tiers: Dictionary = _player_state.get("slot_tier", {"turret": 0, "aux": 0, "chassis": 0, "ammo": 0, "core": 0})
	var slot_ids: Dictionary = _player_state.get("slot_card_id", {})
	var equip_pool: Array[Dictionary] = []
	var item_pool: Array[Dictionary] = []

	for c in GameData.UPGRADE_CARDS:
		var slot_key: String = str(c.slot)
		if slot_key == "item":
			item_pool.append(c)
			continue
		var cur_tier: int = int(slot_tiers.get(slot_key, 0))
		var card_tier: int = int(GameData.RARITY_RANK.get(str(c.rarity), 1))
		# Strictly never offer lower-tier gear than currently equipped in that slot
		if card_tier < cur_tier:
			continue
		if str(slot_ids.get(slot_key, "")) == str(c.id):
			continue
		equip_pool.append(c)

	equip_pool.shuffle()
	item_pool.shuffle()
	_current_cards.clear()

	# Prefer 1 equipment card matching map resource bias
	for c in equip_pool:
		if bias_slots.has(c.slot) and _current_cards.size() < 1:
			_current_cards.append(c)
			break

	# 45% chance to include 1 random tactical item card (leaves 2+ equipment cards)
	if not item_pool.is_empty() and randf() < 0.45:
		_current_cards.append(item_pool[0])

	# Fill remaining with diverse equipment slots
	var used_slots: Dictionary = {}
	for c in _current_cards:
		used_slots[c.slot] = true
	for c in equip_pool:
		if _current_cards.size() >= 3:
			break
		if not _current_cards.has(c) and not used_slots.has(c.slot):
			_current_cards.append(c)
			used_slots[c.slot] = true
	for c in equip_pool:
		if _current_cards.size() >= 3:
			break
		if not _current_cards.has(c):
			_current_cards.append(c)
	for c in item_pool:
		if _current_cards.size() >= 3:
			break
		if not _current_cards.has(c):
			_current_cards.append(c)

func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.color = Color(0.05, 0.06, 0.09, 0.84)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 44)
	margin.add_theme_constant_override("margin_right", 44)
	margin.add_theme_constant_override("margin_top", 28)
	margin.add_theme_constant_override("margin_bottom", 28)
	add_child(margin)

	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 18)
	margin.add_child(root)

	# Header
	var header := HBoxContainer.new()
	root.add_child(header)

	var lv_pill := PanelContainer.new()
	var ps := StyleBoxFlat.new()
	ps.bg_color = UITheme.COL_BRASS
	ps.set_corner_radius_all(12)
	ps.content_margin_left = 12
	ps.content_margin_right = 12
	ps.content_margin_top = 4
	ps.content_margin_bottom = 4
	lv_pill.add_theme_stylebox_override("panel", ps)
	var lv_l := Label.new()
	lv_l.text = "LV.%d" % int(_player_state.get("level", 2))
	lv_l.add_theme_font_size_override("font_size", 13)
	lv_l.add_theme_color_override("font_color", Color("#1a1308"))
	lv_pill.add_child(lv_l)
	header.add_child(lv_pill)

	var title := Label.new()
	title.text = "   战地改装"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 20)
	title.add_theme_color_override("font_color", UITheme.COL_TEXT)
	header.add_child(title)

	_reroll_btn = Button.new()
	_reroll_btn.icon = PixelArt.get_icon("dice")
	_reroll_btn.text = "  重抽 (%d)" % _rerolls_left
	UITheme.style_button(_reroll_btn, false, 10)
	_reroll_btn.pressed.connect(func():
		if not _can_accept_click() or _rerolls_left <= 0:
			return
		_rerolls_left -= 1
		_used_reroll = true
		Sfx.play("click")
		_reroll_btn.text = "  重抽 (%d)" % _rerolls_left
		_reroll_btn.disabled = _rerolls_left <= 0
		_deal_cards([])
		_hovered_card = {}
		_refresh_cards()
		_refresh_footer()
	)
	header.add_child(_reroll_btn)

	# 3 Cards Row
	var cards_center := CenterContainer.new()
	cards_center.size_flags_vertical = Control.SIZE_EXPAND_FILL
	root.add_child(cards_center)

	_cards_row = HBoxContainer.new()
	_cards_row.add_theme_constant_override("separation", 28)
	cards_center.add_child(_cards_row)

	# Bottom Cast Panel (Tank + 5 Slots + Stat Preview + Synergy Bar)
	var footer_panel := PanelContainer.new()
	footer_panel.add_theme_stylebox_override("panel", UITheme.make_cast_panel(16, 14))
	root.add_child(footer_panel)

	var footer_v := VBoxContainer.new()
	footer_v.add_theme_constant_override("separation", 10)
	footer_panel.add_child(footer_v)

	var fh := HBoxContainer.new()
	fh.add_theme_constant_override("separation", 18)
	footer_v.add_child(fh)

	# Tank preview
	var tv := HBoxContainer.new()
	tv.add_theme_constant_override("separation", 12)
	fh.add_child(tv)

	var tw := PanelContainer.new()
	tw.add_theme_stylebox_override("panel", UITheme.make_cast_well(10, 6))
	tv.add_child(tw)
	_tank_preview = TextureRect.new()
	_tank_preview.custom_minimum_size = Vector2(68, 68)
	_tank_preview.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_tank_preview.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	tw.add_child(_tank_preview)

	_tank_label = Label.new()
	_tank_label.custom_minimum_size = Vector2(140, 0)
	_tank_label.vertical_alignment = VERTICAL_ALIGNMENT_CENTER
	_tank_label.add_theme_font_size_override("font_size", 14)
	_tank_label.add_theme_color_override("font_color", UITheme.COL_TEXT)
	tv.add_child(_tank_label)

	# 5 Modular Slots
	var slots_row := HBoxContainer.new()
	slots_row.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	slots_row.add_theme_constant_override("separation", 8)
	fh.add_child(slots_row)

	for sdef in [
		["turret", "主炮", "slot_turret", UITheme.COL_CYAN],
		["aux", "副挂", "slot_aux", UITheme.COL_ROSE],
		["chassis", "底盘", "slot_chassis", UITheme.COL_GREEN],
		["ammo", "弹药", "slot_ammo", UITheme.COL_PURPLE],
		["core", "核心", "slot_core", UITheme.COL_BRASS]
	]:
		var sb := PanelContainer.new()
		sb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		sb.add_theme_stylebox_override("panel", UITheme.make_cast_well(10, 8))
		slots_row.add_child(sb)
		_slot_boxes[sdef[0]] = sb

		var sv := VBoxContainer.new()
		sv.add_theme_constant_override("separation", 4)
		sb.add_child(sv)

		var sh := HBoxContainer.new()
		sv.add_child(sh)
		var si := TextureRect.new()
		si.texture = PixelArt.get_icon(sdef[2])
		si.custom_minimum_size = Vector2(14, 14)
		si.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		sh.add_child(si)
		var sl := Label.new()
		sl.text = " " + sdef[1]
		sl.add_theme_font_size_override("font_size", 11)
		sl.add_theme_color_override("font_color", UITheme.COL_MUTED)
		sh.add_child(sl)

		var sval := Label.new()
		sval.add_theme_font_size_override("font_size", 12)
		sval.add_theme_color_override("font_color", sdef[3])
		sval.clip_text = true
		sv.add_child(sval)
		_slot_vals[sdef[0]] = sval

	# Stats Preview
	_stats_box = VBoxContainer.new()
	_stats_box.custom_minimum_size = Vector2(240, 0)
	_stats_box.add_theme_constant_override("separation", 6)
	fh.add_child(_stats_box)

	# Synergy Status Strip at bottom of modal
	_synergy_lbl = Label.new()
	_synergy_lbl.add_theme_font_size_override("font_size", 12)
	_synergy_lbl.add_theme_color_override("font_color", UITheme.COL_BRASS)
	footer_v.add_child(_synergy_lbl)

func _refresh_cards() -> void:
	for ch in _cards_row.get_children():
		ch.queue_free()

	for card in _current_cards:
		var btn := Button.new()
		btn.custom_minimum_size = Vector2(262, 360)
		var shell := UITheme.make_card_shell(card.rarity)
		var hover_shell := shell.duplicate()
		hover_shell.shadow_size = 20
		hover_shell.border_width_top = 4
		hover_shell.border_width_bottom = 4
		hover_shell.border_width_left = 4
		hover_shell.border_width_right = 4
		btn.add_theme_stylebox_override("normal", shell)
		btn.add_theme_stylebox_override("hover", hover_shell)
		btn.add_theme_stylebox_override("pressed", shell)
		btn.add_theme_stylebox_override("focus", hover_shell)
		btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND

		var v := VBoxContainer.new()
		v.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		v.add_theme_constant_override("separation", 10)
		v.mouse_filter = Control.MOUSE_FILTER_IGNORE
		btn.add_child(v)

		var m := MarginContainer.new()
		m.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		m.add_theme_constant_override("margin_left", 14)
		m.add_theme_constant_override("margin_right", 14)
		m.add_theme_constant_override("margin_top", 14)
		m.add_theme_constant_override("margin_bottom", 14)
		m.mouse_filter = Control.MOUSE_FILTER_IGNORE
		btn.add_child(m)

		var inner := VBoxContainer.new()
		inner.add_theme_constant_override("separation", 10)
		inner.mouse_filter = Control.MOUSE_FILTER_IGNORE
		m.add_child(inner)

		# Top pill + code
		var top := HBoxContainer.new()
		top.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(top)

		var pill := PanelContainer.new()
		pill.mouse_filter = Control.MOUSE_FILTER_IGNORE
		var ps := StyleBoxFlat.new()
		ps.bg_color = UITheme.get_rarity_color(card.rarity)
		ps.set_corner_radius_all(10)
		ps.content_margin_left = 8
		ps.content_margin_right = 8
		ps.content_margin_top = 2
		ps.content_margin_bottom = 2
		pill.add_theme_stylebox_override("panel", ps)
		var pl := Label.new()
		pl.text = "%s · %s" % [card.rarity, card.slot_label]
		pl.add_theme_font_size_override("font_size", 11)
		pl.add_theme_color_override("font_color", Color("#16120c"))
		pl.mouse_filter = Control.MOUSE_FILTER_IGNORE
		pill.add_child(pl)
		top.add_child(pill)

		var sp := Control.new()
		sp.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		sp.mouse_filter = Control.MOUSE_FILTER_IGNORE
		top.add_child(sp)

		var code_l := Label.new()
		code_l.text = card.code
		code_l.add_theme_font_size_override("font_size", 11)
		code_l.add_theme_color_override("font_color", UITheme.COL_MUTED)
		code_l.mouse_filter = Control.MOUSE_FILTER_IGNORE
		top.add_child(code_l)

		# Art viewport
		var art_well := PanelContainer.new()
		art_well.add_theme_stylebox_override("panel", UITheme.make_cast_well(10, 4))
		art_well.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(art_well)

		var art := TextureRect.new()
		art.texture = PixelArt.get_card_art_texture(card.art)
		art.custom_minimum_size = Vector2(0, 128)
		art.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		art.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		art.mouse_filter = Control.MOUSE_FILTER_IGNORE
		art_well.add_child(art)

		# Title & desc
		var nm := Label.new()
		nm.text = card.title
		nm.add_theme_font_size_override("font_size", 17)
		nm.add_theme_color_override("font_color", UITheme.COL_TEXT)
		nm.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(nm)

		var ds := Label.new()
		ds.text = card.desc
		ds.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		ds.size_flags_vertical = Control.SIZE_EXPAND_FILL
		ds.add_theme_font_size_override("font_size", 12)
		ds.add_theme_color_override("font_color", Color("#c2c9d4"))
		ds.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(ds)

		# Only show synergy badge when selecting this card ACTIVATES or BREAKS a synergy
		var syn_info := GameData.simulate_card_synergies(card, _player_state, _has_ricochet_mut)
		var newly: Array = syn_info["newly_activated"]
		var broken: Array = syn_info["broken"]
		if not newly.is_empty():
			var syn_def := GameData.get_synergy(newly[0])
			var sb := Label.new()
			sb.text = "★ 可激活：%s\n[%s]" % [syn_def.name, syn_def.req]
			sb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			sb.add_theme_font_size_override("font_size", 11)
			sb.add_theme_color_override("font_color", UITheme.COL_BRASS)
			sb.mouse_filter = Control.MOUSE_FILTER_IGNORE
			inner.add_child(sb)
		if not broken.is_empty():
			var syn_def := GameData.get_synergy(broken[0])
			var wb := Label.new()
			wb.text = "⚠ 将破坏：%s\n[%s]" % [syn_def.name, syn_def.req]
			wb.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
			wb.add_theme_font_size_override("font_size", 11)
			wb.add_theme_color_override("font_color", UITheme.COL_RED)
			wb.mouse_filter = Control.MOUSE_FILTER_IGNORE
			inner.add_child(wb)

		# Stat chips
		var chips := HBoxContainer.new()
		chips.add_theme_constant_override("separation", 6)
		chips.mouse_filter = Control.MOUSE_FILTER_IGNORE
		inner.add_child(chips)
		var labels := {"firepower": "火力", "firerate": "射速", "armor": "护甲", "speed": "移速"}
		for k in card.delta:
			var val: int = card.delta[k]
			if val == 0:
				continue
			var cl := Label.new()
			cl.text = "%s %s%d" % [labels[k], "+" if val > 0 else "", val]
			cl.add_theme_font_size_override("font_size", 11)
			cl.add_theme_color_override("font_color", UITheme.COL_GREEN if val > 0 else UITheme.COL_RED)
			cl.mouse_filter = Control.MOUSE_FILTER_IGNORE
			chips.add_child(cl)

		btn.mouse_entered.connect(func():
			_hovered_card = card
			_refresh_footer()
		)
		btn.mouse_exited.connect(func():
			if _hovered_card == card:
				_hovered_card = {}
				_refresh_footer()
		)
		btn.pressed.connect(func():
			if not _can_accept_click():
				return
			Sfx.play("equip")
			if _used_reroll and card.rarity == "传说":
				Achievements.unlock("collector_3")
			card_chosen.emit(card)
		)
		_cards_row.add_child(btn)

func _refresh_footer() -> void:
	var ch_id: String = _player_state.get("chassis_id", "standard")
	var tu_id: String = _player_state.get("turret_id", "single")
	if not _hovered_card.is_empty() and _hovered_card.has("turret_id"):
		tu_id = _hovered_card["turret_id"]

	_tank_preview.texture = PixelArt.get_tank_preview_texture(ch_id, tu_id)
	_tank_label.text = "%s\n%s" % [GameData.get_chassis(ch_id).name, _player_state.get("slot_turret", "单管主炮")]

	_slot_vals["turret"].text = _player_state.get("slot_turret", "单管主炮")
	_slot_vals["aux"].text = _player_state.get("slot_aux", "空槽位")
	_slot_vals["chassis"].text = _player_state.get("slot_chassis", "标准装甲")
	_slot_vals["ammo"].text = _player_state.get("slot_ammo", "标准弹")
	_slot_vals["core"].text = _player_state.get("slot_core", "标准核心")

	var slot_tiers: Dictionary = _player_state.get("slot_tier", {"turret": 0, "aux": 0, "chassis": 0, "ammo": 0, "core": 0})
	for s in _slot_boxes:
		var tier: int = int(slot_tiers.get(s, 0))
		var tier_col: Color = UITheme.get_tier_color(tier)
		var is_hl: bool = (not _hovered_card.is_empty() and str(_hovered_card.slot) == s)
		var display_col: Color = UITheme.get_rarity_color(str(_hovered_card.rarity)) if is_hl else tier_col
		_slot_vals[s].add_theme_color_override("font_color", display_col)
		var border_col: Color = display_col if (is_hl or tier > 0) else UITheme.COL_WELL_BORDER
		var st := UITheme.make_cast_well(10, 8, border_col)
		if is_hl:
			st.set_border_width_all(2)
		_slot_boxes[s].add_theme_stylebox_override("panel", st)

	for c in _stats_box.get_children():
		c.queue_free()
	var base_stats: Dictionary = _player_state.get("stats", {"firepower": 65, "firerate": 62, "armor": 68, "speed": 65})
	for pair in [["火力", "firepower", UITheme.COL_ORANGE], ["射速", "firerate", UITheme.COL_CYAN], ["护甲", "armor", UITheme.COL_GREEN], ["移速", "speed", UITheme.COL_BRASS]]:
		var base: int = int(base_stats.get(pair[1], 50))
		var d: int = int(_hovered_card.delta.get(pair[1], 0)) if not _hovered_card.is_empty() else 0
		var next_v := clampi(base + d, 10, 100)
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 6)
		var l := Label.new()
		l.text = pair[0]
		l.custom_minimum_size = Vector2(32, 0)
		l.add_theme_font_size_override("font_size", 11)
		l.add_theme_color_override("font_color", UITheme.COL_MUTED)
		row.add_child(l)
		var bar := UITheme.make_bar(next_v, 100.0, UITheme.COL_GREEN if d > 0 else pair[2], 7)
		bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		row.add_child(bar)
		var dl := Label.new()
		dl.custom_minimum_size = Vector2(32, 0)
		dl.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		dl.add_theme_font_size_override("font_size", 11)
		if d > 0:
			dl.text = "+%d" % d
			dl.add_theme_color_override("font_color", UITheme.COL_GREEN)
		elif d < 0:
			dl.text = "%d" % d
			dl.add_theme_color_override("font_color", UITheme.COL_RED)
		else:
			dl.text = str(base)
			dl.add_theme_color_override("font_color", UITheme.COL_TEXT)
		row.add_child(dl)
		_stats_box.add_child(row)

	# Update Synergy Status Bar (hidden when no active/triggered/broken synergy)
	var cur_syns := GameData.evaluate_synergies(_player_state, _has_ricochet_mut)
	var parts: Array[String] = []
	var has_break := false
	for sid in cur_syns:
		var sdef := GameData.get_synergy(sid)
		parts.append("★ 已激活：%s【%s】— %s" % [sdef.name, sdef.req, sdef.desc])
	if not _hovered_card.is_empty():
		var sim_info := GameData.simulate_card_synergies(_hovered_card, _player_state, _has_ricochet_mut)
		for nsid in sim_info["newly_activated"]:
			var sdef := GameData.get_synergy(nsid)
			parts.append("▶ 可激活：%s【%s】— %s" % [sdef.name, sdef.req, sdef.desc])
		for bsid in sim_info["broken"]:
			has_break = true
			var sdef := GameData.get_synergy(bsid)
			parts.append("⚠ 将破坏：%s【%s】" % [sdef.name, sdef.req])
	if parts.is_empty():
		_synergy_lbl.visible = false
	else:
		_synergy_lbl.visible = true
		_synergy_lbl.text = "  |  ".join(parts)
		_synergy_lbl.add_theme_color_override("font_color", UITheme.COL_RED if has_break else UITheme.COL_BRASS)
