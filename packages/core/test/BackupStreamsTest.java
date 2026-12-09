import factory.core.BackupStreams;
import java.io.*;
import java.util.Arrays;
import java.nio.charset.StandardCharsets;
public class BackupStreamsTest {
 static void check(boolean b){if(!b)throw new AssertionError();}
 interface Task{void run()throws IOException;}
 static void fails(Task t)throws IOException{try{t.run();throw new AssertionError("Expected IOException");}catch(IOException expected){}}
 public static void main(String[] args)throws IOException{
  String text="{\"name\":\"한글 日本語 😀\"}";
  byte[] data=BackupStreams.encode(text,1024);
  check(BackupStreams.read(new ByteArrayInputStream(data),data.length).equals(text));
  ByteArrayOutputStream out=new ByteArrayOutputStream();BackupStreams.write(out,data);check(Arrays.equals(out.toByteArray(),data));
  fails(()->BackupStreams.read(new ByteArrayInputStream(data),data.length-1));
  fails(()->BackupStreams.read(new ByteArrayInputStream(new byte[0]),1024));
  fails(()->BackupStreams.read(new ByteArrayInputStream(new byte[]{(byte)0xc3,0x28}),1024));
  fails(()->BackupStreams.encode("한",2));
  fails(()->BackupStreams.encode("",1024));
  fails(()->BackupStreams.write(null,data));
  fails(()->BackupStreams.write(new OutputStream(){public void write(int b)throws IOException{throw new IOException("write");}},data));
  fails(()->BackupStreams.write(new ByteArrayOutputStream(){public void flush()throws IOException{throw new IOException("flush");}},data));
  System.out.println("BackupStreams: UTF-8 round trip and 8 failure cases passed");
 }
}
