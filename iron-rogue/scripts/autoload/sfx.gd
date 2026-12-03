extends Node

# ==============================================================================
# Procedural Retro Pixel Sound Synthesizer (Zero external audio files needed)
# ==============================================================================

const SAMPLE_RATE := 22050
var _cache: Dictionary = {}
var _players: Array[AudioStreamPlayer] = []
var _next_idx := 0
var muted := false
var master_volume := 0.85

func _ready() -> void:
	for i in range(10):
		var p := AudioStreamPlayer.new()
		p.process_mode = Node.PROCESS_MODE_ALWAYS
		add_child(p)
		_players.append(p)
	_prebuild_sounds()

func _make_wav(samples: PackedByteArray) -> AudioStreamWAV:
	var wav := AudioStreamWAV.new()
	wav.format = AudioStreamWAV.FORMAT_8_BITS
	wav.mix_rate = SAMPLE_RATE
	wav.stereo = false
	wav.data = samples
	return wav

func _synth_tone(dur: float, f_start: float, f_end: float, wave: String = "square", vol: float = 0.35, noise_mix: float = 0.0) -> AudioStreamWAV:
	var n := int(SAMPLE_RATE * dur)
	var data := PackedByteArray()
	data.resize(n)
	var phase := 0.0
	for i in range(n):
		var t := float(i) / float(n)
		var freq := lerpf(f_start, f_end, t)
		phase += TAU * freq / float(SAMPLE_RATE)
		var env := (1.0 - t) * (1.0 - t)
		var s := 0.0
		if wave == "square":
			s = 1.0 if sin(phase) >= 0.0 else -1.0
		elif wave == "saw":
			s = fmod(phase / PI, 2.0) - 1.0
		elif wave == "sine":
			s = sin(phase)
		if noise_mix > 0.0:
			s = lerpf(s, randf_range(-1.0, 1.0), noise_mix)
		var v := clampi(int(round(s * env * vol * 127.0)), -127, 127)
		data[i] = (v + 256) % 256 if v < 0 else v
	return _make_wav(data)

func _synth_arpeggio(notes: Array[float], step_dur: float, vol: float = 0.3) -> AudioStreamWAV:
	var step_n := int(SAMPLE_RATE * step_dur)
	var total := step_n * notes.size()
	var data := PackedByteArray()
	data.resize(total)
	var phase := 0.0
	for idx in range(notes.size()):
		var freq: float = notes[idx]
		for j in range(step_n):
			var t := float(j) / float(step_n)
			phase += TAU * freq / float(SAMPLE_RATE)
			var env := 1.0 - t * 0.65
			var s := 1.0 if sin(phase) >= 0.0 else -1.0
			var v := clampi(int(round(s * env * vol * 127.0)), -127, 127)
			data[idx * step_n + j] = (v + 256) % 256 if v < 0 else v
	return _make_wav(data)

func _prebuild_sounds() -> void:
	_cache["shoot"] = _synth_tone(0.11, 280.0, 75.0, "square", 0.30, 0.28)
	_cache["shoot_fast"] = _synth_tone(0.06, 420.0, 160.0, "square", 0.22, 0.20)
	_cache["shoot_heavy"] = _synth_tone(0.22, 160.0, 40.0, "saw", 0.42, 0.45)
	_cache["laser"] = _synth_tone(0.18, 1250.0, 320.0, "saw", 0.32, 0.08)
	_cache["hit_armor"] = _synth_tone(0.07, 680.0, 920.0, "square", 0.24, 0.1)
	_cache["armor_break"] = _synth_tone(0.18, 950.0, 180.0, "saw", 0.36, 0.45)
	_cache["hit_hp"] = _synth_tone(0.08, 220.0, 90.0, "square", 0.26, 0.35)
	_cache["explode"] = _synth_tone(0.28, 130.0, 32.0, "saw", 0.48, 0.72)
	_cache["barrel"] = _synth_tone(0.40, 150.0, 24.0, "saw", 0.56, 0.80)
	_cache["levelup"] = _synth_arpeggio([440.0, 554.0, 659.0, 880.0], 0.075, 0.30)
	_cache["equip"] = _synth_arpeggio([330.0, 520.0], 0.06, 0.28)
	_cache["pickup"] = _synth_arpeggio([523.0, 659.0, 784.0], 0.055, 0.26)
	_cache["achieve"] = _synth_arpeggio([523.0, 659.0, 784.0, 1046.0], 0.08, 0.32)
	_cache["lock"] = _synth_tone(0.06, 880.0, 1180.0, "sine", 0.24, 0.0)
	_cache["click"] = _synth_tone(0.04, 520.0, 380.0, "square", 0.18, 0.0)
	_cache["skill"] = _synth_arpeggio([392.0, 587.0, 784.0], 0.05, 0.30)
	_cache["synergy"] = _synth_arpeggio([523.0, 659.0, 784.0, 1046.0, 1318.0], 0.06, 0.32)
	_cache["boss_warn"] = _synth_arpeggio([220.0, 165.0, 220.0, 165.0], 0.11, 0.40)

func play(sfx_name: String, vol_db: float = -4.0) -> void:
	if muted or master_volume <= 0.01 or not _cache.has(sfx_name) or _players.is_empty():
		return
	var p := _players[_next_idx]
	_next_idx = (_next_idx + 1) % _players.size()
	p.stream = _cache[sfx_name]
	p.volume_db = vol_db + linear_to_db(master_volume)
	p.pitch_scale = randf_range(0.94, 1.07)
	p.play()
