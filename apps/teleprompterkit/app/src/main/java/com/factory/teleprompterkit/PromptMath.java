package com.factory.teleprompterkit;
public final class PromptMath {
 private PromptMath(){}
 public static double advance(double position, double speed, long millis, int max){
  if(!Double.isFinite(position)||!Double.isFinite(speed)||speed<10||speed>180||millis<0||max<0)throw new IllegalArgumentException();
  return Math.min(max,Math.max(0,position)+speed*millis/1000.0);
 }
 public static int secondsLeft(long deadline,long now){
  if(deadline<0||now<0)throw new IllegalArgumentException();
  long remaining=deadline>now?deadline-now:0;
  return (int)Math.min(Integer.MAX_VALUE,remaining/1000+(remaining%1000==0?0:1));
 }
 public static String importedText(String input){
  if(input==null)throw new IllegalArgumentException();
  String text=input.startsWith("\uFEFF")?input.substring(1):input;
  text=text.replace("\r\n","\n").replace('\r','\n');
  if(!validScript(text)||text.indexOf('\0')>=0)throw new IllegalArgumentException();
  return text;
 }
 public static boolean validScript(String s){return s!=null&&!s.trim().isEmpty()&&s.length()<=30000;}
}
