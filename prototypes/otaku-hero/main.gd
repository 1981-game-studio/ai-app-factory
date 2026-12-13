extends Control

const Battle = preload("res://battle.gd")
const SaveService = preload("res://save_service.gd")
const Balance = preload("res://balance.gd")
var saves = SaveService.new()
var save_notice: Label
var paused_for_app: bool = false
var battle = Battle.new()
var title_label: Label
var status_label: Label
var level_label: Label
var xp_bar: ProgressBar
var weapon_select: OptionButton
var weapon_revision: int = -1
var hero_hp_bar: ProgressBar
var boss_notice: Label
var guard_button: Button
var armor_select: OptionButton
var farm_select: OptionButton
var armor_seen: int = -1
var auto_skill_check: CheckButton
var auto_awaken_check: CheckButton
var auto_guard_check: CheckButton
var auto_retry_check: CheckButton
var hp_bar: ProgressBar
var gauge_bar: ProgressBar
var power_button: Button
var speed_button: Button
var skill_button: Button
var awake_button: Button
var retry_button: Button
var arena: Arena
var save_clock: float = 0.0

class Arena:
	extends Control
	var model
	var flash: float = 0.0
	var seen: int = 0
	func _process(delta: float) -> void:
		if model == null:
			return
		if model.hit_id != seen:
			seen = model.hit_id
			flash = 0.24
		flash = maxf(0.0, flash - delta)
		queue_redraw()
	func _draw() -> void:
		if model == null:
			return
		var awake: bool = model.awakened > 0.0
		var s: Vector2 = size
		draw_rect(Rect2(Vector2.ZERO, s), Color("#35204e") if awake else Color("#83b6bb"))
		draw_circle(Vector2(s.x * 0.75, s.y * 0.2), 42, Color("#f7d887"))
		draw_rect(Rect2(0, s.y * 0.76, s.x, s.y * 0.24), Color("#527859"))
		var p = Vector2(s.x * 0.27, s.y * 0.57)
		var e = Vector2(s.x * 0.75 + flash * 45.0, s.y * 0.65)
		if awake:
			draw_circle(p, 92, Color(0.7, 0.3, 1.0, 0.22))
			draw_arc(p, 85, 0, TAU, 64, Color("#e8b8ff"), 4)
		draw_rect(Rect2(p + Vector2(-30, 22), Vector2(60, 55)), Color("#422957") if awake else Color("#365fa6"))
		draw_circle(p, 40, Color("#f7c89d"))
		draw_rect(Rect2(p + Vector2(-39, -32), Vector2(78, 17)), Color("#352c37"))
		for x in [-30, 5]:
			draw_rect(Rect2(p + Vector2(x, -8), Vector2(25, 19)), Color("#272c40"))
			draw_rect(Rect2(p + Vector2(x + 3, -5), Vector2(19, 13)), Color("#d5efff"))
		draw_line(p + Vector2(25, 43), p + Vector2(73, -25), Color("#d98cff") if awake else Color("#f4c55e"), 13, true)
		if not model.completed:
			var r: float = 62.0 if model.is_boss() else 36.0
			draw_circle(e, r, Color.WHITE if flash > 0.15 else (Color("#a86bd1") if model.phase == 3 else Color("#3e9c78") if model.phase == 2 else Color("#84d66e")) if model.is_boss() else Color("#84d66e"))
			for i in range(model.mini_count):
				draw_circle(e + Vector2(-65 - i * 40, 45), 20, Color("#72bc83"))
			draw_circle(e + Vector2(-12, -4), 5, Color("#24243c"))
			draw_circle(e + Vector2(12, -4), 5, Color("#24243c"))
			if flash > 0.0:
				draw_line(p + Vector2(70, 0), e, Color("#eec9ff") if awake else Color("#fff3b3"), 7, true)
				draw_string(ThemeDB.fallback_font, e + Vector2(-32, -r - 10), str(int(model.last_hit)), HORIZONTAL_ALIGNMENT_LEFT, -1, 26, Color.WHITE)

func _ready() -> void:
	load_game()
	var outer = MarginContainer.new()
	add_child(outer)
	outer.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	for edge in ["left", "top", "right", "bottom"]:
		outer.add_theme_constant_override("margin_" + edge, 24)
	var col = VBoxContainer.new()
	col.add_theme_constant_override("separation", 6)
	outer.add_child(col)
	title_label = make_label(col, 34)
	status_label = make_label(col, 25)
	level_label = make_label(col, 22)
	xp_bar = ProgressBar.new()
	xp_bar.custom_minimum_size.y = 20
	xp_bar.show_percentage = false
	col.add_child(xp_bar)
	save_notice = make_label(col, 19)
	save_notice.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	save_notice.hide()
	if saves.blocked:
		show_save_notice("Save unavailable. Original files kept; progress is not saved.")
	elif saves.status == "recovered":
		show_save_notice("Recovered previous save.")
	hp_bar = ProgressBar.new()
	hp_bar.custom_minimum_size.y = 36
	col.add_child(hp_bar)
	hero_hp_bar = ProgressBar.new()
	hero_hp_bar.custom_minimum_size.y = 24
	col.add_child(hero_hp_bar)
	boss_notice = make_label(col, 19)
	arena = Arena.new()
	arena.model = battle
	arena.custom_minimum_size.y = 240
	arena.size_flags_vertical = Control.SIZE_EXPAND_FILL
	col.add_child(arena)
	var caption = make_label(col, 25)
	caption.text = "IMAGINATION / 망상 게이지"
	gauge_bar = ProgressBar.new()
	gauge_bar.custom_minimum_size.y = 36
	col.add_child(gauge_bar)
	var actions = HBoxContainer.new()
	col.add_child(actions)
	awake_button = make_button(actions, "AWAKEN", func(): battle.awaken())
	skill_button = make_button(actions, "SKILL", func(): battle.skill())
	guard_button = make_button(actions, "GUARD", func(): battle.guard())
	var upgrades = HBoxContainer.new()
	col.add_child(upgrades)
	power_button = make_button(upgrades, "POWER", func(): battle.upgrade("power"))
	speed_button = make_button(upgrades, "SPEED", func(): battle.upgrade("speed"))
	weapon_select = OptionButton.new()
	weapon_select.custom_minimum_size.y = 54
	weapon_select.add_theme_font_size_override("font_size", 21)
	col.add_child(weapon_select)
	weapon_select.item_selected.connect(_on_weapon_selected)
	armor_select = OptionButton.new()
	armor_select.custom_minimum_size.y = 44
	armor_select.add_theme_font_size_override("font_size", 20)
	col.add_child(armor_select)
	armor_select.item_selected.connect(func(index: int): battle.equip_armor(str(armor_select.get_item_metadata(index))); refresh(); save_game())
	farm_select = OptionButton.new()
	farm_select.custom_minimum_size.y = 44
	col.add_child(farm_select)
	farm_select.item_selected.connect(func(index: int): battle.set_repeat(farm_select.get_item_id(index)); refresh(); save_game())
	var toggles = HBoxContainer.new()
	col.add_child(toggles)
	auto_skill_check = make_toggle(toggles, "Skill", battle.auto_skill, func(v: bool): battle.auto_skill = v)
	auto_awaken_check = make_toggle(toggles, "Awake", battle.auto_awaken, func(v: bool): battle.auto_awaken = v)
	auto_guard_check = make_toggle(toggles, "Guard", battle.auto_guard, func(v: bool): battle.auto_guard = v)
	auto_retry_check = make_toggle(toggles, "Retry", battle.auto_retry, func(v: bool): battle.auto_retry = v)
	retry_button = make_button(col, "RETRY BOSS", func(): battle.retry_boss())
	refresh()

func make_label(parent: Control, font_size: int) -> Label:
	var item = Label.new()
	item.add_theme_font_size_override("font_size", font_size)
	item.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	parent.add_child(item)
	return item

func make_button(parent: Control, label: String, action: Callable) -> Button:
	var item = Button.new()
	item.text = label
	item.custom_minimum_size.y = 54
	item.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	item.add_theme_font_size_override("font_size", 20)
	parent.add_child(item)
	item.pressed.connect(func(): action.call(); refresh(); save_game())
	return item

func make_toggle(parent: Control, label: String, initial: bool, action: Callable) -> CheckButton:
	var item = CheckButton.new()
	item.text = label
	item.button_pressed = initial
	item.add_theme_font_size_override("font_size", 17)
	item.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	parent.add_child(item)
	item.toggled.connect(func(value: bool): action.call(value); save_game())
	return item

func _process(delta: float) -> void:
	if title_label == null or paused_for_app:
		return
	battle.tick(minf(delta, 0.25))
	refresh()
	save_clock += delta
	if save_clock >= 5.0:
		save_clock = 0.0
		save_game()

func refresh() -> void:
	title_label.text = "OTAKU HERO  |  STAGE %02d" % battle.encounter_stage()
	var form: String = battle.growth.evolution_label()
	var required: int = battle.growth.required_xp(battle.growth.level)
	var at_cap: bool = battle.growth.level >= battle.growth.max_level()
	level_label.text = "Lv.%d | MAX" % battle.growth.level if at_cap else "Lv.%d | XP %d / %d" % [battle.growth.level, battle.growth.xp, required]
	xp_bar.max_value = required
	xp_bar.value = required if at_cap else battle.growth.xp
	if battle.awakened > 0.0:
		form = "BLACK DRAGON AWAKENED!"
	status_label.text = "%s  |  Gold %d" % [form, battle.gold]
	refresh_weapons()
	refresh_armor_and_farm()
	hero_hp_bar.max_value = battle.max_player_hp()
	hero_hp_bar.value = battle.player_hp
	boss_notice.text = "HP %d/%d  |  DEF %d" % [int(battle.player_hp), int(battle.max_player_hp()), int(battle.defense.defense_points(battle.growth.level))]
	if battle.is_boss():
		boss_notice.text += "  |  P%d" % battle.phase
	if battle.warning > 0.0:
		boss_notice.text = ("JELLY STORM!" if battle.phase == 3 else "BOSS SLAM!") + " %.1fs  |  GUARD!" % battle.warning
	elif battle.mini_count > 0:
		boss_notice.text += "  |  MINI x%d" % battle.mini_count
	guard_button.disabled = battle.warning <= 0.0 or battle.defense.guard_reserved or battle.defense.guard_clock > 0.0 or battle.completed
	guard_button.text = "READY!" if battle.defense.guard_reserved else "GUARD %.1fs" % battle.defense.guard_clock if battle.defense.guard_clock > 0 else "GUARD"
	hp_bar.max_value = battle.max_hp()
	hp_bar.value = battle.hp
	gauge_bar.value = battle.gauge
	awake_button.text = "AWAKEN  %.1fs" % battle.awakened if battle.awakened > 0.0 else "AWAKEN  x4"
	awake_button.disabled = battle.gauge < 100 or battle.awakened > 0 or battle.completed
	skill_button.text = "SKILL %.1fs" % battle.cooldown
	skill_button.disabled = battle.cooldown > 0 or battle.completed
	power_button.text = "POWER Lv.%d  |  %d G" % [battle.power, battle.cost(battle.power)]
	power_button.disabled = battle.power >= Balance.MAX_UPGRADE or battle.gold < battle.cost(battle.power)
	speed_button.text = "SPEED Lv.%d  |  %d G" % [battle.speed, battle.cost(battle.speed)]
	speed_button.disabled = battle.speed >= Balance.MAX_UPGRADE or battle.gold < battle.cost(battle.speed)
	retry_button.visible = battle.farming or battle.is_boss() or battle.completed
	retry_button.disabled = not battle.farming
	retry_button.text = "PROTOTYPE CLEAR!" if battle.completed else "RETRY BOSS" if battle.farming else "BOSS  %.1fs" % battle.boss_time

func refresh_armor_and_farm() -> void:
	var cleared: int = battle.cleared_stage()
	if armor_seen != cleared:
		armor_seen = cleared
		armor_select.clear()
		armor_select.add_item("Armor: None")
		armor_select.set_item_metadata(0, "none")
		for entry in battle.defense.catalog.get("sets", []):
			if battle.defense.available(entry["id"], cleared):
				armor_select.add_item("Armor: " + str(entry["label"]))
				armor_select.set_item_metadata(armor_select.item_count - 1, entry["id"])
		farm_select.clear()
		farm_select.add_item("Auto push", 0)
		for target in range(1, cleared + 1):
			if target % Balance.BOSS_EVERY != 0:
				farm_select.add_item("Repeat stage %d" % target, target)
	for index in range(armor_select.item_count):
		if armor_select.get_item_metadata(index) == battle.defense.armor_id:
			armor_select.select(index)
			break
	for index in range(farm_select.item_count):
		if farm_select.get_item_id(index) == battle.repeat_stage:
			farm_select.select(index)
			break
	farm_select.disabled = battle.completed

func refresh_weapons() -> void:
	if weapon_select == null or weapon_revision == battle.equipment.revision:
		return
	weapon_revision = battle.equipment.revision
	weapon_select.clear()
	var selected: int = 0
	for item in battle.equipment.items:
		var definition: Dictionary = battle.equipment.definition(item["definitionId"])
		var instance_id: int = int(item["instanceId"])
		weapon_select.add_item("%s  |  ATK +%d" % [definition["label"], int(definition["attack"])], instance_id)
		if instance_id == battle.equipment.equipped_id:
			selected = weapon_select.item_count - 1
	weapon_select.select(selected)

func _on_weapon_selected(index: int) -> void:
	if battle.equipment.equip(weapon_select.get_item_id(index)):
		refresh()
		save_game()

func show_save_notice(message: String) -> void:
	if save_notice != null:
		save_notice.text = message
		save_notice.show()

func save_game() -> void:
	if not saves.loaded:
		return
	if saves.blocked:
		show_save_notice("Save unavailable. Original files kept; progress is not saved.")
		return
	if not saves.save_state(battle.snapshot()):
		show_save_notice("Save failed. Retrying on the next save.")
	elif save_notice != null and save_notice.text == "Save failed. Retrying on the next save.":
		save_notice.hide()

func load_game() -> void:
	var state: Dictionary = saves.load_state()
	if not state.is_empty():
		battle.restore(state)

func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_PAUSED:
		paused_for_app = true
		save_game()
	elif what == NOTIFICATION_APPLICATION_RESUMED:
		paused_for_app = false
	elif what == NOTIFICATION_WM_CLOSE_REQUEST:
		save_game()
