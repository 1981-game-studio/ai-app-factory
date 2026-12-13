package com.factory.coachkit;

import java.util.ArrayList;
import java.util.ArrayDeque;
import java.util.Collections;
import java.util.List;

/** Normalized, bounded, device-independent tactical geometry. */
public final class Board {
    public enum Sport { FOOTBALL, BASKETBALL, FUTSAL }
    public record Point(double x, double y) {
        public Point {
            if (!Double.isFinite(x) || !Double.isFinite(y) || x < 0 || x > 1 || y < 0 || y > 1)
                throw new IllegalArgumentException("point");
        }
        public static Point clamp(double x, double y) {
            return new Point(Math.max(0,Math.min(1,x)),Math.max(0,Math.min(1,y)));
        }
    }
    public record Arrow(Point from, Point to) {
        public Arrow {
            if (from == null || to == null || Math.hypot(from.x-to.x,from.y-to.y)<0.015)
                throw new IllegalArgumentException("arrow");
        }
    }
    public record State(Sport sport,List<Point> players,List<Arrow> arrows) {
        public State {
            if (sport==null || players==null || arrows==null || players.size()!=count(sport)*2+1 || arrows.size()>100)
                throw new IllegalArgumentException("board");
            if(players.contains(null)||arrows.contains(null))throw new IllegalArgumentException("null item");
            players=Collections.unmodifiableList(new ArrayList<>(players)); arrows=Collections.unmodifiableList(new ArrayList<>(arrows));
        }
    }
    private State state;
    private final ArrayDeque<State> history=new ArrayDeque<>();
    public Board(Sport sport){state=initial(sport);}
    public Board(State state){this.state=state;}
    public static int count(Sport sport){return sport==Sport.FOOTBALL?11:5;}
    public static State initial(Sport sport){
        List<Point> p=new ArrayList<>(); int n=count(sport);
        for(int team=0;team<2;team++) for(int i=0;i<n;i++){
            int row=i/4, col=i%4;
            double y=(team==0?0.16+row*0.12:0.84-row*0.12);
            p.add(new Point(0.18+col*0.21,y));
        }
        p.add(new Point(.5,.5)); return new State(sport,p,Collections.emptyList());
    }
    public State state(){return state;}
    public boolean canUndo(){return !history.isEmpty();}
    private void replace(State next){
        if(state.equals(next))return;
        if(history.size()==30)history.removeFirst();
        history.addLast(state);state=next;
    }
    public void move(int index,Point p){
        if(index<0||index>=state.players.size()||p==null)throw new IllegalArgumentException("player");
        List<Point> v=new ArrayList<>(state.players); v.set(index,p);
        replace(new State(state.sport,v,state.arrows));
    }
    public boolean addArrow(Point a,Point b){
        if(state.arrows.size()>=100||a==null||b==null||Math.hypot(a.x-b.x,a.y-b.y)<.015)return false;
        List<Arrow> v=new ArrayList<>(state.arrows);v.add(new Arrow(a,b));replace(new State(state.sport,state.players,v));return true;
    }
    public void clearArrows(){replace(new State(state.sport,state.players,Collections.emptyList()));}
    public void reset(){replace(initial(state.sport));}
    public boolean undo(){if(history.isEmpty())return false;state=history.removeLast();return true;}
}
