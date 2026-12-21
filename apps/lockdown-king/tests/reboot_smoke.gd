extends SceneTree
# Run: godot --headless --path . --script res://tests/reboot_smoke.gd

var failures: int = 0
var game: Node

func _initialize() -> void:
	call_deferred("run")

func check(condition: bool, message: String) -> void:
	if not condition:
		failures += 1
		printerr("Reboot FAIL: " + message)

func check_conservation() -> void:
	check(game.zombies.size() + game.processed == 150, "processed + remaining zombies must equal 150")
	var in_rooms: Array[int] = [0, 0, 0]
	for zombie in game.zombies:
		var room := int(zombie["room"])
		if room >= 0 and room < in_rooms.size():
			in_rooms[room] += 1
		elif room != -1:
			check(false, "invalid room assignment")
	for i in range(game.chambers.size()):
		var chamber: Dictionary = game.chambers[i]
		check(int(chamber["captured"]) == in_rooms[i], "room %d capture count disagrees with agents" % i)
		check(in_rooms[i] <= int(chamber["capacity"]), "room %d exceeds capacity" % i)

func advance(seconds: float) -> void:
	for _step in range(roundi(seconds / 0.05)):
		game.tick(0.05)
		check_conservation()

func multiplier(count: int) -> int:
	if count >= 30:
		return 4
	if count >= 20:
		return 3
	if count >= 10:
		return 2
	return 1

func capture_and_process(room: int, max_seconds: float, minimum: int) -> void:
	check(game.select_chamber(room), "room %d should be available" % room)
	var elapsed := 0.0
	var capacity := int(game.chambers[room]["capacity"])
	var target_count := mini(capacity, game.zombies.size())
	while int(game.chambers[room]["captured"]) < target_count and elapsed < max_seconds - 0.001 and game.state == "RUNNING":
		game.tick(0.05)
		elapsed += 0.05
		check_conservation()
	if int(game.chambers[room]["captured"]) == capacity:
		advance(0.1) # Keep gate open at capacity: further arrivals must be refused.
	var captured := int(game.chambers[room]["captured"])
	check(not game.seal_button.disabled and game.process_button.disabled, "captured room can seal but cannot process before sealing")
	check(captured >= minimum, "room %d gathered %d zombies in %.2fs (expected at least %d)" % [room, captured, elapsed, minimum])
	check(game.seal_selected(), "seal room %d with captured zombies" % room)
	check(game.seal_button.disabled and not game.process_button.disabled, "sealed room enables processing only")
	check(bool(game.chambers[room]["sealed"]), "room %d gate is closed" % room)
	check(not game.seal_selected(), "already sealed room rejects repeated seal")
	check(not game.select_chamber((room + 1) % 3), "must process sealed room before selecting another")
	advance(0.2)
	check(int(game.chambers[room]["captured"]) == captured, "sealed room must not admit more zombies")
	var previous_processed := int(game.processed)
	var previous_score := int(game.score)
	var previous_combo := int(game.best_combo)
	check(game.process_selected(), "process room %d" % room)
	check(game.processed == previous_processed + captured, "processing increments only captured zombie count")
	check(game.score == previous_score + captured * 10 * multiplier(captured), "correct score and combo multiplier")
	check(game.best_combo == maxi(previous_combo, captured), "best combo records largest batch")
	check(int(game.chambers[room]["captured"]) == 0, "processing empties room")
	check(not bool(game.chambers[room]["sealed"]), "processing clears gate")
	check(float(game.chambers[room]["cooldown"]) > 0.0, "processing starts cooldown")
	check(game.process_button.disabled and game.room_buttons[room].disabled, "the processed room is disabled and cannot process twice")
	check(not game.process_selected(), "cannot process same batch twice")
	check(game.processed == previous_processed + captured, "repeated process cannot change processed count")
	check(game.score == previous_score + captured * 10 * multiplier(captured), "repeated process cannot change score")
	check_conservation()
	print("Reboot room %d: %d zombies in %.2fs, score +%d" % [room, captured, elapsed, captured * 10 * multiplier(captured)])

func run() -> void:
	var scene: PackedScene = load("res://scenes/reboot.tscn")
	if scene == null:
		printerr("Reboot FAIL: cannot load scene")
		quit(1)
		return
	game = scene.instantiate()
	root.add_child(game)
	game.set_process(false)
	check(game.state == "READY", "launch opens ready screen")
	check(not game.select_chamber(0), "ready screen rejects selection")
	check(game.start_button.visible and game.campaign_button.visible and not game.seal_button.visible, "ready screen shows entry buttons only")
	game.start_button.pressed.emit()
	check(game.state == "RUNNING", "start button enters running")
	check(game.zombies.size() == 150, "initial zombie count")
	check(game.chambers.size() == 3, "three rooms")
	for i in range(3):
		check(int(game.chambers[i]["capacity"]) == [30, 40, 50][i], "room %d capacity" % i)
	check(is_equal_approx(float(game.remaining), 45.0), "initial 45-second timer")
	check(not game.select_chamber(-1), "negative index rejected")
	check(not game.select_chamber(3), "out-of-range index rejected")
	check(not game.seal_selected(), "cannot seal without selected room")
	check(not game.process_selected(), "cannot process without selection")
	check_conservation()

	# The real button signal must pick its assigned room.
	check(not game.start_button.visible and game.room_buttons[0].visible, "run hides start and shows room controls")
	game.room_buttons[0].pressed.emit()
	check(game.selected == 0, "freeze button selects its room")
	check(game.seal_button.disabled and game.process_button.disabled, "empty selected room cannot seal or process")
	# A meaningful first combo should be possible within 10 seconds of launch.
	capture_and_process(0, 9.7, 10)
	check(45.0 - float(game.remaining) <= 10.01, "first processing within 10 seconds")
	check(is_equal_approx(float(game.chambers[0]["cooldown"]), 3.0), "freeze cooldown = 3 seconds")
	check(not game.select_chamber(0), "cooldown blocks immediately reselecting freeze room")
	advance(2.9)
	check(float(game.chambers[0]["cooldown"]) > 0.0, "freeze cooldown still active before 3 seconds")
	check(not game.select_chamber(0), "freeze cannot be selected before cooldown elapses")
	advance(0.2)
	check(is_zero_approx(float(game.chambers[0]["cooldown"])), "freeze cooldown ends")
	check(game.select_chamber(0), "freeze room reusable after cooldown")

	# Room changes and larger rooms exercise the same conservation and scoring rules.
	capture_and_process(1, 8.0, 10)
	check(is_equal_approx(float(game.chambers[1]["cooldown"]), 5.0), "electric cooldown = 5 seconds")
	capture_and_process(2, 8.0, 10)
	check(is_equal_approx(float(game.chambers[2]["cooldown"]), 7.0), "compression cooldown = 7 seconds")

	var time_at_finish := float(game.remaining)
	advance(time_at_finish + 0.1)
	check(game.state == "RESULT", "45-second round ends at results")
	check(is_zero_approx(float(game.remaining)), "finished timer reaches zero")
	var score_at_finish := int(game.score)
	var processed_at_finish := int(game.processed)
	check(not game.select_chamber(0), "results reject selection")
	check(not game.seal_selected(), "results reject sealing")
	check(not game.process_selected(), "results reject processing")
	advance(1.0)
	check(game.score == score_at_finish and game.processed == processed_at_finish, "results cannot mutate score or count")
	check_conservation()

	check(game.start_button.visible and game.campaign_button.visible and not game.process_button.visible, "result screen hides gameplay controls")
	game.start_button.pressed.emit()
	check(game.state == "RUNNING", "restart button immediately enters new round")
	check(game.score == 0 and game.processed == 0 and game.best_combo == 0, "restart resets score, processed and combo")
	check(game.zombies.size() == 150 and is_equal_approx(float(game.remaining), 45.0), "restart resets count and timer")
	for chamber in game.chambers:
		check(int(chamber["captured"]) == 0 and is_zero_approx(float(chamber["cooldown"])) and not bool(chamber["sealed"]), "restart clears chamber state")
	check_conservation()

	# Clear all 150 before time runs out, including reusing a cooled room.
	capture_and_process(2, 8.0, 50)
	capture_and_process(1, 8.0, 40)
	capture_and_process(0, 8.0, 30)
	# Choose an available chamber minimizing the slowest remaining zombie's path.
	var best_room := 0
	var best_eta := INF
	for room in range(3):
		var eta := 0.0
		for zombie in game.zombies:
			var target: Vector2 = game.gate(room) + Vector2(float(int(zombie["id"]) % 5 - 2) * 12, -16)
			eta = maxf(eta, (zombie["pos"] as Vector2).distance_to(target) / float(zombie["speed"]))
		eta += float(game.chambers[room]["cooldown"])
		if eta < best_eta:
			best_eta = eta
			best_room = room
	advance(float(game.chambers[best_room]["cooldown"]) + 0.1)
	capture_and_process(best_room, float(game.remaining) - 0.5, 30)
	check(game.state == "RESULT" and game.processed == 150 and game.zombies.is_empty(), "full clear ends the round early")
	check(game.score == 6000 and game.best_combo == 50, "full clear score and largest batch")
	check_conservation()

	# Let the audio mixer release active WAV playback before shutdown.
	game.audio_player.stop()
	await create_timer(0.5).timeout
	game.free()
	if failures == 0:
		print("Reboot smoke PASS: count conservation, capacities, first capture, score, cooldown, timeout, restart, UI signals and full clear")
	else:
		printerr("Reboot smoke failures: %d" % failures)
	quit(0 if failures == 0 else 1)
