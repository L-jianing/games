extends Control

signal closed

var _active_tab := "guide"
var _tab_buttons: Dictionary = {}
var _content_box: VBoxContainer

func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	process_mode = Node.PROCESS_MODE_ALWAYS
	_build_ui()
	_switch_tab("guide")

func _build_ui() -> void:
	var bg := ColorRect.new()
	bg.color = Color(0.05, 0.06, 0.09, 0.86)
	bg.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(bg)

	var center := CenterContainer.new()
	center.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	add_child(center)

	var panel := PanelContainer.new()
	panel.custom_minimum_size = Vector2(920, 600)
	panel.add_theme_stylebox_override("panel", UITheme.make_cast_panel(16, 20))
	center.add_child(panel)

	var root := VBoxContainer.new()
	root.add_theme_constant_override("separation", 14)
	panel.add_child(root)

	# Header
	var header := HBoxContainer.new()
	root.add_child(header)

	var icon := TextureRect.new()
	icon.texture = PixelArt.get_icon("book")
	icon.custom_minimum_size = Vector2(22, 22)
	icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	header.add_child(icon)

	var title := Label.new()
	title.text = "  战地手册"
	title.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	title.add_theme_font_size_override("font_size", 20)
	title.add_theme_color_override("font_color", UITheme.COL_TEXT)
	header.add_child(title)

	var close_btn := Button.new()
	close_btn.text = "关闭"
	UITheme.style_button(close_btn, false, 8)
	close_btn.pressed.connect(func(): closed.emit())
	header.add_child(close_btn)

	# Tabs
	var tabs := HBoxContainer.new()
	tabs.add_theme_constant_override("separation", 8)
	root.add_child(tabs)

	for pair in [["guide", "玩法与操作"], ["tanks", "战车与技能"], ["synergy", "装备羁绊"], ["mods", "改装与道具"], ["terrain", "地形与战区"]]:
		var btn := Button.new()
		btn.text = pair[1]
		btn.add_theme_font_size_override("font_size", 13)
		btn.pressed.connect(_switch_tab.bind(pair[0]))
		tabs.add_child(btn)
		_tab_buttons[pair[0]] = btn

	# Scrollable content
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	root.add_child(scroll)

	_content_box = VBoxContainer.new()
	_content_box.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	_content_box.add_theme_constant_override("separation", 10)
	scroll.add_child(_content_box)

func _switch_tab(tab: String) -> void:
	_active_tab = tab
	for k in _tab_buttons:
		UITheme.style_option_chip(_tab_buttons[k], k == tab)

	for ch in _content_box.get_children():
		ch.queue_free()

	match tab:
		"guide":
			_render_guide()
		"tanks":
			_render_tanks()
		"synergy":
			_render_synergies()
		"mods":
			_render_mods()
		"terrain":
			_render_terrain()

func _add_info_card(title_text: String, body_text: String, tex: Texture2D = null, title_col: Color = UITheme.COL_BRASS) -> void:
	var card := PanelContainer.new()
	card.add_theme_stylebox_override("panel", UITheme.make_cast_well(10, 12))
	_content_box.add_child(card)

	var h := HBoxContainer.new()
	h.add_theme_constant_override("separation", 14)
	card.add_child(h)

	if tex != null:
		var tr := TextureRect.new()
		tr.texture = tex
		tr.custom_minimum_size = Vector2(48, 48)
		tr.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
		tr.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
		h.add_child(tr)

	var v := VBoxContainer.new()
	v.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	v.add_theme_constant_override("separation", 4)
	h.add_child(v)

	var t := Label.new()
	t.text = title_text
	t.add_theme_font_size_override("font_size", 15)
	t.add_theme_color_override("font_color", title_col)
	v.add_child(t)

	var b := Label.new()
	b.text = body_text
	b.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	b.add_theme_font_size_override("font_size", 13)
	b.add_theme_color_override("font_color", Color("#c5ccd6"))
	v.add_child(b)

func _render_guide() -> void:
	_add_info_card("基础操作", "WASD 或方向键移动车体；鼠标左键开火；按空格键（SPACE）释放战车专属主动技能；按 F 键或右上角按钮切换「自动射击」；右键点击敌坦或按 Tab 键「锁定目标」；ESC 暂停。", PixelArt.get_icon("crosshair"))
	_add_info_card("Boss 预警与机制", "最终波次将降临战区终极 Boss（屏幕顶部出现专属 Boss 血甲条，车身带金红警示光环）。Boss 会释放【红线蓄力重炮】（看到红色激光预警线立刻侧移闪避）、【环形弹幕】与【半血呼叫护卫】。", PixelArt.get_icon("skull"), UITheme.COL_RED)
	_add_info_card("破甲与等级机制", "敌方坦克随波次提升等级（头顶显示 LV.x），自带青色护甲条与红色血条。攻击先削减护甲并触发「破甲!」，护甲击碎后再扣除血量。追踪弹会优先拐弯咬住已锁定目标。", PixelArt.get_icon("shield"), UITheme.COL_CYAN)
	_add_info_card("四档品质与不降级规则", "改装卡分为普通(32) / 稀有(24) / 史诗(12) / 传说(6)共 74 张，涵盖五大装备槽与限时战地道具。装备槽只会刷出同品质或更高品质的装备，绝不降级；凑齐特定组合还可激活「装备羁绊」。", PixelArt.get_icon("card"), UITheme.COL_BRASS)

func _render_tanks() -> void:
	for ch in GameData.CHASSIS_LIST:
		var detail := "%s\n专属技能（空格）：【%s】— %s（冷却 %ds）\n耐久：%d  |  护盾：%d  |  移速：%d" % [ch.desc, ch.skill_name, ch.skill_desc, int(ch.skill_cd), ch.hp, ch.armor, int(ch.speed)]
		if ch.ignore_terrain:
			detail += "  |  无视泥潭与冰面"
		_add_info_card(ch.name, detail, PixelArt.get_tank_preview_texture(ch.id, "single"), UITheme.COL_GREEN)

func _render_synergies() -> void:
	for syn in GameData.SYNERGIES:
		_add_info_card("羁绊 · %s" % syn.name, "触发条件：%s\n效果：%s" % [syn.req, syn.desc], PixelArt.get_icon("trophy"), UITheme.COL_BRASS)

func _render_mods() -> void:
	for card in GameData.UPGRADE_CARDS:
		var title_s := "%s  [%s · %s]" % [card.title, card.rarity, card.slot_label]
		_add_info_card(title_s, card.desc, PixelArt.get_card_art_texture(card.art), UITheme.get_rarity_color(card.rarity))

func _render_terrain() -> void:
	for t in GameData.TERRAIN_TILES:
		_add_info_card(t.name, t.effect, PixelArt.get_tile_texture(t.id), UITheme.COL_CYAN)
	for m in GameData.MAPS:
		_add_info_card("战区 · " + m.name, m.brief, PixelArt.get_map_thumb_texture(m.id), Color(m.accent))
