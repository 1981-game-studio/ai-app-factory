extends RefCounted
# Independent progression model. Initial 30-stage prototype, level cap 100.
const CONFIG_PATH: String = "res://data/progression.json"
const MAX_TOTAL_XP: int = 1000000000000
const DEFAULT_CONFIG = {"schemaVersion": 1, "maxLevel": 100, "nextXp": {"base": 10, "linear": 2, "quadratic": 0.12}, "killXp": {"base": 4, "stageGrowth": 1.05, "bossMultiplier": 5}, "evolutions": [{"level": 1, "id": "room_otaku", "label": "Room Otaku"}, {"level": 30, "id": "cosplay_hero", "label": "Cosplay Hero"}, {"level": 100, "id": "chuunibyou_knight", "label": "Chuunibyou Knight"}]}
var config: Dictionary = {}
var config_valid: bool = false
var total_xp: int = 0
var level: int = 1
var xp: int = 0

func _init() -> void:
	var parser := JSON.new()
	if FileAccess.file_exists(CONFIG_PATH) and parser.parse(FileAccess.get_file_as_string(CONFIG_PATH)) == OK and validate_config(parser.data):
		config = parser.data
		config_valid = true
	else:
		# Keep a playable fallback but fail CI via config_valid.
		config = DEFAULT_CONFIG.duplicate(true)

static func valid_number(value: Variant, low: float, high: float, whole: bool = false) -> bool:
	if not (value is int or value is float):
		return false
	var n: float = float(value)
	return is_finite(n) and n >= low and n <= high and (not whole or floor(n) == n)

static func validate_config(value: Variant) -> bool:
	if not value is Dictionary or not valid_number(value.get("schemaVersion"), 1, 1, true):
		return false
	if not valid_number(value.get("maxLevel"), 1, 5000, true):
		return false
	var next: Variant = value.get("nextXp")
	var reward: Variant = value.get("killXp")
	var forms: Variant = value.get("evolutions")
	if not next is Dictionary or not reward is Dictionary or not forms is Array or forms.is_empty():
		return false
	if not valid_number(next.get("base"), 1, 1000000) or not valid_number(next.get("linear"), 0, 1000000) or not valid_number(next.get("quadratic"), 0, 1000000):
		return false
	if not valid_number(reward.get("base"), 1, 1000000) or not valid_number(reward.get("stageGrowth"), 1, 1.2) or not valid_number(reward.get("bossMultiplier"), 1, 100):
		return false
	var previous: int = 0
	var ids: Dictionary = {}
	for form in forms:
		if not form is Dictionary or not valid_number(form.get("level"), previous + 1, int(value["maxLevel"]), true):
			return false
		var id: Variant = form.get("id")
		var label: Variant = form.get("label")
		if not id is String or id.is_empty() or ids.has(id) or not label is String or label.is_empty():
			return false
		ids[id] = true
		previous = int(form["level"])
	return int(forms[0]["level"]) == 1

func max_level() -> int:
	return int(config["maxLevel"])

func required_xp(at_level: int) -> int:
	var n: float = float(clampi(at_level, 1, max_level()) - 1)
	var curve: Dictionary = config["nextXp"]
	return maxi(1, int(round(float(curve["base"]) + float(curve["linear"]) * n + float(curve["quadratic"]) * n * n)))

func kill_reward(stage: int, boss: bool) -> int:
	var curve: Dictionary = config["killXp"]
	var amount: float = float(curve["base"]) * pow(float(curve["stageGrowth"]), clampi(stage, 1, 30) - 1)
	return maxi(1, int(round(amount * (float(curve["bossMultiplier"]) if boss else 1.0))))

func gain(amount: int) -> void:
	if amount <= 0:
		return
	var added: int = mini(amount, MAX_TOTAL_XP - total_xp)
	total_xp += added
	xp += added
	while level < max_level() and xp >= required_xp(level):
		xp -= required_xp(level)
		level += 1

func restore_total(value: int) -> void:
	total_xp = 0
	level = 1
	xp = 0
	gain(clampi(value, 0, MAX_TOTAL_XP))

func evolution_label() -> String:
	var label: String = "Room Otaku"
	for form in config["evolutions"]:
		if level < int(form["level"]):
			break
		label = str(form["label"])
	return label
