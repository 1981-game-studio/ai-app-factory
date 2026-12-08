package com.factory.shiftkit;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.Map;

public final class ShiftMath {
    private ShiftMath() {}
    public static String normalize(String raw) {
        String p = raw.trim().toUpperCase(Locale.ROOT).replaceAll("[\\s,]+", "");
        if (!p.matches("[DENO]{1,60}")) throw new IllegalArgumentException("Invalid cycle");
        return p;
    }
    public static char shift(LocalDate anchor, String cycle, LocalDate date) {
        String p = normalize(cycle);
        return p.charAt((int) Math.floorMod(ChronoUnit.DAYS.between(anchor, date), (long) p.length()));
    }
    public static char effectiveShift(LocalDate anchor,String cycle,LocalDate date,Map<LocalDate,Character> overrides){
        Character override=overrides.get(date);
        if(override==null)return shift(anchor,cycle,date);
        if("DENO".indexOf(override)<0)throw new IllegalArgumentException("Invalid override");
        return override;
    }
    public static int[] counts(LocalDate anchor, String cycle, YearMonth month) {
        return counts(anchor,cycle,month,java.util.Collections.emptyMap());
    }
    public static int[] counts(LocalDate anchor,String cycle,YearMonth month,Map<LocalDate,Character> overrides){
        int[] result=new int[4];
        for(int day=1;day<=month.lengthOfMonth();day++)
            result["DENO".indexOf(effectiveShift(anchor,cycle,month.atDay(day),overrides))]++;
        return result;
    }
}
