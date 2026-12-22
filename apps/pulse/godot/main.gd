extends Node2D
const EngineModel = preload("res://engine.gd")
var model = EngineModel.new()
var level = 1
var stars: Array[Vector2] = []
const COLORS = [Color(0.2,0.95,1),Color(1,0.5,0.15),Color(0.7,0.4,1),Color(1,0.25,0.65)]
func _ready():
	var rng = RandomNumberGenerator.new()
	rng.seed=285
	for i in range(240):
		stars.append(Vector2(rng.randf_range(0,360),rng.randf_range(0,640)))
	model.reset(level)
func _physics_process(_delta):
	model.tick()
	queue_redraw()
func _unhandled_input(event):
	var p = Vector2.ZERO
	if event is InputEventScreenTouch and event.pressed:
		p=event.position
	elif event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT:
		p=event.position
	else:
		return
	if model.state=="CLEARED" or model.state=="FAILED":
		if model.state=="CLEARED":
			level=mini(10,level+1)
		model.reset(level)
	else:
		model.tap(p)
func _draw():
	for i in range(stars.size()):
		draw_circle(stars[i],0.5+float(i%3)*0.25,Color(0.6,0.75,1,0.18+float(i%5)*0.1))
	for b in model.balls:
		if b.alive:
			var c: Color=COLORS[b.kind]
			for i in range(4,0,-1):
				draw_circle(b.p,5+i*2,Color(c,0.04))
			draw_circle(b.p,5,c)
			draw_circle(b.p,2,Color.WHITE)
	for w in model.waves:
		var c: Color=COLORS[w.kind]
		var radius: float=w.max*minf(1,w.age/0.35)
		draw_arc(w.p,maxf(1,radius),0,TAU,64,Color(c,0.2),7,true)
		draw_arc(w.p,maxf(1,radius),0,TAU,64,Color(c,maxf(0,1-w.age/0.8)),2,true)
	for h in model.holes:
		draw_circle(h.p,12,Color(0.02,0.01,0.04))
		draw_arc(h.p,15,0,TAU,48,COLORS[3],2,true)
	var font=ThemeDB.fallback_font
	draw_string(font,Vector2(12,24),"PULSE  %02d   %d/%d   TAP %d" % [level,model.score,model.target,model.taps],HORIZONTAL_ALIGNMENT_LEFT,-1,15,Color.WHITE)
	if model.state=="CLEARED" or model.state=="FAILED":
		draw_string(font,Vector2(100,320),model.state+" / TAP",HORIZONTAL_ALIGNMENT_LEFT,-1,20,Color.WHITE)
