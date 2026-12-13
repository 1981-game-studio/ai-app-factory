extends RefCounted
# Shared game skin, no external font or image dependencies.
const INK = Color("#172737")
const PANEL = Color("#24394b")
const EDGE = Color("#496477")
const TEXT = Color("#f6eddc")
const MUTED = Color("#b5c6d2")
const GOLD = Color("#f4cf77")
const GREEN = Color("#75cf95")
const PURPLE = Color("#aa7ce6")

static func style(fill: Color, edge: Color, radius: int = 12, bottom: int = 3) -> StyleBoxFlat:
	var box := StyleBoxFlat.new()
	box.bg_color = fill
	box.border_color = edge
	box.set_border_width_all(2)
	box.border_width_bottom = bottom
	box.set_corner_radius_all(radius)
	box.content_margin_left = 12
	box.content_margin_right = 12
	box.content_margin_top = 6
	box.content_margin_bottom = 6
	return box

static func make() -> Theme:
	var t := Theme.new()
	t.default_font_size = 23
	var font := SystemFont.new()
	font.font_names = PackedStringArray(["Noto Sans CJK KR", "Noto Sans KR", "sans-serif"])
	font.allow_system_fallback = true
	t.default_font = font
	t.set_color("font_color", "Label", TEXT)
	t.set_color("font_color", "Button", TEXT)
	t.set_color("font_hover_color", "Button", TEXT)
	t.set_color("font_pressed_color", "Button", GOLD)
	t.set_color("font_disabled_color", "Button", Color("#8295a5"))
	t.set_stylebox("normal", "Button", style(PANEL, EDGE))
	t.set_stylebox("hover", "Button", style(Color("#35526a"), Color("#91b8cb")))
	t.set_stylebox("pressed", "Button", style(Color("#405b68"), GOLD))
	t.set_stylebox("disabled", "Button", style(Color("#20303e"), Color("#344653")))
	t.set_stylebox("focus", "Button", style(Color(0,0,0,0), GOLD, 12, 2))
	t.set_stylebox("panel", "PanelContainer", style(PANEL, EDGE, 14, 2))
	t.set_color("font_color", "CheckButton", TEXT)
	t.set_constant("separation", "HBoxContainer", 8)
	t.set_constant("separation", "VBoxContainer", 8)
	return t

static func color_bar(bar: ProgressBar, color: Color) -> void:
	var bg := style(Color("#12212f"), Color("#3c5364"), 7, 2)
	var fill := style(color, color.lightened(0.15), 7, 2)
	bg.content_margin_top = 0
	bg.content_margin_bottom = 0
	fill.content_margin_top = 0
	fill.content_margin_bottom = 0
	bar.add_theme_stylebox_override("background", bg)
	bar.add_theme_stylebox_override("fill", fill)
	bar.show_percentage = false
