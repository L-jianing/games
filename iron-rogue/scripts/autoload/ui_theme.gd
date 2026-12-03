extends Node

# ==============================================================================
# Cast-Iron & Brushed-Brass Industrial UI Theme Factory (V4 Aesthetics)
# ==============================================================================

const COL_BG := Color("#15181e")
const COL_PANEL := Color("#20252e")
const COL_PANEL_BORDER := Color("#3d4554")
const COL_WELL := Color("#12151b")
const COL_WELL_BORDER := Color("#2b323e")

const COL_TEXT := Color("#f4efe6")
const COL_MUTED := Color("#9ca5b3")
const COL_BRASS := Color("#e5b769")
const COL_BRASS_DARK := Color("#8a5d1c")
const COL_GREEN := Color("#7ec699")
const COL_CYAN := Color("#7cc4e4")
const COL_RED := Color("#e27468")
const COL_PURPLE := Color("#c9a3e8")
const COL_ROSE := Color("#e58c9c")
const COL_ORANGE := Color("#d97b43")

var _cjk_font: Font = null
var _root_theme: Theme = null

func get_font() -> Font:
	if _cjk_font == null:
		var candidates := [
			"/System/Library/Fonts/STHeiti Medium.ttc",
			"/System/Library/Fonts/Hiragino Sans GB.ttc",
			"/System/Library/Fonts/STHeiti Light.ttc",
			"C:/Windows/Fonts/msyhbd.ttc",
			"C:/Windows/Fonts/msyh.ttc",
			"C:/Windows/Fonts/simhei.ttf",
			"/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc"
		]
		for p in candidates:
			if FileAccess.file_exists(p):
				var ff := FontFile.new()
				var err := ff.load_dynamic_font(p)
				if err == OK:
					ff.generate_mipmaps = true
					ff.antialiasing = TextServer.FONT_ANTIALIASING_GRAY
					ff.hinting = TextServer.HINTING_LIGHT
					ff.subpixel_positioning = TextServer.SUBPIXEL_POSITIONING_AUTO
					_cjk_font = ff
					break
		if _cjk_font == null:
			_cjk_font = ThemeDB.fallback_font
	return _cjk_font

func get_root_theme() -> Theme:
	if _root_theme == null:
		_root_theme = Theme.new()
		_root_theme.default_font = get_font()
		_root_theme.default_font_size = 15
	return _root_theme

func make_cast_panel(radius: int = 14, pad: int = 14) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = COL_PANEL
	s.border_color = COL_PANEL_BORDER
	s.border_width_top = 2
	s.border_width_left = 1
	s.border_width_right = 1
	s.border_width_bottom = 3
	s.corner_radius_top_left = radius
	s.corner_radius_top_right = radius
	s.corner_radius_bottom_left = radius
	s.corner_radius_bottom_right = radius
	s.content_margin_left = pad
	s.content_margin_right = pad
	s.content_margin_top = pad
	s.content_margin_bottom = pad
	s.shadow_color = Color(0, 0, 0, 0.45)
	s.shadow_size = 8
	s.shadow_offset = Vector2(0, 4)
	return s

func make_cast_well(radius: int = 10, pad: int = 10, border_col: Color = COL_WELL_BORDER) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = COL_WELL
	s.border_color = border_col
	s.set_border_width_all(1)
	s.corner_radius_top_left = radius
	s.corner_radius_top_right = radius
	s.corner_radius_bottom_left = radius
	s.corner_radius_bottom_right = radius
	s.content_margin_left = pad
	s.content_margin_right = pad
	s.content_margin_top = pad
	s.content_margin_bottom = pad
	return s

func make_brass_toast_style() -> StyleBoxFlat:
	var s := make_cast_panel(14, 12)
	s.bg_color = Color("#242018")
	s.border_color = COL_BRASS
	s.set_border_width_all(2)
	return s

func style_button(btn: Button, is_brass: bool = false, radius: int = 10) -> void:
	var normal := StyleBoxFlat.new()
	var hover := StyleBoxFlat.new()
	var pressed := StyleBoxFlat.new()

	for s in [normal, hover, pressed]:
		s.corner_radius_top_left = radius
		s.corner_radius_top_right = radius
		s.corner_radius_bottom_left = radius
		s.corner_radius_bottom_right = radius
		s.content_margin_left = 14
		s.content_margin_right = 14
		s.content_margin_top = 8
		s.content_margin_bottom = 9

	if is_brass:
		normal.bg_color = Color("#cf9844")
		normal.border_color = Color("#f4d597")
		normal.border_width_top = 2
		normal.border_width_left = 1
		normal.border_width_right = 1
		normal.border_width_bottom = 3
		hover.bg_color = Color("#e0ab58")
		hover.border_color = Color("#fff0c8")
		hover.border_width_top = 2
		hover.border_width_left = 1
		hover.border_width_right = 1
		hover.border_width_bottom = 3
		pressed.bg_color = Color("#a8762a")
		pressed.border_color = Color("#d4a359")
		pressed.set_border_width_all(1)
		btn.add_theme_color_override("font_color", Color("#1a1308"))
		btn.add_theme_color_override("font_hover_color", Color("#1a1308"))
		btn.add_theme_color_override("font_pressed_color", Color("#1a1308"))
	else:
		normal.bg_color = Color("#2b313c")
		normal.border_color = Color("#485263")
		normal.border_width_top = 2
		normal.border_width_left = 1
		normal.border_width_right = 1
		normal.border_width_bottom = 3
		hover.bg_color = Color("#353d4a")
		hover.border_color = COL_BRASS
		hover.border_width_top = 2
		hover.border_width_left = 1
		hover.border_width_right = 1
		hover.border_width_bottom = 3
		pressed.bg_color = Color("#1e232c")
		pressed.border_color = COL_BRASS
		pressed.set_border_width_all(1)
		btn.add_theme_color_override("font_color", COL_TEXT)
		btn.add_theme_color_override("font_hover_color", Color("#ffffff"))
		btn.add_theme_color_override("font_pressed_color", COL_BRASS)

	btn.add_theme_stylebox_override("normal", normal)
	btn.add_theme_stylebox_override("hover", hover)
	btn.add_theme_stylebox_override("pressed", pressed)
	btn.add_theme_stylebox_override("focus", hover)
	btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND

func style_option_chip(btn: Button, active: bool) -> void:
	var s := StyleBoxFlat.new()
	s.corner_radius_top_left = 8
	s.corner_radius_top_right = 8
	s.corner_radius_bottom_left = 8
	s.corner_radius_bottom_right = 8
	s.content_margin_left = 8
	s.content_margin_right = 8
	s.content_margin_top = 6
	s.content_margin_bottom = 6
	if active:
		s.bg_color = Color("#332919")
		s.border_color = COL_BRASS
		s.set_border_width_all(2)
		btn.add_theme_color_override("font_color", COL_BRASS)
		btn.add_theme_color_override("font_hover_color", Color("#f4d597"))
	else:
		s.bg_color = Color("#171b22")
		s.border_color = Color("#2e3542")
		s.set_border_width_all(1)
		btn.add_theme_color_override("font_color", COL_MUTED)
		btn.add_theme_color_override("font_hover_color", COL_TEXT)
	btn.add_theme_stylebox_override("normal", s)
	btn.add_theme_stylebox_override("hover", s)
	btn.add_theme_stylebox_override("pressed", s)
	btn.add_theme_stylebox_override("focus", s)
	btn.mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND

func make_bar(value: float, max_val: float, fill_col: Color, height: int = 8) -> ProgressBar:
	var bar := ProgressBar.new()
	bar.min_value = 0.0
	bar.max_value = max_val
	bar.value = value
	bar.show_percentage = false
	bar.custom_minimum_size = Vector2(0, height)
	var bg := StyleBoxFlat.new()
	bg.bg_color = Color("#101319")
	bg.border_color = Color("#2a303a")
	bg.set_border_width_all(1)
	bg.set_corner_radius_all(height / 2)
	var fg := StyleBoxFlat.new()
	fg.bg_color = fill_col
	fg.set_corner_radius_all(height / 2)
	bar.add_theme_stylebox_override("background", bg)
	bar.add_theme_stylebox_override("fill", fg)
	return bar

func make_card_shell(rarity: String) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.set_corner_radius_all(16)
	s.set_border_width_all(3)
	s.content_margin_left = 14
	s.content_margin_right = 14
	s.content_margin_top = 14
	s.content_margin_bottom = 14
	s.shadow_color = Color(0, 0, 0, 0.58)
	s.shadow_size = 12
	s.shadow_offset = Vector2(0, 6)
	match rarity:
		"传说":
			s.bg_color = Color("#2b2316")
			s.border_color = Color("#e5b769")
		"史诗":
			s.bg_color = Color("#231b2b")
			s.border_color = Color("#b589db")
		"稀有":
			s.bg_color = Color("#18232e")
			s.border_color = Color("#6ba8c7")
		_:
			s.bg_color = Color("#1e222a")
			s.border_color = Color("#7d8796")
	return s

func get_rarity_color(rarity: String) -> Color:
	match rarity:
		"传说": return COL_BRASS
		"史诗": return COL_PURPLE
		"稀有": return COL_CYAN
		"普通": return Color("#cfd6e0")
		_: return Color("#7c8594")

func get_tier_color(tier: int) -> Color:
	match tier:
		4: return COL_BRASS
		3: return COL_PURPLE
		2: return COL_CYAN
		1: return Color("#cfd6e0")
		_: return Color("#7c8594")
