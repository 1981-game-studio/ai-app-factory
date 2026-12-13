extends RefCounted
# Prototype weapon catalog, per-instance inventory, and first-clear rewards.
# Family-specific attack patterns and armor arrive in EQ-02/EQ-04.
const PATH: String = "res://data/weapons.json"
const STARTER: String = "cheap_lightstick"
const CAPACITY: int = 100
const MAX_ID: int = 1000000000
static var cached: Dictionary = {}
var catalog: Dictionary = {}
var config_valid: bool = false
var items: Array = []
var equipped_id: int = 0
var next_id: int = 1
var revision: int = 0

func _init() -> void:
	catalog = load_catalog()
	config_valid = not catalog.is_empty()
	if not config_valid:
		catalog = {"schemaVersion": 1, "capacity": CAPACITY, "families": {"idol": {"damageMultiplier": 0.8, "interval": 0.65}}, "weapons": [{"id": STARTER, "label": "Cheap Lightstick", "slot": "weapon", "family": "idol", "rarity": "common", "attack": 0, "firstClearStage": 0}]}
	equipped_id = grant(STARTER)

static func whole(value: Variant, low: int, high: int) -> bool:
	if not (value is int or value is float):
		return false
	var n: float = float(value)
	return is_finite(n) and n >= low and n <= high and floor(n) == n

static func positive(value: Variant) -> bool:
	return (value is int or value is float) and is_finite(float(value)) and float(value) > 0.0 and float(value) <= 100.0

static func validate_catalog(data: Variant) -> bool:
	if not data is Dictionary or not whole(data.get("schemaVersion"), 1, 1) or not whole(data.get("capacity"), CAPACITY, CAPACITY):
		return false
	var families: Variant = data.get("families")
	var definitions: Variant = data.get("weapons")
	if not families is Dictionary or not definitions is Array or definitions.is_empty() or definitions.size() > CAPACITY:
		return false
	for key in families:
		var profile: Variant = families[key]
		if not profile is Dictionary or not positive(profile.get("damageMultiplier")) or not positive(profile.get("interval")):
			return false
	var seen: Dictionary = {}
	var stages: Dictionary = {}
	for def in definitions:
		if not def is Dictionary:
			return false
		var key: Variant = def.get("id")
		var label: Variant = def.get("label")
		if not key is String or key.is_empty() or seen.has(key) or not label is String or label.is_empty():
			return false
		if def.get("slot") != "weapon" or not families.has(def.get("family")) or not def.get("rarity") in ["common", "uncommon", "rare", "epic", "legendary", "mythic", "transcendent", "creator"]:
			return false
		if not whole(def.get("attack"), 0, 1000000) or not whole(def.get("firstClearStage"), 0, 30):
			return false
		var milestone: int = int(def["firstClearStage"])
		if stages.has(milestone) or (milestone == 0) != (key == STARTER):
			return false
		seen[key] = true
		stages[milestone] = true
	return seen.has(STARTER)

static func load_catalog() -> Dictionary:
	if not cached.is_empty():
		return cached
	var parser := JSON.new()
	if FileAccess.file_exists(PATH) and parser.parse(FileAccess.get_file_as_string(PATH)) == OK and validate_catalog(parser.data):
		cached = parser.data
	return cached

static func find_definition(data: Dictionary, definition_id: String) -> Dictionary:
	for def in data.get("weapons", []):
		if def["id"] == definition_id:
			return def
	return {}

func definition(definition_id: String) -> Dictionary:
	return find_definition(catalog, definition_id)

func instance(instance_id: int) -> Dictionary:
	for item in items:
		if int(item["instanceId"]) == instance_id:
			return item
	return {}

func grant(definition_id: String) -> int:
	if definition(definition_id).is_empty() or items.size() >= CAPACITY or next_id >= MAX_ID:
		return 0
	var new_id: int = next_id
	next_id += 1
	items.append({"instanceId": new_id, "definitionId": definition_id, "enhanceLevel": 0, "locked": false})
	revision += 1
	return new_id

func owns(definition_id: String) -> bool:
	for item in items:
		if item["definitionId"] == definition_id:
			return true
	return false

func award_clear(stage: int) -> void:
	for def in catalog.get("weapons", []):
		if int(def["firstClearStage"]) == stage and not owns(def["id"]):
			grant(def["id"])

func equip(instance_id: int) -> bool:
	if instance(instance_id).is_empty():
		return false
	if equipped_id != instance_id:
		equipped_id = instance_id
		revision += 1
	return true

func equipped_definition() -> Dictionary:
	var item: Dictionary = instance(equipped_id)
	return definition(str(item.get("definitionId", STARTER)))

func attack_bonus() -> int:
	return int(equipped_definition().get("attack", 0))

func weapon_profile() -> Dictionary:
	return catalog.get("families", {}).get(equipped_definition().get("family", "idol"), {"damageMultiplier": 0.8, "interval": 0.65})

func basic_multiplier() -> float:
	return float(weapon_profile().get("damageMultiplier", 0.8))

func attack_interval(speed: int) -> float:
	return maxf(0.18, float(weapon_profile().get("interval", 0.65)) / (1.0 + (speed - 1) * 0.1))

func snapshot() -> Dictionary:
	return {"next_id": next_id, "equipped_id": equipped_id, "items": items.duplicate(true)}

static func valid_snapshot(value: Variant) -> bool:
	if not value is Dictionary or not whole(value.get("next_id"), 2, MAX_ID) or not whole(value.get("equipped_id"), 1, MAX_ID - 1):
		return false
	var inventory: Variant = value.get("items")
	if not inventory is Array or inventory.is_empty() or inventory.size() > CAPACITY:
		return false
	var data: Dictionary = load_catalog()
	if data.is_empty():
		return false
	var seen: Dictionary = {}
	for item in inventory:
		if not item is Dictionary or not whole(item.get("instanceId"), 1, int(value["next_id"]) - 1) or not whole(item.get("enhanceLevel"), 0, 100):
			return false
		var item_id: int = int(item["instanceId"])
		var def_id: Variant = item.get("definitionId")
		if seen.has(item_id) or not def_id is String or find_definition(data, def_id).is_empty() or not item.get("locked") is bool:
			return false
		seen[item_id] = true
	return seen.has(int(value["equipped_id"]))

static func normalize_snapshot(value: Dictionary) -> Dictionary:
	var normalized: Array = []
	for item in value["items"]:
		normalized.append({"instanceId": int(item["instanceId"]), "definitionId": str(item["definitionId"]), "enhanceLevel": int(item["enhanceLevel"]), "locked": item["locked"]})
	return {"next_id": int(value["next_id"]), "equipped_id": int(value["equipped_id"]), "items": normalized}

func restore(value: Dictionary) -> bool:
	if not valid_snapshot(value):
		return false
	var normalized: Dictionary = normalize_snapshot(value)
	items = normalized["items"]
	equipped_id = normalized["equipped_id"]
	next_id = normalized["next_id"]
	revision += 1
	return true
