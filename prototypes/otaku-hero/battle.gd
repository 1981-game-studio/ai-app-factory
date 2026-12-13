extends RefCounted

const Balance = preload("res://balance.gd")
const MAX_STAGE = Balance.MAX_STAGE
const Progression = preload("res://progression.gd")
const Equipment = preload("res://equipment.gd")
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
var cooldown: float = 0.0
var attack_clock: float = 0.0
var boss_time: float = Balance.BOSS_SECONDS
var farming: bool = false
var completed: bool = false
var last_hit: float = 0.0
var hit_id: int = 0

func is_boss() -> bool:
	return stage % Balance.BOSS_EVERY == 0 and not farming

func max_hp() -> float:
	return Balance.enemy_hp(stage, is_boss())

func damage() -> float:
	return Balance.attack_damage(power, awakened > 0.0) + equipment.attack_bonus() * (Balance.AWAKEN_MULTIPLIER if awakened > 0.0 else 1.0)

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

func skill() -> bool:
	if cooldown > 0.0 or completed:
		return false
	cooldown = Balance.SKILL_SECONDS
	strike(damage() * Balance.SKILL_MULTIPLIER)
	return true

func spawn() -> void:
	hp = max_hp()
	boss_time = Balance.BOSS_SECONDS

func retry_boss() -> bool:
	if not farming or completed:
		return false
	farming = false
	kills = 0
	spawn()
	return true

func strike(amount: float) -> void:
	if completed or not is_finite(amount) or amount <= 0.0:
		return
	last_hit = minf(hp, amount)
	hit_id += 1
	hp -= amount
	if awakened <= 0.0:
		gauge = minf(100.0, gauge + 5.0)
	if hp > 0.0:
		return
	var boss: bool = is_boss()
	gold = mini(Balance.MAX_GOLD, gold + Balance.gold_reward(stage, boss))
	total_kills = mini(Balance.MAX_KILLS, total_kills + 1)
	growth.gain(growth.kill_reward(stage, boss))
	kills += 1
	if awakened <= 0.0:
		gauge = minf(100.0, gauge + 12.0)
	if not farming and (boss or kills >= Balance.WAVE_KILLS):
		equipment.award_clear(stage)
		if stage == MAX_STAGE:
			completed = true
			hp = 0.0
			return
		stage += 1
		kills = 0
	spawn()

func tick(delta: float) -> void:
	if completed or not is_finite(delta) or delta <= 0.0:
		return
	delta = minf(delta, 0.25)
	awakened = maxf(0.0, awakened - delta)
	cooldown = maxf(0.0, cooldown - delta)
	if is_boss():
		boss_time -= delta
		if boss_time <= 0.0:
			farming = true
			kills = 0
			spawn()
	attack_clock += delta
	var interval: float = Balance.attack_interval(speed)
	while attack_clock >= interval and not completed:
		attack_clock -= interval
		strike(damage())

func snapshot() -> Dictionary:
	return {"version": 1, "stage": stage, "gold": gold, "power": power, "speed": speed, "total_kills": total_kills, "xp_total": growth.total_xp, "equipment": equipment.snapshot(), "completed": completed}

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
	cooldown = 0.0
	attack_clock = 0.0
	farming = false
	spawn()
	if completed:
		hp = 0.0
