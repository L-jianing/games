extends Node

# ==============================================================================
# Procedural 1:1 Pixel Art Texture Generator & Cache
# Zero large external PNGs - ultra-compact, crisp Nearest pixel sprites
# ==============================================================================

var _cache: Dictionary = {}

const ICON_DEFS: Dictionary = {
	"play_dark": {"p": {"1": "#1c150a"}, "g": ["............","..11........","..1111......","..111111....","..11111111..","..111111111.","..11111111..","..111111....","..1111......","..11........","............","............"]},
	"crosshair": {"p": {"1": "#e5b769", "2": "#d96b43"}, "g": [".....11.....",".....11.....","..11111111..","..1......1..","..1..22..1..","111..22..111","111..22..111","..1..22..1..","..1......1..","..11111111..",".....11.....",".....11....."]},
	"wrench": {"p": {"1": "#cfd6e0", "2": "#727c8c"}, "g": [".......111..","......11..1.","......1...1.","......1111..",".....1112...","....1112....","...1112.....","..1112......",".1112.......",".112........","..2.........","............"]},
	"card": {"p": {"1": "#e5b769", "2": "#232833", "3": "#7cc4e4"}, "g": ["..11111111..",".1222222221.",".1233333321.",".1233333321.",".1233333321.",".1222222221.",".1211111121.",".1222222221.",".1211112221.",".1222222221.","..11111111..","............"]},
	"gear": {"p": {"1": "#9ca5b3", "2": "#555f6e"}, "g": ["....1111....","..1.1111.1..",".1111221111.","..112..211..","1112....2111","1112....2111","1112....2111","..112..211..",".1111221111.","..1.1111.1..","....1111....","............"]},
	"power": {"p": {"1": "#e27468"}, "g": [".....11.....",".....11.....","..11.11.11..",".11..11..11.",".1...11...1.",".1...11...1.",".1........1.",".11......11.","..11....11..","...111111...","............","............"]},
	"dice": {"p": {"1": "#e5b769", "2": "#232833", "3": "#f8ecd4"}, "g": [".1111111111.","122222222221","123322223321","123322223321","122223322221","122223322221","122222222221","123322223321","123322223321","122222222221",".1111111111.","............"]},
	"back": {"p": {"1": "#b4bcc8"}, "g": ["............",".....11.....","....111.....","...1111.....","..111111111.",".1111111111.","..111111111.","...1111.....","....111.....",".....11.....","............","............"]},
	"levelup_dark": {"p": {"1": "#1c150a"}, "g": [".....11.....","....1111....","...111111...","..11111111..",".11..11..11.",".....11.....","....1111....","...111111...","..11.11.11..",".....11.....","............","............"]},
	"skull": {"p": {"1": "#e6e8ec", "2": "#171a20"}, "g": ["...111111...","..11111111..",".1111111111.",".1122112211.",".1122112211.",".1111111111.","..11122111..","...111111...","...121212...","...111111...","............","............"]},
	"shield": {"p": {"1": "#7cc4e4", "2": "#3a7ca5", "3": "#d2eef9"}, "g": [".1111111111.",".1333112221.",".1331112221.",".1311112221.",".1111112221.","..11111221..","..11111221..","...111121...","....1112....",".....11.....","............","............"]},
	"tank_mini": {"p": {"1": "#7ec699", "2": "#3b6e4d", "3": "#cfd6e0"}, "g": [".....33.....",".....33.....","..22.33.22..","..21133112..","..21133112..","..21111112..","..21111112..","..21111112..","..22111122..","..22222222..","............","............"]},
	"map": {"p": {"1": "#e5b769", "2": "#7d5a2b", "3": "#7ec699"}, "g": ["............",".1111..1111.",".1221111331.",".1222113331.",".1233113221.",".1233112221.",".1222112231.",".1332112331.",".1111111111.","....1111....","............","............"]},
	"trophy": {"p": {"1": "#e5b769", "2": "#9c6c24", "3": "#fff0c8"}, "g": ["..11111111..",".1331111221.","1.13111121.1","1.11111121.1",".1.111121.1.","...111121...","....1121....",".....12.....","....1111....","...222222...","..22222222..","............"]},
	"book": {"p": {"1": "#7cc4e4", "2": "#3a7ca5", "3": "#f4efe6"}, "g": ["..11111111..",".1333333331.",".1322222231.",".1333333331.",".1322223331.",".1333333331.",".1322222231.",".1333333331.",".1222222221.","..11111111..","............","............"]},
	"slot_turret": {"p": {"1": "#7cc4e4", "2": "#3a7ca5", "3": "#e4f5fc"}, "g": [".....33.....",".....11.....",".....11.....","....1111....","...131121...","..11311221..","..11111221..","..22222222..","...222222...","............","............","............"]},
	"slot_aux": {"p": {"1": "#e58c9c", "2": "#a34054", "3": "#fce6ea"}, "g": ["..11....11..",".1311..1131.",".1111111111.","...122221...","..12233221..","..12233221..","...122221...",".1111111111.",".1211..1121.","..22....22..","............","............"]},
	"slot_chassis": {"p": {"1": "#7ec699", "2": "#3b6e4d", "3": "#5e6878"}, "g": ["............",".33.1111.33.",".3311111133.",".3311111133.",".3311221133.",".3311221133.",".3311111133.",".3322222233.",".33.2222.33.","............","............","............"]},
	"slot_ammo": {"p": {"1": "#c9a3e8", "2": "#7a4da1", "3": "#f2e8fb"}, "g": [".....33.....","....3111....","...311121...","...111121...","...111121...","...111121...","...222222...","...111121...","...111121...","...222222...","............","............"]},
	"slot_core": {"p": {"1": "#e5b769", "2": "#9c6c24", "3": "#fcf0d6"}, "g": ["...1..1..1..","..22222222..",".1211111121.","..21331112..",".1213311121.","..21111112..",".1211112221.","..22222222..","...1..1..1..","............","............","............"]}
}

func _fill_rect(img: Image, x: int, y: int, w: int, h: int, col: Color) -> void:
	for py in range(maxi(0, y), mini(img.get_height(), y + h)):
		for px in range(maxi(0, x), mini(img.get_width(), x + w)):
			img.set_pixel(px, py, col)

func get_icon(icon_name: String) -> ImageTexture:
	var key := "icon_" + icon_name
	if _cache.has(key):
		return _cache[key]
	var img := Image.create(12, 12, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var def: Dictionary = ICON_DEFS.get(icon_name, ICON_DEFS["tank_mini"])
	var palette: Dictionary = def["p"]
	var grid: Array = def["g"]
	for y in range(grid.size()):
		var row: String = grid[y]
		for x in range(row.length()):
			var ch := row[x]
			if ch != "." and palette.has(ch):
				img.set_pixel(x, y, Color(palette[ch]))
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

func get_chassis_texture(chassis_id: String, is_enemy: bool = false) -> ImageTexture:
	var key := "ch_%s_%s" % [chassis_id, str(is_enemy)]
	if _cache.has(key):
		return _cache[key]
	var ch := GameData.get_chassis(chassis_id)
	var img := Image.create(28, 28, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var cx := 14
	var cy := 14
	var w: int = ch.width
	var h: int = ch.height
	var hw := w / 2
	var hh := h / 2

	var main_col := Color("#c95a50") if is_enemy else Color(ch.colors.main)
	var dark_col := Color("#7d2e28") if is_enemy else Color(ch.colors.dark)
	var light_col := Color("#f2a39b") if is_enemy else Color(ch.colors.light)
	var track_col := Color(ch.colors.track)
	var tread_col := Color(ch.colors.tread)

	# Shadow
	_fill_rect(img, cx - hw + 1, cy - hh + 2, w, h, Color(0, 0, 0, 0.4))
	# Tracks or Hover
	if chassis_id == "hover":
		_fill_rect(img, cx - hw - 1, cy - hh + 2, w + 2, h - 4, tread_col)
		_fill_rect(img, cx - hw + 2, cy - hh - 1, w - 4, h + 2, tread_col)
	else:
		var tw := 4 if chassis_id == "heavy" else 3
		_fill_rect(img, cx - hw, cy - hh, tw, h, track_col)
		_fill_rect(img, cx + hw - tw, cy - hh, tw, h, track_col)
		for y in range(cy - hh + 1, cy + hh - 1, 3):
			_fill_rect(img, cx - hw, y, tw, 1, tread_col)
			_fill_rect(img, cx + hw - tw, y, tw, 1, tread_col)
	# Body
	var inset := 1 if chassis_id == "hover" else (3 if chassis_id == "heavy" else 2)
	_fill_rect(img, cx - hw + inset, cy - hh + 1, w - inset * 2, h - 2, dark_col)
	_fill_rect(img, cx - hw + inset + 1, cy - hh + 2, w - inset * 2 - 2, h - 4, main_col)
	_fill_rect(img, cx - hw + inset + 1, cy - hh + 2, w - inset * 2 - 2, 1, light_col)
	_fill_rect(img, cx - hw + inset + 1, cy - hh + 1, 2, 1, Color("#f8e6a0"))
	_fill_rect(img, cx + hw - inset - 3, cy - hh + 1, 2, 1, Color("#f8e6a0"))
	_fill_rect(img, cx - 3, cy + hh - 4, 6, 2, Color("#14171d"))

	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

func get_turret_texture(turret_id: String) -> ImageTexture:
	var key := "tu_" + turret_id
	if _cache.has(key):
		return _cache[key]
	var tu := GameData.get_turret(turret_id)
	var img := Image.create(32, 32, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var cx := 16
	var cy := 16
	var col := Color(tu.color)
	var acc := Color(tu.accent)
	var dark := Color("#14171d")

	# Pointing +X (right) for standard Godot rotation = 0
	if turret_id == "single":
		_fill_rect(img, cx + 2, cy - 2, 12, 4, dark)
		_fill_rect(img, cx + 2, cy - 1, 11, 2, col)
		_fill_rect(img, cx + 11, cy - 1, 2, 2, Color.WHITE)
	elif turret_id == "twin":
		_fill_rect(img, cx + 2, cy - 4, 12, 3, dark)
		_fill_rect(img, cx + 2, cy + 1, 12, 3, dark)
		_fill_rect(img, cx + 2, cy - 3, 11, 1, col)
		_fill_rect(img, cx + 2, cy + 2, 11, 1, col)
	elif turret_id == "howitzer":
		_fill_rect(img, cx + 2, cy - 3, 11, 6, dark)
		_fill_rect(img, cx + 2, cy - 2, 9, 4, col)
		_fill_rect(img, cx + 10, cy - 3, 3, 6, Color("#e5b769"))
	elif turret_id == "shotgun":
		_fill_rect(img, cx + 2, cy - 4, 9, 8, dark)
		_fill_rect(img, cx + 2, cy - 3, 8, 1, col)
		_fill_rect(img, cx + 2, cy - 1, 9, 2, col)
		_fill_rect(img, cx + 2, cy + 2, 8, 1, col)
	elif turret_id == "laser":
		_fill_rect(img, cx + 2, cy - 3, 12, 6, Color("#241838"))
		_fill_rect(img, cx + 3, cy - 1, 10, 2, col)
		_fill_rect(img, cx + 12, cy - 1, 2, 2, Color.WHITE)
	elif turret_id == "gatling":
		_fill_rect(img, cx + 2, cy - 4, 13, 8, dark)
		_fill_rect(img, cx + 2, cy - 3, 12, 1, col)
		_fill_rect(img, cx + 2, cy - 1, 13, 2, col)
		_fill_rect(img, cx + 2, cy + 2, 12, 1, col)
		_fill_rect(img, cx + 9, cy - 4, 2, 8, Color("#e5b769"))
	elif turret_id == "mortar":
		_fill_rect(img, cx + 1, cy - 4, 10, 8, dark)
		_fill_rect(img, cx + 2, cy - 3, 8, 6, col)
		_fill_rect(img, cx + 8, cy - 4, 3, 8, Color("#e5b769"))
	elif turret_id == "railgun":
		_fill_rect(img, cx + 2, cy - 3, 14, 2, dark)
		_fill_rect(img, cx + 2, cy + 1, 14, 2, dark)
		_fill_rect(img, cx + 3, cy - 2, 12, 1, col)
		_fill_rect(img, cx + 3, cy + 1, 12, 1, col)
		_fill_rect(img, cx + 4, cy - 1, 10, 2, Color("#7cc4e4"))
	elif turret_id == "battleship":
		_fill_rect(img, cx + 2, cy - 5, 13, 4, dark)
		_fill_rect(img, cx + 2, cy + 1, 13, 4, dark)
		_fill_rect(img, cx + 2, cy - 4, 12, 2, col)
		_fill_rect(img, cx + 2, cy + 2, 12, 2, col)
		_fill_rect(img, cx + 12, cy - 4, 2, 2, Color.WHITE)
		_fill_rect(img, cx + 12, cy + 2, 2, 2, Color.WHITE)

	_fill_rect(img, cx - 5, cy - 5, 10, 10, dark)
	_fill_rect(img, cx - 4, cy - 4, 8, 8, acc)
	_fill_rect(img, cx - 3, cy - 3, 6, 5, col)
	_fill_rect(img, cx - 2, cy - 2, 2, 2, Color.WHITE)

	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

func get_tank_preview_texture(chassis_id: String, turret_id: String) -> ImageTexture:
	var key := "preview_%s_%s" % [chassis_id, turret_id]
	if _cache.has(key):
		return _cache[key]
	var img := Image.create(32, 32, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var ch_img := get_chassis_texture(chassis_id, false).get_image()
	var tu_img := get_turret_texture(turret_id).get_image()
	img.blend_rect(ch_img, Rect2i(0, 0, 28, 28), Vector2i(2, 2))
	img.blend_rect(tu_img, Rect2i(0, 0, 32, 32), Vector2i(0, 0))
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

func _draw_tile_on_image(img: Image, ox: int, oy: int, tile_type: String) -> void:
	if tile_type == "brick":
		# Raised 3D-feel brick wall with bright top bevel + dark base drop shadow
		_fill_rect(img, ox, oy, 16, 16, Color("#110907"))
		_fill_rect(img, ox, oy, 16, 13, Color("#4a1d10"))
		_fill_rect(img, ox + 1, oy + 1, 6, 3, Color("#c76238"))
		_fill_rect(img, ox + 8, oy + 1, 7, 3, Color("#c76238"))
		_fill_rect(img, ox, oy + 5, 3, 3, Color("#b5532c"))
		_fill_rect(img, ox + 4, oy + 5, 7, 3, Color("#b5532c"))
		_fill_rect(img, ox + 12, oy + 5, 4, 3, Color("#b5532c"))
		_fill_rect(img, ox + 1, oy + 9, 6, 3, Color("#994220"))
		_fill_rect(img, ox + 8, oy + 9, 7, 3, Color("#994220"))
		# Bright top cap highlight
		_fill_rect(img, ox, oy, 16, 1, Color("#f09a6e"))
		# Deep base shadow lip
		_fill_rect(img, ox, oy + 13, 16, 3, Color("#0a0c10"))
	elif tile_type == "steel":
		# Heavy raised steel bunker block with bright metallic rim + dark bottom shadow
		_fill_rect(img, ox, oy, 16, 16, Color("#0a0d12"))
		_fill_rect(img, ox, oy, 16, 13, Color("#3a4352"))
		_fill_rect(img, ox + 1, oy + 1, 14, 11, Color("#626e82"))
		_fill_rect(img, ox, oy, 16, 2, Color("#b8c4d6"))
		_fill_rect(img, ox, oy, 2, 13, Color("#9aa6b8"))
		_fill_rect(img, ox + 3, oy + 3, 2, 2, Color("#e6edf7"))
		_fill_rect(img, ox + 11, oy + 3, 2, 2, Color("#e6edf7"))
		_fill_rect(img, ox + 3, oy + 9, 2, 2, Color("#242b36"))
		_fill_rect(img, ox + 11, oy + 9, 2, 2, Color("#242b36"))
		_fill_rect(img, ox, oy + 13, 16, 3, Color("#0a0d12"))
	elif tile_type == "barrel":
		# Flat floor under a high-contrast explosive red drum
		_fill_rect(img, ox, oy, 16, 16, Color("#171b22"))
		_fill_rect(img, ox + 2, oy + 12, 12, 3, Color("#080a0e"))
		_fill_rect(img, ox + 3, oy + 1, 10, 12, Color("#731e18"))
		_fill_rect(img, ox + 4, oy + 2, 8, 10, Color("#d93c30"))
		_fill_rect(img, ox + 4, oy + 6, 8, 2, Color("#f5c25b"))
		_fill_rect(img, ox + 5, oy + 2, 2, 3, Color("#ffa8a1"))
	elif tile_type == "ice":
		# Flat subtle icy floor (clearly walkable, low contrast)
		_fill_rect(img, ox, oy, 16, 16, Color("#264a60"))
		_fill_rect(img, ox + 2, oy + 3, 5, 1, Color("#5b9ab8"))
		_fill_rect(img, ox + 9, oy + 10, 4, 1, Color("#5b9ab8"))
		_fill_rect(img, ox + 3, oy + 13, 3, 1, Color("#7bb8d4"))
	elif tile_type == "bush":
		_fill_rect(img, ox, oy, 16, 16, Color("#171b22"))
		_fill_rect(img, ox + 1, oy + 2, 6, 6, Color("#2c5734"))
		_fill_rect(img, ox + 8, oy + 1, 7, 7, Color("#2c5734"))
		_fill_rect(img, ox + 2, oy + 9, 7, 6, Color("#264c2d"))
		_fill_rect(img, ox + 9, oy + 8, 6, 7, Color("#264c2d"))
		_fill_rect(img, ox + 2, oy + 3, 3, 2, Color("#4e8758"))
		_fill_rect(img, ox + 10, oy + 2, 3, 2, Color("#4e8758"))
	elif tile_type == "water":
		_fill_rect(img, ox, oy, 16, 16, Color("#14314a"))
		_fill_rect(img, ox, oy + 2, 16, 3, Color("#1d496e"))
		_fill_rect(img, ox, oy + 10, 16, 3, Color("#1d496e"))
		_fill_rect(img, ox + 2, oy + 3, 5, 1, Color("#5d99c4"))
		_fill_rect(img, ox + 10, oy + 11, 4, 1, Color("#5d99c4"))
	elif tile_type == "mud":
		# Flat dark swamp floor
		_fill_rect(img, ox, oy, 16, 16, Color("#282019"))
		_fill_rect(img, ox + 3, oy + 3, 9, 8, Color("#362b22"))
		_fill_rect(img, ox + 5, oy + 5, 3, 2, Color("#1f1813"))
	elif tile_type == "sand":
		# Flat warm desert floor
		_fill_rect(img, ox, oy, 16, 16, Color("#594932"))
		_fill_rect(img, ox + 2, oy + 4, 5, 1, Color("#735f42"))
		_fill_rect(img, ox + 9, oy + 10, 5, 1, Color("#735f42"))
	else:
		# Clean, dark, low-contrast flat ground so walls POP immediately
		_fill_rect(img, ox, oy, 16, 16, Color("#161a21"))
		_fill_rect(img, ox, oy, 16, 1, Color("#1b2029"))
		_fill_rect(img, ox, oy, 1, 16, Color("#1b2029"))

func get_drone_texture() -> ImageTexture:
	var key := "drone_sprite"
	if _cache.has(key):
		return _cache[key]
	var img := Image.create(16, 16, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	# Rotor blades (4 corners)
	_fill_rect(img, 1, 1, 5, 2, Color("#94a3b8"))
	_fill_rect(img, 10, 1, 5, 2, Color("#94a3b8"))
	_fill_rect(img, 1, 13, 5, 2, Color("#94a3b8"))
	_fill_rect(img, 10, 13, 5, 2, Color("#94a3b8"))
	# Rotor arms
	_fill_rect(img, 3, 3, 10, 10, Color("#334155"))
	_fill_rect(img, 5, 2, 6, 12, Color(0, 0, 0, 0))
	_fill_rect(img, 2, 5, 12, 6, Color(0, 0, 0, 0))
	# Fuselage body (bright rose + white core)
	_fill_rect(img, 4, 5, 8, 6, Color("#9f1239"))
	_fill_rect(img, 5, 6, 6, 4, Color("#fb7185"))
	_fill_rect(img, 7, 7, 3, 2, Color("#ffffff"))
	# Nose indicator pointing +X
	_fill_rect(img, 12, 7, 3, 2, Color("#fde047"))
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

func get_crosshair_cursor(locked: bool = false) -> ImageTexture:
	var key := "cursor_%s" % str(locked)
	if _cache.has(key):
		return _cache[key]
	var img := Image.create(24, 24, false, Image.FORMAT_RGBA8)
	img.fill(Color(0, 0, 0, 0))
	var main_col := Color("#e5b769") if locked else Color("#7ec699")
	var dot_col := Color("#e27468")
	var outline := Color("#0a0c10")
	# Outer dark outline + crisp tactical cross
	_fill_rect(img, 10, 1, 4, 7, outline)
	_fill_rect(img, 10, 16, 4, 7, outline)
	_fill_rect(img, 1, 10, 7, 4, outline)
	_fill_rect(img, 16, 10, 7, 4, outline)

	_fill_rect(img, 11, 2, 2, 5, main_col)
	_fill_rect(img, 11, 17, 2, 5, main_col)
	_fill_rect(img, 2, 11, 5, 2, main_col)
	_fill_rect(img, 17, 11, 5, 2, main_col)

	# Corner brackets
	_fill_rect(img, 5, 5, 3, 1, main_col)
	_fill_rect(img, 5, 5, 1, 3, main_col)
	_fill_rect(img, 16, 5, 3, 1, main_col)
	_fill_rect(img, 18, 5, 1, 3, main_col)
	_fill_rect(img, 5, 18, 3, 1, main_col)
	_fill_rect(img, 5, 16, 1, 3, main_col)
	_fill_rect(img, 16, 18, 3, 1, main_col)
	_fill_rect(img, 18, 16, 1, 3, main_col)

	# Center dot
	_fill_rect(img, 11, 11, 2, 2, dot_col)
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

func get_tile_texture(tile_type: String) -> ImageTexture:
	var key := "tile_" + tile_type
	if _cache.has(key):
		return _cache[key]
	var img := Image.create(16, 16, false, Image.FORMAT_RGBA8)
	_draw_tile_on_image(img, 0, 0, tile_type)
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

func get_map_thumb_texture(map_id: String) -> ImageTexture:
	var key := "mapthumb_" + map_id
	if _cache.has(key):
		return _cache[key]
	var m := GameData.get_map(map_id)
	var img := Image.create(48, 48, false, Image.FORMAT_RGBA8)
	var tiles: Array = m.tiles
	for i in range(mini(9, tiles.size())):
		_draw_tile_on_image(img, (i % 3) * 16, (i / 3) * 16, tiles[i])
	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex

func get_card_art_texture(art_id: String) -> ImageTexture:
	var key := "cardart_" + art_id
	if _cache.has(key):
		return _cache[key]
	var img := Image.create(64, 40, false, Image.FORMAT_RGBA8)
	img.fill(Color("#12151c"))
	for x in range(0, 64, 8):
		_fill_rect(img, x, 0, 1, 40, Color("#1b202b"))
	for y in range(0, 40, 8):
		_fill_rect(img, 0, y, 64, 1, Color("#1b202b"))

	if art_id == "laser":
		_fill_rect(img, 24, 15, 40, 10, Color("#5c2d7a"))
		_fill_rect(img, 24, 17, 40, 6, Color("#c9a3e8"))
		_fill_rect(img, 24, 19, 40, 2, Color.WHITE)
		img.blend_rect(get_tank_preview_texture("hover", "laser").get_image(), Rect2i(0, 0, 32, 32), Vector2i(4, 4))
	elif art_id == "shotgun":
		img.blend_rect(get_tank_preview_texture("standard", "shotgun").get_image(), Rect2i(0, 0, 32, 32), Vector2i(4, 4))
		for pos in [Vector2i(38, 8), Vector2i(44, 13), Vector2i(48, 19), Vector2i(44, 25), Vector2i(38, 30)]:
			_fill_rect(img, pos.x, pos.y, 4, 2, Color("#d97b43"))
			_fill_rect(img, pos.x + 2, pos.y, 2, 2, Color("#f8e6a0"))
	elif art_id == "howitzer":
		_fill_rect(img, 36, 8, 22, 22, Color("#733519"))
		_fill_rect(img, 39, 11, 16, 16, Color("#d97b43"))
		_fill_rect(img, 43, 15, 8, 8, Color("#f4d597"))
		img.blend_rect(get_tank_preview_texture("heavy", "howitzer").get_image(), Rect2i(0, 0, 32, 32), Vector2i(3, 5))
	elif art_id == "drone":
		img.blend_rect(get_tank_preview_texture("standard", "single").get_image(), Rect2i(0, 0, 32, 32), Vector2i(4, 6))
		_fill_rect(img, 42, 10, 10, 6, Color("#e58c9c"))
		_fill_rect(img, 45, 12, 4, 2, Color("#fce6ea"))
		_fill_rect(img, 39, 8, 4, 2, Color("#8b95a5"))
		_fill_rect(img, 51, 8, 4, 2, Color("#8b95a5"))
	elif art_id == "pierce":
		_fill_rect(img, 38, 6, 5, 28, Color("#7cc4e4"))
		_fill_rect(img, 38, 18, 5, 4, Color("#12151c"))
		_fill_rect(img, 8, 18, 46, 4, Color("#c9a3e8"))
		_fill_rect(img, 48, 18, 6, 4, Color.WHITE)
	elif art_id == "ricochet":
		_draw_tile_on_image(img, 44, 4, "steel")
		_draw_tile_on_image(img, 44, 20, "steel")
		_fill_rect(img, 14, 26, 28, 2, Color("#7cc4e4"))
		_fill_rect(img, 40, 18, 4, 4, Color("#e5b769"))
		_fill_rect(img, 18, 10, 22, 2, Color("#7cc4e4"))
	elif art_id == "cryo":
		_fill_rect(img, 36, 10, 20, 20, Color("#3a7ca5"))
		_fill_rect(img, 40, 14, 12, 12, Color("#7cc4e4"))
		_fill_rect(img, 45, 10, 2, 20, Color.WHITE)
		_fill_rect(img, 36, 19, 20, 2, Color.WHITE)
		img.blend_rect(get_tank_preview_texture("scout", "twin").get_image(), Rect2i(0, 0, 32, 32), Vector2i(4, 4))
	elif art_id == "ram":
		img.blend_rect(get_tank_preview_texture("heavy", "single").get_image(), Rect2i(0, 0, 32, 32), Vector2i(10, 4))
		_fill_rect(img, 42, 8, 4, 24, Color("#cfd6e0"))
		_fill_rect(img, 46, 9, 4, 3, Color("#e5b769"))
		_fill_rect(img, 46, 17, 4, 3, Color("#e5b769"))
		_fill_rect(img, 46, 26, 4, 3, Color("#e5b769"))
	elif art_id == "ciws":
		img.blend_rect(get_tank_preview_texture("standard", "twin").get_image(), Rect2i(0, 0, 32, 32), Vector2i(8, 5))
		_fill_rect(img, 30, 10, 6, 5, Color("#e58c9c"))
		_fill_rect(img, 38, 10, 5, 2, Color("#f8e6a0"))
		_fill_rect(img, 46, 8, 5, 2, Color("#f8e6a0"))
	elif art_id == "nano":
		img.blend_rect(get_tank_preview_texture("hover", "single").get_image(), Rect2i(0, 0, 32, 32), Vector2i(16, 4))
		_fill_rect(img, 10, 14, 6, 2, Color("#7ec699"))
		_fill_rect(img, 12, 12, 2, 6, Color("#7ec699"))
		_fill_rect(img, 48, 22, 6, 2, Color("#7ec699"))
		_fill_rect(img, 50, 20, 2, 6, Color("#7ec699"))
	elif art_id == "armor":
		img.blend_rect(get_tank_preview_texture("heavy", "single").get_image(), Rect2i(0, 0, 32, 32), Vector2i(16, 4))
		_fill_rect(img, 14, 8, 3, 24, Color("#7cc4e4"))
		_fill_rect(img, 47, 8, 3, 24, Color("#7cc4e4"))
	else:
		_fill_rect(img, 4, 12, 18, 2, Color("#3a7ca5"))
		_fill_rect(img, 8, 20, 14, 2, Color("#7cc4e4"))
		_fill_rect(img, 2, 28, 20, 2, Color("#3a7ca5"))
		img.blend_rect(get_tank_preview_texture("scout", "twin").get_image(), Rect2i(0, 0, 32, 32), Vector2i(22, 4))

	var tex := ImageTexture.create_from_image(img)
	_cache[key] = tex
	return tex
