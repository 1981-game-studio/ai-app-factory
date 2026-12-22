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
	var special=Model.new()
	special.reset(1)
	special.balls=[{"p":Vector2(180,320),"v":Vector2.ZERO,"kind":5,"alive":true,"shield":true}]
	special.tap(Vector2(180,320))
	for frame in range(60):
		special.tick()
	if special.score!=0 or special.balls[0].shield or not special.balls[0].alive:
		failures+=1
	special.tap(Vector2(180,320))
	for frame in range(60):
		special.tick()
	if special.score!=1 or special.balls[0].alive:
		failures+=1
	special.reset(1)
	special.balls=[{"p":Vector2(180,320),"v":Vector2.ZERO,"kind":4,"alive":true},{"p":Vector2(180,450),"v":Vector2.ZERO,"kind":0,"alive":true},{"p":Vector2(310,320),"v":Vector2.ZERO,"kind":0,"alive":true}]
	special.tap(Vector2(180,320))
	for frame in range(180):
		special.tick()
	if special.score!=2 or not special.balls[2].alive:
		failures+=1
	print("PULSE Godot regression failures: ",failures)
	quit(1 if failures else 0)
