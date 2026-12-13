extends RefCounted
# v2 disk envelope, retaining the v1 battle snapshot contract.
const Balance = preload("res://balance.gd")
const Equipment = preload("res://equipment.gd")
const Defense = preload("res://defense.gd")
const SkillBook = preload("res://skill_book.gd")
const VERSION: int = 2
const MAX_REVISION: int = 1000000000000
const MAX_BYTES: int = 1048576
var path: String
var revision: int = 0
var blocked: bool = false
var status: String = "new"
var loaded: bool = false

func _init(file_path: String = "user://otaku_hero_v1.json") -> void:
	path = file_path

static func valid_integer(value: Variant, low: int, high: int) -> bool:
	if not (value is int or value is float):
		return false
	var number: float = float(value)
	return is_finite(number) and number >= low and number <= high and floor(number) == number

static func valid_state(state: Variant) -> bool:
	if not state is Dictionary:
		return false
	if not valid_integer(state.get("version"), 1, 1):
		return false
	if not valid_integer(state.get("stage"), 1, Balance.MAX_STAGE):
		return false
	if not valid_integer(state.get("gold"), 0, Balance.MAX_GOLD):
		return false
	for key in ["power", "speed"]:
		if not valid_integer(state.get(key), 1, Balance.MAX_UPGRADE):
			return false
	if not valid_integer(state.get("total_kills"), 0, Balance.MAX_KILLS):
		return false
	if state.has("xp_total") and not valid_integer(state.get("xp_total"), 0, 1000000000000):
		return false
	if state.has("equipment") and not Equipment.valid_snapshot(state.get("equipment")):
		return false
	if not state.get("completed") is bool:
		return false
	if state["completed"] and int(state["stage"]) != Balance.MAX_STAGE:
		return false
	var cleared: int = int(state["stage"]) if state["completed"] else int(state["stage"]) - 1
	if state.has("armor_id"):
		if not state["armor_id"] is String or not Defense.new().available(state["armor_id"], cleared):
			return false
	for key in ["auto_guard", "auto_skill", "auto_awaken", "auto_retry"]:
		if state.has(key) and not state[key] is bool:
			return false
	if state.has("skill_auto") and not SkillBook.valid_toggles(state["skill_auto"]):
		return false
	if state.has("repeat_stage"):
		if not valid_integer(state["repeat_stage"], 0, cleared):
			return false
		var target: int = int(state["repeat_stage"])
		if target > 0 and (state["completed"] or target % Balance.BOSS_EVERY == 0):
			return false
	return true

# JSON numbers are floats in Godot. Canonicalize before comparing snapshots.
static func normalize_state(state: Dictionary) -> Dictionary:
	var normalized: Dictionary = state.duplicate(true)
	for key in ["version", "stage", "gold", "power", "speed", "total_kills"]:
		normalized[key] = int(state[key])
	if state.has("xp_total"):
		normalized["xp_total"] = int(state["xp_total"])
	if state.has("equipment"):
		normalized["equipment"] = Equipment.normalize_snapshot(state["equipment"])
	if state.has("repeat_stage"):
		normalized["repeat_stage"] = int(state["repeat_stage"])
	return normalized

static func decode(value: Variant) -> Dictionary:
	if not value is Dictionary:
		return {}
	if valid_integer(value.get("version"), 1, 1) and valid_state(value):
		return {"version": VERSION, "revision": 0, "state": normalize_state(value)}
	if not valid_integer(value.get("version"), VERSION, VERSION):
		return {}
	if not valid_integer(value.get("revision"), 1, MAX_REVISION) or not valid_state(value.get("state")):
		return {}
	return {"version": VERSION, "revision": int(value["revision"]), "state": normalize_state(value["state"])}

func read_raw(file_path: String) -> Variant:
	if not FileAccess.file_exists(file_path):
		return null
	var file := FileAccess.open(file_path, FileAccess.READ)
	if file == null or file.get_length() > MAX_BYTES:
		return null
	# JSON.parse rather than parse_string: expected malformed input is handled without engine error logging.
	var parser := JSON.new()
	var raw_text: String = file.get_as_text()
	file.close()
	if parser.parse(raw_text) != OK:
		return null
	return parser.data

func is_future(value: Variant) -> bool:
	return value is Dictionary and valid_integer(value.get("version"), VERSION + 1, MAX_REVISION)

func load_state() -> Dictionary:
	loaded = true
	blocked = false
	revision = 0
	var raw: Variant = read_raw(path)
	if is_future(raw):
		blocked = true
		status = "future"
		return {}
	var primary: Dictionary = decode(raw)
	if not primary.is_empty():
		revision = int(primary["revision"])
		status = "migrated" if revision == 0 else "loaded"
		return primary["state"]
	var backup_raw: Variant = read_raw(path + ".bak")
	if is_future(backup_raw):
		blocked = true
		status = "future"
		return {}
	var backup: Dictionary = decode(backup_raw)
	if not backup.is_empty():
		revision = int(backup["revision"])
		status = "recovered"
		return backup["state"]
	if FileAccess.file_exists(path) or FileAccess.file_exists(path + ".bak") or FileAccess.file_exists(path + ".tmp"):
		blocked = true
		status = "corrupt"
	else:
		status = "new"
	return {}

func write_verified(file_path: String, envelope: Dictionary) -> bool:
	var file := FileAccess.open(file_path, FileAccess.WRITE)
	if file == null:
		return false
	file.store_string(JSON.stringify(envelope))
	file.flush()
	var result: Error = file.get_error()
	file.close()
	if result != OK:
		return false
	return decode(read_raw(file_path)) == envelope

func replace_file(from_path: String, to_path: String) -> bool:
	return DirAccess.rename_absolute(ProjectSettings.globalize_path(from_path), ProjectSettings.globalize_path(to_path)) == OK

func save_state(state: Dictionary) -> bool:
	if not loaded or blocked or not valid_state(state) or revision >= MAX_REVISION:
		return false
	var raw: Variant = read_raw(path)
	var old: Dictionary = decode(raw)
	if is_future(raw) or is_future(read_raw(path + ".bak")):
		blocked = true
		status = "future"
		return false
	var envelope: Dictionary = {"version": VERSION, "revision": revision + 1, "state": normalize_state(state)}
	if not write_verified(path + ".tmp", envelope):
		return false
	# Keep the last known good file; never copy a corrupt primary over a good backup.
	if not old.is_empty():
		if int(old["revision"]) > revision:
			return false
		# Preserve migrated v1 as a v2 backup with revision 1 only after a v2 commit exists.
		# For initial migration, keep the original v1 bytes in the backup.
		if int(old["revision"]) == 0:
			var original: Variant = raw
			var backup_file := FileAccess.open(path + ".bak.tmp", FileAccess.WRITE)
			if backup_file == null:
				return false
			backup_file.store_string(JSON.stringify(original))
			backup_file.flush()
			var backup_error: Error = backup_file.get_error()
			backup_file.close()
			if backup_error != OK or decode(read_raw(path + ".bak.tmp")) != old:
				return false
		elif not write_verified(path + ".bak.tmp", old):
			return false
		if not replace_file(path + ".bak.tmp", path + ".bak"):
			return false
	if not replace_file(path + ".tmp", path):
		return false
	revision += 1
	return true
