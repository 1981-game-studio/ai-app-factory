extends SceneTree

const SaveService = preload("res://save_service.gd")
const Main = preload("res://main.tscn")
var failures: int = 0

func check(ok: bool, message: String) -> void:
	if not ok:
		failures += 1
		push_error(message)

func _initialize() -> void:
	call_deferred("run")

func settle() -> void:
	await process_frame
	await process_frame

func run() -> void:
	var game = Main.instantiate()
	var fixture: String = "user://otaku-ui-test-" + str(Time.get_ticks_usec()) + ".json"
	game.saves = SaveService.new(fixture)
	root.add_child(game)
	game.set_process(false)
	await settle()
	check(game.pages.size() == 4 and game.tab_buttons.size() == 4, "four navigation routes")
	for viewport_size in [Vector2i(720, 1280), Vector2i(720, 1600), Vector2i(720, 1100)]:
		root.size = viewport_size
		await settle()
		for index in range(4):
			game.select_tab(index)
			await settle()
			check(game.active_tab == index and game.pages[index].visible, "tab routing")
			for other in range(4):
				check(game.pages[other].visible == (other == index), "exclusive page visibility")
			var bounds: Rect2 = game.get_global_rect()
			var nav_bounds: Rect2 = game.tab_buttons[3].get_global_rect()
			check(nav_bounds.end.y <= bounds.end.y + 2.0 and nav_bounds.end.x <= bounds.end.x + 2.0, "navigation stays in viewport")
			if index == 0:
				check(game.arena.size.y >= 180.0 and game.arena.size.x > 0.0, "battle arena visible")
				check(game.power_button.get_global_rect().end.y <= game.tab_buttons[0].get_global_rect().position.y + 2.0, "battle controls above nav")
	game.battle.stage = 3
	game.battle.equipment.award_clear(1)
	game.select_tab(1)
	await settle()
	check(game.weapon_list.get_child_count() >= 3, "equipment list displays owned weapons")
	var choice = game.weapon_list.get_child(2)
	choice.pressed.emit()
	check(game.battle.equipment.attack_bonus() == 3, "equipment action connected")
	game.select_tab(2)
	check(game.skill_toggles.size() == 4, "four auto skill controls")
	game.skill_toggles[0].button_pressed = false
	check(not game.battle.skills.automatic[0], "skill toggle connected")
	game.select_tab(3)
	await settle()
	check(game.farm_list.get_child_count() >= 4, "cleared stage farm choices")
	game.farm_list.get_child(2).pressed.emit()
	check(game.battle.repeat_stage == 1, "farm selection connected")
	game.select_tab(0)
	var before: int = game.battle.total_kills
	game.battle.strike(100000.0)
	check(game.battle.total_kills == before + 1, "battle model remains connected")
	game.queue_free()
	await settle()
	for suffix in ["", ".bak", ".tmp", ".bak.tmp"]:
		if FileAccess.file_exists(fixture + suffix):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(fixture + suffix))
	print("UI smoke: ", failures, " failures")
	quit(1 if failures > 0 else 0)
