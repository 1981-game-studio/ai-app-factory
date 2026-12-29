package com.factory.passportkit;
public final class PhotoInputTest {
 public static void main(String[] args){
  for(String type:new String[]{"image/jpeg","image/png","image/webp","image/heif","image/heic"})
   if(!PhotoInput.supportedMime(type))throw new AssertionError(type);
  for(String type:new String[]{null,"image/gif","image/svg+xml","video/mp4","application/octet-stream"})
   if(PhotoInput.supportedMime(type))throw new AssertionError(type);
  System.out.println("PassportKit supported decoder MIME checks passed");
 }
}
