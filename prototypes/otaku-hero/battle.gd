extends RefCounted

const Balance = preload("res://balance.gd")
const MAX_STAGE = Balance.MAX_STAGE
const Progression = preload("res://progression.gd")
const Equipment = preload("res://equipment.gd")
const Defense = preload("res://defense.gd")
const SkillBook = preload("res://skill_book.gd")
var skills = SkillBook.new()
var last_skill: int = -1
var skill_id: int = 0
var defense = Defense.new()
var growth = Progression.new()
var equipment = Equipment.new()
var stage: int = 1
var gold: int = 0
var power: int = 1
var speed: int = 1
var kills: int = 0
var total_kills: int = 0
var hp: float = 20.0
var gauge: float = 0.0
var awakened: float = 0.0
var cooldown: float:
	get:
		return skills.timers[0]
var attack_clock: float = 0.0
var boss_time: float = Balance.BOSS_SECONDS
var farming: bool = false
var completed: bool = false
var last_hit: float = 0.0
var hit_id: int = 0
var hurt_id: int = 0
var player_hp: float = 100.0
var enemy_clock: float = 0.0
var special_clock: float = 6.0
var warning: float = 0.0
var phase: int = 1
var mini_count: int = 0
var mini_hp: float = 0.0
var auto_guard: bool = true
var auto_skill: bool = false
var auto_awaken: bool = false
var auto_retry: bool = false
var farm_seconds: float = 0.0
var retry_power: float = 0.0
var repeat_stage: int = 0
var failed: bool = false

func cleared_stage() -> int:
	return stage if completed else stage - 1

func encounter_stage() -> int:
	if repeat_stage > 0:
		return repeat_stage
	if farming:
		var safe: int = maxi(1, stage - 1)
		if safe % Balance.BOSS_EVERY == 0:
			safe -= 1
		return maxi(1, safe)
	return stage

func max_player_hp() -> float:
	return defense.max_health(growth.level)

func equip_armor(id: String) -> bool:
	var previous: float = max_player_hp()
	if not defense.equip(id, cleared_stage()):
		return false
	player_hp = minf(max_player_hp(), player_hp * max_player_hp() / maxf(1.0, previous))
	return true

func guard() -> bool:
	return not completed and defense.request_guard(warning > 0.0)

func set_repeat(target: int) -> bool:
	if completed or target < 0 or target > cleared_stage() or (target > 0 and target % Balance.BOSS_EVERY == 0):
		return false
	repeat_stage = target
	kills = 0
	spawn()
	return true

func power_metric() -> float:
	return (Balance.attack_damage(power, false) + equipment.attack_bonus()) * equipment.basic_multiplier() / attack_interval() + max_player_hp() * 0.2 + defense.defense_points(growth.level) * 0.2

func fail_encounter() -> void:
	farming = true
	failed = true
	repeat_stage = 0
	farm_seconds = 0.0
	retry_power = power_metric()
	kills = 0
	spawn()

func receive_enemy(raw: float, special: bool = false) -> void:
	hurt_id += 1
	player_hp = maxf(0.0, player_hp - defense.receive(raw, special, auto_guard, growth.level, encounter_stage()))
	if player_hp <= 0.0:
		fail_encounter()

func update_phase() -> void:
	if not is_boss() or stage != MAX_STAGE or hp <= 0.0:
		return
	var ratio: float = hp / max_hp()
	var next_phase: int = 3 if ratio <= 0.3 else 2 if ratio <= 0.6 else 1
	if next_phase <= phase:
		return
	phase = next_phase
	warning = 0.0
	defense.guard_reserved = false
	enemy_clock = 0.0
	special_clock = 5.0 if phase == 3 else 6.0
	if phase == 2:
		mini_count = 2
		mini_hp = maxf(1.0, round(max_hp() * 0.06))

func enemy_tick(delta: float) -> void:
	var initial_stage: int = encounter_stage()
	var raw: float = 4.0 + initial_stage * 1.2
	enemy_clock += delta
	var interval: float = (2.0 if phase == 3 else 2.5) if is_boss() else 3.0
	if enemy_clock >= interval:
		enemy_clock -= interval
		receive_enemy(raw * (1.0 if is_boss() else 0.45))
		if failed:
			return
	if not is_boss():
		return
	if warning > 0.0:
		warning = maxf(0.0, warning - delta)
		if warning <= 0.0:
			receive_enemy(raw * (2.2 if phase == 3 else 2.0), true)
			special_clock = 5.0 if phase == 3 else 6.0
	else:
		special_clock -= delta
		if special_clock <= (1.5 if phase == 3 else 1.2):
			warning = 1.5 if phase == 3 else 1.2


func is_boss() -> bool:
	return stage % Balance.BOSS_EVERY == 0 and not farming and repeat_stage == 0

func max_hp() -> float:
	return Balance.enemy_hp(encounter_stage(), is_boss())

func damage() -> float:
	return Balance.attack_damage(power, awakened > 0.0) + equipment.attack_bonus() * (Balance.AWAKEN_MULTIPLIER if awakened > 0.0 else 1.0)

func attack_interval() -> float:
	return equipment.attack_interval(speed)

func basic_damage() -> float:
	return damage() * equipment.basic_multiplier()

func cost(level: int) -> int:
	return Balance.upgrade_cost(level)

func upgrade(kind: String) -> bool:
	if kind != "power" and kind != "speed":
		return false
	var level: int = power if kind == "power" else speed
	if level >= Balance.MAX_UPGRADE or gold < cost(level):
		return false
	gold -= cost(level)
	if kind == "power":
		power += 1
	else:
		speed += 1
	return true

func awaken() -> bool:
	if gauge < 100.0 or awakened > 0.0 or completed:
		return false
	gauge = 0.0
	awakened = Balance.AWAKEN_SECONDS
	return true

func skill(slot: int = 0) -> bool:
	if completed or not skills.ready(slot, growth.level):
		return false
	var def: Dictionary = skills.definitions[slot]
	var amount: float = damage() * float(def["multiplier"])
	skills.consume(slot)
	last_skill = slot
	skill_id += 1
	# Area attacks can hit each existing minion once and the boss once.
	# New summons and a newly spawned encounter are not extra targets.
	if def["area"]:
		var existing: int = mini_count
		if existing > 0:
			var remaining: float = mini_hp - amount
			var full: float = maxf(1.0, round(max_hp() * 0.06))
			var survivors: int = 0
			var first_health: float = 0.0
			for i in range(existing):
				var left: float = remaining if i == 0 else full - amount
				if left > 0.0:
					survivors += 1
					if first_health == 0.0:
						first_health = left
			mini_count = survivors
			mini_hp = first_health
		strike(amount, true)
	else:
		for i in range(int(def["hits"])):
			var old_kills: int = total_kills
			var old_minis: int = mini_count
			strike(amount)
			if completed or total_kills != old_kills or mini_count != old_minis:
				break
	return true

func spawn() -> void:
	hp = max_hp()
	boss_time = Balance.BOSS_SECONDS
	player_hp = max_player_hp()
	enemy_clock = 0.0
	special_clock = 6.0
	warning = 0.0
	phase = 1
	mini_count = 0
	mini_hp = 0.0
	defense.clear_encounter()

func retry_boss() -> bool:
	if not farming or completed:
		return false
	farming = false
	failed = false
	repeat_stage = 0
	kills = 0
	spawn()
	return true

func strike(amount: float, target_boss: bool = false) -> void:
	if completed or not is_finite(amount) or amount <= 0.0:
		return
	if mini_count > 0 and not target_boss:
		last_hit = minf(mini_hp, amount)
		hit_id += 1
		mini_hp -= amount
		if mini_hp <= 0.0:
			mini_count -= 1
			mini_hp = maxf(1.0, round(max_hp() * 0.06)) if mini_count > 0 else 0.0
		return
	last_hit = minf(hp, amount)
	hit_id += 1
	hp -= amount
	if awakened <= 0.0:
		gauge = minf(100.0, gauge + 5.0)
	if hp > 0.0:
		update_phase()
		return
	var boss: bool = is_boss()
	gold = mini(Balance.MAX_GOLD, gold + Balance.gold_reward(encounter_stage(), boss))
	total_kills = mini(Balance.MAX_KILLS, total_kills + 1)
	growth.gain(growth.kill_reward(encounter_stage(), boss))
	kills += 1
	if awakened <= 0.0:
		gauge = minf(100.0, gauge + 12.0)
	if not farming and repeat_stage == 0 and (boss or kills >= Balance.WAVE_KILLS):
		equipment.award_clear(stage)
		if stage == MAX_STAGE:
			completed = true
			mini_count = 0
			warning = 0.0
			defense.clear_encounter()
			hp = 0.0
			return
		stage += 1
		kills = 0
	spawn()

func tick(delta: float) -> void:
	if completed or not is_finite(delta) or delta <= 0.0:
		return
	delta = minf(delta, 0.25)
	failed = false
	defense.tick(delta)
	awakened = maxf(0.0, awakened - delta)
	skills.tick(delta)
	if is_boss():
		boss_time -= delta
		if boss_time <= 0.0:
			fail_encounter()
			return
	if farming and repeat_stage == 0:
		farm_seconds += delta
		if auto_retry and farm_seconds >= 60.0 and power_metric() >= retry_power * 1.1:
			retry_boss()
	enemy_tick(delta)
	if failed:
		return
	if auto_awaken:
		awaken()
	if auto_skill:
		for slot in range(SkillBook.COUNT):
			if skills.automatic[slot] and skill(slot):
				break
	attack_clock += delta
	var interval: float = attack_interval()
	while attack_clock >= interval and not completed:
		attack_clock -= interval
		strike(basic_damage())

func snapshot() -> Dictionary:
	return {"version": 1, "stage": stage, "gold": gold, "power": power, "speed": speed, "total_kills": total_kills, "xp_total": growth.total_xp, "equipment": equipment.snapshot(), "armor_id": defense.armor_id, "auto_guard": auto_guard, "auto_skill": auto_skill, "skill_auto": skills.automatic.duplicate(), "auto_awaken": auto_awaken, "auto_retry": auto_retry, "repeat_stage": repeat_stage, "completed": completed}

func restore(data: Dictionary) -> void:
	if not preload("res://save_service.gd").valid_state(data):
		return
	stage = clampi(int(data.get("stage", 1)), 1, MAX_STAGE)
	gold = clampi(int(data.get("gold", 0)), 0, Balance.MAX_GOLD)
	power = clampi(int(data.get("power", 1)), 1, Balance.MAX_UPGRADE)
	speed = clampi(int(data.get("speed", 1)), 1, 60)
	total_kills = clampi(int(data.get("total_kills", 0)), 0, Balance.MAX_KILLS)
	growth.restore_total(int(data.get("xp_total", mini(Progression.MAX_TOTAL_XP, total_kills * 4))))
	completed = stage == MAX_STAGE and data.get("completed", false) == true
	equipment = Equipment.new()
	if data.has("equipment"):
		equipment.restore(data["equipment"])
	else:
		# Older saves receive deterministic first-clear rewards for already cleared stages.
		for cleared in range(1, stage + (1 if completed else 0)):
			equipment.award_clear(cleared)
	kills = 0
	gauge = 0.0
	awakened = 0.0
	skills = SkillBook.new()
	skills.restore_toggles(data.get("skill_auto", []))
	last_skill = -1
	skill_id = 0
	attack_clock = 0.0
	farming = false
	failed = false
	defense = Defense.new()
	defense.equip(str(data.get("armor_id", "none")), cleared_stage())
	auto_guard = data.get("auto_guard", true)
	auto_skill = data.get("auto_skill", false)
	auto_awaken = data.get("auto_awaken", false)
	auto_retry = data.get("auto_retry", false)
	repeat_stage = int(data.get("repeat_stage", 0))
	spawn()
	if completed:
		hp = 0.0
