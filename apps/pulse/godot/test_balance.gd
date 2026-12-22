extends SceneTree
const Catalog=preload("res://constellations.gd")
const Model=preload("res://engine.gd")
func _initialize():
 var total=0
 var unsolved=0
 var failures=0
 for id in Catalog.MASTER:
  var levels=Catalog.chapter(id)["levels"]
  for i in range(levels.size()):
   total+=1
   var seed_id=0 if id=="Ori" or id=="Cas" else (Catalog.MASTER.keys().find(id)+1)*1000+i+1
   var solved=false
   for attempt in range(96):
    var model=Model.new()
    model.reset(levels[i],seed_id)
    for frame in range(attempt*13):
     model.tick()
    for tap_index in range(2):
     if model.state!="READY":
      break
     var best=Vector2(180,320)
     var best_score=-1
     for ball in model.balls:
      if not ball.alive:
       continue
      var weight=0
      for other in model.balls:
       if other.alive and ball.p.distance_to(other.p)<(85 if attempt<12 else 55+25*(attempt%4)):
        weight+=2+(attempt%3) if other.kind==1 else 1
      if weight>best_score:
       best_score=weight
       best=ball.p
     model.tap(best)
     for frame in range(3600):
      model.tick()
      if model.state!="CHAIN":
       break
     if model.state=="CHAIN":
      failures+=1
      break
    if model.state=="CLEARED":
     solved=true
     break
   if not solved:
    unsolved+=1
    print("UNSOLVED ",id,"/",i+1," preset=",levels[i]," seed=",seed_id)
 print("BALANCE total=",total," solved=",total-unsolved," unsolved=",unsolved," engine_failures=",failures)
 quit(1 if failures or total!=754 or unsolved else 0)
