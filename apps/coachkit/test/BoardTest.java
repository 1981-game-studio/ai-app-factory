import com.factory.coachkit.Board;
import java.util.List;
public final class BoardTest {
 static void check(boolean b){if(!b)throw new AssertionError();}
 static void reject(Runnable r){try{r.run();throw new AssertionError("expected rejection");}catch(IllegalArgumentException expected){}}
 public static void main(String[] args){
  for(Board.Sport s:Board.Sport.values()){
   Board b=new Board(s);var original=b.state();
   check(original.players().size()==Board.count(s)*2+1);
   b.move(0,new Board.Point(.2,.3));check(!b.state().equals(original));check(b.undo());check(b.state().equals(original));
   check(!b.addArrow(new Board.Point(.2,.2),new Board.Point(.2,.2)));
   for(int i=0;i<100;i++)check(b.addArrow(new Board.Point(.1,.1),new Board.Point(.9,.9)));
   check(!b.addArrow(new Board.Point(.1,.1),new Board.Point(.9,.9)));
   b.clearArrows();check(b.state().arrows().isEmpty());check(b.undo());check(b.state().arrows().size()==100);
   b.reset();check(b.state().equals(original));check(b.undo());
   for(int i=0;i<30;i++)check(b.undo()||i==29);
   check(!b.canUndo());
   reject(()->b.move(-1,new Board.Point(.2,.3)));
   reject(()->new Board.State(s,List.of(),List.of()));
  }
  reject(()->new Board.Point(Double.NaN,0));reject(()->new Board.Point(-1,0));
  check(Board.Point.clamp(-1,2).equals(new Board.Point(0,1)));
  System.out.println("CoachKit BoardTest PASS");
 }
}
