extends RefCounted
const TOTAL = 88
const CHAPTERS = {
 "Cas": {"name":"CASSIOPEIA","nodes":[Vector2(48,140),Vector2(112,265),Vector2(180,175),Vector2(248,265),Vector2(312,125)],"edges":[[0,1],[1,2],[2,3],[3,4]],"levels":[4,5,5,7,9]},
 "Ori": {"name":"ORION","nodes":[Vector2(75,350),Vector2(110,265),Vector2(138,206),Vector2(166,194),Vector2(194,182),Vector2(246,326),Vector2(238,100),Vector2(160,65),Vector2(78,105),Vector2(280,48)],"edges":[[0,1],[1,2],[2,3],[3,4],[4,5],[4,6],[6,7],[7,8],[8,2],[6,9]],"levels":[1,2,3,4,5,6,7,8,9,10]}
}
static func chapter(id: String) -> Dictionary:
 return CHAPTERS.get(id,{})

const MASTER = {
 "And": "Andromeda",
 "Ant": "Antlia",
 "Aps": "Apus",
 "Aqr": "Aquarius",
 "Aql": "Aquila",
 "Ara": "Ara",
 "Ari": "Aries",
 "Aur": "Auriga",
 "Boo": "Boötes",
 "Cae": "Caelum",
 "Cam": "Camelopardalis",
 "Cnc": "Cancer",
 "CVn": "Canes Venatici",
 "CMa": "Canis Major",
 "CMi": "Canis Minor",
 "Cap": "Capricornus",
 "Car": "Carina",
 "Cas": "Cassiopeia",
 "Cen": "Centaurus",
 "Cep": "Cepheus",
 "Cet": "Cetus",
 "Cha": "Chamaeleon",
 "Cir": "Circinus",
 "Col": "Columba",
 "Com": "Coma Berenices",
 "CrA": "Corona Australis",
 "CrB": "Corona Borealis",
 "Crv": "Corvus",
 "Crt": "Crater",
 "Cru": "Crux",
 "Cyg": "Cygnus",
 "Del": "Delphinus",
 "Dor": "Dorado",
 "Dra": "Draco",
 "Equ": "Equuleus",
 "Eri": "Eridanus",
 "For": "Fornax",
 "Gem": "Gemini",
 "Gru": "Grus",
 "Her": "Hercules",
 "Hor": "Horologium",
 "Hya": "Hydra",
 "Hyi": "Hydrus",
 "Ind": "Indus",
 "Lac": "Lacerta",
 "Leo": "Leo",
 "LMi": "Leo Minor",
 "Lep": "Lepus",
 "Lib": "Libra",
 "Lup": "Lupus",
 "Lyn": "Lynx",
 "Lyr": "Lyra",
 "Men": "Mensa",
 "Mic": "Microscopium",
 "Mon": "Monoceros",
 "Mus": "Musca",
 "Nor": "Norma",
 "Oct": "Octans",
 "Oph": "Ophiuchus",
 "Ori": "Orion",
 "Pav": "Pavo",
 "Peg": "Pegasus",
 "Per": "Perseus",
 "Phe": "Phoenix",
 "Pic": "Pictor",
 "Psc": "Pisces",
 "PsA": "Piscis Austrinus",
 "Pup": "Puppis",
 "Pyx": "Pyxis",
 "Ret": "Reticulum",
 "Sge": "Sagitta",
 "Sgr": "Sagittarius",
 "Sco": "Scorpius",
 "Scl": "Sculptor",
 "Sct": "Scutum",
 "Ser": "Serpens",
 "Sex": "Sextans",
 "Tau": "Taurus",
 "Tel": "Telescopium",
 "Tri": "Triangulum",
 "TrA": "Triangulum Australe",
 "Tuc": "Tucana",
 "UMa": "Ursa Major",
 "UMi": "Ursa Minor",
 "Vel": "Vela",
 "Vir": "Virgo",
 "Vol": "Volans",
 "Vul": "Vulpecula"
}
static func is_playable(id: String) -> bool:
 return CHAPTERS.has(id)

# Approximate representative directions (RA hours, Dec degrees), not IAU boundaries.
const ANCHORS = {"Ori":Vector2(5.6,5.0),"UMi":Vector2(15,77.7),"Cep":Vector2(2.544,71.01),"Cam":Vector2(8.856,69.38),"Dra":Vector2(15.144,67.01),"Cas":Vector2(1.319,62.18),"UMa":Vector2(11.313,50.72),"Lyn":Vector2(7.992,47.47),"Lac":Vector2(22.461,46.04),"Per":Vector2(3.175,45.01),"Cyg":Vector2(20.588,44.55),"Aur":Vector2(6.074,42.03),"CVn":Vector2(13.116,40.10),"Cir":Vector2(14.576,-63.03),"Sge":Vector2(19.651,18.86),"Equ":Vector2(21.188,7.76),"Cru":Vector2(12.45,-60.19)}
static func direction(id: String) -> Vector3:
 if not ANCHORS.has(id):
  return Vector3.ZERO
 var coord: Vector2=ANCHORS[id]
 var ra=deg_to_rad(coord.x*15.0)
 var dec=deg_to_rad(coord.y)
 return Vector3(cos(dec)*cos(ra),sin(dec),-cos(dec)*sin(ra))

# Rounded J2000 stellar coordinates for initial Orion visual prototype.
# Verify catalog identifiers, epoch, photometry and redistribution before release.
const ORION_STARS = [
 {"name":"Betelgeuse","ra":5.9195,"dec":7.407,"mag":0.5},
 {"name":"Rigel","ra":5.2423,"dec":-8.202,"mag":0.13},
 {"name":"Bellatrix","ra":5.4189,"dec":6.350,"mag":1.64},
 {"name":"Saiph","ra":5.7959,"dec":-9.670,"mag":2.06},
 {"name":"Alnitak","ra":5.6793,"dec":-1.943,"mag":1.74},
 {"name":"Alnilam","ra":5.6036,"dec":-1.202,"mag":1.69},
 {"name":"Mintaka","ra":5.5334,"dec":-0.299,"mag":2.23},
 {"name":"Meissa","ra":5.5856,"dec":9.934,"mag":3.39}
]
const ORION_SKY_EDGES = [[7,0],[7,2],[0,4],[2,6],[4,5],[5,6],[4,3],[6,1]]
static func equatorial(ra_hours: float, dec_degrees: float) -> Vector3:
 var ra=deg_to_rad(ra_hours*15.0)
 var dec=deg_to_rad(dec_degrees)
 return Vector3(cos(dec)*cos(ra),sin(dec),-cos(dec)*sin(ra))

const CASSIOPEIA_STARS = [
 {"name":"Caph","ra":0.1529,"dec":59.15,"mag":2.27},
 {"name":"Schedar","ra":0.6751,"dec":56.54,"mag":2.23},
 {"name":"Gamma Cassiopeiae","ra":0.9451,"dec":60.72,"mag":2.47},
 {"name":"Ruchbah","ra":1.4303,"dec":60.24,"mag":2.68},
 {"name":"Segin","ra":1.9066,"dec":63.67,"mag":3.35}
]
const CASSIOPEIA_EDGES = [[0,1],[1,2],[2,3],[3,4]]

static func stars_for(id: String) -> Array:
 return ORION_STARS if id=="Ori" else (CASSIOPEIA_STARS if id=="Cas" else [])
static func edges_for(id: String) -> Array:
 return ORION_SKY_EDGES if id=="Ori" else (CASSIOPEIA_EDGES if id=="Cas" else [])
static func stage_stars(id: String) -> Array:
 return [1,3,6,5,4,2,0,7] if id=="Ori" else ([0,1,2,3,4] if id=="Cas" else [])
static func restored(id: String, index: int, cleared: Dictionary) -> bool:
 var stage=stage_stars(id).find(index)+1
 return stage>0 and cleared.has(stage)
static func complete(id: String, cleared: Dictionary) -> bool:
 if not is_playable(id):
  return false
 for stage in range(1,chapter(id)["levels"].size()+1):
  if not cleared.has(stage):
   return false
 return true
