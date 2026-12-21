/**
 * A Schwarzschild black hole, cheap enough for a laptop.
 *
 * Light paths only depend on how close a ray passes to the hole (its impact parameter, b), so they
 * are solved once here and stored in two small tables. The shader looks them up instead of tracing
 * rays. Lengths are in units of the horizon radius.
 */

/** Rays closer than this are captured. */
const BC = 1.5 * Math.sqrt(3);
/** Rays wider than this never meet the disk. */
const BMAX = 15;
/** Table sizes: impact parameters, angles along a path, and total deflections. */
const NB = 384;
const NF = 512;
const NA = 1024;
const FMAX = 3 * Math.PI;

const MAX_VEILS = 10;
/** Points in orbit: one for each student in the survey. */
const POINTS = 107;

/** Along a ray, u = 1/r obeys u'' = -u + 1.5 u². */
const bendRate = (u: number) => -u + 1.5 * u * u;

/** Fills one row of the path table: 1/r at even angles along the ray with impact parameter b. */
function tracePath(b: number, out: Float32Array, row: number) {
  const substeps = 2;
  const h = FMAX / (NF - 1) / substeps;
  let u = 0;
  let v = 1 / b;
  for (let i = 0; i < NF; i++) {
    out[row + i] = Math.max(-0.2, Math.min(u, 1.2));
    if (u >= 1.2 || u < 0) {
      out.fill(u > 0 ? 1.2 : -0.2, row + i, row + NF);
      return;
    }
    // Runge-Kutta, written out in both loops: this runs a few hundred thousand times at startup.
    for (let k = 0; k < substeps; k++) {
      const k1 = bendRate(u);
      const k2 = bendRate(u + (h / 2) * v);
      const k3 = bendRate(u + (h / 2) * v + ((h * h) / 4) * k1);
      const k4 = bendRate(u + h * v + ((h * h) / 2) * k2);
      u += h * v + ((h * h) / 6) * (k1 + k2 + k3);
      v += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
    }
  }
}

/** Total angle a passing ray is turned by, or 9 if it falls in. */
function deflection(b: number): number {
  const h = 0.016;
  let u = 0;
  let v = 1 / b;
  for (let p = 0; p < 14; p += h) {
    const k1 = bendRate(u);
    const k2 = bendRate(u + (h / 2) * v);
    const k3 = bendRate(u + (h / 2) * v + ((h * h) / 4) * k1);
    const k4 = bendRate(u + h * v + ((h * h) / 2) * k2);
    const next = u + h * v + ((h * h) / 6) * (k1 + k2 + k3);
    if (next < 0) return p + (h * u) / (u - next) - Math.PI;
    if (next > 1) return 9;
    u = next;
    v += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4);
  }
  return 9;
}

let tables: { paths: Float32Array; bends: Float32Array } | undefined;
function solve() {
  if (tables) return tables;
  const paths = new Float32Array(NB * NF);
  for (let j = 0; j < NB; j++) {
    // Rows crowd around b = BC, where paths change fastest. The shader's row() is the inverse.
    const t = j / (NB - 1);
    const b = t < 0.3 ? BC * (1 - (1 - t / 0.3) ** 2) : BC + (BMAX - BC) * ((t - 0.3) / 0.7) ** 3;
    tracePath(Math.max(b, 0.02), paths, j * NF);
  }
  const bends = new Float32Array(NA);
  for (let i = 1; i < NA; i++) bends[i] = i === NA - 1 ? 9 : deflection(BC / (1 - (1 - i / (NA - 1)) ** 3));
  return (tables = { paths, bends });
}

/* ---- shaders ---- */

const VEIL = `// How much of point p lies under a block of text: 1 inside, fading to 0 just outside.
uniform vec4 V[${MAX_VEILS}];uniform float VC[${MAX_VEILS}];uniform int VN;
float under(int i,vec2 p){return 1.-smoothstep(0.,.2,length(max(abs(p-V[i].xy)-V[i].zw,0.)/vec2(1.75,1.)));}
`;

const SCREEN_VERTEX = `#version 300 es
in vec2 p;void main(){gl_Position=vec4(p,0,1);}`;

const SCREEN_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 R,C;uniform float S,EL,RO,T,DISK,D,TEXTY,TEXTA,WIPE,STAR,ROUT;
uniform vec4 RA,RB;uniform vec2 IA;
uniform sampler2D PATH,BEND,NOISE,SKY,TEXT,A,B;
out vec4 o;
${VEIL}const float BC=${BC.toFixed(6)},BM=${BMAX}.;
float row(float b){float t=b<BC?.3*(1.-sqrt(1.-b/BC)):.3+.7*pow((b-BC)/(BM-BC),1./3.);return(t*${NB - 1}.+.5)/${NB}.;}
float bendOf(float b){float t=1.-pow(1.-BC/b,1./3.);return texture(BEND,vec2((t*${NA - 1}.+.5)/${NA}.,.5)).r;}
vec3 heat(float t){
  vec3 c=mix(vec3(.2,.01,.004),vec3(1.,.22,.05),smoothstep(.2,.62,t));
  c=mix(c,vec3(1.,.7,.46),smoothstep(.6,.94,t));
  return mix(c,vec3(.62,.8,1.),smoothstep(.9,1.2,t));}
vec4 pic(sampler2D s,vec4 r,vec2 P){
  vec2 q=(P-r.xy)/r.zw;vec2 w=fwidth(q)+1e-5;
  vec2 m=smoothstep(1.+w,1.-w,abs(q));
  return vec4(texture(s,vec2(q.x*.5+.5,.5-q.y*.5)).rgb,m.x*m.y);}
vec3 world(vec2 P,float asp){
  vec3 c=texture(SKY,P*.42).rgb*STAR;
  if(TEXTA>0.){vec2 q=vec2(P.x/asp,P.y-TEXTY);float a=texture(TEXT,vec2(q.x*.5+.5,.5-q.y*.5)).a;
    c=mix(c,vec3(.93,.95,.985),a*TEXTA);}
  vec4 a=pic(A,RA,P),b=pic(B,RB,P);float k=smoothstep(-.003,.003,P.y-WIPE);
  c=mix(c,a.rgb,a.a*IA.x*k);c=mix(c,b.rgb,b.a*IA.y*(1.-k));
  return c;}
void main(){
  float asp=R.x/R.y;vec2 uv=(gl_FragCoord.xy/R*2.-1.)*vec2(asp,1.);
  vec2 q=(uv-C)/S;float b=max(length(q),1e-3);vec2 e=q/b;
  // where on the distant sky this pixel really looks
  float a=b>BC?bendOf(max(b,BC+1e-4)):9.;
  float ca=cos(min(a,1.5));float hit=a<1.45?1.:0.;
  vec2 P=C+S*e*clamp((b-D*sin(min(a,1.5)))/max(ca,.05),-60.,400.);
  vec3 bg=world(P,asp)*hit;
  vec3 col=vec3(0);float left=1.;
  if(b<BM&&DISK>0.){
    float sr=sin(RO),cr=cos(RO),se=sin(EL),ce=cos(EL);
    vec3 n=vec3(-sr*ce,cr*ce,se),x1=vec3(cr,sr,0),x2=cross(n,x1);
    float k=dot(vec3(e,0),n),f0=atan(se,-k),rw=row(b);
    float lz=b*dot(vec3(e.y,-e.x,0.),n);
    for(int i=0;i<2;i++){
      float f=f0+float(i)*3.14159265;
      float u=texture(PATH,vec2((f/${FMAX.toFixed(6)}*${NF - 1}.+.5)/${NF}.,rw)).r;
      if(u>.36||u<1./ROUT)continue;
      float r=1./u;vec3 X=r*(cos(f)*vec3(0,0,1)+sin(f)*vec3(e,0));
      float psi=atan(dot(X,x2),dot(X,x1));
      float om=sqrt(.5/(r*r*r));
      float g=sqrt(max(1.-1.5/r,.01))/(1.-om*lz);
      // two overlapping copies of the gas so it can shear forever without winding up
      float t1=fract(T*.05),t2=fract(T*.05+.5);float w=abs(t1*2.-1.);
      vec2 s1=vec2((psi-om*(t1*20.+7.)*3.)/6.2831853,r*.16),s2=vec2((psi-om*(t2*20.+7.)*3.)/6.2831853+.37,r*.16+.4);
      float N=mix(textureLod(NOISE,s1,0.).r,textureLod(NOISE,s2,0.).r,w);
      float fine=mix(textureLod(NOISE,s1*vec2(2,3.1),0.).r,textureLod(NOISE,s2*vec2(2,3.1),0.).r,w);
      N=N*.65+fine*.35;
      float te=pow(max(1.-sqrt(3./r),0.)/(r*r*r)*488.,.25);
      float edge=smoothstep(1./ROUT,1./(ROUT*.55),u)*smoothstep(3.,3.25,r);
      float al=edge*clamp(.25+N*1.15,0.,1.);
      vec3 c=heat(te*g*(.86+N*.4))*pow(te,2.6)*pow(g,3.2)*(.35+1.5*N*N)*3.4;
      col+=left*c*al*DISK;left*=1.-al*min(DISK,1.)*.93;
    }
  }
  // light that circled the hole before leaving: a ring too thin to look up, so it is drawn directly
  float px=2./(R.y*S),rw2=max(.022,px*.8);
  col+=mix(vec3(1.,.42,.16),vec3(.86,.93,1.),smoothstep(2.6,-2.6,q.x))*exp(-pow((b-2.625)/rw2,2.))*min(1.,.03/rw2)*1.1*left*DISK;
  // the glow a camera would add
  float h=exp(-abs(b-3.2)*.42)*.075+exp(-abs(q.y*cos(RO)-q.x*sin(RO))*.9-abs(b)*.13)*.06;
  col+=mix(vec3(1.,.45,.2),vec3(.55,.72,1.),smoothstep(4.,-4.,q.x))*h*DISK*smoothstep(2.55,3.7,b);
  col=1.-exp(-col*1.5);col=max(mix(vec3(dot(col,vec3(.3,.55,.15))),col,1.38),0.);col+=bg*left;
  // hold the light down behind text, so words stay readable while the disk passes. The power keeps its colour.
  for(int i=0;i<VN;i++){
    float v=under(i,uv);
    if(v>0.){col=pow(clamp(col,0.,1.),vec3(1.+.8*v));float l=dot(pow(col,vec3(2.2)),vec3(.2126,.7152,.0722));col*=mix(1.,pow(VC[i]/(VC[i]+l*(1.-VC[i])),.4545),v);}
  }
  float d=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  o=vec4(col+(d-.5)/255.,1);}`;

const POINT_VERTEX = `#version 300 es
precision highp float;
in vec4 a;uniform vec2 C;uniform float S,EL,RO,T,ASP,PX,PICK,SHOW;out float hl;out float vis;
${VEIL}void main(){
  float r=a.x,ph=a.y+T*sqrt(.5/(r*r*r))*3.2,el=EL+a.z;
  float sr=sin(RO),cr=cos(RO),se=sin(el),ce=cos(el);
  vec3 n=vec3(-sr*ce,cr*ce,se),x1=vec3(cr,sr,0),x2=cross(n,x1);
  vec3 X=r*(cos(ph)*x1+sin(ph)*x2);
  float b=length(X.xy);vec2 e=X.xy/max(b,1e-3);
  if(X.z<0.)b=(b+sqrt(b*b-8.*X.z))*.5;        // light from behind bends around
  vis=SHOW;hl=clamp((PICK-a.w)*.6+.5,0.,1.);
  vec2 at=C+S*e*b;
  for(int i=0;i<VN;i++)vis*=1.-.85*under(i,at);
  gl_Position=vec4(at/vec2(ASP,1.),0,1);
  gl_PointSize=PX*mix(5.,10.,hl)*(1.+.25*X.z/r);}`;

const POINT_FRAGMENT = `#version 300 es
precision highp float;in float hl;in float vis;out vec4 o;
void main(){float d=length(gl_PointCoord-.5)*2.;float m=smoothstep(1.,.72,d);
o=vec4(mix(vec3(.6,.66,.76),vec3(1.,.54,.3),hl),1.)*m*vis*mix(.75,1.,hl);}`;

export interface Picture {
  tex: WebGLTexture;
  /** Centre x, centre y, half width, half height, in sky units. */
  rect: number[];
}

/** A block of text the light must not wash out, as centre and half size, with its brightness cap. */
export interface Veil {
  rect: number[];
  cap: number;
}

/** Everything one frame needs. Sky units run from -1 to 1 vertically; x is scaled by the aspect. */
export interface Scene {
  /** Position of the hole, and the horizon radius. */
  x: number;
  y: number;
  s: number;
  /** Tilt of the disk towards the viewer, and its roll. */
  el: number;
  ro: number;
  /** Clock that turns the gas and the orbiting points. */
  t: number;
  /** Brightness of the disk and of the stars. */
  disk: number;
  star: number;
  /** Outer edge of the disk. */
  rout: number;
  /** Distance to the sky behind, which sets how strongly it is bent. */
  lens: number;
  /** Vertical shift and opacity of the name. */
  textY: number;
  textA: number;
  /** Screenshot above the wipe line, screenshot below it, and the line itself. */
  a: Picture | null;
  b: Picture | null;
  wipe: number;
  /** Opacity of the orbiting points, how many are lit, and their size. */
  orbit: number;
  pick: number;
  px: number;
  veils: Veil[];
}

/** A quiet scene to build on: the hole alone, with nothing behind it. */
export const EMPTY: Scene = {
  x: 0, y: 0, s: 0.1, el: 0.17, ro: -0.22, t: 0, disk: 1, star: 0, rout: 11, lens: 10,
  textY: 0, textA: 0, a: null, b: null, wipe: -2, orbit: 0, pick: 0, px: 1, veils: [],
};

/** Gas: noise stretched along the direction it orbits. */
function gasNoise(n: number) {
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const layers = [
    { fx: 4, fy: 16, weight: 0.42 },
    { fx: 8, fy: 40, weight: 0.32 },
    { fx: 16, fy: 84, weight: 0.26 },
  ].map((l) => ({ ...l, grid: Float32Array.from({ length: l.fx * l.fy }, Math.random) }));
  const data = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let v = 0;
      for (const { fx, fy, weight, grid } of layers) {
        const gx = (x / n) * fx;
        const gy = (y / n) * fy;
        const i = gx | 0;
        const j = gy | 0;
        const a = smooth(gx - i);
        const b = smooth(gy - j);
        const i1 = (i + 1) % fx;
        const j1 = (j + 1) % fy;
        v +=
          weight *
          ((grid[j * fx + i] * (1 - a) + grid[j * fx + i1] * a) * (1 - b) +
            (grid[j1 * fx + i] * (1 - a) + grid[j1 * fx + i1] * a) * b);
      }
      data[y * n + x] = Math.max(0, Math.min(255, (v - 0.5) * 1.7 * 255 + 127));
    }
  }
  return data;
}

function starfield(n: number) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d')!;
  ctx.fillRect(0, 0, n, n);
  for (let i = 0; i < 520; i++) {
    const m = Math.random() ** 5;
    const hue = Math.random();
    ctx.fillStyle = `rgba(${hue < 0.3 ? '255,214,186' : hue < 0.6 ? '196,216,255' : '240,244,255'},${0.22 + m * 0.78})`;
    ctx.beginPath();
    ctx.arc(4 + Math.random() * (n - 8), 4 + Math.random() * (n - 8), 0.55 + m * 1.25, 0, 7);
    ctx.fill();
  }
  return canvas;
}

export type Hole = NonNullable<ReturnType<typeof makeHole>>;

/** Sets up the renderer on a canvas. Returns null when WebGL2 is not available. Call it again after a lost context. */
export function makeHole(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl || gl.isContextLost()) return null;

  const program = (vertex: string, fragment: string) => {
    const p = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(p, shader);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const logs = gl.getAttachedShaders(p)!.map((s) => gl.getShaderInfoLog(s));
      throw new Error([gl.getProgramInfoLog(p), ...logs].join('\n'));
    }
    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const { name } = gl.getActiveUniform(p, i)!;
      uniforms[name.replace('[0]', '')] = gl.getUniformLocation(p, name);
    }
    return { p, uniforms };
  };
  const screen = program(SCREEN_VERTEX, SCREEN_FRAGMENT);
  const points = program(POINT_VERTEX, POINT_FRAGMENT);

  const texture = (filter: number, wrap: number) => {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
    return t;
  };
  const table = (w: number, h: number, data: Float32Array) => {
    const t = texture(gl.LINEAR, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, w, h, 0, gl.RED, gl.FLOAT, data);
    return t;
  };

  const { paths, bends } = solve();
  const PATH = table(NF, NB, paths);
  const BEND = table(NA, 1, bends);

  const noiseSize = 256;
  const NOISE = texture(gl.LINEAR, gl.REPEAT);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, noiseSize, noiseSize, 0, gl.RED, gl.UNSIGNED_BYTE, gasNoise(noiseSize));

  const SKY = texture(gl.LINEAR_MIPMAP_LINEAR, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, starfield(1024));
  gl.generateMipmap(gl.TEXTURE_2D);

  const blank = texture(gl.LINEAR, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  let nameTexture = blank;

  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  const upload = (source: HTMLImageElement | HTMLCanvasElement, old?: WebGLTexture | null) => {
    if (old) gl.deleteTexture(old);
    const t = texture(gl.LINEAR_MIPMAP_LINEAR, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    return t;
  };

  const attribute = (p: WebGLProgram, name: string, size: number, data: Float32Array) => {
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    const location = gl.getAttribLocation(p, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    return vao;
  };
  // One triangle that covers the screen.
  const cover = attribute(screen.p, 'p', 2, new Float32Array([-1, -1, 3, -1, -1, 3]));
  // Each point: radius, angle, tilt, and its place in the order they light up.
  const order = Array.from({ length: POINTS }, (_, i) => i).sort(() => Math.random() - 0.5);
  const orbits = new Float32Array(
    order.flatMap((rank, i) => [8.6 + 7.2 * Math.sqrt((i + 0.5) / POINTS), i * 2.39996, (Math.random() - 0.5) * 0.12, rank]),
  );
  const orbit = attribute(points.p, 'a', 4, orbits);

  const setVeils = (uniforms: typeof screen.uniforms, veils: Veil[]) => {
    const shown = veils.slice(0, MAX_VEILS);
    gl.uniform1i(uniforms.VN, shown.length);
    if (!shown.length) return;
    gl.uniform4fv(uniforms.V, shown.flatMap((v) => v.rect));
    if (uniforms.VC) gl.uniform1fv(uniforms.VC, shown.map((v) => v.cap));
  };
  const setFloats = (uniforms: typeof screen.uniforms, values: Record<string, number>) => {
    for (const [name, value] of Object.entries(values)) gl.uniform1f(uniforms[name], value);
  };

  return {
    upload,
    setName(source: HTMLCanvasElement) {
      nameTexture = upload(source, nameTexture === blank ? null : nameTexture);
    },
    size(w: number, h: number) {
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    },
    draw(s: Scene) {
      gl.useProgram(screen.p);
      gl.bindVertexArray(cover);
      gl.disable(gl.BLEND);
      const textures = { PATH, BEND, NOISE, SKY, TEXT: nameTexture, A: s.a?.tex ?? blank, B: s.b?.tex ?? blank };
      Object.entries(textures).forEach(([name, t], i) => {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.uniform1i(screen.uniforms[name], i);
      });
      const u = screen.uniforms;
      gl.uniform2f(u.R, canvas.width, canvas.height);
      gl.uniform2f(u.C, s.x, s.y);
      setFloats(u, {
        S: s.s, EL: s.el, RO: s.ro, T: s.t, DISK: s.disk, D: s.lens, TEXTY: s.textY, TEXTA: s.textA,
        WIPE: s.wipe, STAR: s.star, ROUT: s.rout,
      });
      gl.uniform4fv(u.RA, s.a?.rect ?? [0, 0, 1, 1]);
      gl.uniform4fv(u.RB, s.b?.rect ?? [0, 0, 1, 1]);
      gl.uniform2f(u.IA, s.a ? 1 : 0, s.b ? 1 : 0);
      setVeils(u, s.veils);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      if (s.orbit <= 0.01) return;
      gl.useProgram(points.p);
      gl.bindVertexArray(orbit);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform2f(points.uniforms.C, s.x, s.y);
      setFloats(points.uniforms, {
        S: s.s, EL: s.el, RO: s.ro, T: s.t, ASP: canvas.width / canvas.height, PX: s.px, PICK: s.pick, SHOW: s.orbit,
      });
      setVeils(points.uniforms, s.veils);
      gl.drawArrays(gl.POINTS, 0, POINTS);
    },
  };
}
