extends RefCounted
const PATH = "res://data/skills.json"
const COUNT = 4
const IDS = ["delivery_strike", "black_dragon", "lightstick_combo", "blanket_kick"]
var definitions: Array = []
var timers: Array[float] = [0.0, 0.0, 0.0, 0.0]
var automatic: Array[bool] = [true, true, true, true]
var config_valid: bool = false

func _init() -> void:
	var parser := JSON.new()
	if FileAccess.file_exists(PATH) and parser.parse(FileAccess.get_file_as_string(PATH)) == OK and validate(parser.data):
		definitions = parser.data["skills"]
		config_valid = true
	else:
		definitions = [{"id": "delivery_strike", "label": "Delivery", "unlockLevel": 1, "cooldown": 6, "multiplier": 4, "hits": 1, "area": false}]

static func number(value: Variant, low: float, high: float, whole: bool = false) -> bool:
	if not (value is float or value is int):
		return false
	var n: float = float(value)
	return is_finite(n) and n >= low and n <= high and (not whole or floor(n) == n)

static func validate(data: Variant) -> bool:
	if not data is Dictionary or data.get("schemaVersion") != 1:
		return false
	var entries: Variant = data.get("skills")
	if not entries is Array or entries.size() != COUNT:
		return false
	for i in range(COUNT):
		var item: Variant = entries[i]
		if not item is Dictionary or item.get("id") != IDS[i] or not item.get("label") is String:
			return false
		if not number(item.get("unlockLevel"), 1, 100, true) or not number(item.get("cooldown"), 0.5, 120) or not number(item.get("multiplier"), 0.1, 20) or not number(item.get("hits"), 1, 10, true) or not item.get("area") is bool:
			return false
		if item["area"] and int(item["hits"]) != 1:
			return false
	return true

static func valid_toggles(value: Variant) -> bool:
	if not value is Array or value.size() != COUNT:
		return false
	for flag in value:
		if not flag is bool:
			return false
	return true

func restore_toggles(value: Variant) -> void:
	if valid_toggles(value):
		for i in range(COUNT):
			automatic[i] = value[i]

func unlocked(slot: int, level: int) -> bool:
	return slot >= 0 and slot < definitions.size() and level >= int(definitions[slot]["unlockLevel"])

func ready(slot: int, level: int) -> bool:
	return unlocked(slot, level) and timers[slot] <= 0.0

func consume(slot: int) -> void:
	timers[slot] = float(definitions[slot]["cooldown"])

func tick(delta: float) -> void:
	for i in range(COUNT):
		timers[i] = maxf(0.0, timers[i] - delta)
