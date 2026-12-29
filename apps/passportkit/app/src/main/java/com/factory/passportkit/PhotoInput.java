package com.factory.passportkit;

/** Actual decoder MIME eligibility, independent of filename or provider metadata. */
final class PhotoInput {
 private PhotoInput(){}
 static boolean supportedMime(String mime){
  return "image/jpeg".equals(mime)||"image/png".equals(mime)||"image/webp".equals(mime)
      ||"image/heif".equals(mime)||"image/heic".equals(mime);
 }
}
