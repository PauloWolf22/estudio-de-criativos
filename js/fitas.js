// Fundo da entrada: fitas de luz em azul Tutory vistas por um vidro canelado, em WebGL e movimento lento.
// Sem WebGL, fica só o degradê do CSS. `tom` vai de 0 (Tutory, azul) a 1 (Teste, prata azulada).
const VS = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const FS = `precision highp float;uniform vec2 r;uniform float t,tom,canal,claro;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
// uma fita: corpo macio, borda de cima acesa
vec3 fita(vec2 p,float meio,float larg,float f,vec3 a,vec3 b,vec3 c){
  float y=meio+.17*sin(p.x*1.7+f)+.07*sin(p.x*3.1-f*1.3),d=p.y-y,l=larg*(1.+.25*sin(p.x*1.1+f*.7));
  float corpo=smoothstep(-l,-l*.15,d)*smoothstep(.035,-.02,d),fio=exp(-pow((d+.012)/.02,2.));
  return mix(a,b,smoothstep(-l,0.,d))*corpo+c*fio*.5;}
void main(){
  float as=r.x/r.y;vec2 u=gl_FragCoord.xy/r;float k=fract(u.x*canal);
  vec2 p=vec2((u.x-.5)*as,u.y-.5);p.y+=(k-.5)*.055;p.x+=(k-.5)*.02;
  float g=as<1.?.62:.5;p=mat2(cos(g),sin(g),-sin(g),cos(g))*p;
  vec3 fundo=vec3(.008,.012,.031),az=vec3(0.,.25,.784),vivo=vec3(.231,.482,.961),gelo=vec3(.72,.82,1.),prata=vec3(.36,.45,.62);
  vec3 a=mix(az*.55,prata*.3,tom),b=mix(vivo*.9,prata*1.25,tom),c=fundo;
  c+=fita(p,as<1.?.40:.36,.34,t*.16,a,b,gelo);
  c+=fita(p,as<1.?-.34:-.30,.40,t*.13+2.4,a*.9,b*.85,gelo*.9);
  c*=.88+.12*smoothstep(0.,.5,k)*smoothstep(1.,.75,k);            // canelura
  vec2 q=vec2((u.x-.5)*min(as,1.6),u.y-.5);c*=mix(.42,1.,smoothstep(.12,.72,length(q))); // calma atrás do globo
  c+=(h(gl_FragCoord.xy+fract(t)*60.)-.5)*.035;if(claro>1.5){float f=clamp(max(c.r,max(c.g,c.b))*1.25,0.,1.);c=mix(vec3(.957,.967,.988),vec3(.44,.60,.96),f*.72)+vec3(clamp(c.r*.4,0.,.2));}else if(claro>.5){float f=clamp(max(c.r,max(c.g,c.b))*1.15,0.,1.);c=mix(vec3(.953,.961,.976),vec3(.70,.735,.80),f*.85)+vec3(clamp(c.r*.35,0.,.2));}
  gl_FragColor=vec4(max(c,0.),1.);}`;
// op: claro (fitas cinza sobre fundo claro), largura (pixels de desenho) e passo (ms entre quadros)
export function fitas(cv, op = {}) {
  const gl = cv.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!gl) { cv.hidden = true; return null; }
  const fim = (q, s) => { const o = gl.createShader(q); gl.shaderSource(o, s); gl.compileShader(o); return o; }, pr = gl.createProgram();
  gl.attachShader(pr, fim(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, fim(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('Fitas: sem desenho', gl.getProgramInfoLog(pr)); cv.hidden = true; return null; }
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const U = (n) => gl.getUniformLocation(pr, n), ur = U('r'), ut = U('t'), uo = U('tom'), uc = U("canal"), ul = U("claro"), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let morto = false, q = 0, ult = 0, tom = 0, alvo = 0, W = 0, claro = +op.claro || 0, parado = false;
  const desenha = (t) => { gl.uniform2f(ur, cv.width, cv.height); gl.uniform1f(ut, calmo ? 4 : 4 + t / 1000); gl.uniform1f(uo, tom); gl.uniform1f(ul, claro); gl.uniform1f(uc, Math.max(16, Math.round(W / 24))); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  const ciclo = (t) => { q = 0; if (morto || parado) return; if (t - ult > (op.passo || 32) && !document.documentElement.classList.contains('rolando')) { ult = t; tom = calmo ? alvo : tom + (alvo - tom) * 0.06; desenha(t); } if (!calmo) pede(); };
  const pede = () => { if (!q && !morto && !parado) q = requestAnimationFrame(ciclo); };
  const o = new ResizeObserver(() => { const b = cv.parentElement.getBoundingClientRect(); if (!b.width) return; W = b.width; const e = Math.min(1, (op.largura || 1100) / b.width); cv.width = Math.round(b.width * e); cv.height = Math.round(b.height * e); gl.viewport(0, 0, cv.width, cv.height); ult = 0; desenha(performance.now()); pede(); }); o.observe(cv.parentElement);
  return { claro: (v) => { claro = +v; desenha(performance.now()); }, parar: (v) => { parado = v; if (!v) pede(); }, tom: (v) => { alvo = v; ult = 0; pede(); }, fim: () => { morto = true; cancelAnimationFrame(q); o.disconnect(); gl.getExtension('WEBGL_lose_context')?.loseContext(); } };
}
