extends RefCounted
# Prototype set loadouts; individual armor slots/inventory come later.
const PATH = "res://data/armor.json"
const GUARD_SECONDS: float = 6.0
var catalog: Dictionary = {}
var config_valid: bool = false
var armor_id: String = "none"
var shield: float = 0.0
var guard_clock: float = 0.0
var guard_reserved: bool = false
var last_damage: float = 0.0
var last_guard: String = ""

func _init() -> void:
	var parser := JSON.new()
	if FileAccess.file_exists(PATH) and parser.parse(FileAccess.get_file_as_string(PATH)) == OK and validate_catalog(parser.data):
		catalog = parser.data
		config_valid = true

static func validate_catalog(data: Variant) -> bool:
	if not data is Dictionary or data.get("schemaVersion") != 1 or not data.get("slots") is Array or data["slots"].size() != 6 or not data.get("sets") is Array:
		return false
	var seen: Dictionary = {}
	for entry in data["sets"]:
		if not entry is Dictionary or not entry.get("id") is String or seen.has(entry["id"]):
			return false
		if not entry["id"] in ["cardboard", "otaku"] or not entry.get("label") is String:
			return false
		for key in ["unlockStage", "hpPerPiece", "defPerPiece"]:
			var n: Variant = entry.get(key)
			if not (n is int or n is float) or not is_finite(float(n)) or float(n) < 0 or float(n) > 1000 or floor(float(n)) != float(n):
				return false
		seen[entry["id"]] = true
	return seen.size() == 2

func entry(id: String) -> Dictionary:
	for item in catalog.get("sets", []):
		if item["id"] == id:
			return item
	return {}

func available(id: String, cleared: int) -> bool:
	if id == "none":
		return true
	var item: Dictionary = entry(id)
	return not item.is_empty() and cleared >= int(item["unlockStage"])

func equip(id: String, cleared: int) -> bool:
	if not available(id, cleared):
		return false
	armor_id = id
	shield = 0.0
	return true

func max_health(level: int) -> float:
	var base: float = 100.0 + 5.0 * (level - 1) + 6.0 * float(entry(armor_id).get("hpPerPiece", 0))
	return round(base * (1.1 if armor_id == "cardboard" else 1.0))

func defense_points(level: int) -> float:
	var base: float = 10.0 + 2.0 * (level - 1) + 6.0 * float(entry(armor_id).get("defPerPiece", 0))
	return base * (1.1 if armor_id == "cardboard" else 1.0)

func request_guard(warning: bool) -> bool:
	if not warning or guard_clock > 0.0 or guard_reserved:
		return false
	guard_reserved = true
	return true

func tick(delta: float) -> void:
	guard_clock = maxf(0.0, guard_clock - delta)

func clear_encounter() -> void:
	shield = 0.0
	guard_reserved = false
	last_guard = ""

func receive(raw: float, special: bool, automatic: bool, level: int, stage: int) -> float:
	if not is_finite(raw) or raw <= 0.0:
		return 0.0
	var points: float = defense_points(level)
	var k: float = 100.0 + 10.0 * stage
	var amount: float = maxf(1.0, round(raw * (1.0 - minf(0.75, points / (points + k)))))
	last_guard = ""
	if special and guard_clock <= 0.0 and (guard_reserved or automatic):
		last_guard = "MANUAL" if guard_reserved else "AUTO"
		amount = maxf(1.0, round(amount * (0.3 if guard_reserved else 0.6)))
		guard_clock = GUARD_SECONDS
		if armor_id == "cardboard":
			shield = minf(max_health(level) * 0.3, maxf(shield, max_health(level) * 0.05))
	if special:
		guard_reserved = false
	var absorbed: float = minf(shield, amount)
	shield -= absorbed
	last_damage = amount - absorbed
	return last_damage
