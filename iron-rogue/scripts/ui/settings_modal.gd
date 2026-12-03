extends Control

signal closed

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	process_mode = Node.PROCESS_MODE_ALWAYS
	_build_ui()

func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.color = Color(0.05, 0.06, 0.09, 0.84)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(440, 0)
	panel.add_theme_stylebox_override("panel", UITheme.make_cast_panel(16, 22))
	center.add_child(panel)

	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 16)
	panel.add_child(root)

	# Header
	var h := HBoxContainer.new()
	root.add_child(h)
	var ic := TextureRect.new()
	ic.texture = PixelArt.get_icon("gear")
	ic.custom_minimum_size = Vector2(20, 20)
	ic.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	h.add_child(ic)
	var t := Label.new()
	t.text = "  设置"
	t.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	t.add_theme_font_size_override("font_size", 18)
	t.add_theme_color_override("font_color", UITheme.COL_TEXT)
	h.add_child(t)
	var close_btn := Button.new()
	close_btn.text = "关闭"
	UITheme.style_button(close_btn, false, 8)
	close_btn.pressed.connect(func():
		Sfx.play("click")
		closed.emit()
	)
	h.add_child(close_btn)

	# Volume row
	var vol_well := PanelContainer.new()
	vol_well.add_theme_stylebox_override("panel", UITheme.make_cast_well(10, 12))
	root.add_child(vol_well)
	var vv := VBoxContainer.new()
	vv.add_theme_constant_override("separation", 8)
	vol_well.add_child(vv)

	var vh := HBoxContainer.new()
	vv.add_child(vh)
	var vl := Label.new()
	vl.text = "音效音量"
	vl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	vl.add_theme_color_override("font_color", UITheme.COL_TEXT)
	vh.add_child(vl)
	var vval := Label.new()
	vval.text = "%d%%" % int(round(Sfx.master_volume * 100.0))
	vval.add_theme_color_override("font_color", UITheme.COL_BRASS)
	vh.add_child(vval)

	var slider := HSlider.new()
	slider.min_value = 0.0
	slider.max_value = 1.0
	slider.step = 0.05
	slider.value = Sfx.master_volume
	slider.value_changed.connect(func(v: float):
		Sfx.master_volume = v
		vval.text = "%d%%" % int(round(v * 100.0))
	)
	vv.add_child(slider)

	var mute_btn := Button.new()
	mute_btn.text = "静音：已开启" if Sfx.muted else "静音：关闭"
	UITheme.style_option_chip(mute_btn, Sfx.muted)
	mute_btn.pressed.connect(func():
		Sfx.muted = not Sfx.muted
		mute_btn.text = "静音：已开启" if Sfx.muted else "静音：关闭"
		UITheme.style_option_chip(mute_btn, Sfx.muted)
		Sfx.play("click")
	)
	vv.add_child(mute_btn)

	# Display Mode
	var disp_well := PanelContainer.new()
	disp_well.add_theme_stylebox_override("panel", UITheme.make_cast_well(10, 12))
	root.add_child(disp_well)
	var dh := HBoxContainer.new()
	dh.add_theme_constant_override("separation", 10)
	disp_well.add_child(dh)

	var dl := Label.new()
	dl.text = "显示模式"
	dl.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	dl.add_theme_color_override("font_color", UITheme.COL_TEXT)
	dh.add_child(dl)

	var is_fs := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
	var fs_btn := Button.new()
	fs_btn.text = "切换为窗口" if is_fs else "切换为全屏"
	UITheme.style_button(fs_btn, false, 8)
	fs_btn.pressed.connect(func():
		Sfx.play("click")
		var cur := DisplayServer.window_get_mode() == DisplayServer.WINDOW_MODE_FULLSCREEN
		DisplayServer.window_set_mode(DisplayServer.WINDOW_MODE_WINDOWED if cur else DisplayServer.WINDOW_MODE_FULLSCREEN)
		fs_btn.text = "切换为全屏" if cur else "切换为窗口"
	)
	dh.add_child(fs_btn)
