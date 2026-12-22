shader_type sky;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
void sky(){
 vec3 d=normalize(EYEDIR);
 float band=exp(-pow(abs(dot(d,normalize(vec3(0.65,0.3,0.7))))*5.0,2.0);
 float cloud=0.5+0.25*sin(d.x*21.0+d.y*17.0)+0.25*sin(d.z*39.0-d.x*13.0);
 vec3 cell=floor(d*220.0);
 float star=step(0.996,hash(cell))*pow(max(0.0,1.0-length(fract(d*220.0)-0.5)*1.7),3.0);
 COLOR=vec3(0.009,0.014,0.04)+band*cloud*vec3(0.035,0.028,0.075)+star*vec3(0.65,0.8,1.0);
}
