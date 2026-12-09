package com.factory.splitkit;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Collections;

public final class Settlement {
    public static final long MAX_AMOUNT = 1_000_000_000_000L;
    private Settlement() {}
    public static final int CATEGORY_COUNT=6;
    // Empty shares means equal split (legacy-compatible); otherwise exact minor units per participant.
    public record Expense(int payer,long amount,List<Long> shares,int category) {
        public Expense(int payer,long amount){this(payer,amount,Collections.emptyList(),0);}
        public Expense {
            if(shares==null)throw new IllegalArgumentException("Missing shares");
            shares=Collections.unmodifiableList(new ArrayList<>(shares));
        }
    }
    public record Transfer(int from, int to, long amount) {}

    public static long parse(String value, int digits) {
        long amount=parseShare(value,digits);
        if(amount==0)throw new IllegalArgumentException();
        return amount;
    }
    public static long parseShare(String value,int digits) {
        if (digits != 0 && digits != 2) throw new IllegalArgumentException();
        String s = value.trim();
        if (!s.matches("[0-9]{1,13}(\\.[0-9]{1,2})?")) throw new IllegalArgumentException();
        long amount = new BigDecimal(s).movePointRight(digits).longValueExact();
        if (amount < 0 || amount > MAX_AMOUNT) throw new IllegalArgumentException();
        return amount;
    }
    public static long[] balances(int count, List<Expense> expenses) {
        if (count < 2 || count > 20 || expenses.size() > 200) throw new IllegalArgumentException();
        long[] balances = new long[count];
        for (Expense e : expenses) {
            if (e.payer < 0 || e.payer >= count || e.amount <= 0 || e.amount > MAX_AMOUNT)
                throw new IllegalArgumentException();
            if(e.category<0||e.category>=CATEGORY_COUNT)throw new IllegalArgumentException("Invalid category");
            balances[e.payer] += e.amount;
            if(e.shares.isEmpty()){
                for(int i=0;i<count;i++)balances[i]-=e.amount/count+(i<e.amount%count?1:0);
            }else{
                if(e.shares.size()!=count)throw new IllegalArgumentException("Invalid share count");
                long sum=0;
                for(int i=0;i<count;i++){
                    Long share=e.shares.get(i);
                    if(share==null||share<0||share>e.amount)throw new IllegalArgumentException("Invalid share");
                    sum+=share;balances[i]-=share;
                }
                if(sum!=e.amount)throw new IllegalArgumentException("Shares must equal expense");
            }
        }
        return balances;
    }
    public static long[] categoryTotals(int count,List<Expense> expenses){
        balances(count,expenses);
        long[] totals=new long[CATEGORY_COUNT];
        for(Expense e:expenses)totals[e.category]+=e.amount;
        return totals;
    }
    public static List<Transfer> settle(int count, List<Expense> expenses) {
        long[] b = balances(count, expenses);
        List<Transfer> out = new ArrayList<>();
        int from = 0, to = 0;
        while (true) {
            while (from < count && b[from] >= 0) from++;
            while (to < count && b[to] <= 0) to++;
            if (from == count || to == count) break;
            long amount = Math.min(-b[from], b[to]);
            out.add(new Transfer(from, to, amount));
            b[from] += amount;
            b[to] -= amount;
        }
        return out;
    }
}
