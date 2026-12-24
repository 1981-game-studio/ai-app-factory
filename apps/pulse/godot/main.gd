extends Node2D
const EngineModel = preload("res://engine.gd")
var model = EngineModel.new()
var level = 1
var screen = "home"
var unlocked = 1
var chapter_records: Dictionary = {}
var cleared: Dictionary = {}
var grades: Dictionary = {}
var vibration = true
var ui: CanvasLayer
var panel: Control
var max_chain = 0
var trails: Dictionary = {}
var hud_progress = 0.0
var reduced_motion = false
var restored_at = -100.0
var visual_time = 0.0
var last_restored = 0
var chapter_started = 0.0
var chapter_pending = false
var universe_pending=false
var sky_yaw = -0.105
var sky_pitch = 0.087
var sky_dragging = false
var sky_fov=85.0
var sky_velocity=Vector2.ZERO
var sky_drag_distance = 0.0
var sky_selected = "Ori"
var map_zoom=1.0
var map_stage=1
var map_pan=Vector2.ZERO
var sky_touches: Dictionary={}
var sky_pinched=false
var map_dragging=false
func _map_point(index: int) -> Vector2:
	return Vector2(180,275)+(Vector2(nodes[index])+Vector2(0,90)-Vector2(180,320))*0.72*map_zoom+map_pan
func _map_step(delta: int):
	map_stage=clampi(map_stage+delta,1,stage_count())
	map_pan+=Vector2(180,275)-_map_point(map_stage-1)
	_show("map")
const Catalog = preload("res://constellations.gd")
var chapter_id = "Ori"
var chapter: Dictionary = Catalog.chapter(chapter_id)
var nodes: Array = chapter["nodes"]
var edges: Array = chapter["edges"]
func _star_restored(index: int) -> bool:
	return Catalog.restored(chapter_id,index,cleared)
func _restored_star_count() -> int:
	var count=0
	for i in range(Catalog.stars_for(chapter_id).size()):
		if _star_restored(i):
			count+=1
	return count
func _record_for(id: String) -> Dictionary:
	return cleared if id==chapter_id else chapter_records.get(id,{}).get("cleared",{})
func _completed_count() -> int:
	var count=0
	for id in Catalog.MASTER:
		if Catalog.complete(id,_record_for(id)):
			count+=1
	return count
func _stage_title(stage: int) -> String:
	var mapping=Catalog.stage_stars(chapter_id)
	if stage<=mapping.size():
		return Catalog.stars_for(chapter_id)[mapping[stage-1]]["name"].to_upper()
	return "CONNECT THE STARS" if stage==9 else "AWAKEN ORION"
func stage_count() -> int:
	return chapter["levels"].size()
func chapter_name() -> String:
	return chapter["name"]

var chain_base = 0
var tap_feedback_at=-100.0
var tap_feedback_pos=Vector2.ZERO
var last_haptic_at=-100.0
var tutorial_hint: Label
var goal_reached_at=-100.0
var seen_dead: Dictionary = {}
var effects: Array[GPUParticles2D] = []
var core_materials: Dictionary = {}
var hud_key: Array = []
var effect_pool: Array[GPUParticles2D] = []
var sky_viewport: SubViewport
var hud: Label
var stage_hud: Label
var combo: Label
var sky_camera: Camera3D
var cores: Array[Sprite2D] = []
var core_texture: ImageTexture
var core_shader = preload("res://plasma.gdshader")
var stars: Array[Vector2] = []
const COLORS = [Color(0.2,0.95,1),Color(1,0.5,0.15),Color(0.7,0.4,1),Color(1,0.25,0.65),Color(0.35,0.75,1),Color(1,0.78,0.35)]
func _ready():
	var viewport = SubViewport.new()
	sky_viewport=viewport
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
	_init_effect_pool()
	var rng = RandomNumberGenerator.new()
	rng.seed=285
	for i in range(240):
		stars.append(Vector2(rng.randf_range(0,360),rng.randf_range(0,640)))
	model.reset(chapter["levels"][level-1], _stage_seed())
	_sync_cores()
	var layer=CanvasLayer.new()
	add_child(layer)
	hud=Label.new()
	hud.position=Vector2(0,27)
	hud.size=Vector2(360,40)
	hud.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	hud.mouse_filter=Control.MOUSE_FILTER_IGNORE
	hud.add_theme_font_size_override("font_size",30)
	layer.add_child(hud)
	stage_hud=Label.new()
	stage_hud.position=Vector2(0,8)
	stage_hud.size=Vector2(360,20)
	stage_hud.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	stage_hud.mouse_filter=Control.MOUSE_FILTER_IGNORE
	stage_hud.add_theme_font_size_override("font_size",12)
	stage_hud.modulate=Color(0.72,0.82,0.95)
	layer.add_child(stage_hud)
	combo=Label.new()
	combo.position=Vector2(0,76)
	combo.size=Vector2(360,42)
	combo.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	combo.add_theme_font_size_override("font_size",28)
	layer.add_child(combo)
	ui=layer
	var config=ConfigFile.new()
	if config.load("user://progress.cfg")!=OK:
		config=ConfigFile.new()
		config.load("user://progress.backup.cfg")
	for id in Catalog.MASTER:
		var saved=config.get_value("chapters",id,{})
		if id=="Ori" and (not saved is Dictionary or saved.is_empty()):
			var legacy={}
			var legacy_grades={}
			for i in range(1,Catalog.chapter(id)["levels"].size()+1):
				if config.get_value("progress","stage_%d"%i,false)==true:
					legacy[i]=true
					legacy_grades[i]=config.get_value("grades",str(i),1)
			saved={"cleared":legacy,"grades":legacy_grades}
		chapter_records[id]=_sanitize_record(id,saved)
	var selected=config.get_value("settings","chapter","Ori")
	if selected is String and Catalog.is_playable(selected):
		chapter_id=selected
	chapter=Catalog.chapter(chapter_id)
	nodes=chapter["nodes"]
	edges=chapter["edges"]
	var record=chapter_records[chapter_id]
	unlocked=record["unlocked"]
	cleared=record["cleared"].duplicate()
	grades=record["grades"].duplicate()
	level=unlocked
	map_stage=unlocked
	reduced_motion=config.get_value("settings","reduced_motion",false)==true
	vibration=config.get_value("settings","vibration",true)==true

	_show("home")
func _select_chapter(id: String):
	if not Catalog.is_playable(id):
		return
	_save_progress()
	chapter_id=id
	chapter=Catalog.chapter(id)
	nodes=chapter["nodes"]
	edges=chapter["edges"]
	var record: Dictionary=chapter_records.get(id,{})
	unlocked=clampi(int(record.get("unlocked",1)),1,stage_count())
	cleared=record.get("cleared",{}).duplicate()
	grades=record.get("grades",{}).duplicate()
	level=unlocked
	map_stage=unlocked
	map_zoom=1.0
	map_pan=Vector2.ZERO
	last_restored=0
	_save_progress()
	_show("map")
func _label(value: String, y: float, font_size: int) -> Label:
	var l=Label.new()
	l.text=value
	l.position=Vector2(12,y)
	l.size=Vector2(336,48)
	l.horizontal_alignment=HORIZONTAL_ALIGNMENT_CENTER
	l.add_theme_font_size_override("font_size",font_size)
	l.add_theme_color_override("font_color",Color(0.88,0.93,1))
	l.mouse_filter=Control.MOUSE_FILTER_IGNORE
	panel.add_child(l)
	return l
func _button(value: String, p: Vector2, dimensions: Vector2, action: Callable) -> Button:
	var button=Button.new()
	button.text=value
	button.position=p
	button.size=dimensions
	button.add_theme_font_size_override("font_size",16)
	var normal=StyleBoxFlat.new()
	normal.bg_color=Color(0.035,0.055,0.10,0.42)
	normal.set_corner_radius_all(10)
	normal.set_border_width_all(1)
	normal.border_color=Color(0.32,0.45,0.62,0.32)
	button.add_theme_color_override("font_color",Color(0.86,0.92,1))
	button.add_theme_color_override("font_disabled_color",Color(0.42,0.48,0.60))
	button.add_theme_stylebox_override("normal",normal)
	var hover=normal.duplicate()
	hover.bg_color=Color(0.10,0.17,0.28,0.72)
	button.add_theme_stylebox_override("hover",hover)
	button.add_theme_stylebox_override("pressed",hover)
	panel.add_child(button)
	button.pressed.connect(action)
	
	return button
func _primary(button: Button):
	var style=StyleBoxFlat.new()
	style.bg_color=Color(0.12,0.35,0.42,0.92)
	style.set_corner_radius_all(10)
	style.set_border_width_all(1)
	style.border_color=Color(0.40,0.85,0.92,0.8)
	button.add_theme_stylebox_override("normal",style)
	button.add_theme_color_override("font_color",Color.WHITE)

func _show(next: String):
	sky_dragging=false
	if next!="sky_map":
		sky_touches.clear()
		sky_pinched=false
	if next!="map":
		map_dragging=false
	screen=next
	if is_instance_valid(sky_viewport):
		sky_viewport.render_target_update_mode=SubViewport.UPDATE_ONCE if next=="play" else SubViewport.UPDATE_ALWAYS
	if is_instance_valid(panel):
		panel.hide()
		panel.queue_free()
	panel=Control.new()
	panel.mouse_filter=Control.MOUSE_FILTER_IGNORE
	ui.add_child(panel)
	if not reduced_motion and next!="map" and next!="sky_map":
		panel.modulate.a=0.0
		var transition=panel.create_tween()
		transition.tween_property(panel,"modulate:a",1.0,0.32)
	hud.visible=next=="play"
	stage_hud.visible=next=="play"
	combo.visible=next=="play"
	for i in range(cores.size()):
		cores[i].visible=next=="play" and i<model.balls.size() and model.balls[i].alive
	if next!="play":
		_clear_effects()
	match next:
		"chapter":
			chapter_started=visual_time
			_label(chapter_name(),18,26)
			_label("CONSTELLATION RESTORED",460,15)
			_button("CONTINUE",Vector2(90,550),Vector2(180,48),func(): _show("universe" if universe_pending else "result"))
		"universe":
			universe_pending=false
			chapter_started=visual_time
			_label("THE SKY AWAKENS",24,25)
			_label("88 / 88 CONSTELLATIONS RESTORED",470,14)
			_button("RETURN TO THE SKY",Vector2(65,550),Vector2(230,48),func(): _show("sky_map"))
		"home":
			_label("P U L S E",112,48)
			_label("RESTORE THE STARS",170,13)
			_label("%02d / %02d  ·  CONSTELLATIONS RESTORED"%[_completed_count(),Catalog.MASTER.size()],252,12)
			_primary(_button("CONTINUE" if _completed_count()>0 or not cleared.is_empty() else "START",Vector2(48,335),Vector2(264,56),func(): _start(unlocked)))
			_button("CONSTELLATIONS",Vector2(48,406),Vector2(264,50),func(): _show("sky_map"))
			_button("ARCHIVE",Vector2(48,468),Vector2(128,48),func(): _show("archive"))
			_button("SETTINGS",Vector2(184,468),Vector2(128,48),func(): _show("settings"))
		"sky_map":
			_label("CELESTIAL SPHERE",12,24)
			_label("DRAG TO EXPLORE  ·  PINCH TO ZOOM",58,12)
			_button("-",Vector2(12,465),Vector2(44,44),func(): sky_fov=minf(100,sky_fov+10); sky_velocity=Vector2.ZERO)
			_button("+",Vector2(304,465),Vector2(44,44),func(): sky_fov=maxf(35,sky_fov-10); sky_velocity=Vector2.ZERO)
			_label(Catalog.MASTER.get(sky_selected,""),458,20)
			_label("RESTORED" if Catalog.complete(sky_selected,_record_for(sky_selected)) else "READY TO EXPLORE",490,11)
			var enter=_button("EXPLORE" if Catalog.is_playable(sky_selected) else "LOCKED",Vector2(48,530),Vector2(264,48),func(): _select_chapter(sky_selected))
			enter.disabled=not Catalog.is_playable(sky_selected)
			_primary(enter)
			_button("BACK",Vector2(110,588),Vector2(140,42),func(): _show("home"))
		"settings":
			_label("SETTINGS",140,28)
			_button("MOTION: "+("REDUCED" if reduced_motion else "FULL"),Vector2(65,260),Vector2(230,52),func():
				reduced_motion=not reduced_motion
				_save_progress()
				_show("settings"))
			_button("VIBRATION: "+("ON" if vibration else "OFF"),Vector2(65,325),Vector2(230,52),func():
				vibration=not vibration
				_save_progress()
				_show("settings"))
			_button("BACK",Vector2(90,410),Vector2(180,48),func(): _show("home"))
		"map","archive":
			_label(chapter_name() if next=="map" else "STAR ARCHIVE",20,24)
			_label("%d / %d STARS  ·  %d / %d STAGES"%[_restored_star_count(),Catalog.stars_for(chapter_id).size(),cleared.size(),stage_count()],62,13)
			if next=="map":
				for i in range(stage_count()):
					var n=_map_point(i)
					if not Rect2(14,115,332,320).has_point(n):
						continue
					var button=_button(str(i+1),n-Vector2(17,17),Vector2(34,34),func(): map_stage=i+1; _show("map"))
					button.add_theme_font_size_override("font_size",10)
					button.modulate=Color(0.5,1,0.95) if map_stage==i+1 else (Color(0.65,0.95,1) if cleared.has(i+1) else (Color.WHITE if i+1<=unlocked else Color(0.55,0.55,0.65)))
				_label("STAGE %02d / %02d"%[map_stage,stage_count()],418,12)
				_label(_stage_title(map_stage),445,18)
				_button("-",Vector2(12,490),Vector2(44,44),func(): map_zoom=maxf(1.0,map_zoom-0.25); _show("map"))
				_button("+",Vector2(60,490),Vector2(44,44),func(): map_zoom=minf(2.5,map_zoom+0.25); _show("map"))
				_button("<",Vector2(108,490),Vector2(44,44),func(): _map_step(-1))
				_button(">",Vector2(156,490),Vector2(44,44),func(): _map_step(1))
				var play_button=_button("PLAY" if map_stage<=unlocked else "LOCKED",Vector2(208,490),Vector2(140,44),func(): _start(map_stage))
				play_button.disabled=map_stage>unlocked
				_primary(play_button)
			else:
				_label(chapter_name()+" RESTORED" if cleared.size()==stage_count() else chapter_name()+" · IN PROGRESS",480,16)
			_button("BACK",Vector2(110,565),Vector2(140,48),func(): _show("sky_map" if next=="map" else "home"))
		"play":
			tutorial_hint=_label("",570,12)
			_button("II",Vector2(306,8),Vector2(44,44),func(): _show("pause"))
		"pause":
			_label("PAUSED",200,30)
			_primary(_button("RESUME",Vector2(48,280),Vector2(264,52),func(): _show("play")))
			_button("RETRY",Vector2(90,340),Vector2(180,48),func(): _start(level))
			_button("MAP",Vector2(90,400),Vector2(180,48),func(): _show("map"))
		"result":
			_label((chapter_name()+" COMPLETE" if cleared.size()==stage_count() else _stage_title(level)+" RESTORED") if model.state=="CLEARED" else "TRY AGAIN",145,26)
			_label(("★".repeat(_grade())+"☆".repeat(3-_grade())) if model.state=="CLEARED" else "ONE MORE PULSE",190,28)
			_label("%d / %d"%[model.score,model.target],230,30)
			_label("MAX CHAIN  %d"%max_chain,270,12)
			if model.state=="CLEARED" and level<stage_count():
				_primary(_button("NEXT STAGE",Vector2(48,310),Vector2(264,52),func(): _start(level+1)))
			_button("RETRY",Vector2(90,370 if model.state=="CLEARED" else 310),Vector2(180,48),func(): _start(level))
			_button("MAP",Vector2(90,430),Vector2(180,48),func(): _show("map"))
	queue_redraw()
func _start(stage: int):
	level=clampi(stage,1,unlocked)
	model.reset(chapter["levels"][level-1], _stage_seed())
	seen_dead.clear()
	chain_base=0
	max_chain=0
	trails.clear()
	hud_progress=0.0
	tap_feedback_at=-100.0
	goal_reached_at=-100.0
	last_haptic_at=-100.0
	_clear_effects()
	_sync_cores()
	_show("play")
func _grade() -> int:
	if model.state!="CLEARED":
		return 0
	return 3 if model.score==model.balls.size() else (2 if model.taps>0 else 1)
func _save_clear():
	var was_complete=cleared.size()==stage_count()
	if not cleared.has(level):
		last_restored=level
		restored_at=visual_time
	cleared[level]=true
	grades[level]=maxi(int(grades.get(level,0)),_grade())
	chapter_pending=not was_complete and cleared.size()==stage_count()
	universe_pending=chapter_pending and _completed_count()==Catalog.MASTER.size()
	unlocked=maxi(unlocked,mini(stage_count(),level+1))
	_save_progress()
func _save_progress():
	chapter_records[chapter_id]={"unlocked":unlocked,"cleared":cleared.duplicate(),"grades":grades.duplicate()}
	var config=ConfigFile.new()
	config.load("user://progress.cfg")
	for id in chapter_records:
		config.set_value("chapters",id,chapter_records[id])
	if chapter_id=="Ori":
		config.set_value("progress","unlocked",unlocked)
		for i in cleared:
			config.set_value("progress","stage_%d"%i,true)
		for i in grades:
			config.set_value("grades",str(i),grades[i])
	config.set_value("settings","vibration",vibration)
	config.set_value("settings","reduced_motion",reduced_motion)
	config.set_value("settings","chapter",chapter_id)
	var err=config.save("user://progress.tmp.cfg")
	if err!=OK:
		push_warning("Progress temporary save failed: %s"%err)
		return
	var old=ConfigFile.new()
	if old.load("user://progress.cfg")==OK:
		err=old.save("user://progress.backup.cfg")
		if err!=OK:
			push_warning("Progress backup failed: %s"%err)
			return
	err=DirAccess.rename_absolute("user://progress.tmp.cfg","user://progress.cfg")
	if err!=OK:
		push_warning("Progress replacement failed: %s"%err)
func _init_effect_pool():
	var image=Image.create(3,3,false,Image.FORMAT_RGBA8)
	image.fill(Color.WHITE)
	var texture=ImageTexture.create_from_image(image)
	var blend=CanvasItemMaterial.new()
	blend.blend_mode=CanvasItemMaterial.BLEND_MODE_ADD
	var ramp=Gradient.new()
	ramp.set_color(0,Color.WHITE)
	ramp.set_color(1,Color(1,1,1,0))
	var tex=GradientTexture1D.new()
	tex.gradient=ramp
	for i in range(12):
		var fx=GPUParticles2D.new()
		fx.emitting=false
		fx.amount=16
		fx.lifetime=0.45
		fx.one_shot=true
		fx.explosiveness=1.0
		var mat=ParticleProcessMaterial.new()
		mat.particle_flag_disable_z=true
		mat.direction=Vector3(1,0,0)
		mat.spread=180
		mat.gravity=Vector3.ZERO
		mat.initial_velocity_min=35
		mat.initial_velocity_max=100
		mat.scale_min=0.5
		mat.scale_max=1.5
		mat.color_ramp=tex
		fx.process_material=mat
		fx.texture=texture
		fx.material=blend
		fx.z_index=2
		fx.hide()
		add_child(fx)
		effect_pool.append(fx)
		fx.finished.connect(func(): effects.erase(fx); fx.hide())

func _clear_effects():
	for fx in effects:
		fx.emitting=false
		fx.hide()
	effects.clear()

func _burst(p: Vector2, kind: int):
	if reduced_motion or effects.size()>=effect_pool.size():
		return
	for fx in effect_pool:
		if effects.has(fx):
			continue
		fx.position=p
		fx.process_material.color=COLORS[kind]
		fx.show()
		effects.append(fx)
		fx.restart()
		fx.emitting=true
		return

func _sync_cores():
	hud_key.clear()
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
		var key: int=b.kind
		if not core_materials.has(key):
			var material=ShaderMaterial.new()
			material.shader=core_shader
			material.set_shader_parameter("tint",COLORS[key])
			material.set_shader_parameter("kind",key)
			core_materials[key]=material
		sprite.material=core_materials[key].duplicate() if key==5 else core_materials[key]
func _physics_process(_delta):
	visual_time+=_delta
	if is_instance_valid(sky_camera):
		if screen=="sky_map":
			if not sky_dragging and not reduced_motion:
				sky_yaw-=sky_velocity.x*_delta
				sky_pitch=clampf(sky_pitch-sky_velocity.y*_delta,-1.5,1.5)
				sky_velocity*=exp(-7.0*_delta)
			sky_camera.fov=sky_fov
			sky_camera.rotation=Vector3(sky_pitch,sky_yaw,0)
		elif not reduced_motion and screen!="play":
			sky_camera.rotation.y+=0.00012
	if screen!="play":
		queue_redraw()
		return
	model.tick()
	if model.score>=model.target and goal_reached_at<0:
		goal_reached_at=visual_time
	var haptic=0
	hud_progress=lerpf(hud_progress,float(model.score)/maxi(1,model.target),0.15)
	max_chain=maxi(max_chain,model.score-chain_base)
	for i in range(model.balls.size()):
		var ball=model.balls[i]
		if ball.alive and not reduced_motion:
			if not trails.has(i):
				trails[i]=[]
			trails[i].append(ball.p)
			if trails[i].size()>4:
				trails[i].pop_front()
		else:
			trails.erase(i)
		if not ball.alive and not seen_dead.has(i):
			seen_dead[i]=true
			_burst(ball.p,ball.kind)
			haptic=maxi(haptic,[9,24,14,28,18,20][ball.kind])
	if vibration and haptic>0 and visual_time-last_haptic_at>=0.09:
		Input.vibrate_handheld(haptic)
		last_haptic_at=visual_time
	if is_instance_valid(tutorial_hint):
		var hint="TARGET REACHED" if model.score>=model.target else ("TAP NEAR A GROUP OF CORES" if chapter_id=="Ori" and level==1 and model.taps==2 else ("WAIT FOR THE CHAIN" if model.state=="CHAIN" else ("ONE TAP LEFT" if model.taps==1 else "")))
	var next_hud_key: Array=[chapter_id,level,model.score,model.target,model.taps,model.state,chain_base]
	if is_instance_valid(hud) and hud_key!=next_hud_key:
		hud_key=next_hud_key
		stage_hud.text="%s  ·  %02d" % [chapter_name().to_upper(),level]
		var hud_text="%d / %d" % [model.score,model.target]
		if hud.text!=hud_text:
			hud.text=hud_text
		var count=model.score-chain_base
		var combo_text="%d CHAIN" % count if count>=5 and model.state=="CHAIN" else ""
		if combo.text!=combo_text:
			combo.text=combo_text
	for i in range(model.balls.size()):
		cores[i].visible=model.balls[i].alive
		if not model.balls[i].alive:
			continue
		cores[i].position=model.balls[i].p
		if model.balls[i].kind==5:
			cores[i].material.set_shader_parameter("shield",model.balls[i].get("shield",true))
	if model.state=="CLEARED" or model.state=="FAILED":
		if model.state=="CLEARED":
			_save_clear()
		if chapter_pending:
			chapter_pending=false
			_show("chapter")
		else:
			_show("result")
	queue_redraw()
func _sky_point(index: int) -> Vector2:
	return _project_direction(Catalog.direction(Catalog.MASTER.keys()[index]))
func _project_direction(direction: Vector3) -> Vector2:
	if direction==Vector3.ZERO:
		return Vector2(-1000,-1000)
	var local=Basis.from_euler(Vector3(sky_pitch,sky_yaw,0)).inverse()*direction
	if local.z>=-0.1:
		return Vector2(-1000,-1000)
	var focal=320.0/tan(deg_to_rad(sky_fov)*0.5)
	return Vector2(180,320)+Vector2(local.x,-local.y)*focal/-local.z
func _sky_input(event):
	if event is InputEventMagnifyGesture:
		sky_fov=clampf(sky_fov/event.factor,35,100)
		sky_velocity=Vector2.ZERO
		return
	if event is InputEventScreenTouch:
		if event.pressed:
			if sky_touches.is_empty():
				sky_pinched=false
			sky_touches[event.index]=event.position
			if sky_touches.size()>1:
				sky_pinched=true
				sky_velocity=Vector2.ZERO
				return
		else:
			sky_touches.erase(event.index)
			if sky_pinched:
				sky_dragging=false
				return
	if event is InputEventScreenDrag and sky_touches.has(event.index):
		if sky_touches.size()==2:
			var keys=sky_touches.keys()
			var other=sky_touches[keys[1] if keys[0]==event.index else keys[0]]
			var before=Vector2(sky_touches[event.index]).distance_to(other)
			var after=event.position.distance_to(other)
			sky_fov=clampf(sky_fov*before/maxf(after,1),35,100)
			sky_touches[event.index]=event.position
			return
		sky_touches[event.index]=event.position
		if sky_pinched:
			return
	if event is InputEventScreenDrag or (event is InputEventMouseMotion and sky_dragging):
		sky_yaw-=event.relative.x*0.006
		sky_pitch=clampf(sky_pitch-event.relative.y*0.006,-1.5,1.5)
		sky_drag_distance+=event.relative.length()
		sky_velocity=event.relative*0.25
	elif event is InputEventScreenTouch or (event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT):
		if event.pressed:
			sky_dragging=true
			sky_velocity=Vector2.ZERO
			sky_drag_distance=0.0
		else:
			sky_dragging=false
			if sky_drag_distance<12:
				sky_velocity=Vector2.ZERO
			if sky_drag_distance<12 and Rect2(12,100,336,360).has_point(event.position):
				var ids=Catalog.MASTER.keys()
				var best=28.0
				for i in range(ids.size()):
					var distance=_sky_point(i).distance_to(event.position)
					if distance<best:
						best=distance
						sky_selected=ids[i]
				if best<28.0:
					_show("sky_map")
func _unhandled_input(event):
	if screen=="map":
		if event is InputEventScreenTouch or (event is InputEventMouseButton and event.button_index==MOUSE_BUTTON_LEFT):
			map_dragging=event.pressed and Rect2(14,115,332,320).has_point(event.position)
		elif map_dragging and (event is InputEventScreenDrag or event is InputEventMouseMotion):
			map_pan=(map_pan+event.relative).clamp(Vector2(-300,-300),Vector2(300,300))
			_show("map")
		return
	if screen=="sky_map":
		_sky_input(event)
		return
	var p = Vector2.ZERO
	if event is InputEventScreenTouch and event.pressed:
		p=event.position
	elif event is InputEventMouseButton and event.pressed and event.button_index==MOUSE_BUTTON_LEFT:
		p=event.position
	else:
		return
	if screen=="play" and model.tap(p):
		chain_base=model.score
		tap_feedback_at=visual_time
		tap_feedback_pos=p
		last_haptic_at=visual_time
		if vibration:
			Input.vibrate_handheld(15)
func _draw():
	for i in range(stars.size()) if screen!="home" and screen!="sky_map" and screen!="play" else []:
		draw_circle(stars[i],0.5+float(i%3)*0.25,Color(0.6,0.75,1,0.18+float(i%5)*0.1))
	if screen=="sky_map":
		var bounds=Rect2(12,100,336,360)
		for id in Catalog.MASTER:
			var record=_record_for(id)
			var stellar_data=Catalog.stars_for(id)
			var positions: Array[Vector2]=[]
			for star in stellar_data:
				positions.append(_project_direction(Catalog.equatorial(star["ra"],star["dec"])))
			for edge in Catalog.edges_for(id):
				if bounds.has_point(positions[edge[0]]) and bounds.has_point(positions[edge[1]]):
					var lit=Catalog.restored(id,edge[0],record) and Catalog.restored(id,edge[1],record) and (id!="Ori" or record.has(9))
					draw_line(positions[edge[0]],positions[edge[1]],Color(0.6,0.8,1,0.85 if lit else 0.08),1,true)
			for i in range(positions.size()):
				if bounds.has_point(positions[i]):
					var brightness=clampf(1.0-float(stellar_data[i]["mag"])*0.15,0.3,1.0)
					var lit=Catalog.restored(id,i,record)
					draw_circle(positions[i],2.0+brightness*2.0,Color(0.8,0.92,1,brightness if lit else brightness*0.22))
					if lit and Catalog.complete(id,record):
						draw_circle(positions[i],10,Color(0.5,0.8,1,0.12))
		var ids=Catalog.MASTER.keys()
		for i in range(ids.size()):
			var p=_sky_point(i)
			if not Rect2(12,100,336,360).has_point(p):
				continue
			var active=ids[i]==sky_selected
			var playable=Catalog.is_playable(ids[i])
			draw_circle(p,9 if active else 4,Color(0.6,0.85,1,0.9 if playable or active else 0.35))
			if active:
				draw_arc(p,15,0,TAU,32,Color(0.7,0.9,1,0.8),1,true)
			draw_string(ThemeDB.fallback_font,p+Vector2(8,-8),ids[i],HORIZONTAL_ALIGNMENT_LEFT,-1,12,Color(0.8,0.9,1,0.8))
	if screen=="universe":
		var elapsed=10.0 if reduced_motion else visual_time-chapter_started
		var index=0
		for id in Catalog.MASTER:
			var v=Catalog.direction(id)
			var longitude=atan2(-v.z,v.x)
			var latitude=asin(clampf(v.y,-1.0,1.0))
			var center=Vector2(180+longitude/PI*155,300-latitude/(PI/2)*155)
			var light=clampf((elapsed-index*0.06)/0.8,0,1)
			draw_circle(center,9,Color(0.5,0.8,1,light*0.09))
			draw_circle(center,2.5,Color(0.85,0.95,1,light))
			index+=1
	if screen=="chapter":
		var elapsed=100.0 if reduced_motion else visual_time-chapter_started
		for i in range(edges.size()):
			var edge=edges[i]
			var progress=clampf((elapsed-1.2-float(i)/maxi(1,edges.size())*1.8)/0.55,0,1)
			var a: Vector2=nodes[edge[0]]+Vector2(0,90)
			var b: Vector2=nodes[edge[1]]+Vector2(0,90)
			if progress>0:
				draw_line(a,a.lerp(b,progress),Color(0.4,0.75,1,0.15),7,true)
				draw_line(a,a.lerp(b,progress),Color(0.75,0.92,1,0.9),1.5,true)
		for i in range(stage_count()):
			var light=clampf((elapsed-float(i)/maxi(1,stage_count())*1.2)/0.45,0,1)
			var center: Vector2=nodes[i]+Vector2(0,90)
			for ring in range(4,0,-1):
				draw_circle(center,ring*4,Color(0.5,0.8,1,light*0.045))
			draw_circle(center,3,Color(0.85,0.95,1,light))
	if screen=="map" or screen=="archive":
		for edge in edges:
			var lit=cleared.has(edge[0]+1) and cleared.has(edge[1]+1)
			var a: Vector2=_map_point(edge[0]) if screen=="map" else nodes[edge[0]]+Vector2(0,90)
			var b: Vector2=_map_point(edge[1]) if screen=="map" else nodes[edge[1]]+Vector2(0,90)
			if screen=="archive" or (Rect2(14,115,332,320).has_point(a) and Rect2(14,115,332,320).has_point(b)):
				draw_line(a,b,Color(0.6,0.85,1,0.85 if lit else 0.12),1.5,true)
		if screen=="archive":
			for i in range(stage_count()):
				draw_circle(_map_point(i) if screen=="map" else nodes[i]+Vector2(0,90),3,Color(0.7,0.9,1,1 if cleared.has(i+1) else 0.15))
	if screen=="map" and last_restored>0 and not reduced_motion:
		var age=visual_time-restored_at
		if age<4.0:
			var center=_map_point(last_restored-1)
			var phase=fmod(age,1.0)
			draw_arc(center,22+phase*28,0,TAU,24,Color(0.6,0.9,1,(1-phase)*0.7),1.5,true)
	if screen!="play":
		return
	draw_rect(Rect2(40,70,280,3),Color(0.25,0.35,0.5,0.35))
	draw_rect(Rect2(40,70,280*clampf(hud_progress,0,1),3),Color(0.5,0.9,1,0.9))
	for i in range(2):
		var center=Vector2(168+i*24,624)
		if i<model.taps:
			draw_circle(center,5,Color(0.5,0.95,1))
		else:
			draw_arc(center,5,0,TAU,20,Color(0.5,0.65,0.8,0.6),1.5,true)
	if not reduced_motion:
		var tap_age=visual_time-tap_feedback_at
		if tap_age<0.28:
			var t=clampf(tap_age/0.28,0,1)
			draw_arc(tap_feedback_pos,8+24*t,0,TAU,24,Color(0.85,0.98,1,1-t),2,true)
		if goal_reached_at>=0 and visual_time-goal_reached_at<0.7:
			var glow=1.0-(visual_time-goal_reached_at)/0.7
			draw_rect(Rect2(40,67,280,9),Color(0.55,1,0.85,glow*0.4))
		for i in trails:
			var trail: Array=trails[i]
			var c: Color=COLORS[model.balls[i].kind]
			for j in range(1,trail.size()):
				draw_line(trail[j-1],trail[j],Color(c,0.22*float(j)/trail.size()),1.5,true)
	for w in model.waves:
		var c: Color=COLORS[w.kind]
		var radius: float=maxf(1,w.max*minf(1,w.age/0.35))
		var alpha: float=maxf(0,1-w.age/0.8)
		if w.kind!=4:
			draw_arc(w.p,radius,0,TAU,32,Color(c,alpha*0.15),9,true)
		match w.kind:
			0:
				draw_arc(w.p,radius,0,TAU,32,Color(c,alpha),2,true)
				draw_arc(w.p,radius*0.78,0,TAU,24,Color(c,alpha*0.5),1,true)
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
			4:
				var axis: Vector2=w.direction*radius
				draw_line(w.p-axis,w.p+axis,Color(c,alpha*0.22),18,true)
				draw_line(w.p-axis,w.p+axis,Color(c,alpha),2,true)
			5:
				draw_arc(w.p,radius,0,TAU,6,Color(c,alpha),2,true)
			3:
				for arm in range(3):
					var points=PackedVector2Array()
					for i in range(16):
						var t=i/15.0
						points.append(w.p+Vector2.from_angle(t*TAU+arm*TAU/3-w.age*7)*radius*t)
					draw_polyline(points,Color(c,alpha),2,true)
	for h in model.holes:
		draw_circle(h.p,12,Color(0.02,0.01,0.04))
		for arm in range(4):
			var points=PackedVector2Array()
			for i in range(14):
				var t=i/13.0
				points.append(h.p+Vector2.from_angle(t*TAU+arm*TAU/4-h.age*9)*(12+t*40))
			draw_polyline(points,Color(COLORS[3],0.7*(1-h.age/0.6)),1.5,true)

func _stage_seed() -> int:
	if chapter_id=="Ori" or chapter_id=="Cas":
		return 0
	return (Catalog.MASTER.keys().find(chapter_id)+1)*1000+level

func _sanitize_record(id: String, raw: Variant) -> Dictionary:
	var clean={}
	var clean_grades={}
	var count=Catalog.chapter(id)["levels"].size()
	if raw is Dictionary:
		var stages=raw.get("cleared",{})
		var ratings=raw.get("grades",{})
		if stages is Dictionary:
			for i in range(1,count+1):
				if stages.get(i,false)==true:
					clean[i]=true
					var rating=ratings.get(i,1) if ratings is Dictionary else 1
					clean_grades[i]=clampi(int(rating),1,3) if rating is int or rating is float else 1
	var next=1
	while next<count and clean.has(next):
		next+=1
	return {"unlocked":next,"cleared":clean,"grades":clean_grades}
