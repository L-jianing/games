extends Node

# ==============================================================================
# Achievement Manager with Local Save + Top Banner Toast
# ==============================================================================

const SAVE_PATH := "user://achievements.json"

var unlocked: Dictionary = {}
var stats: Dictionary = {
	"total_kills": 0,
	"armor_breaks": 0,
	"barrel_hits": 0,
	"games_won": 0
}

var _toast_layer: CanvasLayer
var _toast_panel: PanelContainer
var _toast_title: Label
var _toast_desc: Label
var _toast_queue: Array[Dictionary] = []
var _toast_showing := false

func _ready() -> void:
	load_data()
	call_deferred("_setup_toast_ui")

func _setup_toast_ui() -> void:
	_toast_layer = CanvasLayer.new()
	_toast_layer.layer = 100
	add_child(_toast_layer)

	_toast_panel = PanelContainer.new()
	_toast_panel.theme = UITheme.get_root_theme()
	_toast_panel.custom_minimum_size = Vector2(340, 66)
	_toast_panel.add_theme_stylebox_override("panel", UITheme.make_brass_toast_style())
	_toast_panel.position = Vector2(470, -90)
	_toast_panel.visible = false
	_toast_layer.add_child(_toast_panel)

	var hbox := HBoxContainer.new()
	hbox.add_theme_constant_override("separation", 12)
	_toast_panel.add_child(hbox)

	var icon := TextureRect.new()
	icon.texture = PixelArt.get_icon("trophy")
	icon.custom_minimum_size = Vector2(36, 36)
	icon.stretch_mode = TextureRect.STRETCH_KEEP_ASPECT_CENTERED
	icon.texture_filter = CanvasItem.TEXTURE_FILTER_NEAREST
	hbox.add_child(icon)

	var vbox := VBoxContainer.new()
	vbox.add_theme_constant_override("separation", 2)
	hbox.add_child(vbox)

	var badge := Label.new()
	badge.text = "成就解锁"
	badge.add_theme_font_size_override("font_size", 11)
	badge.add_theme_color_override("font_color", Color("#e5b769"))
	vbox.add_child(badge)

	_toast_title = Label.new()
	_toast_title.add_theme_font_size_override("font_size", 15)
	_toast_title.add_theme_color_override("font_color", Color("#f4efe6"))
	vbox.add_child(_toast_title)

	_toast_desc = Label.new()
	_toast_desc.add_theme_font_size_override("font_size", 11)
	_toast_desc.add_theme_color_override("font_color", Color("#b4bcc8"))
	vbox.add_child(_toast_desc)

func load_data() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var f := FileAccess.open(SAVE_PATH, FileAccess.READ)
	if f == null:
		return
	var parsed = JSON.parse_string(f.get_as_text())
	if typeof(parsed) == TYPE_DICTIONARY:
		if parsed.has("unlocked") and typeof(parsed.unlocked) == TYPE_DICTIONARY:
			unlocked = parsed.unlocked
		if parsed.has("stats") and typeof(parsed.stats) == TYPE_DICTIONARY:
			for k in parsed.stats:
				stats[k] = parsed.stats[k]

func save_data() -> void:
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f == null:
		return
	f.store_string(JSON.stringify({"unlocked": unlocked, "stats": stats}, "\t"))

func is_unlocked(id: String) -> bool:
	return unlocked.get(id, false)

func get_unlocked_count() -> int:
	var n := 0
	for a in GameData.ACHIEVEMENTS_LIST:
		if is_unlocked(a.id):
			n += 1
	return n

func unlock(id: String) -> void:
	if is_unlocked(id):
		return
	var info := {}
	for a in GameData.ACHIEVEMENTS_LIST:
		if a.id == id:
			info = a
			break
	if info.is_empty():
		return
	unlocked[id] = true
	save_data()
	Sfx.play("achieve")
	_toast_queue.append(info)
	if not _toast_showing:
		_show_next_toast()

func record_kill(run_kills: int) -> void:
	stats["total_kills"] = int(stats.get("total_kills", 0)) + 1
	unlock("first_blood")
	if run_kills >= 15:
		unlock("kill_15")
	if run_kills >= 40:
		unlock("kill_40")
	if int(stats["total_kills"]) >= 100:
		unlock("total_100")
	save_data()

func record_armor_break() -> void:
	stats["armor_breaks"] = int(stats.get("armor_breaks", 0)) + 1
	if int(stats["armor_breaks"]) >= 5:
		unlock("armor_breaker")
	if int(stats["armor_breaks"]) >= 50:
		unlock("armor_50")
	save_data()

func record_barrel_hit() -> void:
	stats["barrel_hits"] = int(stats.get("barrel_hits", 0)) + 1
	unlock("barrel_artist")
	save_data()

func _show_next_toast() -> void:
	if _toast_queue.is_empty() or _toast_panel == null:
		_toast_showing = false
		return
	_toast_showing = true
	var info: Dictionary = _toast_queue.pop_front()
	_toast_title.text = info.name
	_toast_desc.text = info.desc

	var vw := get_viewport().get_visible_rect().size.x
	var target_x := (vw - 340.0) * 0.5
	_toast_panel.position = Vector2(target_x, -90)
	_toast_panel.visible = true

	var tw := create_tween()
	tw.set_pause_mode(Tween.TWEEN_PAUSE_PROCESS)
	tw.tween_property(_toast_panel, "position:y", 18.0, 0.32).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT)
	tw.tween_interval(2.4)
	tw.tween_property(_toast_panel, "position:y", -90.0, 0.25).set_trans(Tween.TRANS_SINE).set_ease(Tween.EASE_IN)
	tw.tween_callback(func():
		_toast_panel.visible = false
		_show_next_toast()
	)
