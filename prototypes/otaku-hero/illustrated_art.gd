extends RefCounted
# Only activate a complete, validated illustration pack. Keep vector fallback intact.
const CELL: int = 256
const FRAMES: int = 18
const FORM_NAMES = ["base", "cosplay", "awake"]
const DIRECTORY = "res://assets/characters/illustrated/"

static func validate_atlas(image: Image) -> bool:
	if image == null or image.is_empty() or image.get_width() != 1536 or image.get_height() != 768:
		return false
	for i in range(FRAMES):
		var cell: Image = image.get_region(Rect2i((i % 6) * CELL, floori(float(i) / 6.0) * CELL, CELL, CELL))
		var bounds: Rect2i = cell.get_used_rect()
		if bounds.size.y < 135 or bounds.size.y > 214 or bounds.size.x < 50 or bounds.position.x < 4 or bounds.position.y < 4 or bounds.end.x > 252 or bounds.end.y > 252:
			return false
		# Foot baseline should remain stable for these three grounded clips.
		if abs(bounds.end.y - 220) > 12:
			return false
	return true

static func validate_anchors(value: Variant) -> bool:
	if not value is Dictionary or value.get("schemaVersion") != 1 or not value.get("frames") is Array or value["frames"].size() != FRAMES:
		return false
	for frame in value["frames"]:
		if not frame is Dictionary:
			return false
		for key in ["x","y","angle"]:
			var n: Variant = frame.get(key)
			if not (n is float or n is int) or not is_finite(float(n)):
				return false
		if frame["x"] < 4 or frame["x"] > 252 or frame["y"] < 4 or frame["y"] > 252 or absf(float(frame["angle"])) > 360.0:
			return false
	return true

static func load_form(form: String) -> Dictionary:
	if not form in FORM_NAMES:
		return {}
	var path: String = DIRECTORY + form + ".png"
	var metadata: String = DIRECTORY + form + ".json"
	if not ResourceLoader.exists(path, "Texture2D") or not FileAccess.file_exists(metadata):
		return {}
	var tex := ResourceLoader.load(path, "Texture2D") as Texture2D
	if tex == null or not validate_atlas(tex.get_image()):
		return {}
	var parser := JSON.new()
	if parser.parse(FileAccess.get_file_as_string(metadata)) != OK or not validate_anchors(parser.data):
		return {}
	return {"texture": tex, "anchors": parser.data["frames"]}

static func load_background(layer: String, fallback: Texture2D) -> Texture2D:
	var path: String = "res://assets/backgrounds/ch01/" + layer + ".png"
	if not ResourceLoader.exists(path, "Texture2D"):
		return fallback
	var tex := ResourceLoader.load(path, "Texture2D") as Texture2D
	if tex == null or tex.get_width() != 1440 or tex.get_height() != 720:
		return fallback
	return tex
