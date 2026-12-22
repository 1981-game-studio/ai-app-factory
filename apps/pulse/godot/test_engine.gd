extends SceneTree
const Model = preload("res://engine.gd")
func _initialize():
	var failures = 0
	for level in range(1,11):
		var a = Model.new()
		var b = Model.new()
		a.reset(level)
		b.reset(level)
		if a.balls != b.balls or a.target != Model.LEVELS[level-1][4]:
			failures += 1
		if not a.tap(Vector2(180,320)) or a.tap(Vector2(180,320)):
			failures += 1
		for frame in range(3600):
			a.tick()
			if a.state != "CHAIN":
				break
		var dead = 0
		for ball in a.balls:
			if not ball.alive:
				dead += 1
		if a.state == "CHAIN" or a.score != dead or a.taps != 1:
			failures += 1
	print("PULSE Godot regression failures: ",failures)
	quit(1 if failures else 0)
