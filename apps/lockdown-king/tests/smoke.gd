extends SceneTree
# Run: godot --headless --path . --script res://tests/smoke.gd
func _initialize() -> void:
	call_deferred("run")

func check_devices(game) -> bool:
	var button := Vector2(400, 43)
	var expected := [0, 0, 1, 0, 2, 1, 2, 1, 2, 2]
	for n in range(1, 11):
		game.load_stage(n)
		game.handle_press(button)
		if game.device_used or game.device_ticks != 0 or game.sector_device() != expected[n-1]:
			return false
		game.handle_press(Vector2(245, 1065))
		var before: float = game.lure_left
		game.handle_press(button)
		game.handle_press(button)
		if not game.device_used:
			return false
		if expected[n-1] == 0:
			if game.lure_left != before + 4.0:
				return false
			continue
		game.handle_press(Vector2(644, 60))
		game.tick(0.05)
		if game.state != "PAUSED" or game.device_ticks != 80:
			return false
		game.handle_press(Vector2(360, 710))
		if expected[n-1] == 1:
			var survivor = game.agents[0]
			survivor.next_cell = survivor.cell + Vector2i.RIGHT
			game.tick(0.05)
			if not is_equal_approx(survivor.progress, survivor.speed * 0.075):
				return false
		else:
			var zombie = game.agents.back()
			zombie.zombie_type = 2
			zombie.cell = game.cell_of(game.traps[0]["center"])
			zombie.next_cell = zombie.cell
			game.door_state[int(game.traps[0]["door"])] = 0
			var hp: float = game.gate_hp[0]
			game.device_ticks = 1
			game.tick(0.05)
			if game.gate_hp[0] != hp or game.device_ticks != 0:
				return false
			game.update_events(0.05)
			if game.gate_hp[0] >= hp:
				return false
	game.load_stage(1)
	game.state = "RUNNING"
	game.handle_press(button)
	return not game.device_used

func run() -> void:
	var game = load("res://scripts/main.gd").new()
	root.add_child(game)
	game.set_process(false)
	game.save_path = "user://campaign_smoke_v07.cfg"
	game.scores.clear()
	game.coins = 0
	game.gate_level = 0
	game.lure_level = 0
	var failures: int = 0
	if not check_devices(game):
		printerr("Sector equipment failed in stage ", game.stage)
		failures += 1
	else:
		print("PASS sector equipment")
	for stage in range(1, 6):
		game.load_stage(stage)
		game.state = "RUNNING"
		game.use_lure()
		for i in range(270 if stage >= 4 else 240):
			game.tick(0.05)
			if stage >= 4 and game.power_left > 0.0:
				var before: Array = game.door_state.duplicate()
				game.toggle_door(0)
				if game.door_state != before:
					failures += 1
				game.support()
		var trap_index: int = 0 if stage == 2 else 1
		var human_index: int = 1 if stage == 2 else 0
		if game.count_isolated() != int(game.config["zombie_count"]):
			printerr("Stage %d: incomplete lure" % stage)
			failures += 1
		game.toggle_door(trap_index)
		game.tick(0.05)
		if game.passable(game.doors[trap_index]):
			printerr("Stage %d: gate did not close" % stage)
			failures += 1
		game.toggle_door(human_index)
		if stage <= 3:
			game.toggle_door(2)
		if stage >= 3:
			game.toggle_door(4)
		for i in range(800):
			if game.state != "RUNNING":
				break
			if stage == 5 and game.door_hp < 40.0:
				game.support()
			game.tick(0.05)
		if game.state != "WON" or game.rescued != game.human_total:
			printerr("Stage %d: expected perfect rescue, got %s %d" % [stage, game.state, game.rescued])
			failures += 1
		else:
			print("Stage %d: PASS" % stage)
	for n in [6, 7, 8, 9, 10]:
		game.load_stage(n)
		game.state = "RUNNING"
		game.use_lure()
		for i in range(260):
			game.tick(0.05)
			if game.power_left > 0.0:
				game.support()
		if n == 10 and (game.peak_waiting <= 0 or game.waiting != 0):
			printerr("Expected congestion and clearance")
			failures += 1
		if game.count_isolated() != int(game.config["zombie_count"]) or game.trap_count(game.traps[0]) == 0 or game.trap_count(game.traps[1]) == 0:
			failures += 1
		for gate in ([1, 4, 0, 2, 3] if n in [6, 8] else [0, 1, 2, 3]):
			game.toggle_door(gate)
		for i in range(900):
			if game.state != "RUNNING":
				break
			if game.door_hp < 40.0:
				game.support()
			game.tick(0.05)
		if game.state != "WON" or game.rescued != game.human_total:
			printerr("Stage %d: failed" % n)
			failures += 1
		else:
			print("Stage %d: PASS" % n)
	game.load_stage(5)
	game.state = "RUNNING"
	game.use_lure()
	for i in range(270):
		game.tick(0.05)
	game.toggle_door(1)
	for i in range(120):
		game.tick(0.05)
	if game.state != "LOST" or not game.broken or game.door_hp != 0.0:
		printerr("Expected irreversible breach")
		failures += 1
	if game.scores.size() != 10:
		printerr("Campaign progress incomplete")
		failures += 1
	game.scores.clear()
	game.read_progress()
	if game.scores.size() != 10:
		printerr("Campaign save reload failed")
		failures += 1
	if game.coins != 1900:
		printerr("Expected total first clear rewards: 1900")
		failures += 1
	game.state = "SHOP"
	if not game.buy_upgrade("gate") or not game.buy_upgrade("lure"):
		failures += 1
	game.load_stage(1)
	game.state = "RUNNING"
	game.use_lure()
	if game.door_hp != 125.0 or game.lure_left != 16.0:
		failures += 1
	game.read_progress()
	if game.coins != 1700 or game.gate_level != 1 or game.lure_level != 1:
		failures += 1
	DirAccess.remove_absolute(ProjectSettings.globalize_path(game.save_path))
	game.music_player.stop()
	game.player.stop()
	# Allow the audio mixer to release active WAV playback before shutdown.
	await create_timer(0.15).timeout
	game.free()
	quit(0 if failures == 0 else 1)
