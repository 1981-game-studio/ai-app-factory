extends Node2D
## LK21: one observable goal, one gate control per passage.
const LANES := 3
const PER_LANE := 6
const TOTAL := LANES * PER_LANE
const GATE_X := 466.0
const EXIT_X := 650.0
const LIMIT := 20.0
const LANE_DELAYS := [0.0, 2.6, 4.0]
const CIV_SPEED := [60.0, 58.0, 62.0]
const Z_SPEED := [50.0, 50.0, 51.0]
const Z_COUNT := [24, 24, 24]
const NAMES := ["A", "B", "C"]
const BG := Color("101a22")
const PANEL := Color("192830")
const INK := Color("f3f7f9")
const DIM := Color("b0c1c8")
const SAFE := Color("7ee8cf")
const WARN := Color("ffc975")
const BAD := Color("ff8a70")
const ART = preload("res://assets/art/agents-directional.png")
const FLOOR = preload("res://assets/art/floor.png")
const WALL = preload("res://assets/art/wall.png")
const DOOR_CUE = preload("res://assets/audio/door.wav")
const ALERT_CUE = preload("res://assets/audio/alert.wav")
const UI_FONT = preload("res://assets/fonts/evac-ui.otf")

var state := "READY"
var gates: Array[bool] = [false, false, false]
var survivors: Array[Dictionary] = []
var zombies: Array[Dictionary] = []
var evacuated := 0
var elapsed := 0.0
var breached_lane := -1
var fail_reason := ""
var gate_fx: Array[float] = [0.0, 0.0, 0.0]
var gate_buttons: Array[Button] = []
var start_button: Button
var arcade_button: Button
var classic_button: Button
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
		var v: Variant = cfg.get_value("audio", "sound", true)
		sound_enabled = v if v is bool else true
		v = cfg.get_value("audio", "haptic", true)
		haptic_enabled = v if v is bool else true
		v = cfg.get_value("audio", "volume", 60)
		if v is int:
			volume = clampi(v, 0, 100)
	audio_player.volume_db = linear_to_db(maxf(0.0001, volume / 100.0))
	for i in range(LANES):
		var button := make_button(Rect2(24 + i * 228, 1030, 216, 126), "Gate" + NAMES[i], toggle_gate.bind(i), 30)
		gate_buttons.append(button)
	start_button = make_button(Rect2(30, 1023, 660, 106), "대피 시작", start_mission, 36)
	arcade_button = make_button(Rect2(30, 1150, 320, 84), "포획 아케이드", open_previous.bind("res://scenes/reboot.tscn"), 24)
	classic_button = make_button(Rect2(370, 1150, 320, 84), "기존 캠페인", open_previous.bind("res://scenes/main.tscn"), 24)
	reset_mission()
	sync_ui()

func make_button(rect: Rect2, label: String, action: Callable, size_px: int) -> Button:
	var b := Button.new()
	b.position = rect.position
	b.size = rect.size
	b.text = label
	b.add_theme_font_override("font", UI_FONT)
	b.add_theme_font_size_override("font_size", size_px)
	b.add_theme_color_override("font_color", INK)
	b.add_theme_color_override("font_hover_color", INK)
	b.add_theme_color_override("font_pressed_color", BG)
	b.add_theme_color_override("font_disabled_color", SAFE)
	b.add_theme_stylebox_override("focus", style(Color.TRANSPARENT, INK))
	b.pressed.connect(action)
	add_child(b)
	return b

func style(fill: Color, border: Color) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = fill
	s.border_color = border
	s.set_border_width_all(2)
	s.set_corner_radius_all(12)
	s.content_margin_left = 6
	s.content_margin_right = 6
	return s

func button_palette(b: Button, color: Color, complete: bool = false) -> void:
	var normal := Color("253943").lerp(color, 0.18)
	b.add_theme_stylebox_override("normal", style(normal, color.darkened(0.15)))
	b.add_theme_stylebox_override("hover", style(normal.lightened(0.07), color))
	b.add_theme_stylebox_override("pressed", style(color, color))
	b.add_theme_stylebox_override("disabled", style(Color("183d39") if complete else Color("25343b"), SAFE.darkened(0.25) if complete else DIM.darkened(0.45)))

func reset_mission() -> void:
	gates = [false, false, false]
	gate_fx = [0.0, 0.0, 0.0]
	survivors.clear()
	zombies.clear()
	elapsed = 0.0
	evacuated = 0
	breached_lane = -1
	fail_reason = ""
	for lane in range(LANES):
		for i in range(PER_LANE):
			# The rear survivor determines the safe moment, not a timer prompt.
			survivors.append({"lane": lane, "x": 198.0 + i * 21.0, "track": i % 3, "id": i, "status": "MOVING"})
		for i in range(Z_COUNT[lane]):
			zombies.append({"lane": lane, "x": 40.0 + (i % 7) * 10.5, "track": i % 4, "id": i})

func start_mission() -> void:
	if state == "RUNNING":
		return
	reset_mission()
	state = "RUNNING"
	sync_ui()
	queue_redraw()

func open_previous(path: String) -> void:
	if state != "RUNNING":
		get_tree().change_scene_to_file(path)

func lane_remaining(lane: int) -> int:
	var count := 0
	for s in survivors:
		if s["lane"] == lane and s["x"] < GATE_X:
			count += 1
	return count

func lane_evacuated(lane: int) -> int:
	var count := 0
	for s in survivors:
		if s["lane"] == lane and s["status"] == "EVACUATED":
			count += 1
	return count

func safe_sealed_count() -> int:
	var count := 0
	for i in range(LANES):
		if gates[i] and lane_remaining(i) == 0:
			count += 1
	return count

func toggle_gate(lane: int) -> bool:
	if state != "RUNNING" or lane < 0 or lane >= LANES:
		return false
	# A correctly sealed corridor is secured. Only premature closures reopen.
	if gates[lane] and lane_remaining(lane) == 0:
		return false
	gates[lane] = not gates[lane]
	gate_fx[lane] = 0.40
	play_cue(DOOR_CUE, 35 if gates[lane] else 15)
	sync_ui()
	queue_redraw()
	return true

func play_cue(stream: AudioStream, ms: int) -> void:
	if sound_enabled and volume > 0 and audio_player != null:
		audio_player.stream = stream
		audio_player.play()
	if haptic_enabled and OS.has_feature("mobile"):
		Input.vibrate_handheld(ms)

func finish(win: bool, reason: String = "", lane: int = -1) -> void:
	if state != "RUNNING":
		return
	state = "WIN" if win else "LOSE"
	fail_reason = reason
	breached_lane = lane
	play_cue(DOOR_CUE if win else ALERT_CUE, 55 if win else 90)
	sync_ui()
	queue_redraw()

func tick(delta: float) -> void:
	if state != "RUNNING" or delta <= 0.0:
		return
	# Fixed upper bound prevents frame stalls allowing an agent to skip a gate.
	var left := minf(delta, LIMIT - elapsed)
	while left > 0.00001 and state == "RUNNING":
		var dt := minf(left, 0.05)
		simulate(dt)
		left -= dt
	sync_ui()

func simulate(dt: float) -> void:
	elapsed = minf(LIMIT, elapsed + dt)
	for lane in range(LANES):
		gate_fx[lane] = maxf(0.0, gate_fx[lane] - dt)
	for s in survivors:
		if s["status"] == "EVACUATED":
			continue
		var lane := int(s["lane"])
		if elapsed <= LANE_DELAYS[lane]:
			continue
		var x := float(s["x"])
		var step := minf(dt, elapsed - float(LANE_DELAYS[lane]))
		var next := x + float(CIV_SPEED[lane]) * step
		if x < GATE_X and gates[lane]:
			var queue_offset := 0.0 if int(s["id"]) >= 3 else 18.0
			next = minf(next, GATE_X - 9.0 - queue_offset)
			next = maxf(x, next)
		s["x"] = minf(next, EXIT_X)
		if next >= EXIT_X:
			s["status"] = "EVACUATED"
			evacuated += 1
	for z in zombies:
		var lane := int(z["lane"])
		if elapsed <= LANE_DELAYS[lane]:
			continue
		var step := minf(dt, elapsed - float(LANE_DELAYS[lane]))
		if gates[lane] and lane_remaining(lane) == 0 and float(z["x"]) >= GATE_X - 8.0:
			z["x"] = GATE_X - 8.0
			continue
		var next := float(z["x"]) + float(Z_SPEED[lane]) * step
		if next >= GATE_X:
			if not gates[lane]:
				z["x"] = GATE_X + 6.0
				finish(false, "BREACH", lane)
				return
			if lane_remaining(lane) > 0:
				z["x"] = GATE_X - 7.0
				finish(false, "TRAPPED", lane)
				return
			z["x"] = GATE_X - 8.0
		else:
			z["x"] = next
	if evacuated == TOTAL and safe_sealed_count() == LANES:
		finish(true)
	elif elapsed >= LIMIT - 0.0001:
		elapsed = LIMIT
		finish(false, "TIMEOUT")

func _process(delta: float) -> void:
	tick(minf(delta, 0.15))
	queue_redraw()

func lane_rect(i: int) -> Rect2:
	return Rect2(24, 242 + i * 224, 672, 210)

func _unhandled_input(event: InputEvent) -> void:
	if state != "RUNNING":
		return
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		var p := get_global_mouse_position()
		for i in range(LANES):
			var r := lane_rect(i)
			if Rect2(GATE_X - 48, r.position.y + 42, 96, 122).has_point(p):
				toggle_gate(i)
				get_viewport().set_input_as_handled()
				return

func lane_hint(lane: int) -> String:
	var left := lane_remaining(lane)
	if gates[lane]:
		return "봉쇄 완료" if left == 0 else "생존자 %d명 고립! 다시 열기" % left
	if left == 0:
		return "지금 봉쇄!"
	if elapsed < LANE_DELAYS[lane]:
		return "대피 대기 · %d명" % left
	return "문 앞 생존자 %d명" % left

func lane_color(lane: int) -> Color:
	if breached_lane == lane:
		return BAD
	if gates[lane]:
		return SAFE if lane_remaining(lane) == 0 else BAD
	if lane_remaining(lane) == 0:
		return SAFE
	return WARN

func sync_ui() -> void:
	if start_button == null:
		return
	var signature := "%s:%d:%d:%d" % [state, evacuated, breached_lane, int(elapsed)]
	for i in range(LANES):
		signature += ":%d:%d" % [int(gates[i]), lane_remaining(i)]
	if signature == ui_signature:
		return
	ui_signature = signature
	var live := state == "RUNNING"
	start_button.visible = not live
	arcade_button.visible = not live
	classic_button.visible = not live
	start_button.text = "대피 시작" if state == "READY" else "다시 도전"
	button_palette(start_button, SAFE)
	button_palette(arcade_button, DIM)
	button_palette(classic_button, DIM)
	for i in range(LANES):
		var b := gate_buttons[i]
		b.visible = live
		var complete := gates[i] and lane_remaining(i) == 0
		b.disabled = complete
		var action := "문 닫기"
		if gates[i]:
			action = "봉쇄 완료" if complete else "다시 열기"
		elif lane_remaining(i) == 0:
			action = "지금 봉쇄"
		b.text = NAMES[i] + " 통로\n" + action
		button_palette(b, lane_color(i), complete)

func text_at(value: String, p: Vector2, size_px: int, color: Color = INK) -> void:
	draw_string(UI_FONT, p, value, HORIZONTAL_ALIGNMENT_LEFT, -1, size_px, color)

func centered(value: String, p: Vector2, size_px: int, color: Color = INK) -> void:
	var width := UI_FONT.get_string_size(value, HORIZONTAL_ALIGNMENT_LEFT, -1, size_px).x
	text_at(value, p - Vector2(width * 0.5, 0), size_px, color)

func box(rect: Rect2, fill: Color, border: Color) -> void:
	draw_rect(rect, fill)
	draw_rect(rect, border, false, 2)

func _draw() -> void:
	draw_rect(Rect2(0, 0, 720, 1280), BG)
	draw_rect(Rect2(0, 0, 720, 8), SAFE)
	draw_header()
	for lane in range(LANES):
		draw_lane(lane)
	draw_footer()

func draw_header() -> void:
	text_at("봉쇄왕", Vector2(26, 58), 34, INK)
	text_at("긴급 대피", Vector2(480, 58), 29, SAFE)
	text_at("마지막 생존자가 문을 지나가면 닫으세요.", Vector2(26, 105), 27, INK)
	box(Rect2(24, 131, 328, 96), PANEL, Color("38545a"))
	box(Rect2(368, 131, 328, 96), PANEL, Color("38545a"))
	text_at("대피 완료", Vector2(42, 162), 21, DIM)
	text_at("%02d / %02d명" % [evacuated, TOTAL], Vector2(42, 209), 37, SAFE)
	text_at("안전 봉쇄", Vector2(386, 162), 21, DIM)
	text_at("%d / %d 통로" % [safe_sealed_count(), LANES], Vector2(386, 209), 37, SAFE)

func draw_lane(lane: int) -> void:
	var rect := lane_rect(lane)
	var y := rect.position.y
	var corridor := Rect2(34, y + 49, 652, 112)
	var accent := lane_color(lane)
	box(rect, PANEL, accent if breached_lane == lane or (state == "RUNNING" and lane_remaining(lane) == 0 and not gates[lane]) else Color("324850"))
	text_at(NAMES[lane] + " 통로", Vector2(38, y + 34), 25, INK)
	var hint := lane_hint(lane)
	var hint_w := UI_FONT.get_string_size(hint, HORIZONTAL_ALIGNMENT_LEFT, -1, 23).x
	text_at(hint, Vector2(681 - hint_w, y + 34), 23, accent)
	# Floor treatment emphasizes the threat zone and the protected side of the actual gate.
	for x in range(34, 686, 54):
		var w := minf(54, 686 - x)
		draw_texture_rect(FLOOR, Rect2(x, corridor.position.y, w, corridor.size.y), false, Color("65737b"))
	draw_rect(Rect2(34, corridor.position.y, GATE_X - 34, corridor.size.y), Color(0.21, 0.105, 0.08, 0.33))
	draw_rect(Rect2(GATE_X, corridor.position.y, 686 - GATE_X, corridor.size.y), Color(0.05, 0.34, 0.29, 0.56))
	draw_rect(Rect2(34, y + 47, 652, 5), Color("596972"))
	draw_rect(Rect2(34, y + 159, 652, 5), Color("596972"))
	# Compact directional marks and endpoint, no extra UI panels obscuring actors.
	for x in [135, 326, 540]:
		var p := Vector2(x, y + 147)
		draw_line(p, p + Vector2(20, 0), Color("b4c8c9"), 2, true)
		draw_line(p + Vector2(20, 0), p + Vector2(12, -5), Color("b4c8c9"), 2, true)
		draw_line(p + Vector2(20, 0), p + Vector2(12, 5), Color("b4c8c9"), 2, true)
	draw_rect(Rect2(EXIT_X - 5, y + 52, 37, 107), Color("254c45"))
	draw_line(Vector2(EXIT_X - 5, y + 53), Vector2(EXIT_X - 5, y + 158), SAFE, 3)
	# Crowd is drawn behind humans, with different silhouettes and ground rings.
	for z in zombies:
		if int(z["lane"]) != lane:
			continue
		var x := float(z["x"])
		if gates[lane] and x >= GATE_X - 27.0:
			# Cosmetic staggering at a closed gate keeps the stopped crowd visible.
			x -= float(int(z["id"]) % 6) * 6.0
		var p := Vector2(x, y + 83 + int(z["track"]) * 18)
		draw_actor(p, 39, 1, int(z["id"]), BAD, state == "RUNNING" and elapsed >= LANE_DELAYS[lane] and float(z["x"]) < GATE_X - 10)
	for s in survivors:
		if int(s["lane"]) != lane or s["status"] == "EVACUATED":
			continue
		var p := Vector2(float(s["x"]), y + 88 + int(s["track"]) * 24)
		draw_actor(p, 45, 0, int(s["id"]), SAFE, state == "RUNNING" and elapsed >= LANE_DELAYS[lane] and (not gates[lane] or s["x"] < GATE_X - 10 or s["x"] >= GATE_X))
	draw_gate(lane)
	var n := lane_evacuated(lane)
	for i in range(PER_LANE):
		var p := Vector2(520 + i * 22, y + 184)
		draw_circle(p, 8, SAFE if i < n else Color("41535c"))
		if i < n:
			draw_line(p + Vector2(-3, 0), p + Vector2(0, 3), BG, 2)
			draw_line(p + Vector2(0, 3), p + Vector2(5, -3), BG, 2)
	text_at("좀비 →", Vector2(39, y + 192), 19, BAD)
	text_at("생존자 →", Vector2(205, y + 192), 19, SAFE)
	text_at("대피소", Vector2(450, y + 192), 19, SAFE)
	text_at("%d/%d" % [n, PER_LANE], Vector2(648, y + 192), 19, SAFE)

func draw_actor(p: Vector2, size_px: float, typ: int, id: int, color: Color, moving: bool) -> void:
	var frame := int(fmod(elapsed * 5.0 + id * 0.37, 2.0)) if moving else 0
	draw_circle(p + Vector2(0, 2), 8 if typ == 0 else 6, Color(color, 0.78))
	draw_texture_rect_region(ART, Rect2(p - Vector2(size_px * 0.5, size_px * 0.83), Vector2.ONE * size_px), Rect2(Vector2(typ * 256 + frame * 128, 2 * 128), Vector2.ONE * 128))

func draw_gate(lane: int) -> void:
	var y := lane_rect(lane).position.y
	var c := lane_color(lane)
	var closed := gates[lane]
	if gate_fx[lane] > 0:
		draw_rect(Rect2(GATE_X - 21, y + 43, 42, 124), Color(c, gate_fx[lane] * 0.8))
	if closed:
		draw_texture_rect(WALL, Rect2(GATE_X - 10, y + 49, 20, 111), false, Color("a8b8bd"))
		draw_rect(Rect2(GATE_X - 11, y + 49, 22, 111), c, false, 3)
		for i in range(5):
			draw_line(Vector2(GATE_X - 8, y + 60 + i * 20), Vector2(GATE_X + 8, y + 71 + i * 20), c, 3, true)
	else:
		draw_dashed_line(Vector2(GATE_X, y + 50), Vector2(GATE_X, y + 160), c, 3, 10, true)
	for top in [y + 43, y + 153]:
		draw_rect(Rect2(GATE_X - 15, top, 30, 13), Color("60747d"))
		draw_rect(Rect2(GATE_X - 9, top + 3, 18, 7), c)

func draw_footer() -> void:
	if state == "READY":
		centered("좀비가 문을 넘으면 대피 실패!", Vector2(360, 966), 30, WARN)
		centered("문을 너무 일찍 닫았다면 다시 열 수 있어요.", Vector2(360, 1005), 23, DIM)
	elif state == "RUNNING":
		var next_hint := "문이 열려 있어야 생존자가 지나갑니다."
		var next_color := DIM
		for i in range(LANES):
			if gates[i] and lane_remaining(i) > 0:
				next_hint = NAMES[i] + " 통로: 생존자가 갇혔어요! 다시 열기"
				next_color = BAD
				break
			if not gates[i] and lane_remaining(i) == 0:
				next_hint = NAMES[i] + " 통로: 지금 문을 닫으세요!"
				next_color = SAFE
		centered(next_hint, Vector2(360, 966), 25, next_color)
		centered("격벽 또는 아래 버튼을 누르세요.", Vector2(360, 1005), 23, DIM)
		centered("남은 시간 %d초" % ceili(maxf(0.0, LIMIT - elapsed)), Vector2(360, 1210), 24, DIM)
		draw_rect(Rect2(24, 1228, 672, 8), Color("31444b"))
		draw_rect(Rect2(24, 1228, 672 * maxf(0.0, LIMIT - elapsed) / LIMIT, 8), WARN if LIMIT - elapsed < 5 else SAFE)
	else:
		if state == "WIN":
			centered("대피 성공! 18명 모두 구조", Vector2(360, 965), 35, SAFE)
			centered("격벽 3개 봉쇄 · %.1f초" % elapsed, Vector2(360, 1005), 24, DIM)
		else:
			var explanation := "제한 시간 초과"
			if breached_lane >= 0:
				explanation = NAMES[breached_lane] + " 통로: " + ("생존자 고립" if fail_reason == "TRAPPED" else "좀비 침입")
			centered("대피 실패", Vector2(360, 965), 35, BAD)
			centered(explanation, Vector2(360, 1005), 24, INK)
