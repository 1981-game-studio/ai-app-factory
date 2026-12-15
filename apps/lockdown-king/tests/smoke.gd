extends SceneTree
# Run: godot --headless --path . --script res://tests/smoke.gd
func _initialize() -> void:
	call_deferred("run")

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
