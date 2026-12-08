import com.factory.shiftkit.ShiftMath;
import java.time.*;
import java.util.Arrays;
public class ShiftMathTest {
 static void check(boolean b){if(!b)throw new AssertionError();}
 static void invalid(String s){try{ShiftMath.normalize(s);throw new AssertionError();}catch(IllegalArgumentException expected){}}
 public static void main(String[] args){
  check(ShiftMath.normalize("d, e n o").equals("DENO"));
  invalid("");invalid("DX");invalid("D".repeat(61));
  LocalDate a=LocalDate.of(2024,2,29);
  check(ShiftMath.shift(a,"DENO",a)=='D');
  check(ShiftMath.shift(a,"DENO",a.minusDays(1))=='O');
  check(ShiftMath.shift(a,"DENO",a.plusDays(4))=='D');
  check(Arrays.equals(ShiftMath.counts(a,"DENO",YearMonth.of(2024,2)),new int[]{8,7,7,7}));
  for(int year=1999;year<=2030;year++)for(int m=1;m<=12;m++){
    YearMonth month=YearMonth.of(year,m);
    int[] counts=ShiftMath.counts(a,"DDNNOO",month);
    check(Arrays.stream(counts).sum()==month.lengthOfMonth());
  }
  for(int i=-2000;i<=2000;i++)check(ShiftMath.shift(a,"DENO",a.plusDays(i))=="DENO".charAt(Math.floorMod(i,4)));
  System.out.println("ShiftKit calendar checks passed");
 }
}
