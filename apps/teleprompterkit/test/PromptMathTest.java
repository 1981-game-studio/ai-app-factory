import com.factory.teleprompterkit.PromptMath;
public class PromptMathTest{
 static void check(boolean b){if(!b)throw new AssertionError();}
 public static void main(String[] a){check(PromptMath.advance(0,50,1000,200)==50);check(PromptMath.advance(195,50,1000,200)==200);check(PromptMath.advance(0,10,0,0)==0);check(PromptMath.validScript("안녕하세요"));check(!PromptMath.validScript(" "));check(!PromptMath.validScript("x".repeat(30001)));try{PromptMath.advance(0,-1,0,0);throw new AssertionError();}catch(IllegalArgumentException expected){} System.out.println("Teleprompter checks passed");}
}