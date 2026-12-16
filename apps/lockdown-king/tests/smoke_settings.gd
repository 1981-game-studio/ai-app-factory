extends SceneTree

func _initialize() -> void:
	call_deferred("run")

func run() -> void:
	var game = load("res://scripts/main.gd").new()
	root.add_child(game)
	game.set_process(false)
	game.settings_path = "user://settings_smoke_v012.cfg"
	game.state = "HOME"
	game.handle_press(Vector2(590,135))
	game.handle_press(Vector2(360,940))
	game.handle_press(Vector2(560,305))
	game.handle_press(Vector2(560,450))
	game.handle_press(Vector2(560,595))
	game.handle_press(Vector2(135,790))
	var ok: bool = game.state == "SETTINGS" and not game.music_enabled and not game.sound_enabled and not game.haptic_enabled and game.master_volume == 50 and game.settings_ok
	game.master_volume = 0
	game.music_enabled = true
	game.read_settings()
	ok = ok and game.master_volume == 50 and not game.music_enabled
	game.handle_press(Vector2(360,1155))
	ok = ok and game.state == "HOME"
	game.state = "PAUSED"
	game.handle_press(Vector2(360,990))
	game.handle_press(Vector2(360,1155))
	ok = ok and game.state == "PAUSED"
	DirAccess.remove_absolute(ProjectSettings.globalize_path(game.settings_path))
	print("PASS: settings" if ok else "FAIL: settings")
	game.music_player.stop()
	game.player.stop()
	# Allow the audio mixer to release active WAV playback before shutdown.
	await create_timer(0.15).timeout
	game.free()
	quit(0 if ok else 1)
