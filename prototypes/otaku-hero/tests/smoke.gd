extends SceneTree

const Battle = preload("res://battle.gd")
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
	quit(1 if failures > 0 else 0)
