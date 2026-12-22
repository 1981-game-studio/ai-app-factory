extends Node2D
const EngineModel = preload("res://engine.gd")
var model = EngineModel.new()
var level = 1
var chain_base = 0
var seen_dead: Dictionary = {}
var effects: Array[GPUParticles2D] = []
var hud: Label
var combo: Label
var sky_camera: Camera3D
var cores: Array[Sprite2D] = []
var core_texture: ImageTexture
var core_shader = preload("res://plasma.gdshader")
var stars: Array[Vector2] = []
const COLORS = [Color(0.2,0.95,1),Color(1,0.5,0.15),Color(0.7,0.4,1),Color(1,0.25,0.65)]
func _ready():
	var viewport = SubViewport.new()
	viewport.size=Vector2i(360,640)
	viewport.own_world_3d=true
	viewport.render_target_update_mode=SubViewport.UPDATE_ALWAYS
	add_child(viewport)
	var env=Environment.new()
	env.background_mode=Environment.BG_SKY
	var sky=Sky.new()
	var mat=ShaderMaterial.new()
	mat.shader=preload("res://sky.gdshader")
	sky.sky_material=mat
	env.sky=sky
	var world=WorldEnvironment.new()
	world.environment=env
	viewport.add_child(world)
	sky_camera=Camera3D.new()
	sky_camera.fov=85
	viewport.add_child(sky_camera)
	sky_camera.current=true
	var background=Sprite2D.new()
	background.texture=viewport.get_texture()
	background.centered=false
	background.z_index=-10
	add_child(background)
	var img=Image.create(32,32,false,Image.FORMAT_RGBA8)
	img.fill(Color.WHITE)
	core_texture=ImageTexture.create_from_image(img)
	var rng = RandomNumberGenerator.new()
	rng.seed=285
	for i in range(240):
		stars.append(Vector2(rng.randf_range(0,360),rng.randf_range(0,640)))
	model.reset(level)
	_sync_cores()
	var layer=CanvasLayer.new()
	add_child(layer)
	hud=Label.new()
	hud.position=Vector2(14,12)
	hud.add_theme_font_size_override("font_size",16)
	layer.add_child(hud)
	combo=Label.new()
	combo.position=Vector2(0,76)
	combo.size=Vector2(360,42)
	combo.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	combo.add_theme_font_size_override("font_size",28)
	layer.add_child(combo)
func _burst(p: Vector2, kind: int):
	if effects.size()>=48:
		return
	var fx=GPUParticles2D.new()
	fx.position=p
	fx.amount=24 if kind==0 else 48
	fx.lifetime=0.65
	fx.one_shot=true
	fx.explosiveness=1.0
	fx.emitting=false
	var mat=ParticleProcessMaterial.new()
	mat.particle_flag_disable_z=true
	mat.direction=Vector3(1,0,0)
	mat.spread=180
	mat.gravity=Vector3.ZERO
	mat.initial_velocity_min=35
	mat.initial_velocity_max=145 if kind==1 else 100
	mat.scale_min=0.5
	mat.scale_max=1.8
	mat.color=COLORS[kind]
	var ramp=Gradient.new()
	ramp.set_color(0,Color.WHITE)
	ramp.set_color(1,Color(1,1,1,0))
	var tex=GradientTexture1D.new()
	tex.gradient=ramp
	mat.color_ramp=tex
	fx.process_material=mat
	var image=Image.create(3,3,false,Image.FORMAT_RGBA8)
	image.fill(Color.WHITE)
	fx.texture=ImageTexture.create_from_image(image)
	var blend=CanvasItemMaterial.new()
	blend.blend_mode=CanvasItemMaterial.BLEND_MODE_ADD
	fx.material=blend
	fx.z_index=2
	add_child(fx)
	effects.append(fx)
	fx.finished.connect(func(): effects.erase(fx); fx.queue_free())
	fx.emitting=true
func _sync_cores():
	while cores.size()<model.balls.size():
		var sprite=Sprite2D.new()
		sprite.texture=core_texture
		sprite.z_index=1
		add_child(sprite)
		cores.append(sprite)
	for i in range(cores.size()):
		var sprite=cores[i]
		sprite.visible=i<model.balls.size()
		if not sprite.visible:
			continue
		var b=model.balls[i]
		var material=ShaderMaterial.new()
		material.shader=core_shader
		material.set_shader_parameter("tint",COLORS[b.kind])
		material.set_shader_parameter("kind",b.kind)
		sprite.material=material
func _physics_process(_delta):
	model.tick()
	for i in range(model.balls.size()):
		var ball=model.balls[i]
		if not ball.alive and not seen_dead.has(i):
			seen_dead[i]=true
			_burst(ball.p,ball.kind)
	if is_instance_valid(hud):
		hud.text="ORION  %02d     %d / %d     TAP %d" % [level,model.score,model.target,model.taps]
		var count=model.score-chain_base
		combo.text="%d CHAIN" % count if count>=5 and model.state=="CHAIN" else ""
	for i in range(model.balls.size()):
		cores[i].position=model.balls[i].p
		cores[i].visible=model.balls[i].alive
	if is_instance_valid(sky_camera):
		sky_camera.rotation.y+=0.00012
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
		seen_dead.clear()
		chain_base=0
		for fx in effects:
			fx.queue_free()
		effects.clear()
		_sync_cores()
	else:
		if model.tap(p):
			chain_base=model.score
func _draw():
	for i in range(stars.size()):
		draw_circle(stars[i],0.5+float(i%3)*0.25,Color(0.6,0.75,1,0.18+float(i%5)*0.1))
	for w in model.waves:
		var c: Color=COLORS[w.kind]
		var radius: float=maxf(1,w.max*minf(1,w.age/0.35))
		var alpha: float=maxf(0,1-w.age/0.8)
		draw_arc(w.p,radius,0,TAU,64,Color(c,alpha*0.15),9,true)
		match w.kind:
			0:
				draw_arc(w.p,radius,0,TAU,64,Color(c,alpha),2,true)
				draw_arc(w.p,radius*0.78,0,TAU,48,Color(c,alpha*0.5),1,true)
			1:
				var rays=PackedVector2Array()
				for i in range(33):
					var angle=i*TAU/32
					rays.append(w.p+Vector2.from_angle(angle)*radius*(1.0 if i%2==0 else 0.65))
				draw_polyline(rays,Color(c,alpha),2,true)
			2:
				for direction in [-1,1]:
					var points=PackedVector2Array()
					for i in range(4):
						points.append(w.p+Vector2.from_angle(i*TAU/3+w.age*direction*3)*radius)
					draw_polyline(points,Color(c,alpha*0.8),2,true)
			3:
				for arm in range(3):
					var points=PackedVector2Array()
					for i in range(32):
						var t=i/31.0
						points.append(w.p+Vector2.from_angle(t*TAU+arm*TAU/3-w.age*7)*radius*t)
					draw_polyline(points,Color(c,alpha),2,true)
	for h in model.holes:
		draw_circle(h.p,12,Color(0.02,0.01,0.04))
		for arm in range(4):
			var points=PackedVector2Array()
			for i in range(28):
				var t=i/27.0
				points.append(h.p+Vector2.from_angle(t*TAU+arm*TAU/4-h.age*9)*(12+t*40))
			draw_polyline(points,Color(COLORS[3],0.7*(1-h.age/0.6)),1.5,true)
	var font=ThemeDB.fallback_font
	if model.state=="CLEARED" or model.state=="FAILED":
		draw_string(font,Vector2(100,320),model.state+" / TAP",HORIZONTAL_ALIGNMENT_LEFT,-1,20,Color.WHITE)
