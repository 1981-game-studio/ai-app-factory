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
  Bracket scored=new Bracket(List.of("A","B"));
  try{scored.score(1,2,2);throw new AssertionError();}catch(IllegalArgumentException expected){}
  try{scored.score(1,-1,2);throw new AssertionError();}catch(IllegalArgumentException expected){}
  scored.score(1,3,5);check(scored.winner(1)==1);check(Arrays.equals(scored.matchScore(1),new int[]{3,5}));
  check(Arrays.equals(scored.results().get(0),new int[]{1,1,3,5}));
  check(scored.undo());check(scored.matchScore(1)==null&&scored.ready(1));
  scored.select(1,0);check(scored.results().get(0).length==2);
  System.out.println("TournamentKit brackets and score checks passed for 2–32 participants");
 }
}