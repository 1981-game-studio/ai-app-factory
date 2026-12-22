extends RefCounted
const TOTAL = 88
const CHAPTERS = {
 "Ori": {"name":"ORION","nodes":[Vector2(75,350),Vector2(110,265),Vector2(138,206),Vector2(166,194),Vector2(194,182),Vector2(246,326),Vector2(238,100),Vector2(160,65),Vector2(78,105),Vector2(280,48)],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[4,6],[6,7],[7,8],[8,2],[6,9]],"levels":[1,2,3,4,5,6,7,8,9,10]}
}
static func chapter(id: String) -> Dictionary:
 return CHAPTERS.get(id,{})
