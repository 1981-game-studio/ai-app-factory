shader_type canvas_item;
render_mode unshaded, blend_add;
uniform vec4 tint : source_color = vec4(0.2,0.9,1.0,1.0);
uniform int kind = 0;
uniform bool shield = true;
void fragment(){
 vec2 p=UV*2.0-1.0;
 float r=length(p);
 float a=atan(p.y,p.x);
 float edge=0.42;
 if(kind==1){edge=0.38/cos(mod(a+0.5236,1.0472)-0.5236);}
 if(kind==2){edge=0.30/cos(mod(a+1.0472,2.0944)-1.0472);}
 if(kind==4){edge=0.55/max(0.01,abs(cos(a))+abs(sin(a)));}
 if(kind==5 && shield){edge=0.52/cos(mod(a+0.5236,1.0472)-0.5236);}
 float d=abs(r-edge);
 float ring=1.0-smoothstep(0.025,0.085,d);
 float halo=(1.0-smoothstep(0.06,0.30,d))*0.20;
 float body=(1.0-smoothstep(edge-0.08,edge,r))*0.15;
 float center=1.0-smoothstep(0.08,0.20,r);
 if(kind==0){ring*=0.35+0.65*smoothstep(-0.35,0.15,cos(a*3.0-TIME*1.5));}
 if(kind==3){
  d=abs(length(p*vec2(0.75,1.55))-0.50);
  ring=1.0-smoothstep(0.025,0.085,d);
  halo=(1.0-smoothstep(0.06,0.28,d))*0.22;
  body=0.0;center=0.0;
 }
 float alpha=clamp(ring+halo+body+center,0.0,1.0);
 COLOR=vec4(mix(tint.rgb,vec3(1.0),clamp(center+ring*0.32,0.0,1.0)),alpha);
}
