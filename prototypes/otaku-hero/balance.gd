extends RefCounted
# P1 golden balance; isolated from encounter logic and UI. Later chapters can supply data.
const MAX_STAGE: int = 30
const MAX_UPGRADE: int = 60
const BOSS_EVERY: int = 5
const WAVE_KILLS: int = 3
const BOSS_SECONDS: float = 30.0
const AWAKEN_SECONDS: float = 8.0
const AWAKEN_MULTIPLIER: float = 4.0
const SKILL_SECONDS: float = 6.0
const SKILL_MULTIPLIER: float = 4.0
const MAX_GOLD: int = 1000000000000
const MAX_KILLS: int = 1000000000000

static func enemy_hp(stage: int, boss: bool) -> float:
	return round(20.0 * pow(1.17, stage - 1) * (4.0 if boss else 1.0))

static func attack_damage(power: int, awake: bool) -> float:
	return (5.0 + (power - 1) * 3.0) * (AWAKEN_MULTIPLIER if awake else 1.0)

static func upgrade_cost(level: int) -> int:
	return int(round(12.0 * pow(1.28, level - 1)))

static func attack_interval(speed: int) -> float:
	return maxf(0.18, 0.8 / (1.0 + (speed - 1) * 0.1))

static func gold_reward(stage: int, boss: bool) -> int:
	return stage * (16 if boss else 3)
