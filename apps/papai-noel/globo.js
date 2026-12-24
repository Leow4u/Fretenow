// Terra realista em WebGL2: projeção ortográfica igual à do d3, então o desenho por cima encaixa.
window.Globo = function (cv) {
  const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!gl) return null;
  const VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}';
  const FS = `#version 300 es
precision highp float; uniform sampler2D dia,noite,aux; uniform vec2 tela,rot,sol; uniform float raio,tempo; out vec4 cor;
const float PI=3.14159265;
vec3 dir(vec2 g){return vec3(cos(g.y)*cos(g.x),cos(g.y)*sin(g.x),sin(g.y));}
vec2 dx,dy;
vec2 mapa(vec3 w){float u=atan(w.y,w.x)/(2.*PI)+.5;return vec2(u,.5-asin(clamp(w.z,-1.,1.))/PI);}
void main(){
  vec2 q=(gl_FragCoord.xy-tela*.5)/raio; float r=length(q), borda=length(gl_FragCoord.xy-tela*.5)/(tela.x*.5);
  vec2 c=-rot; vec3 E=vec3(-sin(c.x),cos(c.x),0.),C=dir(c),N=cross(C,E),S=dir(sol);
  float fim=1.-smoothstep(.965,1.,borda), px=1./raio;
  vec2 qi=r<1.?q:q/r*.9999; float z=sqrt(max(0.,1.-dot(qi,qi))); vec3 n=normalize(qi.x*E+qi.y*N+z*C);
  vec2 uv=mapa(n), alt=vec2(fract(uv.x+.5)-.5,uv.y);
  dx=dFdx(uv);dy=dFdy(uv); if(abs(dx.x)+abs(dy.x)>.5){dx=dFdx(alt);dy=dFdy(alt);}
  dx=clamp(dx,-.02,.02);dy=clamp(dy,-.02,.02);
  vec3 D=textureGrad(dia,uv,dx,dy).rgb, L=textureGrad(noite,uv,dx,dy).rgb, A=textureGrad(aux,uv,dx,dy).rgb;
  vec2 e=vec2(1./1536.,1./768.);
  float hx=textureGrad(aux,uv+vec2(e.x,0),dx,dy).r-textureGrad(aux,uv-vec2(e.x,0),dx,dy).r, hy=textureGrad(aux,uv+vec2(0,e.y),dx,dy).r-textureGrad(aux,uv-vec2(0,e.y),dx,dy).r;
  vec3 leste=normalize(vec3(-n.y,n.x,1e-5)), norte=cross(n,leste), b=normalize(n-leste*hx*2.2+norte*hy*2.2);
  float d=dot(n,S), dia1=smoothstep(-.12,.2,d), agua=A.g;
  // nuvens: duas camadas que andam devagar, com sombra no chão
  vec2 cu=uv+vec2(tempo*.00035,0); float nu=textureGrad(aux,cu,dx,dy).b, so=textureGrad(aux,cu+vec2(.0035,-.003),dx,dy).b; nu=smoothstep(.04,1.,nu);
  vec3 lua=normalize(-.55*E+.6*N+.75*C); float lu=max(0.,dot(b,lua));
  vec3 claro=D*(.1+1.15*max(0.,dot(b,S)))*(1.-.45*so);
  vec3 h=normalize(S+C); claro+=agua*pow(max(0.,dot(n,h)),60.)*vec3(1.,.9,.7)*.55*step(0.,d);
  float cid=smoothstep(.015,.2,max(0.,L.r-L.b*.42)); 
  vec3 chao=D*vec3(.52,.64,.92)*(.34+1.*lu)+vec3(.004,.014,.036)*agua; chao*=1.-.4*so;
  chao+=agua*pow(max(0.,dot(n,normalize(lua+C))),40.)*vec3(.12,.18,.28);
  vec3 esc=chao+cid*vec3(1.,.7,.34)*1.7*(1.-.6*nu);
  vec3 k=mix(esc,claro,dia1); k=mix(k,mix(vec3(.23,.30,.43)*(.35+.9*max(0.,dot(n,lua))),vec3(1.)*(.12+.95*max(0.,d)),dia1),nu*mix(.6,.9,dia1));
  k+=vec3(.9,.35,.12)*.16*exp(-pow(d*9.,2.)); 
  float fr=pow(1.-z,3.2); k=mix(k,mix(vec3(.12,.3,.72),vec3(.45,.72,1.),dia1),fr*.72); k*=1.-.12*pow(1.-z,1.5);
  k=pow(k,vec3(.9));
  float dentro=1.-smoothstep(1.-px*1.5,1.,r), halo=exp(-max(0.,r-1.)*26.)*.75;
  vec3 hc=mix(vec3(.16,.38,.9),vec3(.5,.78,1.),smoothstep(-.3,.4,d));
  cor=vec4(k*dentro+hc*halo*(1.-dentro),dentro+halo*.55*(1.-dentro))*fim;
}`;
  const pr = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(o)); return null; } gl.attachShader(pr, o); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const lp = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(lp); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['tela', 'rot', 'sol', 'raio', 'tempo', 'dia', 'noite', 'aux'].map(n => [n, gl.getUniformLocation(pr, n)]));
  ['dia', 'noite', 'aux'].forEach((n, i) => gl.uniform1i(U[n], i));
  const max = gl.getParameter(gl.MAX_TEXTURE_SIZE), tex = {}, an = gl.getExtension('EXT_texture_filter_anisotropic');
  const g = { pronto: false, max, async carrega(t) {
    await Promise.all(Object.entries(t).map(async ([n, src]) => {
      const im = new Image(); im.src = src; await im.decode(); const u = ['dia', 'noite', 'aux'].indexOf(n), o = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, o); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (an) gl.texParameteri(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); if (tex[n]) gl.deleteTexture(tex[n]); tex[n] = o;
    })); g.pronto = !!(tex.dia && tex.noite && tex.aux);
  }, desenha(rot, raio, sol, s) {
    const R = Math.PI / 180; gl.viewport(0, 0, cv.width, cv.height); gl.uniform2f(U.tela, cv.width, cv.height); gl.uniform2f(U.rot, rot[0] * R, rot[1] * R); gl.uniform2f(U.sol, sol[0] * R, sol[1] * R); gl.uniform1f(U.raio, raio); gl.uniform1f(U.tempo, s % 2857); gl.drawArrays(gl.TRIANGLES, 0, 3);
  } };
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); g.pronto = false; g.perdido = true; });
  return g;
};
