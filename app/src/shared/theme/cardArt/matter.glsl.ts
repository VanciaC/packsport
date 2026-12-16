/** The size the matter is computed at: soft by nature, it is enlarged without being seen. */
export const SHADER_W = 300;
export const SHADER_H = 424;

export const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';

/**
 * The living matter of the auras and backgrounds, computed for each pixel by the graphics card:
 * layers of smooth noise (`fb`) folded into fire, smoke, galaxies, water... `m` picks one, `t` is
 * the time, `k1` to `k3` the palette. It fades out before the edges of the drawing.
 * <p>
 * `m` is a constant, so each matter is a program of its own: the compiler drops all the others.
 * As a variable, one program held the twenty of them and took the browser 12 s to prepare (#338).
 */
export const fragment = (m: number) => `precision highp float;
uniform float t;
const int m=${m};
uniform vec3 k1;
uniform vec3 k2;
uniform vec3 k3;
float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float n(vec2 p){
vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){
float s=0.,a=.5;
for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
void main(){
vec2 p=vec2(gl_FragCoord.x/${SHADER_W}.*680.-340.,740.-gl_FragCoord.y/${SHADER_H}.*960.);
vec3 c=vec3(0.);
if(m==0){
float q=fb(vec2(p.x*.018,p.y*.013+t*1.5));
vec2 w=p+vec2((q-.5)*46.,0.);
float f=fb(vec2(w.x*.026,w.y*.017+t*2.3));
 float top=(26.-p.y)/(105.+50.*n(vec2(p.x*.02,t*.9)));
float edge=smoothstep(206.,168.,abs(w.x));
float a=top>0.?1.15-top*1.15:1.;a*=edge;
 float side=smoothstep(64.,0.,abs(abs(w.x)-182.))*smoothstep(-20.,60.,p.y)*smoothstep(620.,420.,p.y)*.78;a=max(a*smoothstep(70.,20.,p.y),side);
 float i=clamp((f*1.75+a*1.1-1.12)*a*1.9,0.,1.4);
c=vec3(1.5*i,1.15*i*i*i+.28*i*i,.55*pow(i,6.));}
else if(m==1){
vec2 u=p*.006;
for(int k=0;k<3;k++){
float fk=float(k);
float y=.5+fk*1.1+.5*fb(vec2(u.x*1.3+t*.09+fk*3.,fk+t*.05))*2.-.5;
float d=u.y-y;
float b=exp(-max(d,0.)*9.)*exp(min(d,0.)*1.6)*(.55+.6*fb(vec2(u.x*9.+fk*7.,t*.25)));c+=b*mix(vec3(.2,1.,.75),vec3(.7,.35,1.),clamp(fk*.5+.3*sin(t*.3+u.x*2.),0.,1.));}c+=vec3(.9)*step(.9975,h(floor(p*.6)));c*=.95;}
else if(m==2){
vec2 u=(p-vec2(0.,200.))*.0052;
float r=length(u)+.001,a=atan(u.y*1.25,u.x);
float s=a*2.+log(r)*4.6-t*.35;
float arm=pow(.5+.5*cos(s),2.2);
float g=fb(vec2(cos(a),sin(a))*r*4.+t*.06+fb(u*5.)*1.3);
 float l=exp(-r*1.15);
c=mix(vec3(.12,.03,.4),vec3(.95,.22,.62),g)*arm*l*2.2*g*1.5+vec3(.1,.24,.75)*g*g*.9*exp(-r*.5);c+=vec3(1.,.75,.35)*exp(-r*7.)*(1.5+.4*sin(t*2.))+vec3(1.,.55,.3)*arm*exp(-r*2.6)*.55;
 float w=fract(t*.16)*4.2;c+=vec3(.6,.8,1.)*exp(-pow((r-w)*13.,2.))*max(0.,1.-w*.3)*.5;
vec2 q=floor(p*.42);
float st=h(q);c+=vec3(1.)*step(.988,st)*(.35+.65*sin(t*3.+st*900.))*.9;c+=vec3(1.,.85,.6)*step(.9985,h(q+9.))*1.2;}
else if(m==3){
vec2 u=p*.0065;
float f=fb(u*vec2(1.,1.9)+vec2(t*.07,0.)+fb(u*2.+t*.05)*1.4);
float hi=smoothstep(3.2,-.4,u.y);
c=mix(vec3(.02,.03,.1),vec3(.22,.28,.62),f*f*2.)*(.35+hi);
float fl=step(.93,h(vec2(floor(t*9.),3.)))+.6*step(.95,h(vec2(floor(t*13.),8.)));c+=vec3(.45,.6,1.)*fl*f*f*hi*1.7;}
else if(m==4){
vec2 u=p*.008;
float f=fb(u*vec2(1.2,1.)+vec2(0.,t*.22)+fb(u*2.3+vec2(t*.07,t*.2))*1.5);
float b=smoothstep(-40.,420.,p.y);
c=vec3(1.,.16,.12)*f*f*2.*b+vec3(1.,.5,.2)*pow(f,5.)*3.*b;}
else if(m>=6){
float i;
if(m==6){
float q=fb(vec2(p.x*.014,p.y*.010+t*.7));
vec2 w=p+vec2((q-.5)*70.,0.);
i=smoothstep(.3,.78,fb(vec2(w.x*.024,w.y*.0095+t*1.05)));}
else if(m==7){
vec2 u=p*.0075;
float q=fb(u+vec2(t*.13,-t*.17));
i=smoothstep(.28,.82,fb(u*1.5+q*2.1+vec2(-t*.1,t*.14)));}
else{
float a=atan(p.y-270.,p.x);
float q=fb(vec2(a*5.+sin(a*3.+t*.2),t*.25));i=.28+.9*smoothstep(.35,.75,fb(vec2(a*13.+t*.12,length(p-vec2(0.,270.))*.006-t*.5)+q));}
if(m==9){
vec2 q=abs(p-vec2(0.,290.))-vec2(150.,262.);
float d=length(max(q,0.))+18.*fb(p*.012+t*.2);
float b=.55+.45*pow(.5+.5*sin(t*3.6),2.);i=(.22+pow(.5+.5*sin(d*.11-t*3.6),3.))*b*1.1;}
if(m==10){
vec2 u=vec2(p.x+p.y*.3,p.y-p.x*.3);
i=smoothstep(.42,.74,fb(vec2(u.x*.045,u.y*.0042+t*1.5)))+.12;}
if(m==11){
vec2 u=p*.008;
float a1=fb(u*vec2(1.,.7)+vec2(0.,t*.3));
vec2 w=u+1.1*vec2(sin(a1*7.+t*.4),cos(a1*7.));
i=pow(clamp(1.-abs(fb(w+vec2(0.,t*.22))*2.-1.)*1.9,0.,1.),2.2)*1.25;}
if(m==12){
vec2 u=(p-vec2(0.,290.))*vec2(1.,.72);
float r=length(u)+1.,a=atan(u.y,u.x);
i=pow(.5+.5*cos(a*3.+log(r)*6.-t*.5+fb(u*.018)*3.),1.6)*(.35+fb(u*.03+t*.05)*1.5)+.14;}
if(m==13){
i=smoothstep(.25,.68,fb(vec2(p.x*.008+t*.15,p.y*.016)+fb(p*.01-t*.08)))*smoothstep(120.,520.,p.y)+.08;}
if(m==15){
vec2 u=p*vec2(.0075,.0048);
float q=fb(u*1.6-vec2(0.,t*.12));
i=smoothstep(.22,.74,fb(u+q*1.5-vec2(t*.04,t*.17)))*.95+.06;}
if(m==16){
float a=fb(p*.035+fb(p*.016)*2.6);
i=pow(1.-abs(a*2.-1.),7.)*.45+smoothstep(.5,.72,fb(p*.011+7.))*.45;}
if(m==17){
vec2 u=mod(p*.021,6.2831)-250.;
vec2 q=u;
float s=1.;
for(int n=0;n<4;n++){
float T=t*.55*(1.-3.5/float(n+1));q=u+vec2(cos(T-q.x)+sin(T+q.y),sin(T-q.y)+cos(T+q.x));s+=1./length(vec2(u.x/(sin(q.x+T)/.005),u.y/(cos(q.y+T)/.005)));}s=1.17-pow(s/4.,1.4);
i=pow(abs(s),8.)*1.15+.1;}
if(m==19){
float a=abs(atan(p.x,p.y-290.));
vec2 q=abs(p-vec2(0.,287.))-vec2(168.,284.);
float d=length(max(q,0.))+min(max(q.x,q.y),0.);
float w=fb(vec2(a*1.1-t*.7,d*.02));
i=smoothstep(.4,.78,fb(vec2(a*1.5-t*1.5,d*.085+w*1.6+p.x*.0035)))*1.15+.05;}
if(m==18){i=.5+.5*fb(p*.012+vec2(t*.2,-t*.15));}
if(m==14){
float q=fb(p*.011+vec2(0.,t*.35));
i=smoothstep(.28,.66,fb(p*.009+q*1.6+vec2(0.,t*.45)));}
float g=fb(p*.006+vec2(t*.08,-t*.1));
vec3 k=mix(k1,k2,smoothstep(.32,.62,g));k=mix(k,k3,smoothstep(.58,.8,g));
if(m==14)k=mix(k1,k2,smoothstep(-80.,80.,p.x));
i=min(i,1.);
if(m==18){
float a=atan((p.y-290.)*.7,p.x)/6.2831;
float h1=a*2.+t*.12+fb(p*.006+t*.06)*.8;k=.55+.5*cos(6.2831*(h1+vec3(0.,.33,.67)));}
c=k*i*1.4+vec3(1.)*pow(i,5.)*.04;}
else{
float f=fb(vec2(p.x*.013,p.y*.013)+vec2(t*.2,-t*.3)+fb(p*.02+t*.2)*1.6);
vec2 q=abs(p-vec2(0.,290.))-vec2(150.,262.);
float d=length(max(q,0.));
float g=exp(-d*.034)*smoothstep(.28,.85,f)*1.5;
c=mix(vec3(.15,.4,1.),vec3(.75,.95,1.),g)*g;}
float e=smoothstep(338.,290.,abs(p.x))*smoothstep(-218.,-170.,p.y)*smoothstep(738.,690.,p.y);
if(m==2||m==3)gl_FragColor=vec4(c,1.);
else{
c=min(c*e,1.);gl_FragColor=vec4(c,max(c.r,max(c.g,c.b)));}}`;
