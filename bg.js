/* พื้นหลังเคลื่อนไหวของแต่ละธีม (WebGL) — แยกจากระบบคิวทั้งหมด ถ้าเครื่องไม่รองรับจะเป็นสีพื้นเฉยๆ
   วาดความละเอียดต่ำ ไม่เกิน 30 ภาพ/วินาที หยุดเองตอนพับจอ และสร้างเฉพาะธีมที่ใช้ เพื่อไม่ให้เครื่องร้อนตอนไลฟ์นาน */
(function () {
'use strict';
const HEAD = `precision highp float;uniform vec2 R;uniform float T;uniform vec4 P[3];
float h2(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float h1(float x){return fract(sin(x*91.17+3.1)*4375.85);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float rip(vec2 p){float s=0.;for(int i=0;i<3;i++){float d=distance(p,P[i].xy),a=P[i].z;float w=(d-a*.95)*6.5;s+=P[i].w*exp(-w*w)*exp(-a*1.7);}return s;}
float cloth(vec2 p){vec2 q=p*1.35+.5*vec2(n(p*1.2+T*.05),n(p*1.1+9.-T*.045));float a=n(q*.8+vec2(T*.03,0.)),b=n(q*1.7+4.);
 float w=q.x*4.6+q.y*2.4+a*5.2+T*.11,v=q.x*9.5-q.y*2.2+a*6.+b*2.4+T*.15;return .46*sin(w)+.17*sin(v)+.07*sin(v*1.9+w)+rip(p)*.5;}
vec3 nrm(vec2 p,float k){float e=.012,h=cloth(p),x=cloth(p+vec2(e,0.))-h,y=cloth(p+vec2(0.,e))-h;return normalize(vec3(-x/e*k,-y/e*k,1.));}
`;
const S = {
/* ผ้าไหมแดงไวน์ */
silk: `vec3 S(vec2 p,vec2 u){vec3 N=nrm(p,.30),L=normalize(vec3(-.45,.7,.75));float d=max(dot(N,L),0.),s=pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),34.);
 vec3 c=mix(vec3(.23,.025,.07),vec3(.58,.075,.16),smoothstep(.3,1.,d));c+=vec3(1.,.50,.42)*s*.20;return c+vec3(.9,.45,.3)*rip(p)*.10;}`,
/* ฟ้าหลังพระอาทิตย์ตก */
sky: `vec3 S(vec2 p,vec2 u){vec2 q=p*vec2(1.,1.9)+vec2(T*.022,0.);vec2 w=vec2(fbm(q*1.2+T*.012),fbm(q*1.2+5.2));float f=fbm(q*1.6+w*1.5+rip(p)*.22),g=fbm(q*1.6+w*1.5+vec2(.05,-.20));
 float y=u.y+(f-.5)*.12;vec3 s=mix(vec3(.66,.30,.27),vec3(.42,.21,.33),smoothstep(0.,.42,y));s=mix(s,vec3(.115,.165,.33),smoothstep(.30,.95,y));
 float k=smoothstep(.36,.72,f),lit=clamp((f-g)*3.4+.42,0.,1.);vec3 c=mix(s,mix(s*.72,mix(vec3(.80,.45,.36),vec3(.55,.36,.46),u.y),lit),k*.85);return c+vec3(.9,.6,.45)*rip(p)*.09;}`,
/* ผิวน้ำ */
water: `float web(vec2 p){return abs(n(p)-.5)+abs(n(p*1.27+4.7)-.5);}
vec3 S(vec2 p,vec2 u){vec2 q=p*2.1+rip(p)*.16;q+=.22*vec2(sin(q.y*1.7+T*.32),cos(q.x*1.5-T*.27));float a=web(q*1.5+vec2(T*.09,T*.05)),b=web(q*1.15-vec2(T*.07,-T*.06)+3.1);
 float l=pow(clamp(1.-min(a,b)*2.3,0.,1.),5.);vec3 c=mix(vec3(.01,.17,.19),vec3(.03,.36,.36),fbm(q*.8+T*.03)*1.2);c+=vec3(.55,.95,.80)*l*.27;return c+vec3(.6,.9,.8)*rip(p)*.10;}`,
/* กลีบดอกไม้ร่วง */
petal: `vec3 S(vec2 p,vec2 u){vec3 c=mix(vec3(.985,.83,.845),vec3(.995,.945,.925),smoothstep(0.,1.,u.y+.25*(fbm(p*1.1+T*.02)-.5)));c=mix(c,vec3(.97,.74,.78),smoothstep(.55,.85,fbm(p*.9+vec2(4.,T*.015)))*.45);
 for(int i=0;i<18;i++){float f=float(i),z=h1(f+.5),sp=.035+.05*z,t=T*sp+h1(f);float r=mix(.030,.085,z*z);vec2 a=R/min(R.x,R.y)*.5;
  vec2 o=vec2((h1(f+7.+floor(t))*2.-1.)*a.x*1.15+.10*sin(T*.5+f*2.),a.y+.12-fract(t)*(2.*a.y+.24));vec2 d=rot(T*(.25+.4*h1(f+3.))+f)*(p-o-rip(p)*.05);d.y/=.55+.35*sin(T*.7+f*1.7);
  float e=length(vec2(d.x*(1.25+d.y/r*.35),d.y))-r+.012*smoothstep(.35*r,0.,abs(d.x))*step(0.,d.y)*(r/.05);float bl=mix(.004,.016,abs(z-.55)*2.);
  float m=smoothstep(bl,-bl,e);vec3 pc=mix(vec3(.94,.50,.60),vec3(.99,.76,.79),clamp(d.y/r*.5+.5,0.,1.));c=mix(c,pc,m*mix(.45,.85,z));}
 return c-vec3(.0,.10,.08)*rip(p)*.5;}`,
/* แผนที่ดาว */
star: `float ln(float d,float w){return smoothstep(w+1.6/min(R.x,R.y),w,abs(d));}
vec3 S(vec2 p,vec2 u){vec3 c=mix(vec3(.022,.040,.062),vec3(.050,.095,.125),fbm(p*1.3+T*.01)*1.1);vec2 o=p-vec2(.34,-.30);float r=length(o)+rip(p)*.02,g=0.;
 for(int i=0;i<5;i++){float f=float(i),k=.20+.155*f;g+=ln(r-k,.0011)*.75;float a=atan(o.y,o.x)+T*(.012+.006*f)*(mod(f,2.)*2.-1.);float m=mod(a*(12.+12.*f)/6.28318,1.);g+=step(abs(m-.5),.035)*step(abs(r-k-.014),.013)*.7;
  float pa=T*(.03+.02*f)+f*2.1;g+=smoothstep(.013,.009,length(o-k*vec2(cos(pa),sin(pa))))*1.1;}
 float sa=mod(atan(o.y,o.x)-T*.02,.3927)-.19635;g+=step(r,.13)*step(.06,r)*step(abs(sa),.10*(1.-(r-.06)/.07));g+=ln(r-.045,.0013);
 for(int j=0;j<2;j++){float s=j==0?17.:31.;vec2 q=p*s+float(j)*9.,id=floor(q),f=fract(q)-.5;float h=h2(id);vec2 of=(vec2(h1(h*9.),h1(h*17.))-.5)*.6;float tw=.55+.45*sin(T*(1.+h*2.)+h*40.);c+=vec3(.95,.90,.78)*step(.80,h)*smoothstep(.10,.0,length(f-of))*tw*(j==0?.85:.5);}
 return c+vec3(.86,.66,.34)*min(g,1.)*.50+vec3(.8,.6,.3)*rip(p)*.16;}`,
/* แสงเทียน */
candle: `vec3 S(vec2 p,vec2 u){vec3 c=mix(vec3(.46,.175,.045),vec3(.135,.052,.030),smoothstep(-.1,.95,u.y+.2*(fbm(p*1.4-T*.03)-.5)));vec2 a=R/min(R.x,R.y)*.5;
 for(int i=0;i<20;i++){float f=float(i),z=h1(f+1.3),t=T*(.010+.020*z)+h1(f+4.);float r=mix(.035,.15,z);vec2 o=vec2((h1(f+11.+floor(t))*2.-1.)*a.x*1.1+.05*sin(T*.22+f),-a.y-.17+fract(t)*(2.*a.y+.34));
  float d=length(p-o-rip(p)*.06),m=smoothstep(r,r-.018,d);float fl=.75+.25*sin(T*(1.1+z*1.7)+f*5.)*sin(T*.7+f);vec3 k=mix(vec3(.95,.42,.10),vec3(1.,.70,.32),h1(f+2.));c+=k*(m*.24+m*smoothstep(r-.045,r-.008,d)*.17)*fl*mix(1.,.55,z);}
 return c+vec3(1.,.6,.25)*rip(p)*.13;}`,
/* ผ้าซาตินมุก */
pearl: `vec3 S(vec2 p,vec2 u){vec3 N=nrm(p*.85,.24),L=normalize(vec3(-.4,.7,.7));float d=dot(N,L),s=pow(max(dot(N,normalize(L+vec3(0,0,1))),0.),22.);
 vec3 ir=.5+.5*cos(6.28318*(vec3(.02,.36,.62)+N.x*.75+N.y*.55+T*.012));vec3 c=mix(vec3(.80,.79,.86),vec3(.97,.955,.965),smoothstep(.2,1.,d));c=mix(c,c*(.78+.36*ir),.46);return min(c+s*.13,1.)-vec3(.02,.06,.05)*rip(p);}`,
/* หมึกในน้ำ */
ink: `vec3 S(vec2 p,vec2 u){vec2 q=p*1.15+rip(p)*.12;vec2 w=vec2(fbm(q+vec2(T*.018,0.)),fbm(q+vec2(3.7,-T*.016)));vec2 v=vec2(fbm(q+2.4*w+1.7),fbm(q+2.4*w+vec2(8.3,T*.02)));float f=fbm(q+2.2*v);
 float k=smoothstep(.46,.80,f+.16*length(p));float e=smoothstep(.03,.0,abs(f-.55))*.14;vec3 c=mix(vec3(.955,.948,.930),vec3(.60,.615,.625),k*.9+e);return c+(n(gl_FragCoord.xy*.7)-.5)*.018;}`
};
const FULL = { star: 1, petal: 1 };   // ธีมที่มีเส้นคม วาดละเอียดขึ้นหน่อย
const NAMES = Object.keys(S), slow = window.matchMedia ? matchMedia('(prefers-reduced-motion:reduce)') : { matches: false };
let cv, gl, pg = {}, cur = null, name = 'silk', moving = true, t = 40, last = 0, raf = 0, waves = [];
function prog(k) {
  if (pg[k] !== undefined) return pg[k];
  const sh = (y, s) => { const o = gl.createShader(y); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
  gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}'));
  gl.attachShader(p, sh(gl.FRAGMENT_SHADER, HEAD + S[k] + '\nvoid main(){vec2 u=gl_FragCoord.xy/R,p=(gl_FragCoord.xy-.5*R)/min(R.x,R.y);vec3 c=S(p,u);c+=(h2(gl_FragCoord.xy+fract(T))-.5)*.012;gl_FragColor=vec4(c,1.);}'));
  gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
  return pg[k] = gl.getProgramParameter(p, gl.LINK_STATUS) ? { p, R: gl.getUniformLocation(p, 'R'), T: gl.getUniformLocation(p, 'T'), P: gl.getUniformLocation(p, 'P') } : (window.BG_ERR = gl.getProgramInfoLog(p) || k, null);
}
function size() { if (!gl) return; const m = Math.max(innerWidth, innerHeight), k = Math.min(FULL[name] ? 1 : .6, (FULL[name] ? 1100 : 720) / m), w = Math.max(2, innerWidth * k | 0), h = Math.max(2, innerHeight * k | 0); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } paint(); }
function paint() {
  if (!cur) return; const w = new Float32Array(12), q = Math.min(innerWidth, innerHeight); waves = waves.filter(x => t - x.t < 4).slice(-3);
  waves.forEach((x, i) => w.set([(x.x - innerWidth / 2) / q, (innerHeight / 2 - x.y) / q, t - x.t, x.s], i * 4));
  gl.useProgram(cur.p); gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(cur.R, cv.width, cv.height); gl.uniform1f(cur.T, t); gl.uniform4fv(cur.P, w); gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function loop(now) { raf = requestAnimationFrame(loop); const d = now - last; if (d < 31) return; last = now; t += Math.min(d, 80) / 1000; paint(); }
function run() { cancelAnimationFrame(raf); raf = 0; if (!cur) return; if (moving && !slow.matches && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } else paint(); }
window.BG = {
  NAMES,
  set(k, move) { name = S[k] ? k : 'silk'; moving = move !== false; document.documentElement.dataset.bg = name; if (gl) { cur = prog(name); cv.style.display = cur ? '' : 'none'; size(); } run(); },
  pulse(x, y, s) { if (raf) waves.push({ x, y, t, s: s || 1 }); },
  at(x) { t = x; paint(); }
};
try {
  cv = document.createElement('canvas'); cv.id = 'bg'; cv.setAttribute('aria-hidden', 'true'); gl = cv.getContext('webgl', { antialias: false, powerPreference: 'low-power', preserveDrawingBuffer: !!window.BG_KEEP });
  if (gl) {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    document.body.prepend(cv); addEventListener('resize', size); document.addEventListener('visibilitychange', run); if (slow.addEventListener) slow.addEventListener('change', run);
    cv.addEventListener('webglcontextlost', () => { cancelAnimationFrame(raf); raf = 0; cur = null; gl = null; cv.remove(); });
  }
} catch (e) { gl = null; }
})();
