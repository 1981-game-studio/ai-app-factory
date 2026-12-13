extends SceneTree

const Battle = preload("res://battle.gd")
const SaveService = preload("res://save_service.gd")
const Balance = preload("res://balance.gd")
const Progression = preload("res://progression.gd")
const Equipment = preload("res://equipment.gd")
const Defense = preload("res://defense.gd")
const Arena = preload("res://arena.gd")
const Illustrated = preload("res://illustrated_art.gd")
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
	defense_checks()
	skill_checks()
	art_checks()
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

func defense_checks() -> void:
	var d = Defense.new()
	check(d.config_valid, "armor catalog valid")
	check(not d.equip("cardboard", 1) and d.equip("cardboard", 2), "armor unlock")
	check(d.max_health(1) > 100 and d.defense_points(1) > 10, "armor stats")
	var basic = Defense.new()
	var raw: float = basic.receive(100.0, true, false, 1, 5)
	check(basic.request_guard(true), "manual guard armed")
	var guarded: float = basic.receive(100.0, true, true, 1, 5)
	check(guarded < raw * 0.4 and basic.last_guard == "MANUAL" and not basic.request_guard(true), "manual guard and cooldown")
	basic.tick(6.0)
	check(basic.receive(100.0, true, true, 1, 5) < raw and basic.last_guard == "AUTO", "auto guard")
	var b = Battle.new()
	b.stage = 30
	b.spawn()
	var full: float = b.max_hp()
	b.strike(full * 0.41)
	check(b.phase == 2 and b.mini_count == 2 and b.hp < full, "phase two summon")
	var gold_before: int = b.gold
	var xp_before: int = b.growth.total_xp
	b.strike(full)
	b.strike(full)
	check(b.mini_count == 0 and b.gold == gold_before and b.growth.total_xp == xp_before, "minions no extra reward")
	b.strike(full * 0.31)
	check(b.phase == 3 and b.hp < full * 0.3, "phase three no refill")
	b.strike(full)
	check(b.completed and b.warning == 0.0, "phase boss death")
	var skip = Battle.new()
	skip.stage = 30
	skip.spawn()
	skip.strike(skip.max_hp() * 0.8)
	check(skip.phase == 3 and skip.mini_count == 0, "burst skips phase two")
	var farm = Battle.new()
	farm.stage = 5
	farm.spawn()
	farm.receive_enemy(1e8)
	check(farm.farming and farm.encounter_stage() == 4 and farm.player_hp > 0, "defeat safe farm")
	check(farm.retry_boss() and farm.is_boss(), "retry resets encounter")
	check(farm.set_repeat(3) and not farm.is_boss(), "repeat cleared stage")
	for i in range(4):
		farm.strike(1e9)
	check(farm.stage == 5 and farm.encounter_stage() == 3, "repeat preserves progression")
	farm.auto_skill = true
	farm.auto_retry = true
	check(farm.equip_armor("cardboard"), "armor selected")
	var restored = Battle.new()
	restored.restore(farm.snapshot())
	check(restored.repeat_stage == 3 and restored.auto_skill and restored.auto_retry and restored.defense.armor_id == "cardboard", "farm and armor settings saved")
	var invalid: Dictionary = farm.snapshot()
	invalid["repeat_stage"] = 5
	check(not SaveService.valid_state(invalid), "invalid repeat rejected")

func skill_checks() -> void:
	var b = Battle.new()
	check(b.skills.config_valid and b.skills.definitions.size() == 4, "skill catalog")
	check(not b.skill(1) and not b.skill(-1) and not b.skill(4), "locked and invalid slots rejected")
	check(b.skill(0) and not b.skill(0), "independent delivery cooldown")
	b.growth.restore_total(100000)
	b.stage = 30
	b.spawn()
	var initial: float = b.hp
	check(b.skill(1) and b.hp < initial and b.cooldown > 0, "dragon independent cooldown")
	check(b.skill(2) and not b.skill(2), "combo cooldown")
	check(b.skill(3) and not b.skill(3), "kick cooldown")
	b.skills.automatic[2] = false
	var restored = Battle.new()
	restored.restore(b.snapshot())
	check(not restored.skills.automatic[2], "per-slot auto flag persisted")
	var invalid: Dictionary = b.snapshot()
	invalid["skill_auto"] = [true, false]
	check(not SaveService.valid_state(invalid), "invalid auto array rejected")
	var auto = Battle.new()
	auto.auto_skill = true
	auto.skills.automatic[0] = false
	auto.tick(0.25)
	check(auto.skill_id == 0, "auto respects slot toggle")
	auto.skills.automatic[0] = true
	auto.tick(0.25)
	check(auto.skill_id == 1, "auto fires enabled slot")
	var multi = Battle.new()
	multi.growth.restore_total(100000)
	multi.power = 60
	check(multi.skill(2) and multi.total_kills == 1, "combo does not spill to new enemy")
	var area = Battle.new()
	area.growth.restore_total(100000)
	area.stage = 30
	area.spawn()
	area.strike(area.max_hp() * 0.41)
	var mini_full: float = area.mini_hp
	check(area.skill(3) and area.mini_count == 2 and area.mini_hp < mini_full and area.mini_second_hp == area.mini_hp, "area damage preserved for both surviving minions")
	area.strike(area.mini_hp)
	check(area.mini_count == 1 and area.mini_hp < mini_full, "second minion retains damage")
	area.power = 60
	var previous: float = area.hp
	check(area.skill(1) and area.hp < previous and area.mini_count == 0, "area hits existing minis and boss")
	check(area.gold == 0, "area minions do not reward")
	var weapon = Battle.new()
	check(is_equal_approx(weapon.attack_interval(), 0.65) and is_equal_approx(weapon.basic_damage(), 4.0), "idol profile")
	weapon.equipment.award_clear(1)
	weapon.equipment.equip(2)
	check(is_equal_approx(weapon.attack_interval(), 1.15) and is_equal_approx(weapon.basic_damage(), 11.6), "greatsword profile")

func art_checks() -> void:
	illustration_checks()
	var heroes: SpriteFrames = Arena.build_hero_frames()
	var enemies: SpriteFrames = Arena.build_enemy_frames()
	for form in Arena.FORMS:
		check(heroes.get_frame_count(form + "_idle") == 6, "hero idle clip")
		check(heroes.get_frame_count(form + "_attack") == 8, "hero attack clip")
		check(heroes.get_frame_count(form + "_hit") == 4, "hero hit clip")
	for enemy in Arena.ENEMIES:
		check(enemies.get_frame_count(enemy) == 6, "enemy idle clip")
	check_atlas(Arena.HERO, 54, 1536, 2304)
	check_atlas(Arena.ENEMY, 36, 1536, 1536)
	check(Arena.WEAPONS.get_width() == 640 and Arena.WEAPONS.get_height() == 256 and Arena.WEAPON_IDS.size() == 10, "weapon atlas dimensions")
	var weapon_image: Image = Arena.WEAPONS.get_image()
	for i in range(10):
		var cell: Image = weapon_image.get_region(Rect2i((i % 5) * 128, floori(float(i) / 5.0) * 128, 128, 128))
		check(cell.get_used_rect().size.x > 10 and cell.get_used_rect().size.y > 10, "weapon image present")
	check(Arena.FOREST.get_width() == 1440 and Arena.FOREST.get_height() == 720, "forest image size")

func illustration_checks() -> void:
	var blank := Image.create_empty(1536, 768, false, Image.FORMAT_RGBA8)
	check(not Illustrated.validate_atlas(blank), "blank illustration rejected")
	for i in range(18):
		blank.fill_rect(Rect2i((i % 6) * 256 + 70, floori(float(i) / 6.0) * 256 + 45, 116, 175), Color.WHITE)
	check(Illustrated.validate_atlas(blank), "valid illustration geometry")
	var anchors: Array = []
	for i in range(18):
		anchors.append({"x":185,"y":147,"angle":0})
	check(Illustrated.validate_anchors({"schemaVersion":1,"frames":anchors}), "valid frame anchors")
	anchors[0]["x"] = 400
	check(not Illustrated.validate_anchors({"schemaVersion":1,"frames":anchors}), "invalid anchor rejected")
	check(Illustrated.load_form("unknown").is_empty(), "unknown form rejected")
	for texture in [Arena.FOREST_FAR, Arena.FOREST_MID, Arena.FOREST_GROUND]:
		check(texture.get_width() == 1440 and texture.get_height() == 720, "background layer dimensions")

func check_atlas(texture: Texture2D, count: int, width: int, height: int) -> void:
	check(texture.get_width() == width and texture.get_height() == height, "atlas size")
	var image: Image = texture.get_image()
	check(image != null and not image.is_empty(), "atlas image readable")
	if image == null or image.is_empty():
		return
	for i in range(count):
		var cell: Image = image.get_region(Rect2i((i % 6) * 256, floori(float(i) / 6.0) * 256, 256, 256))
		var bounds: Rect2i = cell.get_used_rect()
		check(bounds.size.x > 20 and bounds.size.y > 20, "atlas frame not empty %d" % i)
		check(bounds.position.x >= 2 and bounds.position.y >= 2 and bounds.end.x <= 254 and bounds.end.y <= 254, "atlas frame clear edge %d" % i)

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

