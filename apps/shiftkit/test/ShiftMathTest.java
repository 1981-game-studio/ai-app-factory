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
  var edits=new java.util.HashMap<LocalDate,Character>();
  edits.put(a,'O');edits.put(a.plusDays(1),'N');
  check(ShiftMath.effectiveShift(a,"DENO",a,edits)=='O');
  check(ShiftMath.effectiveShift(a,"DENO",a.plusDays(1),edits)=='N');
  check(Arrays.equals(ShiftMath.counts(a,"DENO",YearMonth.of(2024,2),edits),new int[]{7,7,7,8}));
  edits.remove(a);
  check(ShiftMath.effectiveShift(a,"DENO",a,edits)=='D');
  edits.put(a,'X');
  try{ShiftMath.effectiveShift(a,"DENO",a,edits);throw new AssertionError();}catch(IllegalArgumentException expected){}
  var originalEdits=new java.util.HashMap<LocalDate,Character>();
  originalEdits.put(a,'N');
  var first=new ShiftMath.Schedule("A",a,"DENO",originalEdits);
  originalEdits.put(a,'O');
  check(first.overrides().get(a)=='N');
  var second=new ShiftMath.Schedule("B",a.plusDays(2),"OO",java.util.Collections.emptyMap());
  var book=new ShiftMath.Book(java.util.List.of(first),0).add(second);
  check(book.active()==1&&book.current().equals(second));
  check(book.select(0).current().overrides().get(a)=='N');
  check(book.current().overrides().isEmpty());
  var renamed=new ShiftMath.Schedule("B2",second.anchor(),second.cycle(),second.overrides());
  var changed=book.replaceCurrent(renamed);
  check(changed.current().title().equals("B2")&&book.current().title().equals("B"));
  check(changed.select(0).current().equals(first));
  var removed=changed.removeCurrent();
  check(removed.active()==0&&removed.current().equals(first));
  try{removed.removeCurrent();throw new AssertionError();}catch(IllegalArgumentException expected){}
  try{book.select(2);throw new AssertionError();}catch(IllegalArgumentException expected){}
  var full=removed;
  for(int i=1;i<ShiftMath.MAX_SCHEDULES;i++)full=full.add(second);
  try{full.add(second);throw new AssertionError();}catch(IllegalArgumentException expected){}
  try{new ShiftMath.Schedule("bad",LocalDate.of(2101,1,1),"D",java.util.Collections.emptyMap());throw new AssertionError();}catch(IllegalArgumentException expected){}
  try{new ShiftMath.Schedule("bad",a,"D",java.util.Map.of(a,'X'));throw new AssertionError();}catch(IllegalArgumentException expected){}
  check(ShiftMath.effectiveShift(first.anchor(),first.cycle(),a,first.overrides())=='N');
  check(ShiftMath.effectiveShift(second.anchor(),second.cycle(),a,second.overrides())=='O');
  System.out.println("ShiftKit calendar, overrides and independent schedule book checks passed");
 }
}
