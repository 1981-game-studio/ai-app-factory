package com.factory.tournamentkit;
import java.util.*;
public final class Bracket {
 public static final int PENDING=-2, BYE=-1;
 /** Single round robin: every pair plays once; win 3, draw 1, loss 0. */
 public static final class League {
  public static final int MAX_PLAYERS=16;
  public record Match(int left,int right){}
  public record Standing(int player,int played,int wins,int draws,int losses,int scored,int conceded,int points){}
  private final List<String> names;
  private final List<Match> matches=new ArrayList<>();
  private final LinkedHashMap<Integer,int[]> results=new LinkedHashMap<>();
  public League(List<String> input){
   if(input.size()>MAX_PLAYERS)throw new IllegalArgumentException("League limit");
   names=new Bracket(input).names();
   for(int left=0;left<names.size();left++)for(int right=left+1;right<names.size();right++)matches.add(new Match(left,right));
  }
  public List<String> names(){return new ArrayList<>(names);}
  public List<Match> matches(){return new ArrayList<>(matches);}
  public int[] result(int index){int[] r=results.get(index);return r==null?null:r.clone();}
  public void score(int index,int left,int right){
   if(index<0||index>=matches.size()||left<0||right<0||left>9999||right>9999)throw new IllegalArgumentException("Invalid score");
   results.put(index,new int[]{left,right});
  }
  public void clear(int index){results.remove(index);}
  public List<int[]> results(){List<int[]> rows=new ArrayList<>();results.forEach((i,v)->rows.add(new int[]{i,v[0],v[1]}));return rows;}
  public List<Standing> standings(){
   int[][] stats=new int[names.size()][7];
   results.forEach((index,r)->{
    Match m=matches.get(index);int[] a=stats[m.left],b=stats[m.right];
    a[0]++;b[0]++;a[4]+=r[0];a[5]+=r[1];b[4]+=r[1];b[5]+=r[0];
    if(r[0]==r[1]){a[2]++;b[2]++;a[6]++;b[6]++;}
    else if(r[0]>r[1]){a[1]++;b[3]++;a[6]+=3;}
    else{b[1]++;a[3]++;b[6]+=3;}
   });
   List<Standing> rows=new ArrayList<>();
   for(int i=0;i<stats.length;i++){int[] s=stats[i];rows.add(new Standing(i,s[0],s[1],s[2],s[3],s[4],s[5],s[6]));}
   rows.sort(Comparator.comparingInt(Standing::points).reversed()
     .thenComparing(Comparator.comparingInt((Standing s)->s.scored()-s.conceded()).reversed())
     .thenComparing(Comparator.comparingInt(Standing::scored).reversed())
     .thenComparingInt(Standing::player));
   return rows;
  }
 }
 private final List<String> names;
 private final int size;
 private final int[] leaves, picks;
 private final List<Integer> history=new ArrayList<>();
 private final Map<Integer,int[]> scores=new HashMap<>();
 public Bracket(List<String> input){
  if(input.size()<2||input.size()>32)throw new IllegalArgumentException();
  Set<String> unique=new HashSet<>();names=new ArrayList<>();
  for(String raw:input){String n=raw.trim();if(n.isEmpty()||n.length()>40||!unique.add(n))throw new IllegalArgumentException();names.add(n);}
  int s=1;while(s<names.size())s*=2;size=s;leaves=new int[size];Arrays.fill(leaves,BYE);
  // Each first-round match has a participant; remaining entrants fill the second slot.
  for(int i=0;i<size/2;i++)leaves[2*i]=i;
  for(int i=size/2;i<names.size();i++)leaves[2*(i-size/2)+1]=i;
  picks=new int[size];Arrays.fill(picks,PENDING);
 }
 public List<String> names(){return new ArrayList<>(names);}
 public int size(){return size;}
 public int[] children(int match){if(match<1||match>=size)throw new IllegalArgumentException();return new int[]{winner(match*2),winner(match*2+1)};}
 public int winner(int node){
  if(node<1||node>=size*2)throw new IllegalArgumentException();
  if(node>=size)return leaves[node-size];
  int a=winner(node*2),b=winner(node*2+1);
  if(a==PENDING||b==PENDING)return PENDING;
  if(a==BYE)return b;if(b==BYE)return a;
  return picks[node];
 }
 public boolean ready(int match){int[] c=children(match);return c[0]>=0&&c[1]>=0&&picks[match]==PENDING;}
 public void select(int match,int player){
  if(!ready(match))throw new IllegalArgumentException();
  int[] c=children(match);if(player!=c[0]&&player!=c[1])throw new IllegalArgumentException();
  picks[match]=player;history.add(match);
 }
 public void score(int match,int left,int right){
  if(left<0||right<0||left>9999||right>9999||left==right||!ready(match))throw new IllegalArgumentException();
  int[] c=children(match);select(match,left>right?c[0]:c[1]);scores.put(match,new int[]{left,right});
 }
 public int[] matchScore(int match){int[] score=scores.get(match);return score==null?null:score.clone();}
 public boolean undo(){if(history.isEmpty())return false;int match=history.remove(history.size()-1);picks[match]=PENDING;scores.remove(match);return true;}
 public List<int[]> results(){List<int[]> out=new ArrayList<>();for(int m:history){int[] score=scores.get(m);out.add(score==null?new int[]{m,picks[m]}:new int[]{m,picks[m],score[0],score[1]});}return out;}
}
