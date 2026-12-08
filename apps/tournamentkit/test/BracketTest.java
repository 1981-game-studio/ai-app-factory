import com.factory.tournamentkit.Bracket;import java.util.*;
public class BracketTest{static void check(boolean b){if(!b)throw new AssertionError();}
 public static void main(String[] a){
  try{new Bracket(List.of("A","A"));throw new AssertionError();}catch(IllegalArgumentException expected){}
  for(int n=2;n<=32;n++){List<String> names=new ArrayList<>();for(int i=0;i<n;i++)names.add("P"+i);Bracket b=new Bracket(names);
   for(int m=b.size()-1;m>=1;m--)if(b.ready(m))b.select(m,b.children(m)[0]);
   check(b.winner(1)>=0);check(b.results().size()==n-1);
   Bracket restored=new Bracket(names);for(int[] r:b.results())restored.select(r[0],r[1]);check(restored.winner(1)==b.winner(1));
   check(b.undo());check(b.winner(1)==Bracket.PENDING);check(b.ready(1));while(b.undo()){}check(b.results().isEmpty());
  }
  System.out.println("TournamentKit brackets passed for 2–32 participants");
 }
}