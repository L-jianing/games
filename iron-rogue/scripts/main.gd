extends Control

const MainMenuScript = preload("res://scripts/ui/main_menu.gd")
const BattleLobbyScript = preload("res://scripts/ui/battle_lobby.gd")
const HelpModalScript = preload("res://scripts/ui/help_modal.gd")
const AchievementsModalScript = preload("res://scripts/ui/achievements_modal.gd")
const SettingsModalScript = preload("res://scripts/ui/settings_modal.gd")
const BattleSceneScript = preload("res://scripts/battle/battle_scene.gd")

var _current_view: Control = null
var _modal: Control = null

func _ready() -> void:
	theme = UITheme.get_root_theme()
	_show_main_menu()

func _clear_view() -> void:
	if _current_view != null:
		_current_view.queue_free()
		_current_view = null

func _show_main_menu() -> void:
	_clear_view()
	var menu: Control = MainMenuScript.new()
	menu.start_clicked.connect(_show_lobby)
	menu.help_clicked.connect(_open_help)
	menu.achievements_clicked.connect(_open_achievements)
	menu.settings_clicked.connect(_open_settings)
	menu.quit_clicked.connect(func(): get_tree().quit())
	add_child(menu)
	_current_view = menu

func _show_lobby() -> void:
	_clear_view()
	var lobby: Control = BattleLobbyScript.new()
	lobby.back_clicked.connect(_show_main_menu)
	lobby.deploy_clicked.connect(_start_battle)
	add_child(lobby)
	_current_view = lobby

func _start_battle() -> void:
	_clear_view()
	var battle: Control = BattleSceneScript.new()
	battle.return_to_lobby.connect(_show_lobby)
	battle.return_to_menu.connect(_show_main_menu)
	add_child(battle)
	_current_view = battle

func _open_help() -> void:
	if _modal != null:
		_modal.queue_free()
	var help: Control = HelpModalScript.new()
	help.closed.connect(func():
		help.queue_free()
		_modal = null
	)
	add_child(help)
	_modal = help

func _open_achievements() -> void:
	if _modal != null:
		_modal.queue_free()
	var ach: Control = AchievementsModalScript.new()
	ach.closed.connect(func():
		ach.queue_free()
		_modal = null
	)
	add_child(ach)
	_modal = ach

func _open_settings() -> void:
	if _modal != null:
		_modal.queue_free()
	var st: Control = SettingsModalScript.new()
	st.closed.connect(func():
		st.queue_free()
		_modal = null
	)
	add_child(st)
	_modal = st
