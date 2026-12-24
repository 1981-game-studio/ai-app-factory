extends SceneTree
const Catalog=preload("res://constellations.gd")
var failures=0
func check(ok: bool, label: String):
 if not ok:
  failures+=1
  print("FAIL ",label)
func _initialize():
 call_deferred("run")
func run():
 var game=load("res://main.tscn").instantiate()
 root.add_child(game)
 game._select_chapter("Ori")
 game.level=1
 game._save_clear()
 game._select_chapter("Cas")
 check(game.cleared.is_empty(),"independent chapter")
 game.level=1
 game._save_clear()
 game._select_chapter("Ori")
 check(game.cleared.has(1),"restore Orion")
 var clean=game._sanitize_record("Ori",{"cleared":{1:true,999:true},"grades":{1:99}})
 check(clean["cleared"].size()==1 and clean["grades"][1]==3 and clean["unlocked"]==2,"sanitize")
 game._select_chapter("Cas")
 game.queue_free()
 await process_frame
 var restored=load("res://main.tscn").instantiate()
 root.add_child(restored)
 check(restored.chapter_id=="Cas" and restored.cleared.has(1),"disk roundtrip")
 for id in Catalog.MASTER:
  var stages={}
  for i in range(1,Catalog.chapter(id)["levels"].size()+1):
   stages[i]=true
  restored.chapter_records[id]={"cleared":stages,"grades":{},"unlocked":stages.size()}
 restored.cleared=restored.chapter_records["Cas"]["cleared"].duplicate()
 restored.level=restored.stage_count()
 restored.cleared.erase(restored.level)
 check(restored._completed_count()==87,"before final stage")
 restored._save_clear()
 check(restored._completed_count()==88 and restored.universe_pending,"final restoration")
 restored._save_clear()
 check(not restored.universe_pending,"no duplicate ending")
 restored.queue_free()
 await process_frame
 var backup=ConfigFile.new()
 backup.set_value("chapters","Ori",{"cleared":{1:true},"grades":{1:2}})
 backup.set_value("settings","chapter","Ori")
 check(backup.save("user://progress.backup.cfg")==OK,"backup fixture")
 var corrupt=FileAccess.open("user://progress.cfg",FileAccess.WRITE)
 corrupt.store_string("[broken")
 corrupt.close()
 var recovered=load("res://main.tscn").instantiate()
 root.add_child(recovered)
 check(recovered.chapter_id=="Ori" and recovered.cleared.has(1),"backup recovery")
 recovered.queue_free()
 await process_frame
 var legacy=ConfigFile.new()
 legacy.set_value("progress","stage_1",true)
 legacy.set_value("grades","1",3)
 check(legacy.save("user://progress.cfg")==OK,"legacy fixture")
 var migrated=load("res://main.tscn").instantiate()
 root.add_child(migrated)
 check(migrated.cleared.has(1) and migrated.grades.get(1)==3 and migrated.unlocked==2,"legacy migration")
 migrated.queue_free()
 await process_frame
 print("PROGRESS failures=",failures)
 quit(1 if failures else 0)
