extends SceneTree
const Catalog=preload("res://constellations.gd")
func _initialize():
 var failures=0
 if Catalog.MASTER.size()!=88:
  failures+=1
 for id in Catalog.CHAPTERS:
  var chapter=Catalog.chapter(id)
  var stars=Catalog.stars_for(id)
  var mapping=Catalog.stage_stars(id)
  if chapter["nodes"].size()!=chapter["levels"].size() or stars.size()!=mapping.size():
   failures+=1
  var cleared={}
  for i in range(mapping.size()):
   if mapping[i]<0 or mapping[i]>=stars.size() or Catalog.restored(id,mapping[i],{}):
    failures+=1
   cleared[i+1]=true
   if not Catalog.restored(id,mapping[i],cleared):
    failures+=1
  for edge in Catalog.edges_for(id):
   if edge[0]<0 or edge[1]<0 or edge[0]>=stars.size() or edge[1]>=stars.size():
    failures+=1
  if Catalog.complete(id,{}) or Catalog.direction(id)==Vector3.ZERO:
   failures+=1
  for i in range(1,chapter["levels"].size()+1):
   cleared[i]=true
  if not Catalog.complete(id,cleared):
   failures+=1
 print("Catalog failures: ",failures)
 quit(1 if failures else 0)
