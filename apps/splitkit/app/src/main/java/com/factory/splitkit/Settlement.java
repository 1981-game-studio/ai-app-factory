package com.factory.splitkit;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public final class Settlement {
    public static final long MAX_AMOUNT = 1_000_000_000_000L;
    private Settlement() {}
    public record Expense(int payer, long amount) {}
    public record Transfer(int from, int to, long amount) {}

    public static long parse(String value, int digits) {
        if (digits != 0 && digits != 2) throw new IllegalArgumentException();
        String s = value.trim();
        if (!s.matches("[0-9]{1,13}(\\.[0-9]{1,2})?")) throw new IllegalArgumentException();
        long amount = new BigDecimal(s).movePointRight(digits).longValueExact();
        if (amount <= 0 || amount > MAX_AMOUNT) throw new IllegalArgumentException();
        return amount;
    }
    public static long[] balances(int count, List<Expense> expenses) {
        if (count < 2 || count > 20 || expenses.size() > 200) throw new IllegalArgumentException();
        long[] balances = new long[count];
        for (Expense e : expenses) {
            if (e.payer < 0 || e.payer >= count || e.amount <= 0 || e.amount > MAX_AMOUNT)
                throw new IllegalArgumentException();
            balances[e.payer] += e.amount;
            for (int i = 0; i < count; i++) balances[i] -= e.amount / count + (i < e.amount % count ? 1 : 0);
        }
        return balances;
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
