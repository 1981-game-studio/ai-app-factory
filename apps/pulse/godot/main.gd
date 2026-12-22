extends Node2D
const EngineModel = preload("res://engine.gd")
var model = EngineModel.new()
var level = 1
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
		_sync_cores()
	else:
		model.tap(p)
func _draw():
	for i in range(stars.size()):
		draw_circle(stars[i],0.5+float(i%3)*0.25,Color(0.6,0.75,1,0.18+float(i%5)*0.1))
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
