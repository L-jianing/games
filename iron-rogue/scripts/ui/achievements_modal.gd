extends Control

signal closed

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	process_mode = Node.PROCESS_MODE_ALWAYS
	_build_ui()

func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.color = Color(0.05, 0.06, 0.09, 0.86)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(860, 580)
	panel.add_theme_stylebox_override("panel", UITheme.make_cast_panel(16, 20))
	center.add_child(panel)

	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 14)
	panel.add_child(root)

	# Header
	var header := HBoxContainer.new()
	root.add_child(header)

	var icon := TextureRect.new()
	icon.texture = PixelArt.get_icon("trophy")
	icon.custom_minimum_size = Vector2(24, 24)
	icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	header.add_child(icon)

	var title := Label.new()
	title.text = "  成就  (%d / %d)" % [Achievements.get_unlocked_count(), GameData.ACHIEVEMENTS_LIST.size()]
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 20)
	title.add_theme_color_override("font_color", UITheme.COL_BRASS)
	header.add_child(title)

	var stats_lbl := Label.new()
	stats_lbl.text = "累计击毁 %d  |  破甲 %d  |  胜场 %d   " % [
		int(Achievements.stats.get("total_kills", 0)),
		int(Achievements.stats.get("armor_breaks", 0)),
		int(Achievements.stats.get("games_won", 0))
	]
	stats_lbl.add_theme_font_size_override("font_size", 12)
	stats_lbl.add_theme_color_override("font_color", UITheme.COL_MUTED)
	header.add_child(stats_lbl)

	var close_btn := Button.new()
	close_btn.text = "关闭"
	UITheme.style_button(close_btn, false, 8)
	close_btn.pressed.connect(func(): closed.emit())
	header.add_child(close_btn)

	# Grid
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	root.add_child(scroll)

	var grid := GridContainer.new()
	grid.columns = 2
	grid.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	grid.add_theme_constant_override("h_separation", 12)
	grid.add_theme_constant_override("v_separation", 12)
	scroll.add_child(grid)

	for a in GameData.ACHIEVEMENTS_LIST:
		var done := Achievements.is_unlocked(a.id)
		var card := PanelContainer.new()
		card.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		var style := UITheme.make_cast_well(12, 12, UITheme.COL_BRASS if done else UITheme.COL_WELL_BORDER)
		if done:
			style.bg_color = Color("#242016")
		card.add_theme_stylebox_override("panel", style)
		grid.add_child(card)

		var h := HBoxContainer.new()
		h.add_theme_constant_override("separation", 12)
		card.add_child(h)

		var ic := TextureRect.new()
		ic.texture = PixelArt.get_icon(a.icon)
		ic.custom_minimum_size = Vector2(36, 36)
		ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		ic.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		ic.modulate = Color.WHITE if done else Color(0.45, 0.48, 0.55, 0.7)
		h.add_child(ic)

		var v := VBoxContainer.new()
		v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		v.add_theme_constant_override("separation", 3)
		h.add_child(v)

		var top := HBoxContainer.new()
		v.add_child(top)

		var nm := Label.new()
		nm.text = a.name
		nm.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		nm.add_theme_font_size_override("font_size", 15)
		nm.add_theme_color_override("font_color", UITheme.COL_BRASS if done else Color("#7c8594"))
		top.add_child(nm)

		var st := Label.new()
		st.text = "已解锁" if done else "未解锁"
		st.add_theme_font_size_override("font_size", 11)
		st.add_theme_color_override("font_color", UITheme.COL_GREEN if done else Color("#5b6472"))
		top.add_child(st)

		var ds := Label.new()
		ds.text = a.desc
		ds.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		ds.add_theme_font_size_override("font_size", 12)
		ds.add_theme_color_override("font_color", Color("#c5ccd6") if done else Color("#6e7785"))
		v.add_child(ds)
