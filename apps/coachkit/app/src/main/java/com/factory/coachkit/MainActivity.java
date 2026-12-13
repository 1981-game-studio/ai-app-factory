package com.factory.coachkit;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.*;
import android.net.Uri;
import android.os.Bundle;
import android.view.*;
import android.widget.*;
import factory.ui.SystemInsets;
import org.json.*;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Locale;

public final class MainActivity extends Activity {
    private static final int EXPORT=91;
    private Board board;
    private Pitch pitch;
    private Button undo,mode;
    private Spinner markers;
    private boolean arrows=false;
    private int selected=0;
    private Board.State pendingExport;
    private final int ink=Color.rgb(238,246,238),panel=Color.rgb(29,52,50);
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    @Override public void onCreate(Bundle state){
        super.onCreate(state);
        Board.Sport sport=Board.Sport.FOOTBALL;
        try{sport=Board.Sport.valueOf(getPreferences(MODE_PRIVATE).getString("sport","FOOTBALL"));}catch(RuntimeException ignored){}
        board=load(sport);
        LinearLayout root=new LinearLayout(this);root.setOrientation(1);root.setBackgroundColor(Color.rgb(16,33,32));root.setPadding(dp(12),dp(8),dp(12),dp(8));
        setContentView(root);SystemInsets.apply(this,root);
        TextView title=new TextView(this);title.setText(R.string.app_name);title.setTextColor(ink);title.setTextSize(26);title.setTypeface(null,Typeface.BOLD);root.addView(title);
        TextView hint=new TextView(this);hint.setText(R.string.hint);hint.setTextColor(Color.rgb(170,206,192));hint.setTextSize(14);root.addView(hint);
        Spinner sportPick=new Spinner(this);sportPick.setContentDescription(getString(R.string.sport));
        sportPick.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{getString(R.string.football),getString(R.string.basketball),getString(R.string.futsal)}));
        root.addView(sportPick,new LinearLayout.LayoutParams(-1,dp(48)));sportPick.setSelection(sport.ordinal());
        pitch=new Pitch();root.addView(pitch,new LinearLayout.LayoutParams(-1,0,1));
        LinearLayout edit=row(root);
        mode=button(edit,R.string.move,()->{arrows=!arrows;mode.setText(arrows?R.string.arrow:R.string.move);pitch.cancelGesture();});
        undo=button(edit,R.string.undo,()->{if(board.undo())changed();});
        button(edit,R.string.clear,()->{board.clearArrows();changed();});
        LinearLayout access=row(root);markers=new Spinner(this);markers.setContentDescription(getString(R.string.marker));access.addView(markers,new LinearLayout.LayoutParams(0,dp(48),2));
        for(int i=0;i<4;i++){final int index=i;Button b=button(access,new int[]{R.string.left,R.string.up,R.string.down,R.string.right}[i],()->nudge(index));b.setText(new String[]{"←","↑","↓","→"}[i]);}
        LinearLayout actions=row(root);
        button(actions,R.string.reset,()->new AlertDialog.Builder(this).setMessage(R.string.confirm_reset).setNegativeButton(android.R.string.cancel,null).setPositiveButton(android.R.string.ok,(d,w)->{board.reset();changed();}).show());
        button(actions,R.string.export,()->export());
        refreshMarkers();
        markers.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){public void onNothingSelected(AdapterView<?> p){}public void onItemSelected(AdapterView<?> p,View v,int pos,long id){selected=pos;pitch.invalidate();}});
        sportPick.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){public void onNothingSelected(AdapterView<?> p){}public void onItemSelected(AdapterView<?> p,View v,int pos,long id){Board.Sport next=Board.Sport.values()[pos];if(board.state().sport()!=next){save();board=load(next);selected=0;pitch.cancelGesture();refreshMarkers();changed();}}});
        if(state!=null&&state.containsKey("export"))try{pendingExport=decode(new JSONObject(state.getString("export")));}catch(Exception ignored){}
        undo.setEnabled(board.canUndo());
    }
    private LinearLayout row(LinearLayout parent){LinearLayout r=new LinearLayout(this);r.setOrientation(0);parent.addView(r);return r;}
    private Button button(LinearLayout parent,int label,Runnable click){Button b=new Button(this);b.setText(label);b.setContentDescription(getString(label));b.setAllCaps(false);b.setTextSize(13);b.setMinHeight(dp(48));b.setMinimumWidth(0);b.setOnClickListener(v->click.run());parent.addView(b,new LinearLayout.LayoutParams(0,dp(52),1));return b;}
    private void refreshMarkers(){
        int n=Board.count(board.state().sport());ArrayList<String> list=new ArrayList<>();
        for(int i=0;i<n*2;i++)list.add(getString(i<n?R.string.team_a:R.string.team_b,i%n+1));list.add(getString(R.string.ball));
        markers.setAdapter(new ArrayAdapter<>(this,android.R.layout.simple_spinner_dropdown_item,list));markers.setSelection(Math.min(selected,list.size()-1));
    }
    private void nudge(int d){
        if(selected>=board.state().players().size())return;
        Board.Point p=board.state().players().get(selected);
        board.move(selected,Board.Point.clamp(p.x()+(d==0?-.035:d==3?.035:0),p.y()+(d==1?-.035:d==2?.035:0)));changed();
    }
    private void changed(){pitch.invalidate();undo.setEnabled(board.canUndo());save();}
    private void save(){
        try{if(!getPreferences(MODE_PRIVATE).edit().putString("sport",board.state().sport().name()).putString("board_"+board.state().sport(),encode(board.state()).toString()).commit())throw new IllegalStateException();}catch(Exception e){Toast.makeText(this,R.string.save_error,Toast.LENGTH_SHORT).show();}
    }
    private Board load(Board.Sport sport){
        String s=getPreferences(MODE_PRIVATE).getString("board_"+sport,null);if(s==null)return new Board(sport);
        try{Board.State state=decode(new JSONObject(s));if(state.sport()!=sport)throw new IllegalArgumentException();return new Board(state);}catch(Exception e){Toast.makeText(this,R.string.load_error,Toast.LENGTH_LONG).show();return new Board(sport);}
    }
    private static JSONArray point(Board.Point p){return new JSONArray().put(p.x()).put(p.y());}
    private static Board.Point readPoint(JSONArray p)throws JSONException{if(p.length()!=2)throw new JSONException("point");return new Board.Point(p.getDouble(0),p.getDouble(1));}
    private static JSONObject encode(Board.State state)throws JSONException{
        JSONArray players=new JSONArray(),arrows=new JSONArray();for(Board.Point p:state.players())players.put(point(p));for(Board.Arrow a:state.arrows())arrows.put(new JSONArray().put(point(a.from())).put(point(a.to())));
        return new JSONObject().put("version",1).put("sport",state.sport().name()).put("players",players).put("arrows",arrows);
    }
    private static Board.State decode(JSONObject o)throws JSONException{
        if(o.getInt("version")!=1)throw new JSONException("version");Board.Sport sport=Board.Sport.valueOf(o.getString("sport"));
        JSONArray p=o.getJSONArray("players"),a=o.getJSONArray("arrows");if(p.length()!=Board.count(sport)*2+1||a.length()>100)throw new JSONException("size");
        ArrayList<Board.Point> pp=new ArrayList<>();ArrayList<Board.Arrow> aa=new ArrayList<>();
        for(int i=0;i<p.length();i++)pp.add(readPoint(p.getJSONArray(i)));
        for(int i=0;i<a.length();i++){JSONArray v=a.getJSONArray(i);if(v.length()!=2)throw new JSONException("arrow");aa.add(new Board.Arrow(readPoint(v.getJSONArray(0)),readPoint(v.getJSONArray(1))));}
        return new Board.State(sport,pp,aa);
    }
    @Override protected void onSaveInstanceState(Bundle out){super.onSaveInstanceState(out);if(pendingExport!=null)try{out.putString("export",encode(pendingExport).toString());}catch(Exception ignored){}}
    private void export(){
        pendingExport=board.state();Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.setType("image/png");i.addCategory(Intent.CATEGORY_OPENABLE);i.putExtra(Intent.EXTRA_TITLE,"CoachKit-"+pendingExport.sport().name().toLowerCase(Locale.ROOT)+".png");try{startActivityForResult(i,EXPORT);}catch(RuntimeException e){pendingExport=null;Toast.makeText(this,R.string.export_error,Toast.LENGTH_LONG).show();}
    }
    @Override protected void onActivityResult(int req,int result,Intent data){
        super.onActivityResult(req,result,data);if(req!=EXPORT)return;Board.State snapshot=pendingExport;pendingExport=null;if(result!=RESULT_OK||data==null||data.getData()==null||snapshot==null)return;
        Bitmap image=null;try{
            image=Bitmap.createBitmap(1000,1400,Bitmap.Config.ARGB_8888);drawBoard(new Canvas(image),new RectF(40,40,960,1360),snapshot,-1,null,null,-1);try(OutputStream out=getContentResolver().openOutputStream(data.getData(),"w")){if(out==null||!image.compress(Bitmap.CompressFormat.PNG,100,out))throw new java.io.IOException();}Toast.makeText(this,R.string.export_ok,Toast.LENGTH_SHORT).show();
        }catch(Exception e){Toast.makeText(this,R.string.export_error,Toast.LENGTH_LONG).show();}finally{if(image!=null)image.recycle();}
    }
    private static void line(Canvas c,Paint p,float x1,float y1,float x2,float y2){c.drawLine(x1,y1,x2,y2,p);}
    private static float x(RectF r,Board.Point p){return r.left+(float)p.x()*r.width();}
    private static float y(RectF r,Board.Point p){return r.top+(float)p.y()*r.height();}
    private static void arrow(Canvas c,Paint p,RectF r,Board.Point a,Board.Point b){
        float ax=x(r,a),ay=y(r,a),bx=x(r,b),by=y(r,b),len=(float)Math.hypot(bx-ax,by-ay);if(len<1)return;
        float ux=(bx-ax)/len,uy=(by-ay)/len,k=Math.min(r.width()*.035f,len*.3f);
        line(c,p,ax,ay,bx,by);line(c,p,bx,by,bx-k*ux-k*.55f*uy,by-k*uy+k*.55f*ux);line(c,p,bx,by,bx-k*ux+k*.55f*uy,by-k*uy-k*.55f*ux);
    }
    private static void drawBoard(Canvas c,RectF r,Board.State s,int selected,Board.Point start,Board.Point current,int dragging){
        c.drawColor(Color.rgb(16,33,32));Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        boolean basket=s.sport()==Board.Sport.BASKETBALL;
        p.setColor(basket?0xffb67b48:0xff237c55);c.drawRect(r,p);
        if(!basket){p.setColor(0xff2b885e);for(int i=0;i<8;i+=2)c.drawRect(r.left,r.top+r.height()*i/8,r.right,r.top+r.height()*(i+1)/8,p);}
        p.setColor(0xffedf4da);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(Math.max(2,r.width()*.004f));c.drawRect(r,p);line(c,p,r.left,r.centerY(),r.right,r.centerY());c.drawCircle(r.centerX(),r.centerY(),r.width()*.13f,p);
        float w=r.width(),h=r.height();
        if(basket){for(int side=0;side<2;side++){float top=side==0?r.top:r.bottom-h*.19f;c.drawRect(r.centerX()-w*.18f,top,r.centerX()+w*.18f,top+h*.19f,p);float cy=side==0?r.top+h*.19f:r.bottom-h*.19f;c.drawCircle(r.centerX(),cy,w*.12f,p);}}
        else{for(int side=0;side<2;side++){float top=side==0?r.top:r.bottom-h*.16f;c.drawRect(r.left+w*.18f,top,r.right-w*.18f,top+h*.16f,p);float small=side==0?r.top:r.bottom-h*.06f;c.drawRect(r.left+w*.35f,small,r.right-w*.35f,small+h*.06f,p);}}
        p.setColor(0xffffdf79);p.setStrokeWidth(Math.max(3,w*.006f));p.setStrokeCap(Paint.Cap.ROUND);
        for(Board.Arrow a:s.arrows())arrow(c,p,r,a.from(),a.to());
        if(dragging<0&&start!=null&&current!=null)arrow(c,p,r,start,current);
        p.setStyle(Paint.Style.FILL);int n=Board.count(s.sport());float radius=w*.036f;
        for(int i=0;i<s.players().size();i++){
            Board.Point point=i==dragging&&current!=null?current:s.players().get(i);
            float cx=x(r,point),cy=y(r,point),rr=i==n*2?radius*.65f:radius;
            p.setColor(0xff102523);c.drawCircle(cx+1,cy+2,rr+2,p);p.setColor(i==n*2?0xffffdf79:i<n?0xff3d8df2:0xffed655b);c.drawCircle(cx,cy,rr,p);
            if(i==selected){p.setStyle(Paint.Style.STROKE);p.setColor(Color.WHITE);p.setStrokeWidth(2);c.drawCircle(cx,cy,rr+3,p);p.setStyle(Paint.Style.FILL);}
            if(i<n*2){p.setColor(Color.WHITE);p.setTextAlign(Paint.Align.CENTER);p.setTypeface(Typeface.DEFAULT_BOLD);p.setTextSize(rr*1.06f);c.drawText(Integer.toString(i%n+1),cx,cy-(p.ascent()+p.descent())/2,p);}
        }
    }
    private final class Pitch extends View {
        private final RectF field=new RectF();private Board.Point start,current;private int dragging=-1;
        Pitch(){super(MainActivity.this);setContentDescription(getString(R.string.pitch));setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_YES);}
        private void bounds(){float w=Math.max(1,getWidth()-dp(24)),h=Math.max(1,getHeight()-dp(24));float ratio=board.state().sport()==Board.Sport.BASKETBALL?.62f:.68f;w=Math.min(w,h*ratio);h=w/ratio;field.set((getWidth()-w)/2,(getHeight()-h)/2,(getWidth()+w)/2,(getHeight()+h)/2);}
        private Board.Point point(MotionEvent e){return Board.Point.clamp((e.getX()-field.left)/field.width(),(e.getY()-field.top)/field.height());}
        @Override protected void onDraw(Canvas c){bounds();drawBoard(c,field,board.state(),selected,start,current,dragging);}
        void cancelGesture(){dragging=-1;start=null;current=null;invalidate();}
        @Override public boolean performClick(){super.performClick();return true;}
        @Override public boolean onTouchEvent(MotionEvent e){
            bounds();switch(e.getActionMasked()){
                case MotionEvent.ACTION_DOWN:
                    if(!field.contains(e.getX(),e.getY()))return false;
                    start=point(e);current=start;dragging=-1;
                    if(!arrows){float best=Math.max(dp(24),field.width()*.05f);for(int i=0;i<board.state().players().size();i++){Board.Point p=board.state().players().get(i);float d=(float)Math.hypot(x(field,p)-e.getX(),y(field,p)-e.getY());if(d<best){best=d;dragging=i;}}if(dragging<0){cancelGesture();return false;}selected=dragging;markers.setSelection(selected);}
                    getParent().requestDisallowInterceptTouchEvent(true);invalidate();return true;
                case MotionEvent.ACTION_MOVE:if(start==null)return false;current=point(e);invalidate();return true;
                case MotionEvent.ACTION_UP:if(start==null)return false;current=point(e);if(dragging>=0)board.move(dragging,current);else if(arrows)board.addArrow(start,current);cancelGesture();changed();performClick();return true;
                case MotionEvent.ACTION_CANCEL:cancelGesture();return true;
                default:return true;
            }
        }
    }
}
