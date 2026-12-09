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
  var custom=new Settlement.Expense(0,100,List.of(10L,30L,60L),1);
  check(Arrays.equals(Settlement.balances(3,List.of(custom)),new long[]{90,-30,-60}));
  check(Settlement.settle(3,List.of(custom)).equals(List.of(new Settlement.Transfer(1,0,30),new Settlement.Transfer(2,0,60))));
  check(Arrays.equals(Settlement.categoryTotals(3,List.of(custom,new Settlement.Expense(1,50))),new long[]{50,100,0,0,0,0}));
  check(Settlement.parseShare("0",0)==0);
  check(Settlement.parseShare("0.01",2)==1);
  invalid(()->Settlement.balances(3,List.of(new Settlement.Expense(0,100,List.of(100L,0L),1))));
  invalid(()->Settlement.balances(3,List.of(new Settlement.Expense(0,100,List.of(10L,20L,30L),1))));
  invalid(()->Settlement.balances(3,List.of(new Settlement.Expense(0,100,List.of(-1L,1L,100L),1))));
  invalid(()->Settlement.balances(3,List.of(new Settlement.Expense(0,100,List.of(0L,0L,100L),6))));
  var mutable=new ArrayList<>(List.of(0L,100L,0L));
  var immutable=new Settlement.Expense(0,100,mutable,2);mutable.set(1,0L);
  check(immutable.shares().get(1)==100L);
  Random random=new Random(42);
  for(int trial=0;trial<500;trial++){
    int n=2+random.nextInt(19);var expenses=new ArrayList<Settlement.Expense>();
    for(int k=0;k<40;k++){
      long amount=1+random.nextInt(10000);
      if(k%2==0){expenses.add(new Settlement.Expense(random.nextInt(n),amount));continue;}
      var shares=new ArrayList<Long>();long remaining=amount;
      for(int i=0;i<n-1;i++){long share=random.nextInt((int)remaining+1);shares.add(share);remaining-=share;}
      shares.add(remaining);Collections.shuffle(shares,random);
      expenses.add(new Settlement.Expense(random.nextInt(n),amount,shares,random.nextInt(Settlement.CATEGORY_COUNT)));
    }
    long[] b=Settlement.balances(n,expenses);check(Arrays.stream(b).sum()==0);
    check(Arrays.stream(Settlement.categoryTotals(n,expenses)).sum()==expenses.stream().mapToLong(Settlement.Expense::amount).sum());
    for(var t:Settlement.settle(n,expenses)){check(t.amount()>0);b[t.from()]+=t.amount();b[t.to()]-=t.amount();}
    check(Arrays.stream(b).allMatch(v->v==0));
  }
  System.out.println("SplitKit settlement checks passed (500 mixed-allocation randomized groups)");
 }
}
