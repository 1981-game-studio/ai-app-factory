package com.factory.quotekit;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
public final class QuoteMath{
 private QuoteMath(){}
 public static final int TEMPLATE_COUNT=3;
 public static int template(int index){if(index<0||index>=TEMPLATE_COUNT)throw new IllegalArgumentException("Invalid template");return index;}
 public static int headerColor(int index){switch(template(index)){case 1:return 0xFF263238;case 2:return 0xFF176B59;default:return 0xFF215B91;}}
 public static int totalColor(int index){switch(template(index)){case 1:return 0xFFECEFF1;case 2:return 0xFFD8F1E8;default:return 0xFFDCEAF7;}}
 public static String profileText(String text,int max){if(text==null||text.length()>max||text.indexOf('\0')>=0)throw new IllegalArgumentException("Invalid profile");return text.trim();}

 public static long parsePrice(String value,int digits){
  if(digits!=0&&digits!=2)throw new IllegalArgumentException();
  if(!value.trim().matches("[0-9]{1,12}(\\.[0-9]{1,2})?"))throw new IllegalArgumentException();
  long n=new BigDecimal(value.trim()).movePointRight(digits).longValueExact();
  if(n<0||n>100000000000L)throw new IllegalArgumentException();return n;
 }
 public static int quantity(String value){
  if(!value.trim().matches("[0-9]{1,4}"))throw new IllegalArgumentException();
  int n=Integer.parseInt(value.trim());if(n<1||n>9999)throw new IllegalArgumentException();return n;
 }
 public static long line(int quantity,long price){
  if(quantity<1||quantity>9999||price<0||price>100000000000L)throw new IllegalArgumentException();
  return Math.multiplyExact(quantity,price);
 }
 public static long subtotal(List<Long> lines){
  if(lines.size()>100)throw new IllegalArgumentException();
  long total=0;for(long n:lines){if(n<0)throw new IllegalArgumentException();total=Math.addExact(total,n);}return total;
 }
 public static long tax(long subtotal,int rate){
  if(subtotal<0||rate<0||rate>100)throw new IllegalArgumentException();
  return BigDecimal.valueOf(subtotal).multiply(BigDecimal.valueOf(rate)).divide(BigDecimal.valueOf(100),0,RoundingMode.HALF_UP).longValueExact();
 }
}
