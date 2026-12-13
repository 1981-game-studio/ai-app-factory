extends RefCounted

const MAX_STAGE = 30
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
var boss_time: float = 30.0
var farming: bool = false
var completed: bool = false
var last_hit: float = 0.0
var hit_id: int = 0

func is_boss() -> bool:
	return stage % 5 == 0 and not farming

func max_hp() -> float:
	return round(20.0 * pow(1.17, stage - 1) * (4.0 if is_boss() else 1.0))

func damage() -> float:
	return (5.0 + (power - 1) * 3.0) * (4.0 if awakened > 0.0 else 1.0)

func cost(level: int) -> int:
	return int(round(12.0 * pow(1.28, level - 1)))

func upgrade(kind: String) -> bool:
	if kind != "power" and kind != "speed":
		return false
	var level: int = power if kind == "power" else speed
	if level >= 60 or gold < cost(level):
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
	awakened = 8.0
	return true

func skill() -> bool:
	if cooldown > 0.0 or completed:
		return false
	cooldown = 6.0
	strike(damage() * 4.0)
	return true

func spawn() -> void:
	hp = max_hp()
	boss_time = 30.0

func retry_boss() -> bool:
	if not farming or completed:
		return false
	farming = false
	kills = 0
	spawn()
	return true

func strike(amount: float) -> void:
	if completed:
		return
	last_hit = minf(hp, amount)
	hit_id += 1
	hp -= amount
	if awakened <= 0.0:
		gauge = minf(100.0, gauge + 5.0)
	if hp > 0.0:
		return
	var boss: bool = is_boss()
	gold += stage * (16 if boss else 3)
	total_kills += 1
	kills += 1
	if awakened <= 0.0:
		gauge = minf(100.0, gauge + 12.0)
	if not farming and (boss or kills >= 3):
		if stage == MAX_STAGE:
			completed = true
			hp = 0.0
			return
		stage += 1
		kills = 0
	spawn()

func tick(delta: float) -> void:
	if completed:
		return
	awakened = maxf(0.0, awakened - delta)
	cooldown = maxf(0.0, cooldown - delta)
	if is_boss():
		boss_time -= delta
		if boss_time <= 0.0:
			farming = true
			kills = 0
			spawn()
	attack_clock += delta
	var interval: float = maxf(0.18, 0.8 / (1.0 + (speed - 1) * 0.1))
	while attack_clock >= interval and not completed:
		attack_clock -= interval
		strike(damage())

func snapshot() -> Dictionary:
	return {"version": 1, "stage": stage, "gold": gold, "power": power, "speed": speed, "total_kills": total_kills, "completed": completed}

func restore(data: Dictionary) -> void:
	if data.get("version", 0) != 1:
		return
	stage = clampi(int(data.get("stage", 1)), 1, MAX_STAGE)
	gold = maxi(0, int(data.get("gold", 0)))
	power = clampi(int(data.get("power", 1)), 1, 60)
	speed = clampi(int(data.get("speed", 1)), 1, 60)
	total_kills = maxi(0, int(data.get("total_kills", 0)))
	completed = stage == MAX_STAGE and data.get("completed", false) == true
	kills = 0
	gauge = 0.0
	awakened = 0.0
	cooldown = 0.0
	attack_clock = 0.0
	farming = false
	spawn()
	if completed:
		hp = 0.0
