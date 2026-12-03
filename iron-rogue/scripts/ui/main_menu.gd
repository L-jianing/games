extends Control

signal start_clicked
signal help_clicked
signal achievements_clicked
signal settings_clicked
signal quit_clicked

var _bg_tanks: Array[Dictionary] = []

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_init_bg_tanks()
	_build_ui()

func _init_bg_tanks() -> void:
	_bg_tanks = [
		{"pos": Vector2(160, 170), "vel": Vector2(18, 6), "ch": "heavy", "tu": "howitzer", "ang": 0.3},
		{"pos": Vector2(1080, 520), "vel": Vector2(-22, -8), "ch": "scout", "tu": "twin", "ang": 3.4},
		{"pos": Vector2(220, 560), "vel": Vector2(14, -10), "ch": "hover", "tu": "laser", "ang": -0.4},
		{"pos": Vector2(1020, 160), "vel": Vector2(-16, 10), "ch": "standard", "tu": "shotgun", "ang": 2.6}
	]

func _process(delta: float) -> void:
	var sz := size
	for t in _bg_tanks:
		t.pos += t.vel * delta
		if t.pos.x < 40 or t.pos.x > sz.x - 40:
			t.vel.x *= -1.0
		if t.pos.y < 40 or t.pos.y > sz.y - 40:
			t.vel.y *= -1.0
		t.ang += delta * 0.25
	queue_redraw()

func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), UITheme.COL_BG)
	var grid_col := Color("#1e232c")
	for x in range(0, int(size.x), 36):
		draw_line(Vector2(x, 0), Vector2(x, size.y), grid_col, 1.0)
	for y in range(0, int(size.y), 36):
		draw_line(Vector2(0, y), Vector2(size.x, y), grid_col, 1.0)

	for t in _bg_tanks:
		var ch_tex := PixelArt.get_chassis_texture(t.ch, false)
		var tu_tex := PixelArt.get_turret_texture(t.tu)
		draw_set_transform(t.pos, 0.0, Vector2(3.0, 3.0))
		draw_texture(ch_tex, -ch_tex.get_size() * 0.5, Color(1, 1, 1, 0.26))
		draw_set_transform(t.pos, t.ang, Vector2(3.0, 3.0))
		draw_texture(tu_tex, -tu_tex.get_size() * 0.5, Color(1, 1, 1, 0.26))
	draw_set_transform(Vector2.ZERO, 0.0, Vector2.ONE)

func _build_ui() -> void:
	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(center)

	var wrap := VBoxContainer.new()
	wrap.custom_minimum_size = Vector2(380, 0)
	wrap.add_theme_constant_override("separation", 24)
	center.add_child(wrap)

	var title := Label.new()
	title.text = "IRON ROGUE"
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	title.add_theme_font_size_override("font_size", 52)
	title.add_theme_color_override("font_color", UITheme.COL_TEXT)
	title.add_theme_color_override("font_shadow_color", Color("#090b0f"))
	title.add_theme_constant_override("shadow_offset_y", 5)
	wrap.add_child(title)

	var panel := PanelContainer.new()
	panel.add_theme_stylebox_override("panel", UITheme.make_cast_panel(16, 22))
	wrap.add_child(panel)

	var box := VBoxContainer.new()
	box.add_theme_constant_override("separation", 12)
	panel.add_child(box)

	var btn_start := _make_menu_btn("开始游戏", "play_dark", true)
	btn_start.pressed.connect(func(): start_clicked.emit())
	box.add_child(btn_start)

	var btn_help := _make_menu_btn("帮助", "book", false)
	btn_help.pressed.connect(func(): help_clicked.emit())
	box.add_child(btn_help)

	var btn_ach := _make_menu_btn("成就", "trophy", false)
	btn_ach.pressed.connect(func(): achievements_clicked.emit())
	box.add_child(btn_ach)

	var row_bottom := HBoxContainer.new()
	row_bottom.add_theme_constant_override("separation", 10)
	box.add_child(row_bottom)

	var btn_set := _make_menu_btn("设置", "gear", false)
	btn_set.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btn_set.pressed.connect(func(): settings_clicked.emit())
	row_bottom.add_child(btn_set)

	var btn_quit := _make_menu_btn("退出", "power", false)
	btn_quit.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	btn_quit.pressed.connect(func(): quit_clicked.emit())
	row_bottom.add_child(btn_quit)

	var ver := Label.new()
	ver.text = "v0.1"
	ver.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	ver.add_theme_font_size_override("font_size", 12)
	ver.add_theme_color_override("font_color", Color("#646d7a"))
	wrap.add_child(ver)

func _make_menu_btn(text: String, icon_name: String, is_brass: bool) -> Button:
	var btn := Button.new()
	btn.text = "  " + text
	btn.icon = PixelArt.get_icon(icon_name)
	btn.expand_icon = false
	btn.custom_minimum_size = Vector2(0, 50 if is_brass else 44)
	btn.add_theme_font_size_override("font_size", 18 if is_brass else 16)
	UITheme.style_button(btn, is_brass, 11)
	return btn
