shader_type canvas_item;
render_mode unshaded, blend_add;
uniform vec4 tint : source_color = vec4(0.2,0.9,1.0,1.0);
uniform int kind = 0;
uniform bool shield = true;
void fragment(){
 vec2 p=UV*2.0-1.0;
 float r=length(p);
 float a=atan(p.y,p.x);
 float edge=0.39;
 if(kind==1){edge=0.35/cos(mod(a+0.5236,1.0472)-0.5236);}
 if(kind==2){edge=0.25/cos(mod(a+1.0472,2.0944)-1.0472);}
 if(kind==4){edge=0.38/max(0.01,abs(cos(a))+abs(sin(a)));}
 if(kind==5 && shield){edge=0.48/cos(mod(a+0.5236,1.0472)-0.5236);}
 float ring=exp(-abs(r-edge)*55.0);
 float filament=pow(0.5+0.5*sin(a*7.0+r*24.0+sin(a*3.0-TIME*2.0)*2.0-TIME*4.0),7.0);
 float body=(1.0-smoothstep(edge-0.04,edge+0.02,r))*filament;
 float halo=exp(-r*r*9.0)*0.32;
 float center=exp(-r*r*100.0);
 if(kind==3){body=0.0;center=0.0;ring=exp(-abs(length(p*vec2(0.7,1.6))-0.48)*35.0);}
 COLOR=vec4(tint.rgb*(ring+body*0.7+halo)+vec3(center),clamp(ring+body+halo+center,0.0,1.0));
}
