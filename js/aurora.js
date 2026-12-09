/*
  The sky behind the page: a slow aurora drawn by a tiny fragment shader on a low-res canvas
  (CSS scales it up, which also smooths it). Its colours follow the Kosovo time of day / the
  chosen lighting mode, and switch to a project's colour while that project is open.
*/
const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `
precision highp float;
uniform vec2 uRes; uniform float uTime, uScroll, uEnergy;
uniform vec3 uBase, uC1, uC2, uC3; uniform vec2 uMouse;
vec3 permute(vec3 x){return mod(((x*34.)+1.)*x,289.);}
float snoise(vec2 v){
  const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);
  vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);
  vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);
  vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=mod(i,289.);
  vec3 p=permute(permute(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));
  vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.); m=m*m; m=m*m;
  vec3 x=2.*fract(p*C.www)-1.; vec3 h=abs(x)-.5; vec3 ox=floor(x+.5); vec3 a0=x-ox;
  m*=1.79284291400159-.85373472095314*(a0*a0+h*h);
  vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw; return 130.*dot(m,g);
}
float fbm(vec2 p){float f=0.,a=.55;for(int i=0;i<3;i++){f+=a*snoise(p);p=p*1.9+17.1;a*=.42;}return f;}
void main(){
  vec2 uv=gl_FragCoord.xy/uRes; float asp=uRes.x/uRes.y;
  vec2 q=vec2(uv.x*asp,uv.y); vec2 p=q; float t=uTime*.03;
  p.y-=uScroll*.32;
  vec2 w=vec2(fbm(p*.45+vec2(t,-t)),fbm(p*.45+vec2(-t,t)+5.2))*(.6+uEnergy*.9);
  float a=fbm(p*.42+w+vec2(t*.6,0.));
  float b=fbm(p*.55-w*.8+vec2(0.,t*.7)+9.7);
  float c=fbm(p*.34+w.yx*1.1-vec2(t*.4)+3.3);
  vec3 col=uBase;
  col=mix(col,uC1,smoothstep(-.15,.75,a)*.75);
  col=mix(col,uC2,smoothstep(.05,.8,b)*.55);
  col=mix(col,uC3,smoothstep(-.05,.8,c)*.65);
  float ridge=pow(1.-abs(snoise(vec2(p.x*1.6+w.x,p.y*.22+t*1.6))),9.);
  col+=uC1*ridge*.1;
  vec2 m=vec2(uMouse.x*asp,uMouse.y); float md=length(q-m);
  col+=mix(uC2,vec3(1.),.35)*.14*exp(-md*md*8.);
  float v=smoothstep(1.3,.2,length((uv-.5)*vec2(1.,1.2)));
  col*=mix(.42,1.,v);
  gl_FragColor=vec4(col,1.);
}`;

const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

export function initAurora(canvas, { reduced = false } = {}) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: false });
  const noop = { setPalette() {}, setScroll() {}, setEnergy() {} };
  if (!gl) { canvas.remove(); return noop; }

  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(s)); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { canvas.remove(); return noop; }
  gl.useProgram(prog);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = {}; for (const n of ['uRes', 'uTime', 'uScroll', 'uEnergy', 'uBase', 'uC1', 'uC2', 'uC3', 'uMouse']) U[n] = gl.getUniformLocation(prog, n);

  // colours: current values ease towards the targets
  const DIM = 0.52;
  const cur = { base: hex('#070917'), c1: [0, 0, 0], c2: [0, 0, 0], c3: [0, 0, 0] };
  const tgt = { base: hex('#070917'), c1: [0, 0, 0], c2: [0, 0, 0], c3: [0, 0, 0] };
  const mouse = [0.7, 0.6], mouseT = [0.7, 0.6];
  let scroll = 0, energy = 0, energyT = 0;

  addEventListener('pointermove', (e) => { mouseT[0] = e.clientX / innerWidth; mouseT[1] = 1 - e.clientY / innerHeight; }, { passive: true });

  function resize() {
    const k = innerWidth < 720 ? 5 : 7;
    canvas.width = Math.max(32, Math.ceil(innerWidth / k));
    canvas.height = Math.max(32, Math.ceil(innerHeight / k));
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  addEventListener('resize', resize); resize();

  let last = performance.now(), time = Math.random() * 100;
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min((now - last) / 1000, 0.05); last = now;
    time += dt * (reduced ? 0.25 : 1);
    const k = 1 - Math.exp(-dt * 1.6);
    for (const key of ['base', 'c1', 'c2', 'c3']) for (let i = 0; i < 3; i++) cur[key][i] += (tgt[key][i] - cur[key][i]) * k;
    for (let i = 0; i < 2; i++) mouse[i] += (mouseT[i] - mouse[i]) * (1 - Math.exp(-dt * 3));
    energy += (energyT - energy) * (1 - Math.exp(-dt * 3)); energyT *= Math.exp(-dt * 2);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform1f(U.uTime, time); gl.uniform1f(U.uScroll, scroll); gl.uniform1f(U.uEnergy, energy);
    gl.uniform3fv(U.uBase, cur.base); gl.uniform3fv(U.uC1, cur.c1); gl.uniform3fv(U.uC2, cur.c2); gl.uniform3fv(U.uC3, cur.c3);
    gl.uniform2f(U.uMouse, mouse[0], mouse[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  requestAnimationFrame(frame);

  let first = true;
  return {
    setPalette([a, b, c], base) {
      tgt.c1 = hex(a).map((v) => v * DIM); tgt.c2 = hex(b).map((v) => v * DIM); tgt.c3 = hex(c).map((v) => v * DIM);
      if (base) tgt.base = hex(base);
      if (first) { first = false; cur.base = [...tgt.base]; }
    },
    setScroll(v) { scroll = v; },
    setEnergy(v) { energyT = Math.max(energyT, Math.min(1, v)); },
  };
}
