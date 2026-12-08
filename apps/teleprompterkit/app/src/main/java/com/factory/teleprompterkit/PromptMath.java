package com.factory.teleprompterkit;
public final class PromptMath {
 private PromptMath(){}
 public static double advance(double position, double speed, long millis, int max){
  if(!Double.isFinite(position)||!Double.isFinite(speed)||speed<10||speed>180||millis<0||max<0)throw new IllegalArgumentException();
  return Math.min(max,Math.max(0,position)+speed*millis/1000.0);
 }
 public static boolean validScript(String s){return s!=null&&!s.trim().isEmpty()&&s.length()<=30000;}
}
