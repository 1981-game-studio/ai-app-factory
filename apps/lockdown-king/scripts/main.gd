extends Node2D
## Prototype: shared BFS, fixed tick, no external assets.
const CELL_CAPACITY: int = 20
const AGENT_ART = preload("res://assets/art/agents-directional.png")
const FLOOR_ART = preload("res://assets/art/floor.png")
const HERO_ART = preload("res://assets/art/control-room.png")
const WALL_ART = preload("res://assets/art/wall.png")
const CONSOLE_ART = preload("res://assets/art/console.png")
const DOOR_ART = preload("res://assets/art/door.png")
var waiting: int = 0
var peak_waiting: int = 0
const STAGE_COUNT: int = 10
const W: int = 13
const H: int = 15
const TILE: float = 50.0
const ORIGIN := Vector2(35, 246)
const TICK: float = 0.05
const DIRS: Array[Vector2i] = [Vector2i.LEFT, Vector2i.RIGHT, Vector2i.UP, Vector2i.DOWN]
const NONE := Vector2i(-1, -1)
const BG := Color("101a26")
const FLOOR := Color("35495b")
const WALL := Color("172633")
const CYAN := Color("67d9f5")
const GREEN := Color("80e5ad")
const GOLD := Color("ffc866")
const RED := Color("ff796f")
const WHITE := Color("eef5fa")
const MUTED := Color("a7b9cc")
const DOOR_COLORS: Array[Color] = [Color("67d9f5"), Color("ffc866"), Color("ba9bff"), Color("67d9f5"), Color("67d9f5")]

class Agent:
	var cell: Vector2i
	var next_cell: Vector2i
	var progress: float = 0.0
	var speed: float
	var offset: Vector2
	var visual_offset: Vector2 = Vector2.ZERO
	var group: int
	var kind: int # 0 survivor, 1 zombie, 2 rescued
	var exposure: float = 0.0
	var zombie_type: int = 0
	var facing: int = 0
	func _init(c: Vector2i, k: int, n: int) -> void:
		cell = c
		next_cell = c
		kind = k
		group = n % 9
		speed = (3.2 if k == 0 else 2.8) + float(n % 7) * 0.05
		offset = Vector2(float(n % 5 - 2) * 6.0, float(int(n / 5) % 5 - 2) * 6.0)
	func pos() -> Vector2:
		return Vector2(cell).lerp(Vector2(next_cell), progress) + offset / 50.0

var vent_warned: bool = false
var wave_done: bool = true
var power_done: bool = true
var power_left: float = 0.0
var door_hp: float = 100.0
var repair_uses: int = 0
var broken: bool = false
var warned: bool = false
var stage: int = 1
var config: Dictionary = {}
var rows: Array = []
var doors: Array[Vector2i] = []
var door_state: Array[int] = [] # 0 shut, 1 open, 2 closing
var agents: Array[Agent] = []
var exit_cell: Vector2i
var lure_cell: Vector2i
var human_total: int = 0
var rescued: int = 0
var infected: int = 0
var time_left: float = 0.0
var lure_left: float = 0.0
var lure_uses: int = 0
var state: String = "READY"
var notice: String = ""
var notice_left: float = 0.0
var accumulator: float = 0.0
var refresh_left: float = 0.0
var field_dirty: bool = true
var human_field: Dictionary = {}
var zombie_field: Dictionary = {}
var lure_fields: Array = []
var traps: Array = []
var gate_hp: Array[float] = []
var door_anim: Array[float] = []
var alert_text: String = ""
var alert_left: float = 0.0
var alert_key: String = ""
var sound_enabled: bool = true
var music_enabled: bool = true
var haptic_enabled: bool = true
var master_volume: int = 60
var settings_return: String = "HOME"
var settings_ok: bool = true
var settings_path: String = "user://settings_v1.cfg"
var music_player: AudioStreamPlayer
var player: AudioStreamPlayer
var font: Font = ThemeDB.fallback_font
var scores: Dictionary = {}
const UPGRADE_COSTS: Array[int] = [100, 180, 260]
const COIN_CAP: int = 999999
var coins: int = 0
var stars: Dictionary = {}
var missions: Dictionary = {}
var claimed: Dictionary = {}
var power_level: int = 0
var emergency_used: bool = false
var manual_power: int = 0
var result_stars: int = 0
const MISSION_NAMES = ["NO EMERGENCY LOCK", "ONE LURE MAX", "75% TIME LEFT", "NO MANUAL POWER", "NO REPAIRS", "NO EMERGENCY LOCK", "NO REPAIRS", "ONE LURE MAX", "NO MANUAL POWER", "NO EMERGENCY LOCK"]
var gate_level: int = 0
var lure_level: int = 0
var last_reward: int = 0
var rewarded: bool = false
var shop_note: String = ""
var save_path: String = "user://campaign_v1.cfg"
var save_ok: bool = true
var game_mode: String = "campaign"
var daily_day: int = 0
var daily_claim: int = 0
var endless_round: int = 1
var endless_best: int = 0
const STAGE_NAMES: Array[String] = ["Quarantine", "Reverse Route", "Mass Evacuation", "Blackout", "Breach Alert", "Double Quarantine", "Twin Corridors", "Cross Sector", "Power Crisis", "Final Lockdown"]

func _ready() -> void:
	player = AudioStreamPlayer.new()
	add_child(player)
	music_player = AudioStreamPlayer.new()
	add_child(music_player)
	var ambient: AudioStreamWAV = preload("res://assets/audio/ambient.wav").duplicate() as AudioStreamWAV
	ambient.loop_mode = AudioStreamWAV.LOOP_FORWARD
	ambient.loop_begin = 0
	ambient.loop_end = 128000
	music_player.stream = ambient
	read_settings()
	read_progress()
	load_stage(1)
	state = "HOME"
	sync_audio()

func cell_of(v: Array) -> Vector2i:
	return Vector2i(int(v[0]), int(v[1]))

var bursts: Array[Dictionary] = []

func burst(cell: Vector2i, color: Color) -> void:
	# A crowd can reach the same exit on a single tick.
	if not bursts.is_empty() and bursts.back().cell == cell and bursts.back().age < 0.09:
		return
	bursts.append({"cell": cell, "color": color, "age": 0.0})

func draw_bursts() -> void:
	for effect in bursts:
		var t: float = effect.age / 0.55
		var p := center(effect.cell)
		var ink: Color = effect.color
		if state in ["LOST", "WON"]:
			if state == "LOST" and not broken:
				continue
			if ink != (GREEN if state == "WON" else RED):
				continue
			p = Vector2(100, 580)
		ink.a = 1.0 - t
		if effect.color == GREEN:
			p.y -= t * 26
			draw_rect(Rect2(p - Vector2(9, 3), Vector2(18, 6)), ink)
			draw_rect(Rect2(p - Vector2(3, 9), Vector2(6, 18)), ink)
		else:
			for i in range(10):
				var ray := Vector2.RIGHT.rotated(i * TAU / 10)
				var tip := p + ray * (8 + 30 * t)
				if effect.color == RED:
					tip.y += 28 * t * t
				draw_line(tip, tip + ray * 8, ink, 4 if effect.color == RED else 2)

func load_stage(n: int, mode: String = "campaign") -> void:
	game_mode = mode
	bursts.clear()
	device_used = false
	device_ticks = 0
	emergency_used = false
	manual_power = 0
	result_stars = 0
	waiting = 0
	peak_waiting = 0
	stage = clampi(n, 1, STAGE_COUNT)
	var path := "res://data/stages/stage_%d.json" % stage
	var raw: Variant = JSON.parse_string(FileAccess.get_file_as_string(path))
	if not raw is Dictionary:
		push_error("Invalid stage: " + path)
		state = "ERROR"
		return
	config = raw as Dictionary
	if mode == "endless":
		var tier: int = endless_tier()
		config["duration"] = maxf(35.0, roundf(float(config["duration"]) * (1.0 - tier * 0.10)))
		if float(config.get("pressure_rate", 0.0)) > 0.0:
			config["pressure_rate"] = float(config["pressure_rate"]) * (1.0 + tier * 0.15)
	rows = config["rows"]
	doors.clear()
	door_state.clear()
	door_anim.clear()
	alert_text = ""
	alert_left = 0.0
	alert_key = ""
	for d in config["doors"]:
		doors.append(cell_of(d))
		# JSON numbers are floats and Array.has compares Variant types.
		door_state.append(1 if config["open_doors"].has(float(doors.size() - 1)) else 0)
	for value in door_state:
		door_anim.append(0.0 if value == 1 else 1.0)
	exit_cell = cell_of(config["exit"])
	lure_cell = cell_of(config["lure"])
	traps = config.get("traps", [{"center": config["lure"], "door": 0 if stage == 2 else 1}])
	gate_hp.clear()
	for t in traps:
		gate_hp.append(max_hp())
	human_total = int(config["human_count"])
	agents.clear()
	var human_spawns: Array = config["human_spawns"]
	var extra_spawns: Array = config["extra_human_spawns"]
	for i in range(human_total):
		var spawns: Array = extra_spawns if not extra_spawns.is_empty() and i >= human_total * 0.6 else human_spawns
		agents.append(Agent.new(cell_of(spawns[i % spawns.size()]), 0, i))
	var zs: Array = config["zombie_spawns"]
	for i in range(int(config.get("initial_zombie_count", config["zombie_count"]))):
		spawn_zombie(cell_of(zs[i % zs.size()]), i)
	vent_warned = false
	wave_done = int(config.get("wave_count", 0)) == 0
	power_done = float(config.get("power_duration", 0.0)) <= 0.0
	power_left = 0.0
	door_hp = max_hp()
	last_reward = 0
	rewarded = false
	repair_uses = int(config.get("repair_uses", 0))
	broken = false
	warned = false
	rescued = 0
	infected = 0
	time_left = float(config["duration"])
	lure_left = 0.0
	lure_uses = 2
	state = "READY"
	accumulator = 0.0
	refresh_left = 0.0
	field_dirty = true
	notice = ""
	notice_left = 0.0
	queue_redraw()

func spawn_zombie(c: Vector2i, n: int, forced: int = -1) -> void:
	var a := Agent.new(c, 1, n)
	var brute_every: int = int(config.get("brute_every", 0))
	var runner_every: int = int(config.get("runner_every", 0))
	var giant_every: int = int(config.get("giant_every", 0))
	if forced == 3:
		a.zombie_type = 3
		a.speed = 3.2 + float(n % 7) * 0.05
	elif giant_every > 0 and n % giant_every == 0:
		a.zombie_type = 4
		a.speed = 2.1 + float(n % 7) * 0.05
	elif brute_every > 0 and n % brute_every == 0:
		a.zombie_type = 2
		a.speed = 2.1 + float(n % 7) * 0.05
	elif runner_every > 0 and n % runner_every == 0:
		a.zombie_type = 1
		a.speed = 4.4 + float(n % 7) * 0.05
	agents.append(a)

func passable(c: Vector2i) -> bool:
	if c.x < 0 or c.x >= W or c.y < 0 or c.y >= H:
		return false
	if str(rows[c.y]).substr(c.x, 1) == "#":
		return false
	var index := doors.find(c)
	return index < 0 or door_state[index] == 1

func bfs(targets: Array[Vector2i]) -> Dictionary:
	var result: Dictionary = {}
	var queue: Array[Vector2i] = []
	for target in targets:
		if passable(target) and not result.has(target):
			result[target] = 0
			queue.append(target)
	var head: int = 0
	while head < queue.size():
		var c := queue[head]
		head += 1
		for direction in DIRS:
			var p := c + direction
			if passable(p) and not result.has(p):
				result[p] = int(result[c]) + 1
				queue.append(p)
	return result

func update_fields() -> void:
	var exits: Array[Vector2i] = [exit_cell]
	human_field = bfs(exits)
	var targets: Array[Vector2i] = []
	if lure_left > 0.0:
		lure_fields.clear()
		for t in traps:
			var fields: Array[Dictionary] = []
			for j in range(9):
				var goal := cell_of(t["center"]) + Vector2i(j % 3 - 1, int(j / 3) - 1)
				var goals: Array[Vector2i] = [goal]
				fields.append(bfs(goals))
			lure_fields.append(fields)
			targets.append(cell_of(t["center"]))
	else:
		for a in agents:
			if a.kind == 0 and not targets.has(a.cell):
				targets.append(a.cell)
	zombie_field = bfs(targets)
	field_dirty = false
	refresh_left = 0.25

func toggle_door(i: int) -> void:
	if state != "RUNNING" or i < 0 or i >= doors.size():
		return
	if broken or power_left > 0.0:
		show_notice("POWER OFF - RESTORE POWER")
		return
	if door_state[i] == 1:
		door_state[i] = 2
	else:
		door_state[i] = 1
	field_dirty = true
	play_cue(false)
	show_notice("DOOR %s  %s" % [char(65 + i), "OPEN" if door_state[i] == 1 else "CLOSING"])

func settle_doors() -> void:
	for i in range(doors.size()):
		if door_state[i] != 2:
			continue
		var occupied := false
		for a in agents:
			if a.kind != 2 and (a.cell == doors[i] or a.next_cell == doors[i]):
				occupied = true
				break
		if not occupied:
			door_state[i] = 0
			burst(doors[i], GOLD)
			field_dirty = true

func choose_next(a: Agent, field: Dictionary) -> Vector2i:
	var best := a.cell
	var best_dist: int = int(field.get(a.cell, 100000))
	for direction in DIRS:
		var candidate := a.cell + direction
		var dist: int = int(field.get(candidate, 100000))
		if passable(candidate) and dist < best_dist:
			best = candidate
			best_dist = dist
	# A closing door is not a legal destination. Its occupants must leave.
	if best == a.cell and not passable(a.cell):
		for direction in DIRS:
			if passable(a.cell + direction):
				return a.cell + direction
	return best

func nearest_lure_field(a: Agent) -> Dictionary:
	var best: Dictionary = {}
	var best_dist: int = 100001
	for fields in lure_fields:
		var field: Dictionary = fields[a.group]
		var dist: int = int(field.get(a.cell, 100000))
		if dist < best_dist:
			best = field
			best_dist = dist
	return best

func move_agent(a: Agent, dt: float, occupancy: Dictionary) -> void:
	if a.kind == 2:
		return
	if a.next_cell == a.cell:
		var field: Dictionary = human_field if a.kind == 0 else (nearest_lure_field(a) if lure_left > 0.0 and not lure_fields.is_empty() else zombie_field)
		var candidate := choose_next(a, field)
		if candidate == a.cell:
			return
		if int(occupancy.get(candidate, 0)) >= CELL_CAPACITY:
			waiting += 1
			return
		var direction: Vector2i = candidate - a.cell
		a.facing = 1 if direction == Vector2i.LEFT else (2 if direction == Vector2i.RIGHT else (3 if direction == Vector2i.UP else 0))
		a.next_cell = candidate
		occupancy[candidate] = int(occupancy.get(candidate, 0)) + 1
	var rush := device_ticks > 0 and a.kind == 0 and sector_device() == Device.RUSH
	a.progress += a.speed * dt * (1.5 if rush else 1.0)
	if a.progress >= 1.0:
		occupancy[a.cell] = int(occupancy.get(a.cell, 0)) - 1
		a.cell = a.next_cell
		a.progress = 0.0

func trap_index() -> int:
	return 0 if stage == 2 else 1

func emergency() -> void:
	if state != "RUNNING" or power_left > 0.0 or emergency_used:
		return
	var open_gate := false
	for t in traps:
		if door_state[int(t["door"])] == 1:
			open_gate = true
	if not open_gate:
		return
	emergency_used = true
	for t in traps:
		var i: int = int(t["door"])
		if door_state[i] == 1:
			toggle_door(i)
	show_alert("EMERGENCY LOCKDOWN", "emergency")

func support() -> void:
	if state != "RUNNING":
		return
	if power_left > 0.0:
		manual_power += 1
		power_left = 0.0
		show_notice("POWER RESTORED")
	elif float(config.get("pressure_rate", 0.0)) > 0.0 and repair_uses > 0 and door_hp < max_hp() - 0.1 and not broken:
		repair_uses -= 1
		gate_hp[gate_hp.find(gate_hp.min())] = max_hp()
		door_hp = float(gate_hp.min())
		show_notice("TRAP GATE REPAIRED")

func update_events(dt: float) -> void:
	var elapsed: float = float(config["duration"]) - time_left
	if power_left > 0.0:
		power_left = maxf(0.0, power_left - dt)
		if power_left == 0.0:
			show_notice("AUTO POWER RESTORED")
	if bool(config.get("vent_wave", false)) and not wave_done and not vent_warned and elapsed + 0.000001 >= float(config.get("wave_at", 0)) - 2.0:
		vent_warned = true
		show_alert("VENT ACTIVITY DETECTED", "vent_warning")
	if not wave_done and elapsed + 0.000001 >= float(config.get("wave_at", 0)):
		wave_done = true
		var spawns: Array = config["wave_spawns"]
		for i in range(int(config["wave_count"])):
			spawn_zombie(cell_of(spawns[i % spawns.size()]), i, 3 if bool(config.get("vent_wave", false)) else -1)
		field_dirty = true
		show_notice("CRAWLERS ENTERED THROUGH VENTS" if bool(config.get("vent_wave", false)) else "ADDITIONAL INFECTED DETECTED")
		show_alert("VENT BREACH" if bool(config.get("vent_wave", false)) else "ADDITIONAL INFECTED", "wave")
	if not power_done and not warned and elapsed + 0.000001 >= float(config.get("power_at", 0)) - 2.0:
		warned = true
		show_notice("WARNING - BLACKOUT IMMINENT")
		show_alert("BLACKOUT IMMINENT", "warning")
	if not power_done and elapsed + 0.000001 >= float(config.get("power_at", 0)):
		power_done = true
		power_left = maxf(0.5, float(config["power_duration"]) - 0.5 * power_level)
		show_notice("BLACKOUT - RESTORE POWER")
		show_alert("BLACKOUT", "blackout")
	var rate: float = float(config.get("pressure_rate", 0.0))
	if rate > 0.0 and not (device_ticks > 0 and sector_device() == Device.SHIELD):
		for i in range(traps.size()):
			var t: Dictionary = traps[i]
			var gate: int = int(t["door"])
			if door_state[gate] != 0:
				continue
			var pressure := false
			var giant := false
			for a in agents:
				if in_trap(a, t) and (not config.has("traps") or a.zombie_type in [2,4]):
					pressure = true
					if a.zombie_type == 4:
						giant = true
						break
			if not pressure:
				continue
			gate_hp[i] = maxf(0.0, gate_hp[i] - rate * dt * (1.25 if giant else 1.0))
			if gate_hp[i] <= 0.0:
				broken = true
				burst(doors[gate], RED)
				door_state[gate] = 1
				field_dirty = true
				state = "LOST"
				show_notice("TRAP GATE DESTROYED")
				show_alert("GATE DESTROYED", "breach")
				break
		door_hp = float(gate_hp.min())

func tick(dt: float) -> void:
	if state != "RUNNING":
		return
	time_left = maxf(0.0, time_left - dt)
	update_events(dt)
	if state != "RUNNING":
		return
	var previous_lure := lure_left
	lure_left = maxf(0.0, lure_left - dt)
	if previous_lure > 0.0 and lure_left <= 0.0:
		field_dirty = true
		show_notice("LURE EXPIRED")
	refresh_left -= dt
	if field_dirty or refresh_left <= 0.0:
		update_fields()
	waiting = 0
	var occupancy: Dictionary = {}
	for a in agents:
		if a.kind == 2:
			continue
		occupancy[a.cell] = int(occupancy.get(a.cell, 0)) + 1
		if a.next_cell != a.cell:
			occupancy[a.next_cell] = int(occupancy.get(a.next_cell, 0)) + 1
	for a in agents:
		move_agent(a, dt, occupancy)
	peak_waiting = maxi(peak_waiting, waiting)
	settle_doors()
	device_ticks = maxi(0, device_ticks - 1)
	# Bucketed contact checks: no all-pairs scan.
	var buckets: Dictionary = {}
	for a in agents:
		if a.kind == 1:
			var p := Vector2i(a.pos().round())
			if not buckets.has(p):
				buckets[p] = []
			buckets[p].append(a)
	for a in agents:
		if a.kind != 0:
			continue
		if a.cell == exit_cell:
			a.kind = 2
			rescued += 1
			burst(exit_cell, GREEN)
			continue
		var close := false
		var p := Vector2i(a.pos().round())
		for y in range(-1, 2):
			for x in range(-1, 2):
				for z in buckets.get(p + Vector2i(x, y), []):
					if a.pos().distance_to(z.pos()) < 0.58 and (a.cell == z.cell or (passable(a.cell) and passable(z.cell) and (a.cell - z.cell).length_squared() == 1)):
						close = true
						break
				if close:
					break
			if close:
				break
		a.exposure = a.exposure + dt if close else maxf(0.0, a.exposure - dt * 2.0)
		if a.exposure >= 0.35:
			a.kind = 1
			a.speed = 2.8
			infected += 1
			field_dirty = true
			show_alert("SURVIVOR INFECTED", "infection")
	if door_hp < 35.0 and not broken and alert_key != "hp" and alert_left <= 0.0:
		show_alert("GATE HP CRITICAL", "hp")
	animate_visuals(dt)
	if rescued == human_total and count_isolated() == int(config["zombie_count"]) and all_traps_closed() and wave_done and not broken:
		state = "WON"
		record_win()
	elif infected > 0 or time_left <= 0.0:
		state = "LOST"
	# Prototype deliberately requires perfect evacuation to emphasize timing.

func play_cue(warning: bool) -> void:
	if not sound_enabled or player == null or master_volume == 0:
		return
	player.stream = preload("res://assets/audio/alert.wav") if warning else preload("res://assets/audio/door.wav")
	player.play()

func show_alert(message: String, key: String) -> void:
	if alert_key == key and alert_left > 0.0:
		return
	alert_text = message
	alert_key = key
	alert_left = 2.2
	play_cue(true)
	if haptic_enabled and OS.has_feature("mobile"):
		Input.vibrate_handheld(70)

# Visual-only crowd spacing. No changes to navigation, contact or passability.
func animate_visuals(dt: float) -> void:
	for i in range(doors.size()):
		var target: float = 0.0 if door_state[i] == 1 else (0.7 if door_state[i] == 2 else 1.0)
		door_anim[i] = move_toward(door_anim[i], target, dt * 4.0)
	var buckets: Dictionary = {}
	for a in agents:
		if a.kind == 2:
			continue
		var key := Vector2i(a.pos().round())
		if not buckets.has(key):
			buckets[key] = []
		buckets[key].append(a)
	for group in buckets.values():
		for i in range(group.size()):
			var a: Agent = group[i]
			var angle: float = float(i) * 2.3999632297
			var radius: float = 0.0 if group.size() == 1 else 14.0 * sqrt((float(i) + 0.5) / float(group.size()))
			a.visual_offset = a.visual_offset.lerp(Vector2(cos(angle), sin(angle)) * radius, 0.45)
	alert_left = maxf(0.0, alert_left - dt)

func _process(delta: float) -> void:
	for i in range(bursts.size() - 1, -1, -1):
		bursts[i].age += delta
		if bursts[i].age >= 0.55:
			bursts.remove_at(i)
	sync_audio()
	if state == "RUNNING":
		accumulator += minf(delta, 0.25)
		while accumulator >= TICK and state == "RUNNING":
			tick(TICK)
			accumulator -= TICK
	notice_left = maxf(0.0, notice_left - delta)
	queue_redraw()

func show_notice(message: String) -> void:
	notice = message
	notice_left = 2.5

enum Device { LURE, RUSH, SHIELD }
const DEVICE_RECT := Rect2(305, 16, 190, 62)
const DEVICE_NAMES := ["LURE +4s", "RUSH 1.5x", "SHIELD"]
var device_used := false
var device_ticks := 0

func sector_device() -> int:
	if stage in [1, 2, 4]:
		return Device.LURE
	if stage in [3, 6, 8]:
		return Device.RUSH
	return Device.SHIELD

func activate_device() -> void:
	if state != "RUNNING" or device_used:
		return
	var device := sector_device()
	if device == Device.LURE:
		if lure_left <= 0:
			show_notice("ACTIVATE LURE FIRST")
			return
		lure_left += 4.0
	else:
		device_ticks = 80
	device_used = true
	play_cue(false)
	show_notice(["LURE EXTENDED +4s", "EVACUATION SPEED x1.5", "GATES PROTECTED"][device])

func draw_device() -> void:
	var device := sector_device()
	var ink: Color = SECTOR_COLORS[stage - 1]
	var label := "1 USE" if device == Device.LURE else "4s / 1 USE"
	if device_ticks > 0:
		label = "%.1fs" % (device_ticks * TICK)
	elif device_used:
		label = "USED"
		ink = MUTED
	elif device == Device.LURE and state == "RUNNING" and lure_left <= 0:
		label = "NEEDS LURE"
		ink = MUTED
	panel(DEVICE_RECT, Color("203449"), ink, 9)
	centered(DEVICE_NAMES[device], Vector2(400, 42), 20, ink)
	centered(label, Vector2(400, 66), 16, WHITE)
	if device_ticks > 0:
		draw_rect(Rect2(314, 71, 172.0 * device_ticks / 80, 3), ink)

func use_lure() -> void:
	if state == "RUNNING" and lure_uses > 0 and lure_left <= 0.0:
		lure_uses -= 1
		lure_left = lure_duration()
		field_dirty = true
		show_notice("LURE ACTIVE - WAIT, THEN SEAL")

func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and event.pressed:
		handle_press(get_global_mouse_position())
	elif event is InputEventKey and event.pressed and not event.echo:
		match event.keycode:
			KEY_SPACE: handle_press(Vector2(360, 1065))
			KEY_R:
				if state in ["READY", "RUNNING", "PAUSED", "WON", "LOST"]:
					if game_mode == "endless":
						begin_endless()
					elif game_mode == "daily":
						retry_mode()
					else:
						load_stage(stage)
			KEY_P: handle_press(Vector2(640, 58))

func utc_day() -> int:
	return int(floor(Time.get_unix_time_from_system() / 86400.0))

func daily_label(day: int) -> String:
	return Time.get_date_string_from_unix_time(day * 86400)

func begin_daily() -> void:
	daily_day = utc_day()
	load_stage(posmod(daily_day, STAGE_COUNT)+1, "daily")

func endless_tier() -> int:
	return mini(5, floori(float(endless_round-1) / STAGE_COUNT))

func begin_endless() -> void:
	endless_round = 1
	load_stage(1, "endless")

func retry_mode() -> void:
	if game_mode == "daily":
		load_stage(posmod(daily_day, STAGE_COUNT)+1, "daily")
	else:
		load_stage(posmod(endless_round-1, STAGE_COUNT)+1, "endless")

func handle_press(p: Vector2) -> void:
	if state == "SETTINGS":
		press_settings(p)
		return
	if (state == "HOME" and Rect2(510,105,175,65).has_point(p)) or (state == "PAUSED" and Rect2(95,956,530,78).has_point(p)):
		settings_return = state
		state = "SETTINGS"
		return
	if state == "MODES":
		if Rect2(65,465,590,80).has_point(p):
			begin_daily()
		elif Rect2(65,850,590,78).has_point(p):
			begin_endless()
		elif Rect2(35,1115,650,85).has_point(p):
			state = "HOME"
		return
	if game_mode != "campaign":
		if state in ["WON", "LOST"]:
			if Rect2(95,674,530,78).has_point(p):
				if game_mode == "endless":
					if state == "WON":
						endless_round += 1
						retry_mode()
					else:
						begin_endless()
				else:
					retry_mode()
			elif Rect2(95,856,530,78).has_point(p):
				state = "MODES"
			elif Rect2(95,956,530,78).has_point(p):
				state = "HOME"
			return
		if state == "READY" and Rect2(35,78,550,36).has_point(p):
			state = "MODES"
			return
		if (state == "PAUSED" and Rect2(95,768,530,66).has_point(p)) or (state == "RUNNING" and Rect2(471,1016,214,102).has_point(p) and float(config.get("power_duration",0)) <= 0 and float(config.get("pressure_rate",0)) <= 0):
			if game_mode == "endless":
				begin_endless()
			else:
				retry_mode()
			return
	if state == "HOME":
		if Rect2(35,665,650,56).has_point(p):
			state = "MODES"
			return
		if Rect2(35,860,650,100).has_point(p):
			load_stage(unlocked_stage())
		elif Rect2(35,980,650,90).has_point(p):
			state = "SELECT"
		elif Rect2(35,1085,650,82).has_point(p):
			shop_note = ""
			state = "SHOP"
		return
	if state == "SHOP":
		if Rect2(35,1115,650,85).has_point(p):
			state = "HOME"
		elif Rect2(65,465,590,78).has_point(p):
			buy_upgrade("gate")
		elif Rect2(65,815,590,78).has_point(p):
			buy_upgrade("lure")
		elif Rect2(65,1020,590,60).has_point(p):
			buy_upgrade("power")
		return
	if state == "SELECT":
		if Rect2(35,1115,650,85).has_point(p):
			state = "HOME"
			return
		for i in range(STAGE_COUNT):
			var r := Rect2(35 + (i % 2)*330, 240 + int(i/2)*166, 320, 146)
			if r.has_point(p) and i+1 <= unlocked_stage():
				load_stage(i+1)
				return
		return
	if state in ["WON", "LOST"]:
		if Rect2(95,1090,530,75).has_point(p):
			claim_mission()
			return
		if Rect2(95,856,530,78).has_point(p):
			state = "SELECT"
			return
		if Rect2(95,956,530,78).has_point(p):
			state = "HOME"
			return
		if Rect2(95,674,530,78).has_point(p) and state == "WON" and stage < STAGE_COUNT and stage+1 > unlocked_stage():
			return
	if state == "PAUSED" and Rect2(95,856,530,78).has_point(p):
		state = "HOME"
		return
	if Rect2(510, 28, 76, 65).has_point(p):
		sound_enabled = not sound_enabled
		save_settings()
		if not sound_enabled and player != null:
			player.stop()
		return
	if state == "READY":
		if Rect2(35, 1016, 420, 102).has_point(p):
			state = "RUNNING"
			use_lure() # First lure is automatic: teach the core interaction.
		elif Rect2(35, 78, 550, 36).has_point(p):
			state = "SELECT"
		return
	if state == "WON" or state == "LOST":
		if Rect2(95, 674, 530, 78).has_point(p):
			load_stage(stage + 1 if state == "WON" and stage < STAGE_COUNT else stage)
		elif Rect2(95, 768, 530, 66).has_point(p):
			load_stage(stage)
		return
	if state == "PAUSED":
		if Rect2(95, 674, 530, 78).has_point(p) or Rect2(602, 28, 83, 65).has_point(p):
			state = "RUNNING"
		elif Rect2(95, 768, 530, 66).has_point(p):
			load_stage(stage)
		return
	if state != "RUNNING":
		return
	if DEVICE_RECT.has_point(p):
		activate_device()
		return
	if Rect2(471,1128,214,55).has_point(p):
		emergency()
		return
	if Rect2(602, 28, 83, 65).has_point(p):
		state = "PAUSED"
		return
	if Rect2(35, 1016, 420, 102).has_point(p):
		use_lure()
		return
	if Rect2(471, 1016, 214, 102).has_point(p):
		if float(config.get("power_duration", 0)) > 0.0 or float(config.get("pressure_rate", 0)) > 0.0:
			support()
		else:
			load_stage(stage)
		return
	for i in range(doors.size()):
		if center(doors[i]).distance_to(p) <= 39.0:
			toggle_door(i)
			return

func center(c: Vector2i) -> Vector2:
	return ORIGIN + (Vector2(c) + Vector2(0.5, 0.5)) * TILE

func text_at(s: String, p: Vector2, size: int, color: Color = WHITE) -> void:
	draw_string(font, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, size, color)

func centered(s: String, p: Vector2, size: int, color: Color = WHITE) -> void:
	var width := font.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, size).x
	text_at(s, p - Vector2(width * 0.5, 0), size, color)

func panel(rect: Rect2, color: Color, border: Color = Color("43576b"), radius: int = 16) -> void:
	var style := StyleBoxFlat.new()
	style.bg_color = color
	style.border_color = border
	style.set_border_width_all(2)
	style.set_corner_radius_all(radius)
	draw_style_box(style, rect)
	if rect.size.x >= 300 and rect.size.y >= 90:
		draw_rect(Rect2(rect.position + Vector2(12,8),Vector2(rect.size.x-24,2)),Color(1,1,1,0.09))
		for dx in [12.0,rect.size.x-17.0]:
			for dy in [14.0,rect.size.y-19.0]:
				draw_rect(Rect2(rect.position+Vector2(dx,dy),Vector2(5,5)),border)

func in_trap(a: Agent, t: Dictionary) -> bool:
	var c := cell_of(t["center"])
	return a.kind == 1 and absi(a.cell.x - c.x) <= 1 and absi(a.cell.y - c.y) <= 1

func trap_count(t: Dictionary) -> int:
	var count: int = 0
	for a in agents:
		if in_trap(a, t):
			count += 1
	return count

func count_isolated() -> int:
	var count: int = 0
	for a in agents:
		for t in traps:
			if in_trap(a, t):
				count += 1
				break
	return count

func all_traps_closed() -> bool:
	for t in traps:
		if door_state[int(t["door"])] != 0:
			return false
	return true

const SECTOR_NAMES := ["COOLANT", "BACKFLOW", "TRANSIT", "BATTERY", "FOUNDRY", "CRYO", "COMPRESSOR", "JUNCTION", "SUBSTATION", "CORE"]
const SECTOR_COLORS := [Color("57dbfc"), Color("54efba"), Color("ffc968"), Color("ae97ff"), Color("ff8766"), Color("a4efff"), Color("e899ce"), Color("b5ed72"), Color("ffd34e"), Color("ff7182")]

func draw_sector_sign(ink: Color) -> void:
	panel(Rect2(235, 252, 250, 38), BG, ink, 6)
	centered("%02d  /  %s" % [stage, SECTOR_NAMES[stage - 1]], Vector2(360, 278), 19, ink)
	for i in range(5):
		var lit := i < (stage + 1) / 2
		var y := 260 if stage % 2 else 266
		for x in [213 - 14 * i, 498 + 14 * i]:
			draw_rect(Rect2(x, y, 9, 16), ink if lit else FLOOR)

const ZONE_LIGHTS := [Color("6cd9fb"), Color("a995ff"), Color("ffb762")]

func draw_fixture(p: Vector2, zone: int) -> void:
	var light: Color = ZONE_LIGHTS[zone] if power_left <= 0 else MUTED
	draw_rect(Rect2(p + Vector2(6, 8), Vector2(38, 34)), BG)
	match zone:
		0: # Coolant pipes
			for x in [13, 29]:
				draw_rect(Rect2(p + Vector2(x, 5), Vector2(8, 40)), MUTED)
				draw_rect(Rect2(p + Vector2(x, 11), Vector2(3, 28)), light)
		1: # Server rack
			for y in [13, 22, 31]:
				draw_rect(Rect2(p + Vector2(11, y), Vector2(28, 5)), FLOOR)
				draw_rect(Rect2(p + Vector2(32, y), Vector2(5, 5)), light)
		2: # Extraction fan
			for i in range(6):
				var ray := Vector2.RIGHT.rotated(i * TAU / 6)
				draw_line(p + Vector2(25, 25) + ray * 5, p + Vector2(25, 25) + ray * 14, light, 5)
			draw_circle(p + Vector2(25, 25), 4, MUTED)

# Ankle split in the 128px source cell, indexed by facing then character.
const FOOT_SPLIT := [
	[64, 64, 66, 64, 64, 64],
	[71, 69, 71, 70, 60, 75],
	[57, 56, 53, 52, 68, 55],
	[64, 64, 66, 64, 65, 64],
]

func draw_walker(p: Vector2, size: float, typ: int, facing: int, progress: float) -> void:
	var origin := Vector2(typ * 256, facing * 128)
	var top := p - Vector2(size * 0.5, size * 0.65)
	if progress <= 0.0 or progress >= 1.0:
		draw_texture_rect_region(AGENT_ART, Rect2(top, Vector2.ONE * size), Rect2(origin, Vector2.ONE * 128))
		return
	var phase := sin(progress * TAU)
	var side := facing == 1 or facing == 2
	var split: int = FOOT_SPLIT[facing][typ]
	var joint := 102.0 if typ == 4 else 96.0
	var scale_px := size / 128.0
	# Draw the feet first. The torso overlaps the joint to hide the pivot.
	for leg in range(2):
		var step := phase if leg == 0 else -phase
		var lift := maxf(step, 0.0)
		var left := 0 if leg == 0 else split
		var width := split if leg == 0 else 128 - split
		var span := 32 if typ == 4 else 14
		var pivot := Vector2(split + (-span if leg == 0 else span), joint)
		var angle := step * ((0.16 if typ == 4 else 0.28) if side else 0.07)
		var offset := Vector2(0, -lift * (6 if typ == 4 else 10))
		var part := Rect2(left, joint - 3, width, 131 - joint)
		draw_set_transform(top + (pivot + offset) * scale_px, angle, Vector2.ONE * scale_px)
		draw_texture_rect_region(AGENT_ART, Rect2(part.position - pivot, part.size), Rect2(origin + part.position, part.size))
	draw_set_transform(Vector2.ZERO)
	var body := Vector2(128, joint + 2)
	var sway := Vector2(0.0 if side else phase * 2.0, -absf(phase) * 3.0)
	draw_texture_rect_region(AGENT_ART, Rect2(top + sway * scale_px, body * scale_px), Rect2(origin, body))

func _draw() -> void:
	draw_rect(Rect2(0, 0, 720, 1280), BG)
	for y in range(0, 1280, 16):
		draw_rect(Rect2(0, y, 720, 16), Color("1a3542").lerp(BG, float(y)/1280.0))
	if state == "SETTINGS":
		draw_settings()
		return
	if state == "MODES":
		draw_modes()
		return
	if game_mode != "campaign" and state in ["WON", "LOST"]:
		draw_mode_result()
		draw_bursts()
		return
	if state in ["HOME", "SELECT", "SHOP", "WON", "LOST"]:
		draw_campaign()
		if state in ["WON", "LOST"]:
			draw_bursts()
		return
	if rows.is_empty():
		return
	text_at("LOCKDOWN KING", Vector2(35, 65), 27, WHITE)
	draw_device()
	text_at(("DAILY / " + daily_label(daily_day)) if game_mode == "daily" else ("ENDLESS / R%d / T%d" % [endless_round,endless_tier()] if game_mode == "endless" else "SECTOR %02d / %02d  |  %s" % [stage, STAGE_COUNT, config["name"]]), Vector2(35, 100), 21, MUTED)
	panel(Rect2(602, 28, 83, 65), Color("25394b"))
	centered("II", Vector2(644, 72), 32, WHITE)
	panel(Rect2(510, 28, 76, 65), Color("25394b"))
	centered("SFX" if sound_enabled else "MUTE", Vector2(548, 68), 16, WHITE)
	panel(Rect2(35, 120, 650, 100), Color("1c2d3e"))
	draw_rect(Rect2(250,135,1,70),Color("43576b"))
	draw_rect(Rect2(485,135,1,70),Color("43576b"))
	text_at("RESCUED", Vector2(55, 149), 18, MUTED)
	text_at("%02d / %02d" % [rescued, human_total], Vector2(55, 193), 35, GREEN)
	draw_rect(Rect2(55, 204, 174, 5), Color("344553"))
	draw_rect(Rect2(55, 204, 174.0 * rescued / maxi(1, human_total), 5), GREEN)
	centered("TIME LEFT" if time_left > 15 else "HURRY!", Vector2(365, 149), 18, MUTED if time_left > 15 else RED)
	centered("%02d:%02d" % [int(int(ceil(time_left)) / 60), int(ceil(time_left)) % 60], Vector2(365, 193), 35, GOLD if time_left > 15 else RED)
	centered("INFECTED", Vector2(605, 149), 18, RED if infected else MUTED)
	centered(str(infected), Vector2(605, 193), 35, RED if infected else WHITE)
	draw_rect(Rect2(35,224,650,6), Color("344553"))
	draw_rect(Rect2(35,224,650.0*clampf(time_left/float(config["duration"]),0.0,1.0),6),CYAN if time_left>15.0 else RED)
	var accent: Color = SECTOR_COLORS[stage - 1]
	for y in range(H):
		for x in range(W):
			var c := Vector2i(x,y)
			var r := Rect2(ORIGIN + Vector2(c) * TILE, Vector2(TILE, TILE))
			var is_wall := str(rows[y]).substr(x,1) == "#"
			var equipped := is_wall and x > 0 and x < W-1 and y > 0 and y < H-1 and (x*7+y*3)%5 == 0
			var zone := (int((stage - 1) / 3) + int(y / 5)) % 3
			draw_texture_rect((CONSOLE_ART if equipped else WALL_ART) if is_wall else FLOOR_ART, r, false)
			if is_wall and not equipped and (x + 2 * y + stage) % 4 == 0:
				draw_fixture(r.position, zone)
			elif not is_wall:
				draw_rect(r, Color(accent, 0.10))
				if y == 5 or y == 9:
					draw_rect(Rect2(r.position + Vector2(7, 4), Vector2(36, 3)), Color(accent, 0.55))
	draw_sector_sign(accent)
	for i in range(traps.size()):
		var t: Dictionary = traps[i]
		var lc := cell_of(t["center"])
		var lure_origin := ORIGIN + Vector2(lc - Vector2i(1,1)) * TILE
		draw_rect(Rect2(lure_origin, Vector2(150,150)), Color(1.0,0.65,0.13,0.12))
		draw_rect(Rect2(lure_origin+Vector2(2,2),Vector2(146,146)), GOLD, false, 2)
		if lure_left > 0.0:
			var pulse := 12.0 + 9.0 * sin(lure_left*5.0)
			draw_arc(center(lc), 24.0+pulse, 0, TAU, 32, GOLD, 3, true)
	var exit_origin := ORIGIN + Vector2(exit_cell - Vector2i(1,1)) * TILE
	draw_rect(Rect2(exit_origin,Vector2(150,150)), Color(0.1,0.9,0.5,0.16))
	draw_rect(Rect2(exit_origin+Vector2(2,2),Vector2(146,146)), GREEN,false,2)
	centered("EXIT", exit_origin + Vector2(75,126), 22, GREEN)
	if bool(config.get("vent_wave", false)):
		for cell in config["wave_spawns"]:
			var vp := center(cell_of(cell))
			panel(Rect2(vp-Vector2(14,12),Vector2(28,24)),Color("203746"),RED if vent_warned and not wave_done else MUTED,3)
			for j in range(-8,9,4):
				draw_rect(Rect2(vp+Vector2(-10,j),Vector2(20,2)),MUTED)
			if vent_warned and not wave_done:
				draw_arc(vp,19,0,TAU,24,RED,2,true)
	for a in agents:
		if a.kind == 2:
			continue
		var visual := (a.offset + a.visual_offset).clamp(Vector2(-16,-16), Vector2(16,16)) - a.offset
		var p := ORIGIN + (a.pos() + Vector2(0.5,0.5)) * TILE + visual
		var typ: int = 0 if a.kind == 0 else a.zombie_type + 1
		var size: float = (39.0 if a.zombie_type == 4 else 31.0 if a.zombie_type == 2 else 29.0 if a.zombie_type == 3 else 27.0) if a.kind == 1 else 27.0
		draw_circle(p + Vector2(0, size * 0.28), size * 0.23, Color(0, 0, 0, 0.28))
		draw_walker(p, size, typ, a.facing, a.progress if a.next_cell != a.cell else 0.0)
		if a.kind == 0 and a.exposure > 0.0:
			draw_arc(p, 11, 0, TAU*a.exposure/0.35, 12, RED, 2, true)
			draw_arc(p, 15.0 + a.exposure * 12.0, 0, TAU, 24, Color(1,0.47,0.44,0.5), 2, true)
	for i in range(traps.size()):
		var t: Dictionary = traps[i]
		var p := center(cell_of(t["center"]))
		var line := "%s: %d" % [char(65 + int(t["door"])), trap_count(t)]
		if float(config.get("pressure_rate", 0)) > 0.0:
			line += " | HP %d" % int(ceil(gate_hp[i]))
		draw_rect(Rect2(p - Vector2(74,74), Vector2(148,23)), BG)
		centered(line, p - Vector2(0,57), 15, GOLD)
	for i in range(doors.size()):
		var p := center(doors[i])
		var opened: bool = door_state[i] == 1
		var c := GREEN if opened else (RED if door_state[i] == 2 else GOLD)
		draw_rect(Rect2(p-Vector2(24,11),Vector2(48,22)), BG)
		var leaf: float = 8.0 + 16.0 * door_anim[i]
		draw_texture_rect_region(DOOR_ART, Rect2(p-Vector2(24,10), Vector2(leaf,20)), Rect2(0,0,96,96))
		draw_texture_rect_region(DOOR_ART, Rect2(p+Vector2(24-leaf,-10), Vector2(leaf,20)), Rect2(96,0,96,96))
		draw_rect(Rect2(p-Vector2(24,11), Vector2(leaf,3)), c)
		draw_rect(Rect2(p+Vector2(24-leaf,-11), Vector2(leaf,3)), c)
		for ti in range(traps.size()):
			if int(traps[ti]["door"]) == i and gate_hp[ti] < 35.0 and door_state[i] == 0:
				draw_arc(p,25,0,TAU,32,RED,2,true)
				for k in range(4):
					var angle := k * PI / 2.0 + time_left * 8.0
					draw_rect(Rect2(p+Vector2(cos(angle),sin(angle))*22,Vector2(4,4)),GOLD)
		draw_circle(p+Vector2(0,-23), 13, BG)
		centered(char(65+i), p+Vector2(0,-17), 17, c)
	draw_bursts()
	panel(Rect2(35, 1016, 420, 102), Color("3b3323") if lure_left <= 0 else Color("544322"), GOLD)
	centered("START MISSION" if state == "READY" else ("LURE ACTIVE  %.0fs" % lure_left if lure_left > 0.0 else "ACTIVATE LURE  x%d" % lure_uses),Vector2(245,1061),24,GOLD)
	centered("Tap doors to control the crowd",Vector2(245,1090),17,WHITE)
	panel(Rect2(471,1016,214,102),Color("24384a"))
	centered(("RESTORE POWER" if power_left > 0.0 else ("REPAIR x%d" % repair_uses if float(config.get("pressure_rate", 0)) > 0.0 else "POWER OK")) if float(config.get("pressure_rate", 0)) > 0.0 or float(config.get("power_duration", 0)) > 0.0 else "RESTART",Vector2(578,1073),20,RED if power_left > 0.0 else WHITE)
	text_at("IN TRAP  %d / %d" % [count_isolated(),int(config["zombie_count"])+infected],Vector2(35,1153),23,GOLD)
	draw_rect(Rect2(35,1166,408,8),Color("344553"))
	draw_rect(Rect2(35,1166,408*clampf(float(count_isolated())/maxi(1,int(config["zombie_count"])+infected),0.0,1.0),8),GOLD)
	if config.has("traps"):
		text_at("PURPLE: GIANT | EXTRA GATE PRESSURE" if config.has("giant_every") else "YELLOW: RUNNER | ORANGE: BRUTE",Vector2(35,1198),20,CYAN)
	elif stage >= 4:
		var status_line := "%s %s  |  POWER %s" % ["VENT" if bool(config.get("vent_wave",false)) else "WAVE","DONE" if wave_done else "PENDING", "OFF %.0fs" % power_left if power_left > 0.0 else "OK"]
		if stage == 5:
			status_line += "  |  GATE HP %d" % int(ceil(door_hp))
		text_at(status_line,Vector2(35,1198),20,RED if power_left > 0.0 or door_hp < 35.0 else CYAN)
	else:
		text_at("● Survivors",Vector2(35,1198),20,CYAN)
		text_at("● Infected",Vector2(235,1198),20,Color("a7cf71"))
		text_at("■ Closed gate",Vector2(435,1210),20,GOLD)
	if state == "RUNNING":
		campaign_button(Rect2(471,1128,214,55), "LOCK USED" if emergency_used else "LOCKDOWN x1")
		if waiting > 0:
			text_at("WAITING %d" % waiting, Vector2(35,1220), 15, MUTED)
	centered(notice if notice_left > 0 else (tutorial_hint() if stage == 1 and state == "RUNNING" else "SEAL THE TRAP. OPEN A SAFE ROUTE."),Vector2(360,1243),20,WHITE)
	if state == "RUNNING" and alert_left > 0.0:
		panel(Rect2(100,460,520,74), Color("652e35"), RED)
		centered(alert_text, Vector2(360,507), 28, WHITE)
	if state == "READY":
		panel(Rect2(58,570,604,205), Color("182a3b"), CYAN)
		centered("OPERATION: CONTAIN & RESCUE",Vector2(360,612),26,CYAN)
		centered("1. Lure zombies into the TRAP room.",Vector2(360,649),22,WHITE)
		centered(("BONUS: " + MISSION_NAMES[stage-1]) if game_mode == "campaign" else ("FIRST DAILY CLEAR: 150 C" if game_mode == "daily" else "STREAK / FAILURE ENDS RUN"),Vector2(360,754),22,GOLD)
		centered("2. Close its gate. Open the exit route.",Vector2(360,682),22,WHITE)
		centered("3. Close BOTH trap gates before rescue." if config.has("traps") else "3. Repair the trap gate before it breaks." if stage == 5 else ("3. Watch for the wave and blackout." if stage == 4 else "3. Rescue everyone before time runs out."),Vector2(360,714),20,MUTED)
	elif state in ["WON","LOST","PAUSED"]:
		draw_rect(Rect2(0,0,720,1280),Color(0.03,0.06,0.10,0.82))
		panel(Rect2(60,420,600,640),Color("1e3042"),GREEN if state=="WON" else (RED if state=="LOST" else CYAN))
		centered("MISSION COMPLETE" if state=="WON" else ("MISSION FAILED" if state=="LOST" else "PAUSED"),Vector2(360,493),34,GREEN if state=="WON" else WHITE)
		centered("Rescued %d / %d" % [rescued,human_total],Vector2(360,550),32,WHITE)
		centered("Infected %d  |  %.0fs remaining" % [infected,time_left],Vector2(360,596),23,MUTED)
		centered("TRAP GATE DESTROYED" if broken else ("Seal the trap and rescue everyone." if state=="LOST" else "Control the gates. Save the city."),Vector2(360,640),20,MUTED)
		panel(Rect2(95,674,530,78),Color("325843"),GREEN)
		centered("NEXT SECTOR" if state=="WON" and stage<STAGE_COUNT else ("RESUME" if state=="PAUSED" else "PLAY AGAIN"),Vector2(360,723),27,WHITE)
		panel(Rect2(95,768,530,66),Color("253a4c"))
		centered("RESTART SECTOR",Vector2(360,811),23,WHITE)

		if state == "PAUSED":
			campaign_button(Rect2(95,856,530,78), "RETURN TO CONTROL (ABANDON)")
			campaign_button(Rect2(95,956,530,78), "SETTINGS")

func unlocked_stage() -> int:
	return mini(STAGE_COUNT, scores.size()+1)

func max_hp() -> float:
	return 100.0 + 25.0 * gate_level

func lure_duration() -> float:
	return 14.0 + 2.0 * lure_level

func first_reward(n: int) -> int:
	return 100 + 20 * (n-1)

func bounded_value(value: Variant, limit: int) -> int:
	return int(value) if value is int and int(value) >= 0 and int(value) <= limit else 0

func read_progress() -> void:
	daily_claim = 0
	endless_best = 0
	scores.clear()
	stars.clear()
	missions.clear()
	claimed.clear()
	power_level = 0
	coins = 0
	gate_level = 0
	lure_level = 0
	var f := ConfigFile.new()
	if f.load(save_path) != OK:
		return
	for i in range(1, STAGE_COUNT+1):
		var value: Variant = f.get_value("scores", str(i), -1)
		var data: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://data/stages/stage_%d.json" % i))
		if not data is Dictionary or not value is int or int(value) < 0 or int(value) > int(data.get("duration", 0)):
			break
		scores[i] = int(value)
		stars[i] = maxi(1, bounded_value(f.get_value("stars", str(i), 1), 3))
		if f.get_value("missions", str(i), false) == true:
			missions[i] = true
			if f.get_value("claimed", str(i), false) == true:
				claimed[i] = true
	daily_claim = bounded_value(f.get_value("modes", "daily_claim", 0), 100000)
	endless_best = bounded_value(f.get_value("modes", "endless_best", 0), 999999)
	if not f.has_section("economy"):
		for i in scores:
			coins += first_reward(int(i))
	else:
		coins = bounded_value(f.get_value("economy", "coins", 0), COIN_CAP)
		gate_level = bounded_value(f.get_value("economy", "gate", 0), 3)
		lure_level = bounded_value(f.get_value("economy", "lure", 0), 3)
		power_level = bounded_value(f.get_value("economy", "power", 0), 3)

func save_progress() -> void:
	var f := ConfigFile.new()
	for i in scores:
		f.set_value("scores", str(i), scores[i])
	for i in stars:
		f.set_value("stars", str(i), stars[i])
	for i in missions:
		f.set_value("missions", str(i), missions[i])
	for i in claimed:
		f.set_value("claimed", str(i), claimed[i])
	f.set_value("modes", "daily_claim", daily_claim)
	f.set_value("modes", "endless_best", endless_best)
	f.set_value("economy", "power", power_level)
	f.set_value("economy", "version", 3)
	f.set_value("economy", "coins", coins)
	f.set_value("economy", "gate", gate_level)
	f.set_value("economy", "lure", lure_level)
	save_ok = f.save(save_path) == OK

func mission_ok() -> bool:
	match stage:
		2, 8: return lure_uses >= 1
		3: return time_left >= float(config["duration"]) * 0.75
		4, 9: return manual_power == 0
		5, 7: return repair_uses == int(config.get("repair_uses", 0))
		_: return not emergency_used

func claim_mission() -> bool:
	if game_mode != "campaign" or state != "WON" or not missions.has(stage) or claimed.has(stage) or coins > COIN_CAP - 50:
		return false
	coins += 50
	claimed[stage] = true
	save_progress()
	return true

func record_win() -> void:
	if rewarded:
		return
	if game_mode != "campaign":
		rewarded = true
		if game_mode == "daily" and daily_day > daily_claim:
			last_reward = mini(150, COIN_CAP-coins)
			coins += last_reward
			daily_claim = daily_day
		if game_mode == "endless":
			endless_best = maxi(endless_best, endless_round)
		save_progress()
		return
	if stage > unlocked_stage():
		return
	rewarded = true
	var amount: int = 20 + 5 * (stage-1) if scores.has(stage) else first_reward(stage)
	last_reward = mini(amount, COIN_CAP-coins)
	coins += last_reward
	scores[stage] = maxi(int(scores.get(stage, 0)), int(floor(time_left)))
	result_stars = 1 + int(time_left >= float(config["duration"]) * 0.5) + int(repair_uses == int(config.get("repair_uses", 0)))
	stars[stage] = maxi(int(stars.get(stage, 0)), result_stars)
	if mission_ok():
		missions[stage] = true
	save_progress()

func buy_upgrade(key: String) -> bool:
	if state != "SHOP" or key not in ["gate", "lure", "power"]:
		return false
	var level: int = gate_level if key == "gate" else (lure_level if key == "lure" else power_level)
	if level >= 3:
		shop_note = "MAX LEVEL"
		return false
	var cost: int = UPGRADE_COSTS[level]
	if coins < cost:
		shop_note = "NOT ENOUGH COINS"
		return false
	coins -= cost
	if key == "gate":
		gate_level += 1
	elif key == "lure":
		lure_level += 1
	else:
		power_level += 1
	shop_note = "UPGRADE APPLIES NEXT MISSION"
	save_progress()
	return true

func tutorial_hint() -> String:
	if count_isolated() < int(config["zombie_count"]):
		return "1. WAIT UNTIL ALL ZOMBIES ENTER THE TRAP"
	if door_state[1] != 0:
		return "2. CLOSE GATE B"
	if door_state[0] != 1 or door_state[2] != 1:
		return "3. OPEN GATES A AND C"
	return "4. WAIT FOR EVERY SURVIVOR TO ESCAPE"

func campaign_button(r: Rect2, label: String) -> void:
	var primary: bool = label.begins_with("START") or label.begins_with("NEXT") or label.begins_with("CLAIM +")
	var inactive: bool = label in ["OFF", "CLAIMED", "BONUS INCOMPLETE", "MAX LEVEL", "LOCK USED"]
	var accent: Color = MUTED if inactive else (GOLD if primary else CYAN)
	panel(Rect2(r.position+Vector2(0,5),r.size),Color("070d14"),Color("070d14"),10)
	panel(r, Color("26313e") if inactive else (Color("69441e") if primary else Color("2b4257")), accent,10)
	draw_rect(Rect2(r.position+Vector2(12,8),Vector2(r.size.x-24,2)),Color(1,1,1,0.14))
	draw_rect(Rect2(r.position+Vector2(9,12),Vector2(4,r.size.y-24)),accent)
	draw_rect(Rect2(r.position+Vector2(r.size.x-13,12),Vector2(4,r.size.y-24)),accent)
	var size: int = 24 if r.size.y < 65 else 27
	while size > 12 and font.get_string_size(label,HORIZONTAL_ALIGNMENT_LEFT,-1,size).x > r.size.x-36:
		size -= 1
	centered(label,r.get_center()+Vector2(0,size*0.33),size,MUTED if inactive else WHITE)

func campaign_header(label: String, sub: String) -> void:
	draw_rect(Rect2(35,37,5,34),GOLD)
	text_at("LOCKDOWN / KING", Vector2(52,66), 24, CYAN)
	draw_rect(Rect2(35,91,650,2),Color("3b5d68"))
	draw_rect(Rect2(35,91,120,3),GOLD)
	text_at(label, Vector2(35,145), 46, WHITE)
	text_at(sub, Vector2(35,190), 23, MUTED)
	draw_rect(Rect2(35,211,650,1),Color("3c566a"))

func draw_campaign() -> void:
	if state == "HOME":
		campaign_header("CONTROL ROOM", "CENTRAL CONTROL / RESEARCH FACILITY")
		campaign_button(Rect2(510,105,175,65), "SETTINGS")
		panel(Rect2(35,245,650,410), Color("1c2d3e"), CYAN)
		draw_texture_rect(HERO_ART,Rect2(35,245,650,410),false)
		panel(Rect2(58,267,240,55),Color("0a1924"),CYAN,6)
		centered("CONTROL ONLINE",Vector2(178,302),20,CYAN)
		panel(Rect2(58,586,604,49),Color("0a1924"),MUTED,6)
		centered("CONTAINMENT / EVACUATION",Vector2(360,618),23,WHITE)
		campaign_button(Rect2(35,665,650,56), "SPECIAL OPERATIONS")
		text_at("CAMPAIGN PROGRESS", Vector2(35,746), 20, MUTED)
		text_at("%d / %d COMPLETE" % [scores.size(),STAGE_COUNT], Vector2(35,790), 35, WHITE)
		draw_rect(Rect2(35,809,650,14), Color("283d4b"))
		draw_rect(Rect2(35,809,650.0*scores.size()/STAGE_COUNT,14), GREEN)
		campaign_button(Rect2(35,860,650,100), "START SECTOR %02d" % unlocked_stage())
		campaign_button(Rect2(35,980,650,90), "SELECT SECTOR")
		campaign_button(Rect2(35,1085,650,82), "WORKSHOP  /  %d C" % coins)
		centered("Progress saved on device" if save_ok else "SAVE FAILED / SESSION ONLY",Vector2(360,1200),19,MUTED)
		centered("PROTOTYPE 0.12 UI",Vector2(360,1238),18,MUTED)
	elif state == "SHOP":
		draw_shop()
	elif state == "SELECT":
		campaign_header("SELECT SECTOR", "RESEARCH FACILITY / 01-10")
		for i in range(STAGE_COUNT):
			var x: float = 35+(i%2)*330
			var y: float = 240+int(i/2)*166
			var opened: bool = i+1 <= unlocked_stage()
			var done: bool = scores.has(i+1)
			panel(Rect2(x,y,320,146), Color("213b49") if opened else Color("202b36"), CYAN if opened else MUTED)
			text_at("%02d  %s" % [i+1,"COMPLETE" if done else ("AVAILABLE" if opened else "LOCKED")],Vector2(x+20,y+37),20,GREEN if done else MUTED)
			text_at(STAGE_NAMES[i],Vector2(x+20,y+81),25,WHITE if opened else MUTED)
			text_at("%d/3 STARS | %ds" % [int(stars.get(i+1,1)),scores[i+1]] if done else ("READY FOR MISSION" if opened else "CLEAR PREVIOUS SECTOR"),Vector2(x+20,y+119),18,MUTED)
		campaign_button(Rect2(35,1115,650,85),"RETURN TO CONTROL")
	else:
		var won: bool = state == "WON"
		campaign_header("MISSION COMPLETE" if won else "MISSION FAILED", "SECTOR %02d / %s" % [stage,STAGE_NAMES[stage-1]])
		panel(Rect2(35,250,650,380),Color("1c2d3e"), GREEN if won else RED)
		if won:
			centered("%d / 3 STARS" % result_stars,Vector2(360,315),36,GOLD)
		centered("%d / %d" % [rescued,human_total],Vector2(360,420),78,GREEN if won else WHITE)
		centered("SURVIVORS RESCUED",Vector2(360,466),24,MUTED)
		centered("INFECTED %d  |  %.0fs LEFT" % [infected,time_left],Vector2(360,531),25,WHITE)
		centered(("RECORD SAVED" if save_ok else "SAVE FAILED") if won else ("GATE DESTROYED" if broken else ("SURVIVOR INFECTED" if infected>0 else "TIME EXPIRED")),Vector2(360,585),24,GREEN if won else RED)
		centered("+%d C  /  BALANCE %d C" % [last_reward if won else 0,coins],Vector2(360,654),24,GOLD if won else MUTED)
		campaign_button(Rect2(95,674,530,78),"NEXT SECTOR" if won and stage<STAGE_COUNT else "PLAY AGAIN")
		campaign_button(Rect2(95,768,530,66),"RESTART SECTOR")
		campaign_button(Rect2(95,856,530,78),"SELECT SECTOR")
		campaign_button(Rect2(95,956,530,78),"RETURN TO CONTROL")
		if won:
			centered(MISSION_NAMES[stage-1],Vector2(360,1072),22,MUTED)
			campaign_button(Rect2(95,1090,530,75), "CLAIMED" if claimed.has(stage) else ("CLAIM +50 C" if missions.has(stage) else "BONUS INCOMPLETE"))

func draw_shop() -> void:
	campaign_header("WORKSHOP", "OPERATION COINS / %d C" % coins)
	for i in range(2):
		var level: int = gate_level if i == 0 else lure_level
		var y: float = 250.0 + i*350.0
		panel(Rect2(35,y,650,315),Color("1c2d3e"))
		text_at("GATE DURABILITY" if i == 0 else "LURE DEVICE",Vector2(65,y+50),32,WHITE)
		text_at("LV %d / 3" % level,Vector2(520,y+50),25,GOLD)
		for j in range(3):
			draw_rect(Rect2(65+j*200,y+73,185,12),GREEN if j < level else Color("344553"))
		var value: int = int(max_hp()) if i == 0 else int(lure_duration())
		var unit: String = " HP" if i == 0 else "s"
		var inc: int = 25 if i == 0 else 2
		var desc: String = "CURRENT %d%s" % [value,unit]
		if level < 3:
			desc += "  ->  %d%s" % [value+inc,unit]
		text_at(desc,Vector2(65,y+137),28,CYAN)
		text_at("Higher gate HP and repair capacity" if i == 0 else "Longer lure duration",Vector2(65,y+180),21,MUTED)
		var cost: int = UPGRADE_COSTS[level] if level < 3 else 0
		var active: bool = level < 3 and coins >= cost
		var r := Rect2(65,y+215,590,78)
		panel(r,Color("224b48") if active else Color("263443"),GREEN if active else MUTED)
		centered("MAX LEVEL" if level == 3 else "UPGRADE / %d C" % cost,r.get_center()+Vector2(0,9),25,WHITE if active else MUTED)
	panel(Rect2(35,930,650,165),Color("1c2d3e"))
	text_at("GENERATOR LV %d" % power_level,Vector2(65,970),26,WHITE)
	text_at("BLACKOUT -%.1fs" % (0.5 * power_level),Vector2(65,1004),20,CYAN)
	campaign_button(Rect2(65,1020,590,60), "MAX LEVEL" if power_level == 3 else "UPGRADE / %d C" % UPGRADE_COSTS[power_level])
	centered(shop_note if not shop_note.is_empty() else "APPLIES NEXT MISSION",Vector2(360,1240),19,GOLD)
	campaign_button(Rect2(35,1115,650,85),"RETURN TO CONTROL")


func draw_modes() -> void:
	campaign_header("SPECIAL OPERATIONS", "DAILY / ENDLESS  |  UTC")
	panel(Rect2(35,245,650,330), Color("1c2d3e"), CYAN)
	text_at("DAILY CHALLENGE", Vector2(65,302), 36, WHITE)
	text_at(daily_label(utc_day()) + " / " + STAGE_NAMES[posmod(utc_day(),STAGE_COUNT)], Vector2(65,352), 24, CYAN)
	text_at("REWARD ALREADY CLAIMED" if daily_claim >= utc_day() else "FIRST CLEAR: 150 C", Vector2(65,410), 25, GOLD)
	campaign_button(Rect2(65,465,590,80), "START DAILY")
	panel(Rect2(35,600,650,350), Color("1c2d3e"), GOLD)
	text_at("ENDLESS LOCKDOWN", Vector2(65,657), 36, WHITE)
	text_at("DIFFICULTY RISES EVERY 10 SECTORS", Vector2(65,710), 24, MUTED)
	text_at("BEST STREAK: %d" % endless_best, Vector2(65,765), 28, GOLD)
	text_at("MAX TIER 5 / NO COIN REWARD", Vector2(65,812), 22, MUTED)
	campaign_button(Rect2(65,850,590,78), "START ENDLESS")
	campaign_button(Rect2(35,1115,650,85), "RETURN TO CONTROL")

func draw_mode_result() -> void:
	var won: bool = state == "WON"
	campaign_header("MISSION COMPLETE" if won else "MISSION FAILED", "DAILY / " + daily_label(daily_day) if game_mode == "daily" else "ENDLESS / ROUND %d" % endless_round)
	panel(Rect2(35,245,650,390), Color("1c2d3e"), GREEN if won else RED)
	centered("%d / %d" % [rescued,human_total], Vector2(360,365), 80, GREEN if won else WHITE)
	centered("SURVIVORS RESCUED", Vector2(360,412), 26, MUTED)
	centered("INFECTED %d / %.0fs LEFT" % [infected,time_left], Vector2(360,480), 26, WHITE)
	centered(("+%d C" % (last_reward if won else 0)) if game_mode == "daily" else "STREAK %d / BEST %d" % [endless_round-int(not won),endless_best], Vector2(360,555), 30, GOLD)
	centered(("RECORD SAVED" if save_ok else "SAVE FAILED") if won else ("GATE DESTROYED" if broken else "SURVIVOR INFECTED" if infected > 0 else "TIME EXPIRED"), Vector2(360,600), 22, MUTED if won else RED)
	campaign_button(Rect2(95,674,530,78), "NEXT ROUND" if game_mode == "endless" and won else ("START OVER" if game_mode == "endless" else "PLAY AGAIN"))
	campaign_button(Rect2(95,856,530,78), "SPECIAL OPERATIONS")
	campaign_button(Rect2(95,956,530,78), "RETURN TO CONTROL")


# Independent settings file: campaign data is never rewritten by settings changes.
func read_settings() -> void:
	var f := ConfigFile.new()
	if f.load(settings_path) != OK:
		return
	var v: Variant = f.get_value("audio", "sound", true)
	sound_enabled = v if v is bool else true
	v = f.get_value("audio", "music", true)
	music_enabled = v if v is bool else true
	v = f.get_value("audio", "haptic", true)
	haptic_enabled = v if v is bool else true
	v = f.get_value("audio", "volume", 60)
	master_volume = int(v) if v is int and int(v) >= 0 and int(v) <= 100 else 60

func save_settings() -> void:
	var f := ConfigFile.new()
	f.set_value("audio", "sound", sound_enabled)
	f.set_value("audio", "music", music_enabled)
	f.set_value("audio", "haptic", haptic_enabled)
	f.set_value("audio", "volume", master_volume)
	settings_ok = f.save(settings_path) == OK
	sync_audio()

func sync_audio() -> void:
	if player != null:
		player.volume_db = linear_to_db(maxf(0.0001, master_volume / 100.0))
		if not sound_enabled or master_volume == 0:
			player.stop()
	if music_player == null:
		return
	music_player.volume_db = linear_to_db(maxf(0.0001, master_volume / 100.0 * 0.65))
	var active: bool = music_enabled and master_volume > 0 and state != "PAUSED" and not (state == "SETTINGS" and settings_return == "PAUSED")
	if active and not music_player.playing:
		music_player.play()
	music_player.stream_paused = not active

func draw_settings() -> void:
	campaign_header("SETTINGS", "CONTROL / AUDIO & HAPTICS")
	var labels: Array[String] = ["MUSIC", "SOUND EFFECTS", "VIBRATION"]
	var values: Array[bool] = [music_enabled, sound_enabled, haptic_enabled]
	for i in range(3):
		var y: float = 250 + i * 145
		panel(Rect2(35,y,650,120), Color("1c2d3e"))
		text_at(labels[i], Vector2(65,y+70), 30, WHITE)
		campaign_button(Rect2(470,y+24,180,72), "ON" if values[i] else "OFF")
	panel(Rect2(35,685,650,180), Color("1c2d3e"))
	text_at("MASTER VOLUME", Vector2(65,730),30,WHITE)
	centered("%d%%" % master_volume, Vector2(360,798),44,GOLD)
	draw_rect(Rect2(230,827,260,9),Color("344553"))
	draw_rect(Rect2(230,827,260.0*master_volume/100.0,9),CYAN)
	campaign_button(Rect2(65,752,145,75), "-")
	campaign_button(Rect2(510,752,145,75), "+")
	campaign_button(Rect2(35,905,650,80), "RESTORE DEFAULTS")
	centered("SETTINGS SAVED ON DEVICE" if settings_ok else "SAVE FAILED / SESSION ONLY",Vector2(360,1050),20,MUTED)
	campaign_button(Rect2(35,1115,650,85), "RETURN")

func press_settings(p: Vector2) -> void:
	if Rect2(35,250,650,120).has_point(p):
		music_enabled = not music_enabled
	elif Rect2(35,395,650,120).has_point(p):
		sound_enabled = not sound_enabled
	elif Rect2(35,540,650,120).has_point(p):
		haptic_enabled = not haptic_enabled
	elif Rect2(65,752,145,75).has_point(p):
		master_volume = maxi(0,master_volume-10)
	elif Rect2(510,752,145,75).has_point(p):
		master_volume = mini(100,master_volume+10)
	elif Rect2(35,905,650,80).has_point(p):
		music_enabled = true
		sound_enabled = true
		haptic_enabled = true
		master_volume = 60
	elif Rect2(35,1115,650,85).has_point(p):
		state = settings_return
		sync_audio()
		return
	else:
		return
	save_settings()
