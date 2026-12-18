extends Node2D
## Independent, offline arcade prototype. Campaign scene and saves are unchanged.
const TOTAL := 150
const DURATION := 45.0
const CAPACITIES := [30, 40, 50]
const COOLDOWNS := [3.0, 5.0, 7.0]
const NAMES := ["FREEZE", "ELECTRIC", "PRESS"]
const COLORS := [Color("78dcff"), Color("ffcf65"), Color("c8a2ff")]
const INK := Color("e7f4f6")
const DIM := Color("91a9b4")
const DARK := Color("0b1820")
const GREEN := Color("8cf5bd")
const ARENA := Rect2(22, 190, 676, 698)
const AGENTS = preload("res://assets/art/agents-directional.png")
const FLOOR = preload("res://assets/art/floor.png")
const WALL = preload("res://assets/art/wall.png")
const SEAL_AUDIO = preload("res://assets/audio/door.wav")
const CLEAR_AUDIO = preload("res://assets/audio/alert.wav")

var state := "READY"
var zombies: Array[Dictionary] = []
var chambers: Array[Dictionary] = []
var remaining := DURATION
var processed := 0
var score := 0
var best_combo := 0
var clear_time := -1.0
var session_best_time := -1.0
var selected := -1
var visual_time := 0.0
var last_batch := 0
var last_gain := 0
var last_multiplier := 1
var fx_room := -1
var fx_left := 0.0
var rng := RandomNumberGenerator.new()
var font: Font = ThemeDB.fallback_font
var room_buttons: Array[Button] = []
var start_button: Button
var campaign_button: Button
var seal_button: Button
var process_button: Button
var audio_player: AudioStreamPlayer
var sound_enabled := true
var haptic_enabled := true
var volume := 60
var ui_signature := ""

func _ready() -> void:
	audio_player = AudioStreamPlayer.new()
	add_child(audio_player)
	var cfg := ConfigFile.new()
	if cfg.load("user://settings_v1.cfg") == OK:
		sound_enabled = cfg.get_value("audio", "sound", true) == true
		haptic_enabled = cfg.get_value("audio", "haptic", true) == true
		var value: Variant = cfg.get_value("audio", "volume", 60)
		if value is int:
			volume = clampi(value, 0, 100)
	audio_player.volume_db = linear_to_db(maxf(0.0001, volume / 100.0))
	for i in range(3):
		var button := make_button(Rect2(24 + i * 228, 970, 216, 106), NAMES[i], COLORS[i], select_chamber.bind(i))
		room_buttons.append(button)
	seal_button = make_button(Rect2(24, 1096, 326, 118), "CLOSE GATE", Color("ffcf65"), seal_selected)
	process_button = make_button(Rect2(370, 1096, 326, 118), "PROCESS", GREEN, process_selected)
	start_button = make_button(Rect2(38, 992, 644, 110), "START 45s RUN", GREEN, start_round)
	campaign_button = make_button(Rect2(38, 1120, 644, 86), "CLASSIC CAMPAIGN", Color("8eaebd"), open_campaign)
	reset_round()
	sync_ui()

func make_button(rect: Rect2, label: String, accent: Color, action: Callable) -> Button:
	var b := Button.new()
	b.name = label.replace(" ", "_")
	b.position = rect.position
	b.size = rect.size
	b.text = label
	b.add_theme_font_size_override("font_size", 28)
	b.add_theme_color_override("font_color", INK)
	b.add_theme_color_override("font_disabled_color", Color("69808b"))
	b.add_theme_color_override("font_pressed_color", DARK)
	b.add_theme_stylebox_override("normal", button_style(Color("19303d"), accent.darkened(0.4)))
	b.add_theme_stylebox_override("hover", button_style(Color("244353"), accent))
	b.add_theme_stylebox_override("pressed", button_style(accent, accent))
	b.add_theme_stylebox_override("disabled", button_style(Color("15232c"), Color("263944")))
	b.add_theme_stylebox_override("focus", button_style(Color.TRANSPARENT, Color.WHITE))
	b.pressed.connect(action)
	add_child(b)
	return b

func button_style(fill: Color, border: Color) -> StyleBoxFlat:
	var box := StyleBoxFlat.new()
	box.bg_color = fill
	box.border_color = border
	box.set_border_width_all(2)
	box.set_corner_radius_all(13)
	box.content_margin_left = 6
	box.content_margin_right = 6
	return box

func reset_round() -> void:
	rng.randomize()
	zombies.clear()
	chambers.clear()
	for i in range(3):
		chambers.append({"capacity": CAPACITIES[i], "captured": 0, "sealed": false, "cooldown": 0.0})
	# Stratified positions: the first crowd is always near enough for a quick first combo.
	for i in range(TOTAL):
		var p := Vector2(48 + (i % 15) * 44 + rng.randf_range(-7, 7), 542 + int(i / 15.0) * 34 + rng.randf_range(-8, 8))
		zombies.append({"id": i, "pos": p, "room": -1, "slot": -1, "speed": rng.randf_range(32, 83), "face": 0})
	remaining = DURATION
	selected = -1
	processed = 0
	score = 0
	best_combo = 0
	clear_time = -1.0
	last_batch = 0
	last_gain = 0
	last_multiplier = 1
	fx_room = -1
	fx_left = 0.0

func start_round() -> void:
	if state == "RUNNING":
		return
	reset_round()
	state = "RUNNING"
	sync_ui()
	queue_redraw()

func select_chamber(i: int) -> bool:
	if state != "RUNNING" or i < 0 or i >= chambers.size():
		return false
	if selected >= 0 and chambers[selected]["sealed"]:
		return false
	if chambers[i]["cooldown"] > 0.0:
		return false
	selected = i
	sync_ui()
	return true

func seal_selected() -> bool:
	if not can_seal():
		return false
	chambers[selected]["sealed"] = true
	play_cue(SEAL_AUDIO, 25)
	sync_ui()
	return true

func can_seal() -> bool:
	return state == "RUNNING" and selected >= 0 and not chambers[selected]["sealed"] and chambers[selected]["captured"] > 0 and chambers[selected]["cooldown"] <= 0.0

func can_process_batch() -> bool:
	return state == "RUNNING" and selected >= 0 and chambers[selected]["sealed"] and chambers[selected]["captured"] > 0

func process_selected() -> bool:
	if not can_process_batch():
		return false
	var chamber: Dictionary = chambers[selected]
	var room := selected
	var count := int(chamber["captured"])
	var survivors: Array[Dictionary] = []
	for z in zombies:
		if z["room"] != room:
			survivors.append(z)
	zombies = survivors
	chamber["captured"] = 0
	chamber["sealed"] = false
	chamber["cooldown"] = COOLDOWNS[room]
	var mult := 4 if count >= 30 else (3 if count >= 20 else (2 if count >= 10 else 1))
	processed += count
	last_gain = count * 10 * mult
	score += last_gain
	best_combo = maxi(best_combo, count)
	last_batch = count
	last_multiplier = mult
	fx_room = room
	fx_left = 1.1
	selected = -1
	play_cue(CLEAR_AUDIO, 55)
	if processed == TOTAL:
		# Time is a separate replay goal; the score formula stays unchanged.
		clear_time = DURATION - remaining
		if session_best_time < 0.0 or clear_time < session_best_time:
			session_best_time = clear_time
		remaining = 0.0
		state = "RESULT"
	sync_ui()
	return true

func play_cue(stream: AudioStream, duration_ms: int) -> void:
	if sound_enabled and volume > 0 and audio_player != null:
		audio_player.stream = stream
		audio_player.play()
	if haptic_enabled and OS.has_feature("mobile"):
		Input.vibrate_handheld(duration_ms)

func open_campaign() -> void:
	if state != "RUNNING":
		get_tree().change_scene_to_file("res://scenes/main.tscn")

func room_rect(i: int) -> Rect2:
	return Rect2(34 + i * 224, 240, 204, 280)

func gate(i: int) -> Vector2:
	return Vector2(room_rect(i).get_center().x, 520)

func slot_position(i: int, slot: int) -> Vector2:
	var rect := room_rect(i)
	return rect.position + Vector2(21 + (slot % 6) * 32, 105 + int(slot / 6.0) * 16)

func tick(delta: float) -> void:
	if state != "RUNNING" or delta <= 0.0:
		return
	var dt := minf(delta, remaining)
	remaining = maxf(0.0, remaining - dt)
	for c in chambers:
		c["cooldown"] = maxf(0.0, float(c["cooldown"]) - dt)
	for z in zombies:
		var p: Vector2 = z["pos"]
		var room := int(z["room"])
		var id := int(z["id"])
		var target := p
		if room >= 0:
			target = slot_position(room, int(z["slot"]))
		elif selected >= 0 and not chambers[selected]["sealed"] and chambers[selected]["cooldown"] <= 0.0:
			var c: Dictionary = chambers[selected]
			# Only open, non-full rooms admit zombies through their entrance.
			if c["captured"] < c["capacity"]:
				target = gate(selected) + Vector2(float(id % 5 - 2) * 12, -16)
				if p.distance_to(target) <= float(z["speed"]) * dt:
					z["room"] = selected
					z["slot"] = c["captured"]
					c["captured"] += 1
					z["pos"] = target
					continue
			else:
				# The overflow crowd mills visibly in front of the closed capacity line.
				target = gate(selected) + Vector2(float(id % 11 - 5) * 13, 44 + float(id % 5) * 23)
		else:
			target = Vector2(48 + float(id % 15) * 44 + sin(visual_time * 0.9 + id) * 18, 545 + float(int(id / 15.0)) * 34 + cos(visual_time + id * 0.6) * 15)
		var next := p.move_toward(target, float(z["speed"]) * dt)
		var direction := next - p
		if direction.length_squared() > 0.1:
			z["face"] = (2 if direction.x > 0 else 1) if absf(direction.x) > absf(direction.y) else (0 if direction.y > 0 else 3)
		z["pos"] = next
	if remaining <= 0.0001:
		remaining = 0.0
		state = "RESULT"
	sync_ui()

func _process(delta: float) -> void:
	var dt := minf(delta, 0.10)
	visual_time += dt
	fx_left = maxf(0.0, fx_left - dt)
	tick(dt)
	queue_redraw()

func sync_ui() -> void:
	if start_button == null:
		return
	var live := state == "RUNNING"
	var status := "%s:%d" % [state, selected]
	for c in chambers:
		status += ":%d:%d:%d" % [c["captured"], int(c["sealed"]), ceili(c["cooldown"])]
	if status == ui_signature:
		return
	ui_signature = status
	start_button.visible = not live
	campaign_button.visible = not live
	start_button.text = "PLAY AGAIN" if state == "RESULT" else "START 45s RUN"
	for i in range(3):
		var c: Dictionary = chambers[i]
		var b := room_buttons[i]
		b.visible = live
		var lock_selection: bool = selected >= 0 and chambers[selected]["sealed"]
		b.disabled = c["cooldown"] > 0.0 or lock_selection
		var second := "%d/%d" % [c["captured"], c["capacity"]]
		if c["cooldown"] > 0.0:
			second = "RECHARGE %ds" % ceili(c["cooldown"])
		elif c["sealed"]:
			second = "SEALED"
		elif selected == i:
			second = "LURING  " + second
		b.text = NAMES[i] + "\n" + second
		b.add_theme_font_size_override("font_size", 21)
		b.add_theme_stylebox_override("normal", button_style(Color("29454e") if selected == i else Color("19303d"), COLORS[i] if selected == i else COLORS[i].darkened(0.55)))
	seal_button.visible = live
	process_button.visible = live
	seal_button.disabled = not can_seal()
	process_button.disabled = not can_process_batch()
	seal_button.text = "CLOSE GATE" if selected < 0 or not chambers[selected]["sealed"] else "GATE SEALED"
	process_button.text = "PROCESS" if not can_process_batch() else "PROCESS  %d" % chambers[selected]["captured"]

func _unhandled_input(event: InputEvent) -> void:
	if state != "RUNNING":
		return
	# The lower selectors remain the main thumb controls; tapping a chamber is optional.
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		for i in range(3):
			if room_rect(i).has_point(get_global_mouse_position()):
				select_chamber(i)
				get_viewport().set_input_as_handled()
				return

func txt(value: String, p: Vector2, size: int, color: Color = INK) -> void:
	draw_string(font, p, value, HORIZONTAL_ALIGNMENT_LEFT, -1, size, color)

func center_text(value: String, p: Vector2, size: int, color: Color = INK) -> void:
	var width := font.get_string_size(value, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x
	txt(value, p - Vector2(width * 0.5, 0), size, color)

func panel(rect: Rect2, color: Color, rim: Color) -> void:
	draw_rect(rect, color)
	draw_rect(rect, rim, false, 2)

func _draw() -> void:
	draw_rect(Rect2(0, 0, 720, 1280), DARK)
	draw_rect(Rect2(0, 0, 720, 8), GREEN)
	draw_header()
	draw_arena()
	if state == "READY":
		draw_rect(Rect2(24, 902, 672, 80), Color("152b36"))
		center_text("LURE  →  SEAL  →  PROCESS", Vector2(360, 941), 30, GREEN)
		center_text("Catch bigger groups for bigger combos.", Vector2(360, 971), 20, DIM)
	elif state == "RUNNING":
		draw_instruction()
	else:
		draw_result()

func draw_header() -> void:
	txt("LOCKDOWN KING", Vector2(26, 39), 22, DIM)
	txt("CONTAINMENT ARCADE", Vector2(26, 70), 25, INK)
	txt("TIME", Vector2(26, 105), 16, DIM)
	txt("%02d" % ceili(remaining), Vector2(24, 159), 54, Color("ff8673") if remaining <= 10 else INK)
	txt("PROCESSED / 150", Vector2(190, 105), 16, DIM)
	txt("%03d" % processed, Vector2(188, 157), 50, GREEN)
	txt("SCORE", Vector2(430, 105), 16, DIM)
	txt("%06d" % score, Vector2(428, 157), 48, INK)
	draw_rect(Rect2(24, 173, 672, 8), Color("253c46"))
	draw_rect(Rect2(24, 173, 672 * remaining / DURATION, 8), GREEN if remaining > 10 else Color("ff8673"))

func draw_arena() -> void:
	panel(ARENA, Color("13252e"), Color("38515d"))
	# Existing industrial texture, subdued so the crowd and room indicators stand out.
	for y in range(192, 880, 86):
		for x in range(24, 696, 84):
			draw_texture_rect(FLOOR, Rect2(x, y, minf(84, 696 - x), minf(86, 880 - y)), false, Color("657c83"))
	draw_rect(Rect2(24, 192, 672, 47), Color("132631"))
	txt("PROCESSING FACILITY", Vector2(38, 223), 20, DIM)
	txt("LIVE", Vector2(630, 223), 20, GREEN)
	for i in range(3):
		draw_room(i)
	# Floor markings and boundary of the crowd hall.
	draw_rect(Rect2(24, 532, 672, 5), Color("283e4a"))
	for x in range(30, 690, 28):
		draw_line(Vector2(x, 535), Vector2(x + 12, 547), Color("bba65b"), 3)
	if selected >= 0 and state == "RUNNING" and not chambers[selected]["sealed"]:
		var p := gate(selected)
		var phase := fmod(visual_time * 0.65, 1.0)
		var ripple := Color(COLORS[selected], 0.45 * (1 - phase))
		draw_arc(p + Vector2(0, 38), 18 + phase * 75, 0.15, PI - 0.15, 28, ripple, 3, true)
		draw_line(p + Vector2(0, 68), p + Vector2(0, 16), COLORS[selected], 4, true)
		draw_line(p + Vector2(0, 16), p + Vector2(-10, 30), COLORS[selected], 4, true)
		draw_line(p + Vector2(0, 16), p + Vector2(10, 30), COLORS[selected], 4, true)
	var ordered := zombies.duplicate()
	ordered.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a["pos"].y < b["pos"].y)
	for z in ordered:
		var p: Vector2 = z["pos"]
		var t := fmod(visual_time * 5.0 + float(z["id"]) * 0.37, 2.0)
		var frame := int(t)
		var size := 43.0
		draw_texture_rect_region(AGENTS, Rect2(p - Vector2(size / 2, size * 0.8), Vector2.ONE * size), Rect2(Vector2(256 + frame * 128, int(z["face"]) * 128), Vector2.ONE * 128))
	for i in range(3):
		draw_gate(i)
	if fx_room >= 0 and fx_left > 0:
		draw_effect()
	draw_rect(Rect2(24, 857, 672, 29), Color("11232c"))
	txt("%d ZOMBIES LEFT" % zombies.size(), Vector2(38, 879), 18, INK)
	txt("MAX BATCH %d" % best_combo, Vector2(518, 879), 18, DIM)

func draw_room(i: int) -> void:
	var rect := room_rect(i)
	var c: Dictionary = chambers[i]
	var active := selected == i and state == "RUNNING"
	var accent: Color = COLORS[i]
	var bg := Color("142731").lerp(accent, 0.15 if active else 0.06)
	panel(rect, bg, accent if active else Color("47616e"))
	for x in [rect.position.x, rect.end.x - 11]:
		draw_texture_rect(WALL, Rect2(x, rect.position.y + 44, 11, 229), false, Color("80919e"))
	draw_rect(Rect2(rect.position, Vector2(rect.size.x, 43)), Color("10212b"))
	draw_rect(Rect2(rect.position, Vector2(rect.size.x, 4)), accent)
	center_text(NAMES[i], rect.position + Vector2(102, 32), 23, accent)
	center_text("%02d / %02d" % [c["captured"], c["capacity"]], rect.position + Vector2(102, 60), 18, INK)
	var fill := float(c["captured"]) / float(c["capacity"])
	draw_rect(Rect2(rect.position + Vector2(18, 67), Vector2(168, 5)), Color("374e59"))
	draw_rect(Rect2(rect.position + Vector2(18, 67), Vector2(168 * fill, 5)), accent)
	var stamp := "READY"
	if c["cooldown"] > 0:
		stamp = "COOLDOWN %ds" % ceili(c["cooldown"])
	elif c["sealed"]:
		stamp = "SEALED"
	elif c["captured"] == c["capacity"]:
		stamp = "FULL"
	elif active:
		stamp = "LURING"
	center_text(stamp, rect.position + Vector2(102, 264), 19, accent if active or c["sealed"] else DIM)

func draw_gate(i: int) -> void:
	var p := gate(i)
	var c: Dictionary = chambers[i]
	var closed: bool = c["sealed"] or c["cooldown"] > 0.0
	var accent: Color = COLORS[i]
	for dx in [-92, 58]:
		draw_rect(Rect2(p + Vector2(dx, -7), Vector2(34, 15)), Color("526675"))
		draw_rect(Rect2(p + Vector2(dx + 10, -4), Vector2(14, 9)), accent if selected == i else Color("68808a"))
	if closed:
		draw_rect(Rect2(p + Vector2(-58, -8), Vector2(116, 16)), Color("455b69"))
		for x in range(-54, 58, 14):
			draw_line(p + Vector2(x, -7), p + Vector2(x + 9, 7), accent, 3)
	else:
		draw_line(p + Vector2(-58, 0), p + Vector2(58, 0), Color(accent, 0.45), 2)

func draw_effect() -> void:
	var rect := room_rect(fx_room)
	var accent: Color = COLORS[fx_room]
	var f := fx_left / 1.1
	var p := rect.get_center()
	draw_rect(rect, Color(accent, f * 0.26))
	match fx_room:
		0:
			for k in range(9):
				var ray := Vector2.RIGHT.rotated(k * TAU / 9)
				draw_line(p + ray * 12, p + ray * (60 + (1 - f) * 45), Color(accent, f), 4, true)
		1:
			for k in range(6):
				var y := rect.position.y + 80 + k * 25
				var points := PackedVector2Array()
				for j in range(7):
					points.append(Vector2(rect.position.x + 15 + j * 28, y + sin(j * 8 + k * 3 + visual_time * 27) * 12))
				draw_polyline(points, Color(accent, f), 4, true)
		2:
			var offset := (1 - f) * 62
			draw_rect(Rect2(rect.position + Vector2(14 + offset, 80), Vector2(18, 155)), Color(accent, f))
			draw_rect(Rect2(rect.position + Vector2(172 - offset, 80), Vector2(18, 155)), Color(accent, f))
	var y := 620.0 - 28 * (1 - f)
	panel(Rect2(112, y - 50, 496, 121), Color("10232e"), accent)
	center_text("%d PROCESSED  ×%d" % [last_batch, last_multiplier], Vector2(360, y - 7), 33, accent)
	center_text("+%d" % last_gain, Vector2(360, y + 49), 52, GREEN)

func draw_instruction() -> void:
	var hint := "1  SELECT A CHAMBER TO LURE"
	var detail := "10+  ×2     20+  ×3     30+  ×4"
	var color := DIM
	if selected >= 0:
		var c: Dictionary = chambers[selected]
		var count := int(c["captured"])
		if c["sealed"]:
			hint = "3  PROCESS THE CAPTURED GROUP"
			color = GREEN
		elif count > 0:
			hint = "2  CLOSE GATE OR WAIT FOR MORE"
			color = COLORS[selected]
			detail = "%d / %d inside  ·  %s" % [count, c["capacity"], "FULL" if count == c["capacity"] else "gathering"]
		else:
			hint = "ZOMBIES APPROACHING THE GATE"
			color = COLORS[selected]
	elif fx_left > 0:
		hint = "NEXT CHAMBER!"
		color = GREEN
	center_text(hint, Vector2(360, 924), 25, color)
	center_text(detail, Vector2(360, 954), 21, DIM)
	center_text("LURE  /  SEAL  /  PROCESS", Vector2(360, 1250), 20, Color("6b8591"))

func draw_result() -> void:
	draw_rect(ARENA, Color(0.025, 0.06, 0.085, 0.88))
	panel(Rect2(52, 294, 616, 480), Color("142d38"), GREEN)
	center_text("CONTAINMENT REPORT", Vector2(360, 350), 25, DIM)
	center_text("%d%%" % roundi(processed * 100.0 / TOTAL), Vector2(360, 464), 100, GREEN)
	center_text("%d / %d ZOMBIES PROCESSED" % [processed, TOTAL], Vector2(360, 510), 27, INK)
	draw_rect(Rect2(99, 547, 522, 3), Color("3f5b66"))
	center_text("FINAL SCORE", Vector2(360, 590), 22, DIM)
	center_text("%d" % score, Vector2(360, 650), 51, INK)
	center_text("LARGEST BATCH   %d" % best_combo, Vector2(360, 716), 27, GREEN)
	var hint := "Try a bigger batch next run."
	if clear_time >= 0.0:
		hint = "CLEAR  %.1fs  /  SESSION BEST  %.1fs" % [clear_time, session_best_time]
	center_text(hint, Vector2(360, 944), 25, GREEN if clear_time >= 0.0 else DIM)
