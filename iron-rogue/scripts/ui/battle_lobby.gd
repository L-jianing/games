extends Control

signal back_clicked
signal deploy_clicked

var _tank_preview: TextureRect
var _tank_name: Label
var _tank_desc: Label
var _stats_box: VBoxContainer
var _tank_btns: Dictionary = {}

var _brief_title: Label
var _brief_text: Label
var _summary_lbl: Label

var _map_btns: Dictionary = {}
var _mode_btns: Dictionary = {}
var _diff_btns: Dictionary = {}
var _comp_btns: Dictionary = {}
var _mut_btns: Dictionary = {}
var _enemy_val_lbl: Label
var _adv_panel: Control
var _adv_toggle: Button

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_build_ui()
	_refresh_all()

func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.color = UITheme.COL_BG
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var margin := MarginContainer.new()
	margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	margin.add_theme_constant_override("margin_left", 28)
	margin.add_theme_constant_override("margin_right", 28)
	margin.add_theme_constant_override("margin_top", 22)
	margin.add_theme_constant_override("margin_bottom", 22)
	add_child(margin)

	var hbox := HBoxContainer.new()
	hbox.add_theme_constant_override("separation", 20)
	margin.add_child(hbox)

	# ================= LEFT PANEL: BASE TANK =================
	var left_panel := PanelContainer.new()
	left_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	left_panel.size_flags_stretch_ratio = 0.42
	left_panel.add_theme_stylebox_override("panel", UITheme.make_cast_panel(16, 18))
	hbox.add_child(left_panel)

	var left := VBoxContainer.new()
	left.add_theme_constant_override("separation", 14)
	left_panel.add_child(left)

	var lh := HBoxContainer.new()
	left.add_child(lh)
	var li := TextureRect.new()
	li.texture = PixelArt.get_icon("tank_mini")
	li.custom_minimum_size = Vector2(18, 18)
	li.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	lh.add_child(li)
	var lt := Label.new()
	lt.text = "  出征战车"
	lt.add_theme_font_size_override("font_size", 15)
	lt.add_theme_color_override("font_color", UITheme.COL_GREEN)
	lh.add_child(lt)

	var preview_well := PanelContainer.new()
	preview_well.add_theme_stylebox_override("panel", UITheme.make_cast_well(12, 12))
	left.add_child(preview_well)

	var ph := HBoxContainer.new()
	ph.add_theme_constant_override("separation", 14)
	preview_well.add_child(ph)

	_tank_preview = TextureRect.new()
	_tank_preview.custom_minimum_size = Vector2(96, 96)
	_tank_preview.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	_tank_preview.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	ph.add_child(_tank_preview)

	var pv := VBoxContainer.new()
	pv.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	pv.add_theme_constant_override("separation", 6)
	ph.add_child(pv)

	_tank_name = Label.new()
	_tank_name.add_theme_font_size_override("font_size", 18)
	_tank_name.add_theme_color_override("font_color", UITheme.COL_TEXT)
	pv.add_child(_tank_name)

	_tank_desc = Label.new()
	_tank_desc.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_tank_desc.add_theme_font_size_override("font_size", 13)
	_tank_desc.add_theme_color_override("font_color", Color("#b4bcc8"))
	pv.add_child(_tank_desc)

	_stats_box = VBoxContainer.new()
	_stats_box.add_theme_constant_override("separation", 8)
	left.add_child(_stats_box)

	var tank_grid := GridContainer.new()
	tank_grid.columns = 2
	tank_grid.add_theme_constant_override("h_separation", 10)
	tank_grid.add_theme_constant_override("v_separation", 10)
	left.add_child(tank_grid)

	for ch in GameData.CHASSIS_LIST:
		var b := Button.new()
		b.text = ch.name
		b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		b.custom_minimum_size = Vector2(0, 42)
		b.add_theme_font_size_override("font_size", 14)
		b.pressed.connect(func():
			GameData.match_config["tank_id"] = ch.id
			_refresh_all()
		)
		tank_grid.add_child(b)
		_tank_btns[ch.id] = b

	var spacer := Control.new()
	spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	left.add_child(spacer)

	# Briefing well
	var brief_well := PanelContainer.new()
	var bs := UITheme.make_cast_well(10, 12)
	bs.border_width_left = 4
	bs.border_color = UITheme.COL_BRASS
	brief_well.add_theme_stylebox_override("panel", bs)
	left.add_child(brief_well)

	var bv := VBoxContainer.new()
	bv.add_theme_constant_override("separation", 5)
	brief_well.add_child(bv)

	var bh := HBoxContainer.new()
	bv.add_child(bh)
	var bi := TextureRect.new()
	bi.texture = PixelArt.get_icon("crosshair")
	bi.custom_minimum_size = Vector2(16, 16)
	bi.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	bh.add_child(bi)
	_brief_title = Label.new()
	_brief_title.add_theme_font_size_override("font_size", 13)
	_brief_title.add_theme_color_override("font_color", UITheme.COL_BRASS)
	bh.add_child(_brief_title)

	_brief_text = Label.new()
	_brief_text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_brief_text.add_theme_font_size_override("font_size", 12)
	_brief_text.add_theme_color_override("font_color", Color("#c5ccd6"))
	bv.add_child(_brief_text)

	# ================= RIGHT PANEL: MAP & RULES =================
	var right_panel := PanelContainer.new()
	right_panel.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	right_panel.size_flags_stretch_ratio = 0.58
	right_panel.add_theme_stylebox_override("panel", UITheme.make_cast_panel(16, 18))
	hbox.add_child(right_panel)

	var right := VBoxContainer.new()
	right.add_theme_constant_override("separation", 12)
	right_panel.add_child(right)

	var rh := HBoxContainer.new()
	right.add_child(rh)
	var ri := TextureRect.new()
	ri.texture = PixelArt.get_icon("map")
	ri.custom_minimum_size = Vector2(18, 18)
	ri.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	rh.add_child(ri)
	var rt := Label.new()
	rt.text = "  战场部署"
	rt.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	rt.add_theme_font_size_override("font_size", 15)
	rt.add_theme_color_override("font_color", UITheme.COL_BRASS)
	rh.add_child(rt)
	_summary_lbl = Label.new()
	_summary_lbl.add_theme_font_size_override("font_size", 12)
	_summary_lbl.add_theme_color_override("font_color", UITheme.COL_CYAN)
	rh.add_child(_summary_lbl)

	# 2x4 Maps
	var map_lbl := Label.new()
	map_lbl.text = "战区地图"
	map_lbl.add_theme_font_size_override("font_size", 12)
	map_lbl.add_theme_color_override("font_color", UITheme.COL_MUTED)
	right.add_child(map_lbl)

	var map_grid := GridContainer.new()
	map_grid.columns = 4
	map_grid.add_theme_constant_override("h_separation", 10)
	map_grid.add_theme_constant_override("v_separation", 10)
	right.add_child(map_grid)

	for m in GameData.MAPS:
		var mb := Button.new()
		mb.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		mb.custom_minimum_size = Vector2(0, 88)
		mb.mouse_entered.connect(_set_brief.bind(m.name, m.brief))
		mb.pressed.connect(func():
			GameData.match_config["map_id"] = m.id
			_set_brief(m.name, m.brief)
			_refresh_all()
		)
		var mv := VBoxContainer.new()
		mv.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
		mv.alignment = BoxContainer.ALIGNMENT_CENTER
		mv.add_theme_constant_override("separation", 5)
		mv.mouse_filter = Control.MOUSE_FILTER_IGNORE
		mb.add_child(mv)

		var mt := TextureRect.new()
		mt.texture = PixelArt.get_map_thumb_texture(m.id)
		mt.custom_minimum_size = Vector2(48, 48)
		mt.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		mt.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		mt.mouse_filter = Control.MOUSE_FILTER_IGNORE
		mv.add_child(mt)

		var mn := Label.new()
		mn.text = m.name
		mn.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		mn.add_theme_font_size_override("font_size", 12)
		mn.add_theme_color_override("font_color", UITheme.COL_TEXT)
		mn.mouse_filter = Control.MOUSE_FILTER_IGNORE
		mv.add_child(mn)

		map_grid.add_child(mb)
		_map_btns[m.id] = mb

	# Mode & Difficulty
	var row_md := HBoxContainer.new()
	row_md.add_theme_constant_override("separation", 14)
	right.add_child(row_md)

	var mode_col := VBoxContainer.new()
	mode_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mode_col.add_theme_constant_override("separation", 6)
	row_md.add_child(mode_col)
	var ml := Label.new()
	ml.text = "模式"
	ml.add_theme_font_size_override("font_size", 12)
	ml.add_theme_color_override("font_color", UITheme.COL_MUTED)
	mode_col.add_child(ml)
	var mh := HBoxContainer.new()
	mh.add_theme_constant_override("separation", 6)
	mode_col.add_child(mh)
	for mname in ["歼灭战", "无尽狂潮", "死守塔台"]:
		var b := _make_opt_btn(mname, func():
			GameData.match_config["mode"] = mname
			_refresh_all()
		)
		mh.add_child(b)
		_mode_btns[mname] = b

	var diff_col := VBoxContainer.new()
	diff_col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	diff_col.add_theme_constant_override("separation", 6)
	row_md.add_child(diff_col)
	var dl := Label.new()
	dl.text = "难度"
	dl.add_theme_font_size_override("font_size", 12)
	dl.add_theme_color_override("font_color", UITheme.COL_MUTED)
	diff_col.add_child(dl)
	var dh := HBoxContainer.new()
	dh.add_theme_constant_override("separation", 6)
	diff_col.add_child(dh)
	for dname in ["新兵", "老兵", "王牌", "噩梦"]:
		var b := _make_opt_btn(dname, func():
			GameData.match_config["difficulty"] = dname
			_refresh_all()
		)
		dh.add_child(b)
		_diff_btns[dname] = b

	# Enemy count slider
	var count_head := HBoxContainer.new()
	right.add_child(count_head)
	var cl := Label.new()
	cl.text = "敌军数量"
	cl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	cl.add_theme_font_size_override("font_size", 12)
	cl.add_theme_color_override("font_color", UITheme.COL_MUTED)
	count_head.add_child(cl)
	_enemy_val_lbl = Label.new()
	_enemy_val_lbl.add_theme_font_size_override("font_size", 13)
	_enemy_val_lbl.add_theme_color_override("font_color", UITheme.COL_TEXT)
	count_head.add_child(_enemy_val_lbl)

	var slider := HSlider.new()
	slider.min_value = 10
	slider.max_value = 60
	slider.step = 2
	slider.value = GameData.match_config["enemy_count"]
	slider.value_changed.connect(func(v: float):
		GameData.match_config["enemy_count"] = int(v)
		_enemy_val_lbl.text = "%d 辆" % int(v)
	)
	right.add_child(slider)

	# Collapsible Advanced Rules
	var adv_well := PanelContainer.new()
	adv_well.add_theme_stylebox_override("panel", UITheme.make_cast_well(10, 10))
	right.add_child(adv_well)

	var adv_v := VBoxContainer.new()
	adv_v.add_theme_constant_override("separation", 8)
	adv_well.add_child(adv_v)

	_adv_toggle = Button.new()
	_adv_toggle.text = "高级规则  ▾"
	_adv_toggle.alignment = HORIZONTAL_ALIGNMENT_LEFT
	_adv_toggle.flat = true
	_adv_toggle.add_theme_font_size_override("font_size", 13)
	_adv_toggle.add_theme_color_override("font_color", UITheme.COL_BRASS)
	_adv_toggle.pressed.connect(func():
		_adv_panel.visible = not _adv_panel.visible
		_adv_toggle.text = "高级规则  ▾" if _adv_panel.visible else "高级规则  ▸"
	)
	adv_v.add_child(_adv_toggle)

	_adv_panel = HBoxContainer.new()
	_adv_panel.add_theme_constant_override("separation", 14)
	adv_v.add_child(_adv_panel)

	var comp_v := VBoxContainer.new()
	comp_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	comp_v.add_theme_constant_override("separation", 6)
	_adv_panel.add_child(comp_v)
	var col_l := Label.new()
	col_l.text = "敌军编队"
	col_l.add_theme_font_size_override("font_size", 11)
	col_l.add_theme_color_override("font_color", UITheme.COL_MUTED)
	comp_v.add_child(col_l)
	var comp_g := GridContainer.new()
	comp_g.columns = 2
	comp_g.add_theme_constant_override("h_separation", 6)
	comp_g.add_theme_constant_override("v_separation", 6)
	comp_v.add_child(comp_g)
	for cname in ["均衡混编", "轻坦蜂群", "重甲铁壁", "远程炮阵"]:
		var b := _make_opt_btn(cname, func():
			GameData.match_config["composition"] = cname
			_refresh_all()
		)
		comp_g.add_child(b)
		_comp_btns[cname] = b

	var mut_v := VBoxContainer.new()
	mut_v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	mut_v.add_theme_constant_override("separation", 6)
	_adv_panel.add_child(mut_v)
	var mul_l := Label.new()
	mul_l.text = "特殊规则"
	mul_l.add_theme_font_size_override("font_size", 11)
	mul_l.add_theme_color_override("font_color", UITheme.COL_MUTED)
	mut_v.add_child(mul_l)
	var mut_g := GridContainer.new()
	mut_g.columns = 2
	mut_g.add_theme_constant_override("h_separation", 6)
	mut_g.add_theme_constant_override("v_separation", 6)
	mut_v.add_child(mut_g)
	for mname in ["空投争夺", "跳弹法则", "战争迷雾", "极速爽局"]:
		var b := _make_opt_btn(mname, func():
			var arr: Array = GameData.match_config["mutators"]
			if arr.has(mname):
				arr.erase(mname)
			else:
				arr.append(mname)
			_refresh_all()
		)
		mut_g.add_child(b)
		_mut_btns[mname] = b

	var r_spacer := Control.new()
	r_spacer.size_flags_vertical = Control.SIZE_EXPAND_FILL
	right.add_child(r_spacer)

	# Bottom action bar
	var footer := HBoxContainer.new()
	footer.add_theme_constant_override("separation", 12)
	right.add_child(footer)

	var btn_back := Button.new()
	btn_back.text = "  返回"
	btn_back.icon = PixelArt.get_icon("back")
	btn_back.custom_minimum_size = Vector2(110, 44)
	UITheme.style_button(btn_back, false, 10)
	btn_back.pressed.connect(func(): back_clicked.emit())
	footer.add_child(btn_back)

	var btn_go := Button.new()
	btn_go.text = "  开始战斗"
	btn_go.icon = PixelArt.get_icon("play_dark")
	btn_go.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btn_go.custom_minimum_size = Vector2(0, 44)
	btn_go.add_theme_font_size_override("font_size", 16)
	UITheme.style_button(btn_go, true, 10)
	btn_go.pressed.connect(func(): deploy_clicked.emit())
	footer.add_child(btn_go)

	var cur_map := GameData.get_map(GameData.match_config["map_id"])
	_set_brief(cur_map.name, cur_map.brief)

func _make_opt_btn(label: String, on_click: Callable) -> Button:
	var b := Button.new()
	b.text = label
	b.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	b.add_theme_font_size_override("font_size", 12)
	b.mouse_entered.connect(func():
		if GameData.BRIEF_TIPS.has(label):
			_set_brief(label, GameData.BRIEF_TIPS[label])
	)
	b.pressed.connect(on_click)
	return b

func _set_brief(title: String, text: String) -> void:
	_brief_title.text = "  " + title
	_brief_text.text = text

func _refresh_all() -> void:
	var cfg := GameData.match_config
	var ch := GameData.get_chassis(cfg["tank_id"])
	_tank_preview.texture = PixelArt.get_tank_preview_texture(ch.id, "single")
	_tank_name.text = ch.name
	_tank_desc.text = ch.desc

	for c in _stats_box.get_children():
		c.queue_free()
	for pair in [["火力", ch.firepower, UITheme.COL_ORANGE], ["射速", ch.firerate, UITheme.COL_CYAN], ["护甲", ch.armor_stat, UITheme.COL_GREEN], ["移速", ch.speed_stat, UITheme.COL_BRASS]]:
		var row := HBoxContainer.new()
		row.add_theme_constant_override("separation", 10)
		var l := Label.new()
		l.text = pair[0]
		l.custom_minimum_size = Vector2(36, 0)
		l.add_theme_font_size_override("font_size", 12)
		l.add_theme_color_override("font_color", UITheme.COL_MUTED)
		row.add_child(l)
		var bar := UITheme.make_bar(pair[1], 100.0, pair[2], 8)
		bar.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		bar.size_flags_vertical = Control.SIZE_SHRINK_CENTER
		row.add_child(bar)
		var v := Label.new()
		v.text = str(pair[1])
		v.custom_minimum_size = Vector2(28, 0)
		v.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
		v.add_theme_font_size_override("font_size", 12)
		v.add_theme_color_override("font_color", UITheme.COL_TEXT)
		row.add_child(v)
		_stats_box.add_child(row)

	for id in _tank_btns:
		UITheme.style_option_chip(_tank_btns[id], id == cfg["tank_id"])
	for id in _map_btns:
		UITheme.style_option_chip(_map_btns[id], id == cfg["map_id"])
	for k in _mode_btns:
		UITheme.style_option_chip(_mode_btns[k], k == cfg["mode"])
	for k in _diff_btns:
		UITheme.style_option_chip(_diff_btns[k], k == cfg["difficulty"])
	for k in _comp_btns:
		UITheme.style_option_chip(_comp_btns[k], k == cfg["composition"])
	var muts: Array = cfg["mutators"]
	for k in _mut_btns:
		UITheme.style_option_chip(_mut_btns[k], muts.has(k))

	_enemy_val_lbl.text = "%d 辆" % int(cfg["enemy_count"])
	var m := GameData.get_map(cfg["map_id"])
	_summary_lbl.text = "%s · %s · %s" % [m.name, cfg["mode"], cfg["difficulty"]]
