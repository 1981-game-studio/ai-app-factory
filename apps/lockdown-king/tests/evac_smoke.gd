extends SceneTree
# Run: godot --headless --path . --script res://tests/evac_smoke.gd

const LANES := 3
const TOTAL := 18
const PER_LANE := 6
const STEP := 0.05
const DURATION := 20.0
var failures := 0
var game: Node

func _initialize() -> void:
	call_deferred("run")

func check(condition: bool, message: String) -> void:
	if not condition:
		failures += 1
		printerr("Evac FAIL: " + message)

func check_counts() -> void:
	check(game.survivors.size() == TOTAL, "all 18 civilians remain represented")
	var actual_evacuated := 0
	var per_lane: Array[int] = [0, 0, 0]
	var behind_gate: Array[int] = [0, 0, 0]
	var lane_evacuated: Array[int] = [0, 0, 0]
	for survivor in game.survivors:
		var lane := int(survivor["lane"])
		if lane < 0 or lane >= LANES:
			check(false, "invalid civilian lane")
			continue
		per_lane[lane] += 1
		var x := float(survivor["x"])
		var status := str(survivor["status"])
		if x < float(game.GATE_X):
			behind_gate[lane] += 1
		if status == "EVACUATED":
			lane_evacuated[lane] += 1
			actual_evacuated += 1
			check(x >= float(game.GATE_X), "evacuated civilian must be past gate")
		else:
			check(status == "MOVING", "civilian status is MOVING or EVACUATED")
	for lane in range(LANES):
		check(per_lane[lane] == PER_LANE, "six civilians in lane %d" % lane)
		check(game.lane_remaining(lane) == behind_gate[lane], "lane %d remaining count matches civilian positions" % lane)
		check(game.lane_evacuated(lane) == lane_evacuated[lane], "lane %d evacuated count matches civilian statuses" % lane)
	check(game.evacuated == actual_evacuated, "total evacuated matches civilian statuses")

func advance(seconds: float) -> void:
	for _step in range(roundi(seconds / STEP)):
		if game.state != "RUNNING":
			break
		game.tick(STEP)
		check_counts()

func text_width(value: String, size_px: int) -> float:
	var font: Font = game.UI_FONT
	return font.get_string_size(value, HORIZONTAL_ALIGNMENT_LEFT, -1, size_px).x

func check_font_coverage() -> void:
	var font: Font = game.UI_FONT
	var source := FileAccess.get_file_as_string("res://scripts/evac.gd")
	var supported := font.get_supported_chars()
	var checked: Dictionary = {}
	for index in range(source.length()):
		var codepoint := source.unicode_at(index)
		if codepoint >= 128 and not checked.has(codepoint):
			checked[codepoint] = true
			check(font.has_char(codepoint) and supported.contains(String.chr(codepoint)), "bundled font missing glyph U+%04X" % codepoint)
	for value in "0123456789ABC !/.:·→":
		check(font.has_char(value.unicode_at(0)), "font missing dynamic label glyph " + value)
	check(checked.size() > 50, "Korean UI coverage actually scanned source")
	print("Evac bundled font: %d unique non-ASCII source glyphs verified" % checked.size())

func check_layout() -> void:
	var live: bool = game.state == "RUNNING"
	var buttons: Array[Button] = [game.start_button, game.arcade_button, game.classic_button]
	check(game.start_button.visible == not live and game.arcade_button.visible == not live and game.classic_button.visible == not live, "entry controls visible only outside mission")
	for gate_button in game.gate_buttons:
		buttons.append(gate_button)
		check(gate_button.visible == live, "gate controls only visible in mission")
	var canvas := Rect2(0, 0, 720, 1280)
	var active_rects: Array[Rect2] = []
	for button in buttons:
		if not button.visible:
			continue
		var rect := button.get_rect()
		check(canvas.encloses(rect), "button within portrait viewport: " + button.text)
		check(rect.size.x >= 77 and rect.size.y >= 77, "at least 48px touch target at 450px preview width: " + button.text)
		for other in active_rects:
			check(not rect.intersects(other), "visible button hitboxes cannot overlap")
		active_rects.append(rect)
		var font_size := button.get_theme_font_size("font_size")
		var font: Font = button.get_theme_font("font")
		var stylebox := button.get_theme_stylebox("normal")
		var lines := button.text.split("\n")
		var available := rect.size - stylebox.get_minimum_size()
		for line in lines:
			check(font.get_string_size(line, HORIZONTAL_ALIGNMENT_LEFT, -1, font_size).x <= available.x, "no clipped button text: " + line)
		check(font.get_height(font_size) * lines.size() <= available.y, "button text height fits: " + button.text)
	# Labels drawn directly on the canvas have no Control clipping protection.
	# Validate the widest static/dynamic texts against their allotted widths.
	check(text_width("봉쇄왕", 34) <= 438 and text_width("긴급 대피", 29) <= 214, "header labels stay separated")
	check(text_width("생존자가 모두 지나가면 문을 닫으세요.", 27) <= 668, "header instruction fits")
	check(text_width("18 / 18명", 37) <= 292 and text_width("3 / 3 통로", 37) <= 292, "header counts fit panels")
	for lane in range(LANES):
		var title: String = ["A", "B", "C"][lane] + " 통로"
		check(text_width(title, 25) + text_width(game.lane_hint(lane), 23) + 12 <= 643, "lane header and status remain separated")
	for entry in [["좀비가 문을 넘으면 대피 실패!", 30], ["문을 너무 일찍 닫았다면 다시 열 수 있어요.", 23], ["C 통로: 생존자가 갇혔어요! 다시 열기", 25], ["문이 열려 있어야 생존자가 지나갑니다.", 25], ["격벽 또는 아래 버튼을 누르세요.", 23], ["대피 성공! 18명 모두 구조", 35], ["격벽 3개 봉쇄 · 20.0초", 24]]:
		check(text_width(entry[0], entry[1]) <= 672, "footer label fits: " + entry[0])

func start_and_check() -> void:
	check(game.start_button.visible, "start/retry button is visible")
	game.start_button.pressed.emit()
	check(game.state == "RUNNING", "start/retry signal begins a mission")
	check(is_zero_approx(float(game.elapsed)), "restart resets elapsed")
	check(game.evacuated == 0, "restart resets evacuated")
	check(game.breached_lane == -1, "restart resets failure lane")
	check(game.gates == [false, false, false], "three gates start open")
	check_counts()
	check_layout()

func run_until_terminal(max_seconds: float) -> void:
	for _step in range(ceili(max_seconds / STEP)):
		if game.state != "RUNNING":
			break
		game.tick(STEP)
		check_counts()

func assert_terminal_frozen() -> void:
	var saved_state := str(game.state)
	var saved_elapsed := float(game.elapsed)
	var saved_evacuated := int(game.evacuated)
	var saved_gates: Array = game.gates.duplicate()
	var saved_survivors: Array = game.survivors.duplicate(true)
	var saved_zombies: Array = game.zombies.duplicate(true)
	check(not game.toggle_gate(0), "terminal state rejects gate toggle")
	game.tick(1.0)
	check(game.state == saved_state and is_equal_approx(float(game.elapsed), saved_elapsed), "terminal state freezes timer and state")
	check(game.evacuated == saved_evacuated and game.gates == saved_gates, "terminal state freezes counts and gates")
	check(game.survivors == saved_survivors and game.zombies == saved_zombies, "terminal state freezes agents")

func front_civilian(lane: int) -> float:
	var front := -INF
	for survivor in game.survivors:
		if int(survivor["lane"]) == lane:
			front = maxf(front, float(survivor["x"]))
	return front

func run() -> void:
	var scene: PackedScene = load("res://scenes/evac.tscn")
	if scene == null:
		printerr("Evac FAIL: cannot load scene")
		quit(1)
		return
	game = scene.instantiate()
	root.add_child(game)
	game.set_process(false)
	await process_frame
	check_font_coverage()
	check_layout()
	check(game.state == "READY", "launch opens ready state")
	check(not game.toggle_gate(0), "ready state rejects gate toggle")

	# No input must lead to a real breach at the first vulnerable gate.
	start_and_check()
	check(not game.toggle_gate(-1) and not game.toggle_gate(3), "invalid lane numbers rejected")
	advance(0.5)
	var running_elapsed := float(game.elapsed)
	game.start_mission()
	check(is_equal_approx(float(game.elapsed), running_elapsed), "start while running must not reset time")
	run_until_terminal(DURATION + 0.5)
	check(game.state == "LOSE" and game.fail_reason == "BREACH", "leaving all gates open causes breach")
	check(game.breached_lane == 0 and game.elapsed < DURATION, "first lane breached before timeout")
	assert_terminal_frozen()
	check_layout()
	print("Evac open-gate loss: %.2fs / lane %d" % [game.elapsed, game.breached_lane])

	# Closing every gate immediately is not a winning strategy: civilians get trapped.
	start_and_check()
	for lane in range(LANES):
		check(game.toggle_gate(lane), "early closure of lane %d is permitted" % lane)
	run_until_terminal(DURATION + 0.5)
	check(game.state == "LOSE" and game.fail_reason == "TRAPPED", "premature sealed gates cause trapped loss")
	check(game.breached_lane == 0 and game.lane_remaining(0) > 0, "trapped lane still has civilians behind gate")
	for survivor in game.survivors:
		check(float(survivor["x"]) < float(game.GATE_X), "closed gates never allow civilian through")
	assert_terminal_frozen()
	check_layout()
	print("Evac early-closure loss: %.2fs / lane %d" % [game.elapsed, game.breached_lane])

	# A mistaken early closure can be repaired before zombies arrive.
	start_and_check()
	check(not game.gate_buttons[0].disabled, "first gate button enabled")
	check(game.gate_buttons[0].text.contains("문 닫기"), "open gate has close label")
	game.gate_buttons[0].pressed.emit()
	check(game.gates[0], "gate button closes first gate early")
	check(game.gate_buttons[0].text.contains("다시 열기"), "early closure has reopen label")
	check_layout()
	advance(3.2)
	check(game.state == "RUNNING", "safe reopening window exists")
	var blocked_x := front_civilian(0)
	check(blocked_x >= float(game.GATE_X) - 40.0 and blocked_x < float(game.GATE_X), "leading civilian stops immediately before the gate")
	advance(0.3)
	check(is_equal_approx(front_civilian(0), blocked_x), "early-closed gate actually stops movement")
	check(game.lane_remaining(0) == PER_LANE and game.lane_evacuated(0) == 0, "no one crossed early-closed gate")
	game.gate_buttons[0].pressed.emit()
	check(not game.gates[0], "early closure may be reopened using button")
	advance(0.5)
	check(front_civilian(0) > blocked_x and game.lane_remaining(0) < PER_LANE, "reopening allows civilians to cross")

	# Close each lane exactly once the last survivor passes the gate.
	# This also covers overlapping evacuation windows in lanes two and three.
	var close_time: Array[float] = [-1.0, -1.0, -1.0]
	for _step in range(ceili(DURATION / STEP)):
		if game.state != "RUNNING":
			break
		for lane in range(LANES):
			if not game.gates[lane] and game.lane_remaining(lane) == 0:
				check(game.gate_buttons[lane].text.contains("지금 봉쇄"), "timely safe closure is explained on button")
				check_layout()
				check(game.toggle_gate(lane), "safe closure succeeds for lane %d" % lane)
				check(game.gate_buttons[lane].disabled and game.gate_buttons[lane].text.contains("봉쇄 완료"), "safely sealed button is disabled and labeled")
				check_layout()
				check(game.gates[lane], "safe gate remains closed")
				check(not game.toggle_gate(lane) and game.gates[lane], "correctly sealed gate cannot reopen")
				close_time[lane] = float(game.elapsed)
		game.tick(STEP)
		check_counts()
		if game.state == "WIN":
			check(game.gates == [true, true, true] and game.evacuated == TOTAL, "win requires all gates sealed and all civilians evacuated")
	check(game.state == "WIN", "correct gate timing wins mission")
	check(game.evacuated == TOTAL and game.gates == [true, true, true], "win final counts and gates")
	check(game.elapsed < DURATION, "mission is winnable before deadline")
	for lane in range(LANES):
		check(close_time[lane] >= 0.0 and game.lane_evacuated(lane) == PER_LANE, "lane %d sealed and fully evacuated" % lane)
	assert_terminal_frozen()
	check_layout()
	print("Evac optimal rescue: %d/%d in %.2fs / closures %s" % [game.evacuated, TOTAL, game.elapsed, str(close_time)])

	# Timeout is a defensive fallback and not naturally reachable when a breach
	# happens sooner. Move only the clock to its boundary to exercise that branch.
	start_and_check()
	game.elapsed = DURATION - 0.025
	game.tick(STEP)
	check(game.state == "LOSE" and game.fail_reason == "TIMEOUT", "countdown expiry triggers timeout loss")
	assert_terminal_frozen()
	start_and_check()

	game.audio_player.stop()
	await create_timer(0.5).timeout
	game.free()
	if failures == 0:
		print("Evac smoke PASS: breach, trapped, reversible early closure, timed full rescue, timeout, restart and frozen results, UI signals, button bounds and Korean font coverage")
	else:
		printerr("Evac smoke failures: %d" % failures)
	quit(0 if failures == 0 else 1)
