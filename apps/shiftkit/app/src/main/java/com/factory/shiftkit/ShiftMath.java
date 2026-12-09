package com.factory.shiftkit;

import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.Map;
import java.util.List;
import java.util.ArrayList;
import java.util.TreeMap;
import java.util.Collections;

public final class ShiftMath {
    private ShiftMath() {}
    public static final int MAX_SCHEDULES=5;
    public static record Schedule(String title,LocalDate anchor,String cycle,Map<LocalDate,Character> overrides){
        public Schedule {
            if(title==null||title.length()>60||!validDate(anchor)||overrides==null)
                throw new IllegalArgumentException("Invalid schedule");
            cycle=normalize(cycle);
            TreeMap<LocalDate,Character> copy=new TreeMap<>();
            for(var entry:overrides.entrySet()){
                if(!validDate(entry.getKey())||entry.getValue()==null||"DENO".indexOf(entry.getValue())<0)
                    throw new IllegalArgumentException("Invalid override");
                copy.put(entry.getKey(),entry.getValue());
            }
            overrides=Collections.unmodifiableMap(copy);
        }
    }
    public static boolean validDate(LocalDate date){
        return date!=null&&date.getYear()>=1900&&date.getYear()<=2100;
    }
    public static record Book(List<Schedule> schedules,int active){
        public Book {
            if(schedules==null||schedules.isEmpty()||schedules.size()>MAX_SCHEDULES||
                active<0||active>=schedules.size())throw new IllegalArgumentException("Invalid schedule book");
            schedules=Collections.unmodifiableList(new ArrayList<>(schedules));
            for(Schedule s:schedules)if(s==null)throw new IllegalArgumentException("Missing schedule");
        }
        public Schedule current(){return schedules.get(active);}
        public Book select(int index){return new Book(schedules,index);}
        public Book replaceCurrent(Schedule value){
            List<Schedule> next=new ArrayList<>(schedules);next.set(active,value);return new Book(next,active);
        }
        public Book add(Schedule value){
            List<Schedule> next=new ArrayList<>(schedules);next.add(value);return new Book(next,next.size()-1);
        }
        public Book removeCurrent(){
            if(schedules.size()==1)throw new IllegalArgumentException("Keep one schedule");
            List<Schedule> next=new ArrayList<>(schedules);next.remove(active);
            return new Book(next,Math.min(active,next.size()-1));
        }
    }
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
