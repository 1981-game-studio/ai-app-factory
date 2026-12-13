extends SceneTree

const Battle = preload("res://battle.gd")
const SaveService = preload("res://save_service.gd")
const Balance = preload("res://balance.gd")
const Progression = preload("res://progression.gd")
const Equipment = preload("res://equipment.gd")
var failures: int = 0
func check(condition: bool, message: String) -> void:
	if not condition:
		failures += 1
		push_error(message)

func _initialize() -> void:
	var b = Battle.new()
	check(not b.upgrade("power"), "cannot spend absent gold")
	b.strike(1000)
	check(b.gold == 3 and b.total_kills == 1, "kill reward")
	b.strike(1000)
	b.strike(1000)
	check(b.stage == 2 and b.kills == 0, "stage progression")
	b.gold = 100
	check(b.upgrade("power") and b.power == 2 and b.gold == 88, "upgrade cost")
	b.gauge = 100
	check(b.awaken() and b.damage() == 32.0, "awakening multiplier")
	check(not b.awaken(), "duplicate awakening")
	check(b.skill() and not b.skill(), "skill cooldown")
	b.stage = 5
	b.spawn()
	b.boss_time = 0.01
	b.tick(0.02)
	check(b.farming and b.retry_boss() and b.is_boss(), "boss timeout and retry")
	b.stage = 30
	b.spawn()
	b.strike(1e9)
	check(b.completed, "final stage clear")
	var restored = Battle.new()
	restored.restore(b.snapshot())
	check(restored.completed and restored.gold == b.gold and restored.hp == 0, "save roundtrip")
	check(Balance.enemy_hp(1, false) == 20.0 and Balance.gold_reward(5, true) == 80, "golden balance")
	var safe = Battle.new()
	safe.strike(-100.0)
	safe.tick(-1.0)
	check(safe.hp == 20.0 and safe.hit_id == 0, "invalid time and damage ignored")
	progression_checks()
	equipment_checks()
	save_checks()
	print("Battle and save foundation tests: ", failures, " failures")
	quit(1 if failures > 0 else 0)

func progression_checks() -> void:
	var p = Progression.new()
	check(p.config_valid and p.required_xp(1) == 10, "progression config valid")
	check(p.kill_reward(1, false) == 4 and p.kill_reward(1, true) == 20, "XP reward")
	p.gain(12)
	check(p.level == 2 and p.xp == 2 and p.total_xp == 12, "XP rollover")
	p.gain(-5)
	check(p.total_xp == 12, "negative XP ignored")
	var threshold: int = 0
	for lv in range(1, 30):
		threshold += p.required_xp(lv)
	p.restore_total(threshold)
	check(p.level == 30 and p.evolution_label() == "Cosplay Hero", "level 30 evolution")
	p.restore_total(Progression.MAX_TOTAL_XP)
	check(p.level == p.max_level(), "prototype cap")
	check(not Progression.validate_config({}), "invalid data rejected")
	var b = Battle.new()
	b.strike(1000)
	b.strike(1000)
	b.strike(1000)
	check(b.growth.level == 2 and b.growth.total_xp == 12, "battle awards XP once")
	var restored = Battle.new()
	restored.restore(b.snapshot())
	check(restored.growth.total_xp == b.growth.total_xp, "XP saved")
	var legacy: Dictionary = b.snapshot()
	legacy.erase("xp_total")
	legacy.erase("equipment")
	restored.restore(legacy)
	check(restored.growth.total_xp == 12, "legacy XP estimate")

func equipment_checks() -> void:
	var eq = Equipment.new()
	check(eq.config_valid and eq.catalog["weapons"].size() == 10, "ten valid weapons")
	check(eq.items.size() == 1 and eq.attack_bonus() == 0, "starter weapon")
	check(not eq.equip(99999) and eq.grant("missing") == 0, "invalid weapon rejected")
	eq.award_clear(1)
	eq.award_clear(1)
	check(eq.items.size() == 2 and eq.owns("toy_wood_sword"), "first clear reward once")
	check(eq.equip(2) and eq.attack_bonus() == 3, "equip acquired weapon")
	var duplicate: Dictionary = eq.snapshot()
	duplicate["items"].append(duplicate["items"][0].duplicate(true))
	check(not Equipment.valid_snapshot(duplicate), "duplicate instance rejected")
	var b = Battle.new()
	b.strike(1000)
	b.strike(1000)
	b.strike(1000)
	check(b.equipment.owns("toy_wood_sword"), "battle awards first clear weapon")
	check(b.equipment.equip(2) and b.damage() == 8.0, "equipped attack applies")
	var restored = Battle.new()
	restored.restore(b.snapshot())
	check(restored.equipment.attack_bonus() == 3, "equipped weapon restored")
	var legacy: Dictionary = b.snapshot()
	legacy.erase("equipment")
	restored.restore(legacy)
	check(restored.equipment.owns("toy_wood_sword"), "legacy cleared stage reward migrated")
	var final_boss = Battle.new()
	final_boss.stage = 30
	final_boss.spawn()
	final_boss.strike(1e9)
	check(final_boss.completed and final_boss.equipment.owns("slime_king_scepter"), "final boss weapon")

func write_fixture(path: String, content: String) -> void:
	var f := FileAccess.open(path, FileAccess.WRITE)
	check(f != null, "fixture writable")
	if f != null:
		f.store_string(content)
		f.close()

func save_checks() -> void:
	var path: String = "user://otaku-test-" + str(Time.get_ticks_usec()) + ".json"
	var first = Battle.new()
	first.gold = 42
	var legacy: Dictionary = first.snapshot()
	legacy.erase("xp_total")
	write_fixture(path, JSON.stringify(legacy))
	var service = SaveService.new(path)
	check(service.load_state() == legacy and service.status == "migrated", "v1 migration")
	check(service.save_state(legacy), "v2 commit")
	first.gold = 57
	first.equipment.award_clear(1)
	first.equipment.equip(2)
	check(service.save_state(first.snapshot()), "second commit and backup")
	var fresh = SaveService.new(path)
	var persisted: Dictionary = fresh.load_state()
	check(persisted.get("gold") == 57 and fresh.revision == 2, "v2 persisted revision")
	check(persisted.get("equipment", {}).get("equipped_id") == 2, "inventory persisted")
	write_fixture(path, "{broken")
	var recover = SaveService.new(path)
	check(recover.load_state().get("gold") == 42 and recover.status == "recovered", "corrupt primary recovery")
	check(recover.save_state(first.snapshot()), "recovered state can be saved")
	var invalid: Dictionary = first.snapshot()
	invalid["gold"] = -1
	check(not recover.save_state(invalid), "negative state rejected")
	invalid["gold"] = 1e30
	check(not recover.save_state(invalid), "oversized state rejected")
	write_fixture(path, '{"version":99}')
	var future = SaveService.new(path)
	check(future.load_state().is_empty() and future.blocked and not future.save_state(legacy), "future version protected")
	check(FileAccess.get_file_as_string(path) == '{"version":99}', "future file unchanged")
	write_fixture(path, "broken")
	write_fixture(path + ".bak", "broken")
	var corrupt = SaveService.new(path)
	check(corrupt.load_state().is_empty() and corrupt.blocked and not corrupt.save_state(legacy), "both corrupt protected")
	var missing = SaveService.new(path + "/unwritable.json")
	missing.load_state()
	check(not missing.save_state(legacy), "unwritable path rejected")
	for suffix in ["", ".bak", ".tmp", ".bak.tmp"]:
		var full: String = path + suffix
		if FileAccess.file_exists(full):
			DirAccess.remove_absolute(ProjectSettings.globalize_path(full))

