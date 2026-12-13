extends Control

const Battle = preload("res://battle.gd")
const SaveService = preload("res://save_service.gd")
const Balance = preload("res://balance.gd")
const Arena = preload("res://arena.gd")
const GameSkin = preload("res://ui_skin.gd")
const SKILL_NAMES = ["택배 폭격", "흑염룡", "응원봉 연타", "이불킥"]
const WEAPON_NAMES = {"cheap_lightstick":"싸구려 응원봉","striped_slipper":"삼선 슬리퍼","selfie_stick":"셀카봉","toy_wood_sword":"장난감 목검","rolled_poster":"두루마리 포스터","carton_greatsword":"택배박스 대검","mechanical_keyboard":"기계식 키보드","magical_staff":"마법 지팡이","model_gauntlet":"조립식 건틀릿","slime_king_scepter":"슬라임 킹의 홀"}
const ARMOR_NAMES = {"none":"미착용","cardboard":"택배박스 세트","otaku":"덕질 입문 세트"}
var saves = SaveService.new()
var battle = Battle.new()
var paused_for_app: bool = false
var save_clock: float = 0.0
var root_margin: MarginContainer
var title_label: Label
var status_label: Label
var level_label: Label
var save_notice: Label
var xp_bar: ProgressBar
var hero_hp_bar: ProgressBar
var hp_bar: ProgressBar
var gauge_bar: ProgressBar
var boss_notice: Label
var gauge_label: Label
var guard_button: Button
var awake_button: Button
var power_button: Button
var speed_button: Button
var retry_button: Button
var skill_buttons: Array[Button] = []
var skill_toggles: Array[CheckButton] = []
var tab_buttons: Array[Button] = []
var pages: Array[Control] = []
var active_tab: int = 0
var arena: Arena
var weapon_list: VBoxContainer
var armor_list: VBoxContainer
var farm_list: VBoxContainer
var weapon_revision: int = -1
var armor_seen: String = ""
var farm_seen: String = ""

func _ready() -> void:
	load_game()
	theme = GameSkin.make()
	var backdrop := ColorRect.new()
	backdrop.color = GameSkin.INK
	backdrop.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(backdrop)
	backdrop.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	root_margin = MarginContainer.new()
	add_child(root_margin)
	root_margin.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	var col := VBoxContainer.new()
	root_margin.add_child(col)
	col.add_theme_constant_override("separation", 8)
	build_header(col)
	save_notice = make_label(col, "", 18)
	save_notice.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	save_notice.hide()
	if saves.blocked:
		show_save_notice("저장 파일을 보호 중입니다. 현재 진행은 저장되지 않습니다.")
	elif saves.status == "recovered":
		show_save_notice("이전 저장 데이터를 복구했습니다.")
	var body := Control.new()
	body.size_flags_vertical = Control.SIZE_EXPAND_FILL
	body.clip_contents = true
	col.add_child(body)
	build_battle(body)
	build_equipment(body)
	build_skills(body)
	build_settings(body)
	var nav := HBoxContainer.new()
	col.add_child(nav)
	for i in range(4):
		var index: int = i
		var b: Button = make_button(nav, ["전투","장비","스킬","설정"][i], func(): select_tab(index), 64)
		b.toggle_mode = true
		tab_buttons.append(b)
	resized.connect(apply_safe_area)
	apply_safe_area()
	select_tab(0)
	refresh()

func apply_safe_area() -> void:
	if root_margin == null:
		return
	var margins: Array[int] = [10, 10, 10, 10]
	if OS.get_name() == "Android" or OS.get_name() == "iOS":
		var screen: Vector2i = DisplayServer.screen_get_size()
		var safe: Rect2i = DisplayServer.get_display_safe_area()
		var logical: Vector2 = get_viewport_rect().size
		if screen.x > 0 and screen.y > 0 and safe.size.x > 0 and safe.size.y > 0:
			margins[0] += maxi(0, roundi(safe.position.x * logical.x / screen.x))
			margins[1] += maxi(0, roundi(safe.position.y * logical.y / screen.y))
			margins[2] += maxi(0, roundi((screen.x - safe.end.x) * logical.x / screen.x))
			margins[3] += maxi(0, roundi((screen.y - safe.end.y) * logical.y / screen.y))
	for i in range(4):
		root_margin.add_theme_constant_override("margin_" + ["left","top","right","bottom"][i], margins[i])

func card(parent: Control) -> VBoxContainer:
	var panel := PanelContainer.new()
	parent.add_child(panel)
	var col := VBoxContainer.new()
	col.add_theme_constant_override("separation", 5)
	panel.add_child(col)
	return col

func build_header(parent: Control) -> void:
	var header: VBoxContainer = card(parent)
	var row := HBoxContainer.new()
	header.add_child(row)
	var identity := VBoxContainer.new()
	identity.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	row.add_child(identity)
	level_label = make_label(identity, "김덕후", 27, false)
	status_label = make_label(identity, "", 18, false)
	status_label.add_theme_color_override("font_color", GameSkin.MUTED)
	var coin := VBoxContainer.new()
	row.add_child(coin)
	make_label(coin, "보유 골드", 17)
	title_label = make_label(coin, "0", 29)
	title_label.add_theme_color_override("font_color", GameSkin.GOLD)
	xp_bar = make_bar(header, GameSkin.GOLD, 10)
	hero_hp_bar = make_bar(header, GameSkin.GREEN, 17)

func new_page(parent: Control) -> VBoxContainer:
	var page := VBoxContainer.new()
	parent.add_child(page)
	page.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	pages.append(page)
	return page

func scroll_page(parent: Control, heading: String, detail: String) -> VBoxContainer:
	var page: VBoxContainer = new_page(parent)
	var top: VBoxContainer = card(page)
	make_label(top, heading, 30, false)
	make_label(top, detail, 18, false)
	var scroll := ScrollContainer.new()
	scroll.size_flags_vertical = Control.SIZE_EXPAND_FILL
	scroll.horizontal_scroll_mode = ScrollContainer.SCROLL_MODE_DISABLED
	page.add_child(scroll)
	var col := VBoxContainer.new()
	col.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	scroll.add_child(col)
	return col

func build_battle(parent: Control) -> void:
	var page: VBoxContainer = new_page(parent)
	var battle_top: VBoxContainer = card(page)
	boss_notice = make_label(battle_top, "", 22)
	hp_bar = make_bar(battle_top, Color("#e27872"), 13)
	arena = Arena.new()
	arena.model = battle
	arena.custom_minimum_size.y = 180
	arena.size_flags_vertical = Control.SIZE_EXPAND_FILL
	page.add_child(arena)
	var power_card: VBoxContainer = card(page)
	gauge_label = make_label(power_card, "망상 게이지", 19)
	gauge_label.add_theme_color_override("font_color", GameSkin.PURPLE.lightened(0.35))
	gauge_bar = make_bar(power_card, GameSkin.PURPLE, 18)
	var actions := HBoxContainer.new()
	power_card.add_child(actions)
	awake_button = make_button(actions, "각성", func(): battle.awaken(), 56)
	awake_button.add_theme_stylebox_override("normal", GameSkin.style(Color("#70439b"), GameSkin.PURPLE))
	guard_button = make_button(actions, "가드", func(): battle.guard(), 56)
	var skill_row := HBoxContainer.new()
	power_card.add_child(skill_row)
	for slot in range(battle.skills.definitions.size()):
		var index: int = slot
		var b: Button = make_button(skill_row, SKILL_NAMES[index], func(): battle.skill(index), 66)
		b.add_theme_font_size_override("font_size", 19)
		skill_buttons.append(b)
	var upgrades := HBoxContainer.new()
	page.add_child(upgrades)
	power_button = make_button(upgrades, "공격력", func(): battle.upgrade("power"), 68)
	speed_button = make_button(upgrades, "공격속도", func(): battle.upgrade("speed"), 68)
	retry_button = make_button(page, "재도전", func(): battle.retry_boss(), 48)
	retry_button.hide()

func build_equipment(parent: Control) -> void:
	var col: VBoxContainer = scroll_page(parent, "장비", "획득한 무기와 방어구를 선택해 장착합니다.")
	weapon_list = card(col)
	armor_list = card(col)

func build_skills(parent: Control) -> void:
	var col: VBoxContainer = scroll_page(parent, "스킬", "레벨별 해금 · 자동 사용 설정")
	for slot in range(battle.skills.definitions.size()):
		var index: int = slot
		var def: Dictionary = battle.skills.definitions[index]
		var item: VBoxContainer = card(col)
		make_label(item, SKILL_NAMES[index], 26, false)
		make_label(item, "Lv.%d 해금 | 재사용 %d초" % [int(def["unlockLevel"]), int(def["cooldown"])], 19, false)
		skill_toggles.append(make_toggle(item, "자동 사용", battle.skills.automatic[index], func(v: bool): battle.skills.automatic[index] = v))

func build_settings(parent: Control) -> void:
	var col: VBoxContainer = scroll_page(parent, "설정", "전투는 다른 탭에서도 계속됩니다.")
	var auto: VBoxContainer = card(col)
	make_label(auto, "자동 전투", 26, false)
	make_toggle(auto, "자동 스킬", battle.auto_skill, func(v: bool): battle.auto_skill = v)
	make_toggle(auto, "자동 각성", battle.auto_awaken, func(v: bool): battle.auto_awaken = v)
	make_toggle(auto, "자동 가드", battle.auto_guard, func(v: bool): battle.auto_guard = v)
	make_toggle(auto, "자동 재도전", battle.auto_retry, func(v: bool): battle.auto_retry = v)
	farm_list = card(col)

func select_tab(index: int) -> void:
	if index < 0 or index >= pages.size():
		return
	active_tab = index
	for i in range(pages.size()):
		pages[i].visible = i == index
		tab_buttons[i].set_pressed_no_signal(i == index)
	if arena != null:
		arena.set_process(index == 0)
	refresh()

func make_label(parent: Control, value: String, font_size: int, centered: bool = true) -> Label:
	var item := Label.new()
	item.text = value
	item.add_theme_font_size_override("font_size", font_size)
	item.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER if centered else HORIZONTAL_ALIGNMENT_LEFT
	parent.add_child(item)
	return item

func make_bar(parent: Control, color: Color, height: float) -> ProgressBar:
	var bar := ProgressBar.new()
	bar.custom_minimum_size.y = height
	GameSkin.color_bar(bar, color)
	parent.add_child(bar)
	return bar

func make_button(parent: Control, label: String, action: Callable, height: float = 54) -> Button:
	var item := Button.new()
	item.text = label
	item.custom_minimum_size.y = height
	item.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	item.add_theme_font_size_override("font_size", 22)
	parent.add_child(item)
	item.pressed.connect(func(): action.call(); refresh(); save_game())
	return item

func make_toggle(parent: Control, label: String, initial: bool, action: Callable) -> CheckButton:
	var item := CheckButton.new()
	item.text = label
	item.button_pressed = initial
	item.custom_minimum_size.y = 48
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
	if title_label == null or boss_notice == null or tab_buttons.size() != 4:
		return
	var form: String = "방구석 덕후"
	if battle.growth.level >= 100:
		form = "중2병 검사"
	elif battle.growth.level >= 30:
		form = "코스프레 용사"
	if battle.awakened > 0:
		form = "흑염룡 각성"
	level_label.text = "Lv.%d 김덕후 · %s" % [battle.growth.level, form]
	title_label.text = "%d G" % battle.gold
	status_label.text = "HP %d/%d  ·  방어 %d" % [int(battle.player_hp), int(battle.max_player_hp()), int(battle.defense.defense_points(battle.growth.level))]
	xp_bar.max_value = battle.growth.required_xp(battle.growth.level)
	xp_bar.value = xp_bar.max_value if battle.growth.level >= battle.growth.max_level() else battle.growth.xp
	hero_hp_bar.max_value = battle.max_player_hp()
	hero_hp_bar.value = battle.player_hp
	var mode: String = "반복" if battle.repeat_stage > 0 else "안전 사냥" if battle.farming else "자동 돌파"
	boss_notice.text = "초보자의 숲 · %02d  |  %s" % [battle.encounter_stage(), mode]
	if battle.is_boss():
		boss_notice.text = "보스 %02d · 페이즈 %d  |  %.1f초" % [battle.stage, battle.phase, battle.boss_time]
	if battle.warning > 0.0:
		boss_notice.text = ("젤리 폭풍!" if battle.phase == 3 else "강력한 공격!") + "  %.1f초 · 가드!" % battle.warning
	hp_bar.max_value = battle.max_hp()
	hp_bar.value = battle.hp
	gauge_bar.value = battle.gauge
	gauge_label.text = "망상 게이지  %d%%" % int(battle.gauge)
	awake_button.text = "각성 %.1f초" % battle.awakened if battle.awakened > 0.0 else "흑염룡 각성"
	awake_button.disabled = battle.gauge < 100 or battle.awakened > 0 or battle.completed
	guard_button.disabled = battle.warning <= 0.0 or battle.defense.guard_reserved or battle.defense.guard_clock > 0.0 or battle.completed
	guard_button.text = "가드 준비!" if battle.defense.guard_reserved else "가드 %.1f초" % battle.defense.guard_clock if battle.defense.guard_clock > 0 else "가드"
	for slot in range(skill_buttons.size()):
		var unlocked: bool = battle.skills.unlocked(slot, battle.growth.level)
		var timer: float = battle.skills.timers[slot]
		var suffix: String = "\nLv.%d" % int(battle.skills.definitions[slot]["unlockLevel"]) if not unlocked else "\n%.1f초" % timer if timer > 0 else "\n준비"
		skill_buttons[slot].text = SKILL_NAMES[slot] + suffix
		skill_buttons[slot].disabled = not unlocked or timer > 0 or battle.completed
		skill_toggles[slot].disabled = not unlocked
	power_button.text = "공격력 Lv.%d\n%d G" % [battle.power, battle.cost(battle.power)]
	power_button.disabled = battle.power >= Balance.MAX_UPGRADE or battle.gold < battle.cost(battle.power)
	speed_button.text = "공격속도 Lv.%d\n%d G" % [battle.speed, battle.cost(battle.speed)]
	speed_button.disabled = battle.speed >= Balance.MAX_UPGRADE or battle.gold < battle.cost(battle.speed)
	retry_button.visible = battle.farming or battle.completed
	retry_button.disabled = not battle.farming or battle.completed
	retry_button.text = "스테이지 완료!" if battle.completed else "도전 재개"
	if active_tab == 1:
		refresh_equipment()
	elif active_tab == 3:
		refresh_farm()

func clear_children(parent: Control) -> void:
	for child in parent.get_children():
		parent.remove_child(child)
		child.queue_free()

func refresh_equipment() -> void:
	if weapon_revision != battle.equipment.revision:
		weapon_revision = battle.equipment.revision
		clear_children(weapon_list)
		make_label(weapon_list, "보유 무기", 25, false)
		for item in battle.equipment.items:
			var id: int = int(item["instanceId"])
			var def: Dictionary = battle.equipment.definition(item["definitionId"])
			var selected: bool = id == battle.equipment.equipped_id
			var name_text: String = WEAPON_NAMES.get(def["id"], def["label"])
			var b: Button = make_button(weapon_list, "%s  ·  공격 +%d%s" % [name_text, int(def["attack"]), "  [장착]" if selected else ""], func(): battle.equipment.equip(id), 65)
			b.disabled = selected
	var key: String = "%d:%s" % [battle.cleared_stage(), battle.defense.armor_id]
	if armor_seen != key:
		armor_seen = key
		clear_children(armor_list)
		make_label(armor_list, "방어구 세트", 25, false)
		for id in ARMOR_NAMES:
			var armor: String = id
			var equipped: bool = armor == battle.defense.armor_id
			var available: bool = battle.defense.available(armor, battle.cleared_stage())
			var label: String = ARMOR_NAMES[armor] + ("  [장착]" if equipped else "  [잠김]" if not available else "")
			var b: Button = make_button(armor_list, label, func(): battle.equip_armor(armor), 60)
			b.disabled = equipped or not available

func refresh_farm() -> void:
	var key: String = "%d:%d:%s:%s" % [battle.cleared_stage(), battle.repeat_stage, str(battle.completed), str(battle.farming)]
	if key == farm_seen:
		return
	farm_seen = key
	clear_children(farm_list)
	make_label(farm_list, "사냥 방식", 26, false)
	var push: Button = make_button(farm_list, "자동 돌파", func(): battle.set_repeat(0), 58)
	push.disabled = battle.completed or battle.repeat_stage == 0
	for target in range(1, battle.cleared_stage() + 1):
		if target % Balance.BOSS_EVERY == 0:
			continue
		var selected_stage: int = target
		var b: Button = make_button(farm_list, "%02d 스테이지 반복" % target, func(): battle.set_repeat(selected_stage), 55)
		b.disabled = battle.completed or battle.repeat_stage == target

func show_save_notice(message: String) -> void:
	if save_notice != null:
		save_notice.text = message
		save_notice.show()

func save_game() -> void:
	if not saves.loaded:
		return
	if saves.blocked:
		show_save_notice("저장 파일 보호 중 · 진행 저장 불가")
		return
	if not saves.save_state(battle.snapshot()):
		show_save_notice("저장 실패 · 다음 저장 시 재시도")
	elif save_notice != null and save_notice.text == "저장 실패 · 다음 저장 시 재시도":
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
		apply_safe_area()
	elif what == NOTIFICATION_WM_CLOSE_REQUEST:
		save_game()
