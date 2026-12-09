package com.factory.splitkit;

import factory.core.LocalBackup;
import java.util.*;
import org.json.*;

/** Validates every group before any live state is changed. */
final class SplitBackup {
    private SplitBackup() {}
    private static int number(Object value, int min, int max) throws JSONException {
        long n = LocalBackup.integer(value);
        if (n < min || n > max) throw new JSONException("Number out of range");
        return (int)n;
    }
    private static String text(Object value, int max, boolean nonempty) throws JSONException {
        if (!(value instanceof String)) throw new JSONException("Expected string");
        String s = (String)value;
        if (s.length() > max || (nonempty && s.trim().isEmpty())) throw new JSONException("Invalid text");
        return s;
    }
    static Settlement.Expense readExpense(JSONObject item,int count)throws JSONException {
        int payer=number(item.get("payer"),0,count-1);
        long amount=LocalBackup.integer(item.get("amount"));
        if(amount<1||amount>Settlement.MAX_AMOUNT)throw new JSONException("Invalid amount");
        int category=item.has("category")?number(item.get("category"),0,Settlement.CATEGORY_COUNT-1):0;
        List<Long> shares=new ArrayList<>();
        if(item.has("shares")){
            JSONArray values=item.getJSONArray("shares");
            if(values.length()!=count&&values.length()!=0)throw new JSONException("Invalid shares");
            for(int k=0;k<values.length();k++)shares.add(LocalBackup.integer(values.get(k)));
        }
        Settlement.Expense expense=new Settlement.Expense(payer,amount,shares,category);
        Settlement.balances(count,Collections.singletonList(expense));
        return expense;
    }
    static JSONObject writeExpense(Settlement.Expense expense,String note)throws JSONException {
        JSONObject out=new JSONObject().put("payer",expense.payer()).put("amount",expense.amount())
            .put("note",note).put("category",expense.category());
        if(!expense.shares().isEmpty())out.put("shares",new JSONArray(expense.shares()));
        return out;
    }
    static JSONObject validate(JSONObject data) throws JSONException {
        JSONArray source = data.getJSONArray("groups"), groups = new JSONArray();
        if (source.length() > 50) throw new JSONException("Too many groups");
        int active = number(data.get("active"), -1, source.length()-1);
        for (int i=0;i<source.length();i++) {
            JSONObject group=source.getJSONObject(i);
            String title=text(group.has("title")?group.get("title"):"",60,false);
            int currency=number(group.get("currency"),0,3);
            JSONArray names=group.getJSONArray("names"), expenses=group.getJSONArray("expenses");
            if(names.length()<2||names.length()>20||expenses.length()>200)throw new JSONException("Invalid group size");
            JSONArray cleanNames=new JSONArray(),cleanExpenses=new JSONArray();
            Set<String> unique=new HashSet<>();
            List<Settlement.Expense> amounts=new ArrayList<>();
            for(int k=0;k<names.length();k++){
                String name=text(names.get(k),40,true);
                if(!unique.add(name))throw new JSONException("Duplicate participant");
                cleanNames.put(name);
            }
            for(int k=0;k<expenses.length();k++){
                JSONObject item=expenses.getJSONObject(k);
                Settlement.Expense expense=readExpense(item,names.length());
                String note=text(item.get("note"),80,false);
                amounts.add(expense);cleanExpenses.put(writeExpense(expense,note));
            }
            Settlement.balances(names.length(),amounts);
            groups.put(new JSONObject().put("title",title).put("currency",currency)
                .put("names",cleanNames).put("expenses",cleanExpenses));
        }
        return new JSONObject().put("groups",groups).put("active",active);
    }
}
