extends Control
# Runtime vector atlas prototype. Animation never drives damage or rewards.
const HERO = preload("res://assets/characters/hero_atlas.svg")
const ENEMY = preload("res://assets/monsters/enemy_atlas.svg")
const WEAPONS = preload("res://assets/characters/weapon_atlas.svg")
const WEAPON_IDS = ["cheap_lightstick", "striped_slipper", "selfie_stick", "toy_wood_sword", "rolled_poster", "carton_greatsword", "mechanical_keyboard", "magical_staff", "model_gauntlet", "slime_king_scepter"]
const FOREST = preload("res://assets/backgrounds/ch01/forest.svg")
const Balance = preload("res://balance.gd")
const Illustrated = preload("res://illustrated_art.gd")
const FOREST_FAR = preload("res://assets/backgrounds/ch01/forest_far.svg")
const FOREST_MID = preload("res://assets/backgrounds/ch01/forest_mid.svg")
const FOREST_GROUND = preload("res://assets/backgrounds/ch01/forest_ground.svg")
var art_packs: Dictionary = {}
var forest_layers: Array[Texture2D] = []
const CELL: int = 256
const FORMS: Array[String] = ["base", "cosplay", "awake"]
const ENEMIES: Array[String] = ["slime", "mimic", "dust", "king_1", "king_2", "king_3"]
var model
var hero_frames: SpriteFrames
var enemy_frames: SpriteFrames
var elapsed: float = 0.0
var attack_elapsed: float = 99.0
var hurt_elapsed: float = 99.0
var flash: float = 0.0
var seen: int = 0
var seen_hurt: int = 0
var seen_skill: int = 0
var skill_flash: float = 0.0

static func add_clip(frames: SpriteFrames, texture: Texture2D, clip: StringName, start: int, count: int, fps: float, looping: bool) -> void:
	frames.add_animation(clip)
	frames.set_animation_speed(clip, fps)
	frames.set_animation_loop(clip, looping)
	for i in range(start, start + count):
		var atlas := AtlasTexture.new()
		atlas.atlas = texture
		atlas.region = Rect2((i % 6) * CELL, floori(float(i) / 6.0) * CELL, CELL, CELL)
		atlas.filter_clip = true
		frames.add_frame(clip, atlas)

static func build_hero_frames(packs: Dictionary = {}) -> SpriteFrames:
	var frames := SpriteFrames.new()
	frames.remove_animation("default")
	for f in range(FORMS.size()):
		var prefix: String = FORMS[f]
		var texture: Texture2D = packs[prefix]["texture"] if packs.has(prefix) else HERO
		var start: int = 0 if packs.has(prefix) else f * 18
		add_clip(frames, texture, prefix + "_idle", start, 6, 6.0, true)
		add_clip(frames, texture, prefix + "_attack", start + 6, 8, 16.0, false)
		add_clip(frames, texture, prefix + "_hit", start + 14, 4, 12.0, false)
	return frames

static func build_enemy_frames() -> SpriteFrames:
	var frames := SpriteFrames.new()
	frames.remove_animation("default")
	for i in range(ENEMIES.size()):
		add_clip(frames, ENEMY, ENEMIES[i], i * 6, 6, 6.0, true)
	return frames

func _ready() -> void:
	for form in FORMS:
		var pack: Dictionary = Illustrated.load_form(form)
		if not pack.is_empty():
			art_packs[form] = pack
	hero_frames = build_hero_frames(art_packs)
	forest_layers = [
		Illustrated.load_background("forest_far", FOREST_FAR),
		Illustrated.load_background("forest_mid", FOREST_MID),
		Illustrated.load_background("forest_ground", FOREST_GROUND)
	]
	enemy_frames = build_enemy_frames()
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	clip_contents = true

func _process(delta: float) -> void:
	if model == null:
		return
	delta = minf(delta, 0.25)
	elapsed += delta
	attack_elapsed += delta
	hurt_elapsed += delta
	flash = maxf(0.0, flash - delta)
	skill_flash = maxf(0.0, skill_flash - delta)
	if seen_skill != model.skill_id:
		seen_skill = model.skill_id
		skill_flash = 0.6
	if seen != model.hit_id:
		seen = model.hit_id
		# The model already applied the hit: start at the contact frame, never replay damage.
		attack_elapsed = 3.0 / 16.0
		flash = 0.24
	if seen_hurt != model.hurt_id:
		seen_hurt = model.hurt_id
		hurt_elapsed = 0.0
	queue_redraw()

func clip_texture(frames: SpriteFrames, clip: StringName, seconds: float) -> Texture2D:
	var count: int = frames.get_frame_count(clip)
	var index: int = floori(maxf(0.0, seconds) * frames.get_animation_speed(clip))
	index = index % count if frames.get_animation_loop(clip) else mini(index, count - 1)
	return frames.get_frame_texture(clip, index)

func draw_sprite(frames: SpriteFrames, clip: StringName, time: float, foot: Vector2, extent: float, tint: Color = Color.WHITE) -> void:
	var tex: Texture2D = clip_texture(frames, clip, time)
	var scale_factor: float = extent / CELL
	var rect := Rect2(foot - Vector2(128, 220) * scale_factor, Vector2.ONE * extent)
	draw_texture_rect(tex, rect, false, tint)

func draw_weapon(foot: Vector2, extent: float, action: String, time: float, awake: bool, form: String = "base") -> void:
	var id: String = str(model.equipment.equipped_definition().get("id", WEAPON_IDS[0]))
	var index: int = WEAPON_IDS.find(id)
	if index < 0:
		index = 0
	var n: int = 0
	var angle: float = 0.0
	var tilt: float = 0.0
	var bob: float = 0.0
	if action == "attack":
		n = mini(7, floori(time * 16.0))
		angle = [-28, -53, -36, 16, 49, 36, 15, 0][n]
		tilt = [-3, -5, 1, 7, 9, 5, 2, 0][n]
	elif action == "hit":
		n = mini(3, floori(time * 12.0))
		angle = [-12, -8, 4, 0][n]
		tilt = [-9, -6, -2, 0][n]
	else:
		n = floori(time * 6.0) % 6
		angle = [-2, 0, 2, 3, 1, 0][n]
		bob = [0, -1, -2, -1, 0, 1][n]
	var arm_pivot := Vector2(156, 133)
	var body_pivot := Vector2(123, 219)
	var hand: Vector2 = arm_pivot + (Vector2(185, 147) - arm_pivot).rotated(deg_to_rad(angle))
	hand = body_pivot + (hand + Vector2(0, bob) - body_pivot).rotated(deg_to_rad(tilt))
	if art_packs.has(form):
		var frame_index: int = n + (6 if action == "attack" else 14 if action == "hit" else 0)
		var anchor: Dictionary = art_packs[form]["anchors"][frame_index]
		hand = Vector2(float(anchor["x"]), float(anchor["y"]))
		angle = float(anchor["angle"])
		tilt = 0.0
	var scale_factor: float = extent / CELL
	var hand_world: Vector2 = foot + (hand - Vector2(128, 220)) * scale_factor
	var weapon_scale: float = extent * 0.34 / 128.0
	draw_set_transform(hand_world, deg_to_rad(angle + tilt), Vector2.ONE * weapon_scale)
	draw_texture_rect_region(WEAPONS, Rect2(-29, -99, 128, 128), Rect2((index % 5) * 128, floori(float(index) / 5.0) * 128, 128, 128), Color("#e8cfff") if awake else Color.WHITE)
	draw_set_transform(Vector2.ZERO)

func draw_shadow(foot: Vector2, width: float) -> void:
	draw_set_transform(foot + Vector2(0, 2), 0.0, Vector2(1.0, 0.22))
	draw_circle(Vector2.ZERO, width * 0.5, Color(0.18, 0.23, 0.24, 0.28))
	draw_set_transform(Vector2.ZERO)

func _draw() -> void:
	if model == null or hero_frames == null:
		return
	var s: Vector2 = size
	if s.x <= 0 or s.y <= 0:
		return
	var awake: bool = model.awakened > 0.0
	# Keep background aspect ratio; crop the sky/forest rather than stretching artwork.
	var source: Vector2 = FOREST.get_size()
	var crop_height: float = minf(source.y, source.x * s.y / s.x)
	var crop_width: float = minf(source.x, source.y * s.x / s.y)
	var crop := Rect2((source.x - crop_width) * 0.5, source.y - crop_height, crop_width, crop_height)
	# Each layer uses the same vertical framing. Camera sway is bounded by
	# the source crop margin, so no uncovered edge or tile seam is exposed.
	if forest_layers.size() == 3:
		for layer in range(3):
			var layer_crop: Rect2 = crop
			var spare: float = maxf(0.0, (source.x - crop_width) * 0.5)
			layer_crop.position.x += minf(spare, 24.0 * float(layer + 1)) * sin(elapsed * 0.18)
			draw_texture_rect_region(forest_layers[layer], Rect2(Vector2.ZERO, s), layer_crop)
	else:
		draw_texture_rect_region(FOREST, Rect2(Vector2.ZERO, s), crop)
	# Subtle moving foreground motes; do not obscure actors or bake effects into sprites.
	for i in range(8):
		var mote := Vector2(fposmod(float(i) * 97.0 + elapsed * (9.0 + i), s.x), s.y * (0.19 + 0.07 * (i % 5)) + sin(elapsed * 0.9 + i) * 8.0)
		draw_circle(mote, 2.0 + float(i % 3), Color(1.0, 0.91, 0.67, 0.38))
	if awake:
		draw_rect(Rect2(Vector2.ZERO, s), Color(0.21, 0.10, 0.35, 0.18))
	var base_y: float = s.y * 0.84
	var p := Vector2(s.x * 0.26, base_y)
	var e := Vector2(s.x * 0.72 + flash * 32.0, base_y)
	var hero_size: float = minf(s.y * 1.08, s.x * 0.43)
	var enemy_size: float = minf(s.y * (1.16 if model.is_boss() else 0.85), s.x * (0.51 if model.is_boss() else 0.34))
	draw_shadow(p, hero_size * 0.40)
	if awake:
		draw_circle(p - Vector2(0, hero_size * 0.42), hero_size * 0.36, Color(0.65, 0.25, 1.0, 0.18))
		draw_arc(p - Vector2(0, hero_size * 0.42), hero_size * 0.35, elapsed, elapsed + TAU, 48, Color(0.89, 0.70, 1.0, 0.8), 3.0)
	var form: String = "awake" if awake else "cosplay" if model.growth.level >= 30 else "base"
	var action: String = "hit" if hurt_elapsed < 4.0 / 12.0 else "attack" if attack_elapsed < 8.0 / 16.0 else "idle"
	var time: float = hurt_elapsed if action == "hit" else attack_elapsed if action == "attack" else elapsed
	# Windup for regular attacks ahead of their known deterministic model clock.
	var interval: float = model.attack_interval()
	if action == "idle" and not model.completed and model.attack_clock >= maxf(0.0, interval - 0.18):
		action = "attack"
		time = minf(2.0 / 16.0, maxf(0.0, model.attack_clock - (interval - 0.18)))
	draw_sprite(hero_frames, form + "_" + action, time, p, hero_size)
	draw_weapon(p, hero_size, action, time, awake, form)
	if model.completed:
		draw_string(ThemeDB.fallback_font, Vector2(s.x * 0.52, s.y * 0.40), "CLEAR!", HORIZONTAL_ALIGNMENT_LEFT, -1, 30, Color("#fff1a3"))
		return
	draw_shadow(e, enemy_size * 0.51)
	var enemy: String = "king_" + str(model.phase) if model.is_boss() else ENEMIES[(model.encounter_stage() - 1) % 3]
	if model.warning > 0.0:
		draw_arc(e - Vector2(0, enemy_size * 0.08), enemy_size * 0.37, 0, TAU, 48, Color("#f6a34b"), 5.0)
	draw_sprite(enemy_frames, enemy, elapsed, e, enemy_size, Color(1.0, 0.79, 0.75) if flash > 0.12 else Color.WHITE)
	for i in range(model.mini_count):
		var mini_foot := e + Vector2(-enemy_size * (0.37 + 0.20 * i), 5)
		draw_shadow(mini_foot, enemy_size * 0.14)
		draw_sprite(enemy_frames, "slime", elapsed + 0.13 * i, mini_foot, enemy_size * 0.35)
	if flash > 0.0:
		var impact: Vector2 = e - Vector2(0, enemy_size * 0.30)
		if model.mini_count > 0:
			impact.x -= enemy_size * 0.37
		var family: String = str(model.equipment.equipped_definition().get("family", "idol"))
		var color: Color = Color("#eec9ff") if awake else Color("#f381c9") if family == "idol" else Color("#89dce8") if family == "gaming" else Color("#e4ba7e") if family == "chuunibyou" else Color("#b3d5f1") if family == "model" else Color("#e5a3f3")
		if family == "gaming" or family == "anime":
			draw_line(p - Vector2(0, hero_size * 0.38), impact, color, 3.0, true)
		elif family == "model":
			draw_arc(impact, 25.0 + 60.0 * (0.24 - flash), 0, TAU, 24, color, 3.0, true)
		draw_arc(impact, 15.0 + 25.0 * flash, -1.1, 1.1, 20, color, 5.0, true)
		for i in range(3):
			var direction := Vector2.from_angle(-0.7 + i * 0.7)
			draw_line(impact + direction * 18.0, impact + direction * 34.0, color, 3.0, true)
		draw_string(ThemeDB.fallback_font, impact + Vector2(-20, -34 - (0.24 - flash) * 70.0), str(int(model.last_hit)), HORIZONTAL_ALIGNMENT_LEFT, -1, 24, Color.WHITE)
	if skill_flash > 0.0 and model.last_skill >= 0:
		var skill_color: Color = [Color("#f3c38e"), Color("#b993ff"), Color("#ff9fd5"), Color("#c8e8ff")][model.last_skill]
		var radius: float = 30.0 + (0.6 - skill_flash) * 100.0
		draw_arc(e - Vector2(0, enemy_size * 0.26), radius, 0, TAU, 36, skill_color, 4.0, true)
		draw_string(ThemeDB.fallback_font, Vector2(s.x * 0.36, 26), str(model.skills.definitions[model.last_skill]["label"]), HORIZONTAL_ALIGNMENT_LEFT, -1, 22, skill_color)
	if hurt_elapsed < 0.3 and model.defense.last_guard != "":
		draw_arc(p - Vector2(0, hero_size * 0.32), hero_size * 0.28, -1.7, 1.7, 24, Color("#93dcff"), 5.0, true)
