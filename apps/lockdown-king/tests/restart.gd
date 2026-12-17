extends SceneTree
# Run only via tools/verify_godot.sh with a disposable profile.

func _initialize() -> void:
	call_deferred("run")

func play_first(game) -> void:
	game.load_stage(1)
	game.state = "RUNNING"
	game.use_lure()
	for i in range(240):
		game.tick(0.05)
	game.toggle_door(1)
	game.tick(0.05)
	game.toggle_door(0)
	game.toggle_door(2)
	for i in range(800):
		if game.state != "RUNNING":
			break
		game.tick(0.05)

func run() -> void:
	var profile := OS.get_environment("LK_TEST_PROFILE")
	var args := OS.get_cmdline_user_args()
	if not profile.get_file().begins_with("lk-restart.") or not OS.get_user_data_dir().begins_with(profile + "/") or args.size() != 1:
		quit(2)
		return
	var game = load("res://scripts/main.gd").new()
	root.add_child(game)
	game.set_process(false)
	var ok := true
	match args[0]:
		"write":
			ok = game.scores.is_empty() and game.coins == 0
			play_first(game)
			ok = ok and game.state == "WON" and game.claim_mission()
			game.state = "SHOP"
			ok = ok and game.buy_upgrade("gate") and game.save_ok
			game.music_enabled = false
			game.master_volume = 30
			game.save_settings()
			ok = ok and game.settings_ok and game.coins == 50
		"read":
			ok = game.state == "HOME" and game.unlocked_stage() == 2
			ok = ok and game.scores.get(1, 0) > 0 and game.stars.get(1) == 3
			ok = ok and game.claimed.has(1) and game.gate_level == 1 and game.coins == 50
			ok = ok and not game.music_enabled and game.master_volume == 30
			play_first(game)
			ok = ok and game.state == "WON" and not game.claim_mission() and game.coins == 70
			var invalid := ConfigFile.new()
			invalid.set_value("audio", "music", "bad")
			invalid.set_value("audio", "volume", 101)
			ok = ok and invalid.save(game.settings_path) == OK
		"defaults":
			ok = game.music_enabled and game.master_volume == 60
			ok = ok and game.coins == 70 and game.gate_level == 1 and game.claimed.has(1)
		_:
			ok = false
	game.music_player.stop()
	game.player.stop()
	await create_timer(0.5).timeout
	game.free()
	print("PASS" if ok else "FAIL", " restart ", args[0])
	quit(0 if ok else 1)
