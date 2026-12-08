package com.factory.tournamentkit;
import java.util.*;
public final class Bracket {
 public static final int PENDING=-2, BYE=-1;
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
