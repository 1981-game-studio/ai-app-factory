import com.factory.splitkit.Settlement;
import java.util.*;
public class SettlementTest {
 static void check(boolean b){if(!b)throw new AssertionError();}
 static void invalid(Runnable r){try{r.run();throw new AssertionError();}catch(IllegalArgumentException|ArithmeticException expected){}}
 public static void main(String[] args){
  check(Settlement.parse("12.34",2)==1234);
  check(Settlement.parse("1200",0)==1200);
  invalid(()->Settlement.parse("0",0));invalid(()->Settlement.parse("-2",0));
  invalid(()->Settlement.parse("1.01",0));invalid(()->Settlement.parse("1.001",2));
  invalid(()->Settlement.parse("1000000000001",0));invalid(()->Settlement.parse("1e3",0));
  var e=List.of(new Settlement.Expense(0,100),new Settlement.Expense(1,50));
  check(Arrays.equals(Settlement.balances(3,e),new long[]{49,0,-49}));
  check(Settlement.settle(3,e).equals(List.of(new Settlement.Transfer(2,0,49))));
  check(Settlement.settle(2,List.of()).isEmpty());
  invalid(()->Settlement.balances(1,List.of()));invalid(()->Settlement.balances(2,List.of(new Settlement.Expense(2,50))));
  Random random=new Random(42);
  for(int trial=0;trial<500;trial++){
    int n=2+random.nextInt(19);var expenses=new ArrayList<Settlement.Expense>();
    for(int k=0;k<40;k++)expenses.add(new Settlement.Expense(random.nextInt(n),1+random.nextInt(10000)));
    long[] b=Settlement.balances(n,expenses);check(Arrays.stream(b).sum()==0);
    for(var t:Settlement.settle(n,expenses)){check(t.amount()>0);b[t.from()]+=t.amount();b[t.to()]-=t.amount();}
    check(Arrays.stream(b).allMatch(v->v==0));
  }
  System.out.println("SplitKit settlement checks passed (500 randomized groups)");
 }
}
