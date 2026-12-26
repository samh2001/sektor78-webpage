/* 3D-Buehne: Logo -> Herz mit Stachelkette -> Neon-Tunnel -> Chrom-Hand mit CD.
   s ist der Fortschritt der Fahrt (0 bis STAGE_END). oldP() rechnet ihn in den Takt fuer Logo, Herz und Hand um (0 bis 4):
   0 bis .8 Logo weg, Herz dreht und geht auf | .8 bis 2.3 Einspieler aus der Mitte | 2 bis 2.85 Hand, CD, naechstes Event */
const STAGE_END = 2.95, WORD_T = [[.82, 1.38], [1.28, 1.84], [1.74, 2.3]], KEYS = [[0, 0], [.82, 1.72], [2, 2.55], [2.85, 3.85], [STAGE_END, 4]];
const kf = (x, k) => { let i = 1; while (i < k.length - 1 && x > k[i][0]) i++; const [a, u] = k[i - 1], [b, v] = k[i]; return u + (v - u) * Math.min(1, Math.max(0, (x - a) / (b - a))); };
const oldP = s => kf(s, KEYS);
function createStage(canvas, assets, opt = {}) {
  const V3 = T.Vector3, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t * t * (3 - 2 * t), out = t => 1 - (1 - t) ** 3, inn = t => t * t * t;
  const mix = (a, b, t) => a + (b - a) * t;
  let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;

  const R = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep });
  R.toneMapping = T.NeutralToneMapping; R.toneMappingExposure = .92; R.setClearColor(0x000000, 1);
  const scene = new T.Scene(); scene.fog = new T.FogExp2(0x030102, 0.05);
  const cam = new T.PerspectiveCamera(48, 1, 0.1, 80);

  /* ---------- Studio-Licht als Umgebung: weisse Softboxen oben, rote Neonstreifen unten/seitlich ---------- */
  {
    const s = new T.Scene(), add = (w, h, x, y, z, c, k) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    };
    const sky = new T.SphereGeometry(30, 32, 32), sc = [], sp = sky.attributes.position; // oben Silber, Horizont schwarz, unten dunkelrot
    for (let i = 0; i < sp.count; i++) { const y = sp.getY(i) / 30, a = y > 0 ? .015 + .34 * y ** 1.1 : .012, b = y < 0 ? .16 * -y : 0; sc.push(a + b, a, a * 1.06); }
    sky.setAttribute('color', new T.Float32BufferAttribute(sc, 3)); s.add(new T.Mesh(sky, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
    add(10, 6.5, -7, 7.5, 8, 0xffffff, 7); add(8, 6, 8.5, 7, 7, 0xf4f7ff, 5.5); add(3.4, 9, -9.5, -1, 8, 0xe8ecf4, 2.6); add(2.4, 7, 9, -2, 9, 0xe8ecf4, 2.2);
    add(22, 3.5, 0, 13, -4, 0xffffff, 5);
    add(1.4, 13, -12, 1, 5, 0xffffff, 6); add(.9, 12, 12, 0, 3, 0xffffff, 5);
    
    add(20, 8, 0, -9, 7, 0xff0d06, .5); add(2, 9, -11, -4, 1, 0xff1008, 3); add(2, 9, 11, -4, 0, 0xff1008, 3);
    add(14, 2, 0, -5, -11, 0xff1008, 3); add(1.2, 10, 7, 3, -11, 0xffffff, 5); add(1.2, 10, -7, 3, -11, 0xffffff, 5);
    const g = new T.PMREMGenerator(R); scene.environment = g.fromScene(s, 0.012).texture; g.dispose();
  }
  const chrome = new T.MeshStandardMaterial({ color: 0xe8eaee, metalness: 1, roughness: .06 });
  const matcap = (() => { // Metallverlauf der Poster-Schrift: hell, dunkler Horizont, hell, rote Unterkante
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    [[0, '#ffffff'], [.2, '#ffffff'], [.34, '#dfe2e6'], [.47, '#a9adb3'], [.505, '#5b5e64'], [.54, '#7c8087'], [.66, '#d9dce0'], [.76, '#f4dcd9'], [.8, '#e2473a'], [.88, '#b5130b'], [1, '#4a0502']].forEach(a => g.addColorStop(...a));
    x.fillStyle = g; x.fillRect(0, 0, 256, 256); const h = x.createLinearGradient(0, 0, 256, 0); h.addColorStop(0, 'rgba(255,255,255,.55)'); h.addColorStop(.24, 'rgba(255,255,255,0)'); h.addColorStop(.78, 'rgba(0,0,0,0)'); h.addColorStop(1, 'rgba(20,0,0,.6)'); x.fillStyle = h; x.fillRect(0, 0, 256, 256);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  })();
  /* Chrom fuer Logo und Woerter, spiegelt eine scharfe Studio-Kuppel */
  const cube = new T.WebGLCubeRenderTarget(opt.cube || 256, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
  {
    // Baender wie in fluessigem Metall: harte Kante, dann weicher Verlauf ins Schwarz. Oben weiss, unten rot.
    const e = new T.Scene(); e.add(new T.Mesh(new T.SphereGeometry(30, 64, 48), new T.ShaderMaterial({
      side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 d;
      float band(float p,float k,float h){float t=fract(p);return smoothstep(0.,h,t)*pow(1.-t,k)+smoothstep(1.-h*2.5,1.,t)*.0;}
      void main(){vec3 n=normalize(d);
        float w=.42*sin(n.x*2.3+.9)+.3*sin(n.z*2.9-n.x*1.3+.4)+.16*sin(n.x*5.1+n.y*3.7-n.z*2.1);
        float a=band(n.y*1.55+w+.18,3.6,.02),b=band(n.x*1.3-n.y*.8+.6*w+.63,7.,.012),g=band(n.y*.8-n.x*.6+w*.7+.3,1.6,.3);
        float up=smoothstep(-.5,.2,n.y),lo=smoothstep(-.02,-.42,n.y);
        float l=a*2.6+b*1.5*up+g*.16; l*=mix(.42,1.,up); l+=smoothstep(.9,.98,n.y)*2.5;
        vec3 c=mix(vec3(.95,.975,1.),vec3(1.,.03,.018),lo)*l;
        c+=vec3(.01,.011,.014)+vec3(.035,.0015,.001)*lo;
        gl_FragColor=vec4(c,1.);}`
    })));
    const cc = new T.CubeCamera(.1, 60, cube); cc.update(R, e);
  }
  const chromeM = () => new T.ShaderMaterial({
    uniforms: { uEnv: { value: cube.texture }, uCap: { value: matcap }, uLit: { value: 1 }, uRot: { value: 0 }, uSweep: { value: -9 } },
    vertexShader: `varying vec3 vN,vW;void main(){vec4 w=modelMatrix*vec4(position,1.);mat3 q=mat3(modelMatrix);vN=q*(normal/vec3(dot(q[0],q[0]),dot(q[1],q[1]),dot(q[2],q[2])));vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader: `varying vec3 vN,vW;uniform samplerCube uEnv;uniform sampler2D uCap;uniform float uLit,uRot,uSweep;
    void main(){vec3 n=normalize(vN)*(gl_FrontFacing?1.:-1.),v=normalize(vW-cameraPosition),q=reflect(v,n);float c=cos(uRot),s=sin(uRot);q.xz=mat2(c,-s,s,c)*q.xz;
      vec3 e=textureCube(uEnv,q).rgb+pow(1.-clamp(dot(-v,n),0.,1.),4.)*vec3(.16,.17,.19);
      vec3 vn=normalize(mat3(viewMatrix)*n),cap=texture2D(uCap,vn.xy*.49+.5).rgb;
      e=cap*(.82+.5*min(e,vec3(1.6)))+min(e,vec3(1.2))*.16;float g=abs(vW.x+vW.y*.7-uSweep);e+=vec3(1.,.96,.94)*smoothstep(.2,0.,g)*.75+vec3(1.)*smoothstep(.035,0.,g)*.6; // Lichtstreif
      gl_FragColor=vec4(e*uLit,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  const steel = new T.MeshStandardMaterial({ color: 0xb9bdc4, metalness: 1, roughness: .16 });
  const dark = new T.MeshStandardMaterial({ color: 0x24262b, metalness: 1, roughness: .38 });
  const oil = new T.MeshStandardMaterial({ color: 0x2a0503, metalness: .9, roughness: .12 });
  const neon = new T.MeshBasicMaterial({ color: new T.Color(1, .085, .045), toneMapped: false });

  const soft = (() => { // weicher Fleck fuer Glut/Schein
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c);
  })();
  const smokeTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    for (let i = 0; i < 70; i++) {
      const a = rnd() * 6.28, d = rnd() ** .7 * 78, r = 18 + rnd() * 42, px = 128 + Math.cos(a) * d, py = 128 + Math.sin(a) * d * .8, g = x.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, `rgba(255,255,255,${.05 + rnd() * .08})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    } return new T.CanvasTexture(c);
  })();

  /* ---------- Herz ---------- */
  const hf = (x, y, z) => x * x + 2.25 * z * z + y * y - 1 - y * Math.cbrt(x * x + .1125 * z * z);
  const hit = d => { let lo = 0, hi = 1.7; for (let i = 0; i < 34; i++) { const m = (lo + hi) / 2; hf(d.x * m, d.y * m, d.z * m) > 0 ? hi = m : lo = m; } return lo; };
  const heart = new T.Group(), halves = [];
  {
    const nu = 88, nv = 56, pos = [], nor = [], idx = [], d = new V3();
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, f = Math.PI * (u < .5 ? .5 * (2 * u) ** 1.5 : 1 - .5 * (2 - 2 * u) ** 1.25), t = -Math.PI / 2 + Math.PI * j / nv;
      d.set(Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)); const r = hit(d), x = d.x * r, y = d.y * r, z = d.z * r, e = 2e-3;
      pos.push(x, y, z * .86);
      const g = new V3(hf(x + e, y, z) - hf(x - e, y, z), hf(x, y + e, z) - hf(x, y - e, z), (hf(x, y, z + e) - hf(x, y, z - e)) / .86);
      if (g.length() < 1e-9) g.copy(d); g.normalize(); nor.push(g.x, g.y, g.z);
      if (i < nu && j < nv) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = chrome.clone(); m.side = T.DoubleSide; m.roughness = .05;
    for (const s of [1, -1]) { const o = new T.Mesh(g, m); o.scale.x = s; halves.push(o); heart.add(o); }
  }
  /* ---------- Kette + Stacheln ---------- */
  const chainN = 46, spikeN = 18, path = [];
  {
    const raw = [], d = new V3();
    for (let i = 0; i < 720; i++) { const a = i / 720 * 6.28318; d.set(Math.sin(a), Math.cos(a), 0); const r = hit(d); raw.push(new V3(d.x * r, d.y * r, 0)); }
    let off = raw.map((q, i) => { const a = raw[(i + 716) % 720], b = raw[(i + 4) % 720], t = b.clone().sub(a).normalize(); return q.clone().add(new V3(-t.y, t.x, 0).multiplyScalar(q.y > .85 && Math.abs(q.x) < .1 ? .1 : .15)); });
    for (let k = 0; k < 10; k++) off = off.map((q, i) => q.clone().add(off[(i + 719) % 720]).add(off[(i + 1) % 720]).multiplyScalar(1 / 3));
    let L = 0; const acc = [0]; off.forEach((q, i) => { L += q.distanceTo(off[(i + 1) % 720]); acc.push(L); });
    const at = s => { s = ((s % L) + L) % L; let i = 0; while (acc[i + 1] < s) i++; return off[i].clone().lerp(off[(i + 1) % 720], (s - acc[i]) / (acc[i + 1] - acc[i])); };
    const U = Array.from({ length: 721 }, (_, i) => at(i / 720 * L * .999999)); // gleichmaessig abgetastet, spart die Suche pro Bild
    path.L = L; path.at = s => { s = (((s % L) + L) % L) / L * 720; const i = Math.min(719, s | 0); return U[i].clone().lerp(U[i + 1], s - i); };
  }
  const pitch = path.L / chainN, wr = .027;
  const linkG = (() => {
    const rho = .056, h = pitch / 2 + wr - rho, pts = [];
    for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI * i / 8; pts.push(new V3(h + Math.cos(a) * rho, Math.sin(a) * rho, 0)); }
    for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + Math.PI * i / 8; pts.push(new V3(-h + Math.cos(a) * rho, Math.sin(a) * rho, 0)); }
    return new T.TubeGeometry(new T.CatmullRomCurve3(pts, true, 'catmullrom', .5), 26, wr, 9, true);
  })();
  const spikeG = (() => { const p = []; for (let i = 0; i <= 8; i++) { const t = i / 8; p.push(new T.Vector2(.05 * (1 - t) ** 1.5 + (i < 8 ? .002 : 0), t)); } return new T.LatheGeometry(p, 10); })();
  const links = new T.InstancedMesh(linkG, steel, chainN), spikes = new T.InstancedMesh(spikeG, chrome, spikeN);
  links.frustumCulled = spikes.frustumCulled = false;
  const chain = new T.Group(); chain.add(links, spikes);
  const rl = Array.from({ length: chainN + spikeN }, () => [rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1, rnd()]);
  const M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), S1 = new V3(1, 1, 1), ax = new V3(1, 0, 0), zz = new V3(0, 0, 1), up = new V3(0, 1, 0);
  let lastC = '';
  function layChain(slide, burst) {
    const key = slide.toFixed(4) + burst.toFixed(3); if (key === lastC) return; lastC = key;
    const frame = s => { const a = path.at(s - .02), b = path.at(s + .02), q = path.at(s), t = b.sub(a).normalize(); return [q, t, new V3(-t.y, t.x, 0)]; };
    for (let i = 0; i < chainN; i++) {
      const [q, t, n] = frame(i * pitch + slide), r = rl[i];
      Q.setFromAxisAngle(zz, Math.atan2(t.y, t.x)); Q2.setFromAxisAngle(ax, i % 2 ? 1.92 : .3); Q.multiply(Q2);
      if (burst > 0) { q.addScaledVector(n, burst * (1.2 + r[3] * 2.4)); q.z += burst * r[2] * 3.4; Q2.setFromAxisAngle(new V3(r[0], r[1], r[2]).normalize(), burst * 5 * r[3]); Q.premultiply(Q2); }
      links.setMatrixAt(i, M.compose(q, Q, S1));
    }
    for (let i = 0; i < spikeN; i++) {
      const pair = i >> 1, [q, t, n] = frame((pair + .22) * path.L / (spikeN / 2) + (i % 2 ? .3 : 0) + slide), r = rl[chainN + i], len = .27 + r[3] * .13;
      const dir = n.clone().addScaledVector(t, i % 2 ? .28 : -.28); dir.z = r[2] * .35; dir.normalize();
      q.addScaledVector(n, .012); Q.setFromUnitVectors(up, dir);
      if (burst > 0) q.addScaledVector(dir, burst * (2 + r[3] * 3));
      spikes.setMatrixAt(i, M.compose(q, Q, new V3(1, len, 1)));
    }
    links.instanceMatrix.needsUpdate = spikes.instanceMatrix.needsUpdate = true;
  }
  /* ---------- Oel-Tropfen ---------- */
  const dripG = (() => { const p = [[.0, 1.04], [.045, 1.02], [.03, .95], [.013, .8], [.01, .45], [.011, .2], [.02, .1], [.03, .055], [.026, .02], [.014, .004], [0, 0]].map(([x, y]) => new T.Vector2(x, y - 1)); return new T.LatheGeometry(p.reverse(), 10); })();
  const drips = [-.62, -.44, -.27, -.1, .04, .2, .38, .55].map((x, i) => {
    const d = new T.Mesh(dripG, oil); let y = -1.2; for (let k = 0; k < 60; k++) { const yy = -1.3 + k * .03; if (hf(x, yy, 0) < 0) { y = yy; break; } }
    d.position.set(x, y + .02, .03 * (i % 3)); d.userData = { l: [.35, .62, .3, .85, 1.05, .5, .72, .3][i], f: .25 + rnd() * .3, o: rnd() * 6 }; heart.add(d); return d;
  });
  const core = new T.Group(); core.add(heart, chain); scene.add(core);

  /* ---------- 3D-Logo ---------- */
  const logo = new T.Group(), glyphs = [], logoM = chromeM(); let shadow;
  {
    const k = 2.62 / assets.logo.w, fr = logoM, sideM = fr;
    for (const g of assets.logo.g) {
      const solids = [], P = c => c.map(q => new T.Vector2(q[0], q[1]));
      const s = new T.Shape(P(g.c[0])); for (const h of g.c.slice(1)) s.holes.push(new T.Path(P(h))); solids.push(s);
      const e = new T.ExtrudeGeometry(solids, { depth: 170, bevelEnabled: true, bevelThickness: 62, bevelSize: 40, bevelOffset: -30, bevelSegments: 2, curveSegments: 1 });
      const q = e.attributes.position, n = e.attributes.normal; // Front leicht woelben -> Metallverlauf wie auf dem Poster
      for (let i = 0; i < q.count; i++) if (n.getZ(i) > .99) { const v = new V3((q.getX(i) + g.x) / assets.logo.w - .5, (q.getY(i) - 350) / 700 * 1.25, 1); v.x *= .3; v.normalize(); n.setXYZ(i, v.x, v.y, v.z); }
      const m = new T.Mesh(e, [fr, sideM]), gr = new T.Group(); m.scale.setScalar(k); m.position.set(-450 * k, -350 * k, 0); gr.add(m);
      gr.position.x = gr.userData.x = (g.x + 450 - assets.logo.w / 2) * k; logo.add(gr); glyphs.push(gr);
    }
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 384; const x = cv.getContext('2d'); // Schlagschatten trennt Schrift und Herz
    const q = 900 / assets.logo.w; x.translate(62, 192 + 350 * q); x.scale(q, -q); x.fillStyle = '#000';
    for (const [b, c, dy] of [[70, 'rgba(0,0,0,1)', 14], [26, 'rgba(0,0,0,1)', 8], [10, 'rgba(120,4,0,1)', 5]]) { x.shadowColor = c; x.shadowBlur = b; x.shadowOffsetY = dy; for (const g of assets.logo.g) { x.beginPath(); for (const h of g.c) { h.forEach((a, i) => i ? x.lineTo(a[0] + g.x, a[1]) : x.moveTo(a[0] + g.x, a[1])); x.closePath(); } x.fill('evenodd'); } }
    const tex = new T.CanvasTexture(cv); tex.colorSpace = T.SRGBColorSpace; shadow = new T.Mesh(new T.PlaneGeometry(1024 / 900 * 2.62, 384 / 900 * 2.62), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false })); shadow.position.z = -.1; logo.add(shadow);
    logo.position.set(.03, .13, .98); logo.scale.setScalar(.96); scene.add(logo);
  }

  /* ---------- Woerter aus der Tunnelmitte (haengen an der Kamera) ---------- */
  scene.add(cam); const geo = {}; let words = [];
  const glyphG = ch => geo[ch] ||= (() => {
    const c = assets.glyphs.g[ch][2], P = a => a.map(q => new T.Vector2(q[0], q[1])), n1 = 'BDOQ0468A9ÄÖ@'.includes(ch), sh = [new T.Shape(P(c[0]))];
    for (const h of c.slice(1)) { const y = Math.max(...h.map(q => q[1])); if (n1 && y < 700) sh[0].holes.push(new T.Path(P(h))); else sh.push(new T.Shape(P(h))); }
    const e = new T.ExtrudeGeometry(sh, { depth: 170, bevelEnabled: true, bevelThickness: 62, bevelSize: 40, bevelOffset: -30, bevelSegments: 2, curveSegments: 1 }), q = e.attributes.position, n = e.attributes.normal, w = assets.glyphs.g[ch][0];
    for (let i = 0; i < q.count; i++) if (n.getZ(i) > .99) { const v = new V3((q.getX(i) / w - .5) * .16, (q.getY(i) - 350) / 700 * 1.25, 1).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    return e;
  })();
  const wordScale = w => Math.min((w.block ? .82 : .74) * vis * cam.aspect * 6 / w.w, .075 * vis * 6 / 700);
  function setWords(list) {
    words.forEach(w => { cam.remove(w.g); w.m.dispose(); });
    words = list.slice(0, WORD_T.length).map(txt => {
      txt = String(txt || '').toUpperCase().replace(/ß|ẞ/g, 'SS').trim(); const block = txt.includes('/'), parts = txt.split(block ? '/' : /\s+/).map(x => x.trim()).filter(Boolean), lines = block || txt.length > 9 ? parts : [txt], g = new T.Group(), m = chromeM(), L = [];
      const rows = lines.map(ln => {
        let x = 0; const row = [];
        [...ln].forEach((ch, i) => { const d = assets.glyphs.g[ch]; if (!d) { x += 330; return; } x += (assets.glyphs.k[ln[i - 1] + ch] || 0); const o = new T.Mesh(glyphG(ch), m), h = new T.Group(); o.position.set(d[1] - d[0] / 2, -350, 0); h.add(o); h.userData.x = x + d[0] / 2; x += d[0] + 18; row.push(h); });
        return { row, x };
      });
      // Mehrere Zeilen mit "/" werden auf gleiche Breite gezogen, wie ein Schriftblock auf dem Poster
      const wide = Math.max(1, ...rows.map(r => r.x)); let y = 0;
      rows.reverse().forEach(({ row, x }) => { const f = block ? Math.min(1.8, wide / x) : 1; row.forEach(h => { h.scale.setScalar(f); h.userData.x = (h.userData.x - x / 2) * f; h.userData.y = y + 350 * f; g.add(h); L.push(h); }); y += 700 * f + 330; });
      g.visible = false; cam.add(g); return { g, m, L, w: wide, block };
    });
  }

  /* ---------- Neon-Tunnel ---------- */
  const octa = (w, h, c) => [[-w + c, h], [w - c, h], [w, h - c], [w, -h + c], [w - c, -h], [-w + c, -h], [-w, -h + c], [-w, h - c]];
  const ringShape = (w, h, c, t) => { const s = new T.Shape(octa(w, h, c).map(a => new T.Vector2(...a))); s.holes.push(new T.Path(octa(w - t, h - t, c - t * .42).map(a => new T.Vector2(...a)))); return s; };
  const TW = 1.86, TH = 3.15, TC = .95, frames = 11, gap = 3.1;
  const tunnel = new T.Group(), neonT = neon.clone(); let glowM; scene.add(tunnel);
  {
    const inst = (g, m) => { const o = new T.InstancedMesh(g, m, frames); for (let i = 0; i < frames; i++) o.setMatrixAt(i, M.makeTranslation(0, 0, -2.4 - i * gap)); o.frustumCulled = false; tunnel.add(o); return o; };
    inst(new T.ExtrudeGeometry(ringShape(TW + .5, TH + .5, TC + .2, .44), { depth: .5, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }), dark);
    inst(new T.ExtrudeGeometry(ringShape(TW + .03, TH + .03, TC, .05), { depth: .05, bevelEnabled: false }), neonT).position.z = .34;
    const pos = [], col = [], idx = [], A = octa(TW, TH, TC), rows = [[-.6, 0], [-.2, .12], [0, .5], [.2, .12], [.6, 0]]; // Schein links/rechts der Roehre
    rows.forEach(([o, k]) => A.forEach(([x, y]) => { const l = Math.hypot(x, y); pos.push(x + x / l * o, y + y / l * o, 0); col.push(k, k * .03, k * .015); }));
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) { const a = r * 8 + i, b = r * 8 + (i + 1) % 8; idx.push(a, b, a + 8, b, b + 8, a + 8); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
    inst(g, glowM = new T.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, toneMapped: false })).position.z = .4;
    const LEN = frames * gap + 6, beam = dark.clone(); beam.color.set(0x0d0e11); beam.roughness = .5;
    for (const [x, y] of octa(TW + .28, TH + .28, TC + .12)) { const b = new T.Mesh(new T.BoxGeometry(.1, .1, LEN), beam); b.position.set(x, y, -LEN / 2 + 2); tunnel.add(b); }
    for (const x of [-.72, .72]) { const b = new T.Mesh(new T.BoxGeometry(.02, .02, LEN), neonT); b.position.set(x, -TH - .02, -LEN / 2 + 1); tunnel.add(b); }
    const fl = new T.Mesh(new T.PlaneGeometry(TW * 2, LEN), new T.MeshBasicMaterial({ color: 0x090304 })); fl.rotation.x = -Math.PI / 2; fl.position.set(0, -TH - .06, -LEN / 2 + 2); tunnel.add(fl);
  }

  /* ---------- Hand + CD ---------- */
  const HZ = -34, stage = new T.Group(); stage.position.set(0, 0, HZ); scene.add(stage);
  const handG = (() => {
    const bin = assets.hand, dv = new DataView(bin), nv = dv.getUint32(0, true), nf = dv.getUint32(4, true), s = dv.getFloat32(8, true);
    const p = new Int16Array(bin.slice(12, 12 + nv * 6)), n = new Int8Array(bin.slice(12 + nv * 6, 12 + nv * 9)), off = 12 + nv * 9 + (nv * 9) % 2;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(Float32Array.from(p, v => v / 32767 * s), 3)); g.setAttribute('normal', new T.BufferAttribute(Float32Array.from(n, v => v / 127), 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(bin.slice(off, off + nf * 6)), 1)); return g;
  })();
  const handM = chrome.clone(); handM.roughness = .085;
  handM.onBeforeCompile = s => { // Handgelenk laeuft ins Schwarz aus
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvHy=position.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHy;').replace('#include <opaque_fragment>', 'outgoingLight*=smoothstep(-.066,-.012,vHy);\n#include <opaque_fragment>');
  };
  const hand = new T.Group(), handMesh = new T.Mesh(handG, handM); hand.add(handMesh); hand.scale.setScalar(14.5); const grip = new T.Group(); stage.add(grip); grip.add(hand); // Hand und CD haengen fest zusammen, so rutscht nie etwas durch
  const cdTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.translate(512, 512); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const ring = (txt, r, px) => { x.font = `${px}px Sektor, sans-serif`; let w = 0; const ws = [...txt].map(ch => x.measureText(ch).width); w = ws.reduce((a, b) => a + b, 0); let a = 0; const k = 6.28318 / w; [...txt].forEach((ch, i) => { a += ws[i] / 2 * k; x.save(); x.rotate(a); x.translate(0, -r); x.fillText(ch, 0, 0); x.restore(); a += ws[i] / 2 * k; }); };
    ring('SEKTOR 78  /  NO MERCY. JUST TECHNO.  /  ', 236, 38); x.strokeStyle = '#fff'; x.lineWidth = 3; for (const r of [196, 272]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
    const t = new T.CanvasTexture(c); t.anisotropy = 4; return t;
  })();
  const cdM = new T.ShaderMaterial({
    side: T.DoubleSide, transparent: true, uniforms: { uSpin: { value: 0 }, uTex: { value: cdTex }, uSh: { value: 0 } },
    vertexShader: 'varying vec2 u;varying vec3 w,tx,ty;void main(){u=uv*2.-1.;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;tx=normalize(mat3(modelMatrix)*vec3(1,0,0));ty=normalize(mat3(modelMatrix)*vec3(0,1,0));gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec2 u;varying vec3 w,tx,ty;uniform float uSpin,uSh;uniform sampler2D uTex;
    float an(vec3 t,vec3 v,vec3 l,float n){float d=dot(t,normalize(normalize(l)+v));return pow(max(0.,1.-d*d),n);}
    void main(){float r=length(u);float aa=fwidth(r)*1.2;float a=smoothstep(1.,1.-aa,r)*smoothstep(.125,.125+aa,r);if(a<.01)discard;
      vec2 q=u/r;vec3 t=normalize(-q.y*tx+q.x*ty);vec3 v=normalize(cameraPosition-w);float s=uSh;
      float h=an(t,v,vec3(-2.+s,3.,2.),46.)*.95+an(t,v,vec3(3.,2.2-s,1.4),90.)*.8+an(t,v,vec3(.6-s,-3.,1.),60.)*.55+an(t,v,vec3(-3.,.4+s,.8),150.)*.7+an(t,v,vec3(1.5,3.+s,-1.),220.)*.6;
      vec3 c=vec3(.32,.010,.008)+vec3(.92,.07,.04)*h+vec3(1.,.62,.5)*pow(h,3.)*.42;
      float cs=cos(uSpin),sn=sin(uSpin);vec2 p=mat2(cs,-sn,sn,cs)*u;float tx1=texture2D(uTex,p*.5+.5).a;c*=1.-.62*tx1;
      float hub=smoothstep(.36,.35,r);c=mix(c,vec3(.10,.012,.01)+vec3(.8,.3,.25)*h*.6,hub);c+=vec3(1.,.5,.4)*smoothstep(.022,0.,abs(r-.355))*.5;
      c+=vec3(1.,.45,.35)*smoothstep(.03,0.,abs(r-.985))*.8+vec3(1.,.7,.6)*smoothstep(.02,0.,abs(r-.14))*.6;
      c*=.94+.06*sin(r*120.);gl_FragColor=vec4(c,a);
    }`});
  cdM.extensions = {}; const cd = new T.Group(), disc = new T.Mesh(new T.PlaneGeometry(2, 2), cdM); cd.add(disc);
  const cdR = .78, CD = opt.cd || [-.05, .04, .56, -.1, .1], GY = opt.gy ?? 0; cd.scale.setScalar(cdR); grip.add(cd);
  hand.position.set(0, -.62, 0); hand.rotation.set(.1, -.12, .05); cd.rotation.set(CD[3], CD[4], .16); // berechnet: Daumen vor dem Rand, Finger dahinter, kein Schnitt
  const cdPos = new V3(CD[0], CD[1], CD[2]), cdUp = new V3(-.199, .98, 0).applyEuler(cd.rotation), cdVor = new V3(0, 0, 1).applyEuler(cd.rotation);
  { // Daumen biegt sich um den CD-Rand: weicht in Hoehe der Scheibe nach aussen aus und greift vorne drueber
    const sm = (x, a, b) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
    hand.updateMatrix(); const toCd = new T.Matrix4().makeRotationFromEuler(cd.rotation).setPosition(cdPos).invert().multiply(hand.matrix), back = toCd.clone().invert(), a = handG.attributes.position, v = new V3();
    for (let i = 0; i < a.count; i++) {
      v.fromBufferAttribute(a, i).applyMatrix4(toCd); const w = sm(v.x * .8 - v.y * .6, .3, .55); if (!w) continue;
      const z = v.z, k = .15 * w * (z < .03 ? Math.exp(-(((z - .03) / .4) ** 2)) : 1 - sm(z, .03, .19));
      v.x += k * .8; v.y -= k * .6; v.z += .05 * w * sm(z, -.1, .2); v.applyMatrix4(back); a.setXYZ(i, v.x, v.y, v.z);
    }
    handG.computeVertexNormals();
  }
  const halo = new T.Group(); halo.position.set(0, .15, -1.1); stage.add(halo); // HUD-Ring wie auf dem Poster
  {
    const arc = (r, t, a, l, m) => { const o = new T.Mesh(new T.TorusGeometry(r, t, 6, 48, l), m); o.rotation.z = a; halo.add(o); return o; };
    for (const s of [0, Math.PI]) { arc(1.72, .055, s - .95, 1.9, dark); arc(1.6, .014, s - .8, .62, neon); arc(1.6, .014, s + .18, .62, neon); const b = new T.Mesh(new T.BoxGeometry(.2, .34, .12), dark); b.position.set(Math.cos(s) * 1.82, 0, 0); halo.add(b); }
  }
  const glow = new T.Sprite(new T.SpriteMaterial({ map: soft, color: 0x7a0a06, toneMapped: false, blending: T.AdditiveBlending, depthWrite: false, fog: false })); glow.scale.set(6.4, 6.4, 1); glow.position.set(0, .3, -1.8); stage.add(glow);
  const glow1 = glow.clone(); glow1.material = glow.material.clone(); glow1.material.color.set(0x4a0504); glow1.scale.set(5.5, 5.5, 1); glow1.position.set(0, -.3, -1.6); core.add(glow1);

  /* ---------- Rauch + Funken ---------- */
  const smoke = [];
  for (const [x, y, z, s, c, o] of [[-1.2, -2.3, .6, 3.2, 0x7a2019, .5], [1.3, -2.45, .3, 3.4, 0x661610, .5], [0, -2.9, .9, 3.6, 0x4b0f0a, .6], [-1.1, -1.7, HZ + .9, 3, 0x5c130c, .5], [1.2, -1.8, HZ + 1, 3, 0x4c0f0a, .5]]) {
    const m = new T.Sprite(new T.SpriteMaterial({ map: smokeTex, color: c, transparent: true, opacity: o, depthWrite: false, fog: false, rotation: rnd() * 6 })); m.position.set(x, y, z); m.scale.setScalar(s); m.userData = { x, y, k: rnd() * 6 }; scene.add(m); smoke.push(m);
  }
  const NP = 90, sp = new Float32Array(NP * 3); for (let i = 0; i < NP; i++) { sp[i * 3] = (rnd() - .5) * 4; sp[i * 3 + 1] = (rnd() - .5) * 6; sp[i * 3 + 2] = i < 40 ? rnd() * 5 - 2 : HZ + rnd() * 5 - 1; }
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(sp, 3));
  const sparks = new T.Points(pg, new T.PointsMaterial({ map: soft, color: 0xff5a3a, size: .06, transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false })); sparks.frustumCulled = false; scene.add(sparks);

  /* ---------- Ablauf ---------- */
  let W = 1, Hh = 1, d0 = 7, d1 = 5, lift = 0, dpr = Math.min(window.devicePixelRatio || 1, opt.dpr || 2), tx = 0, ty = 0, ux = 0, uy = 0, mx = 0, my = 0, spin = 0, lp = 0;
  let vis = 1;
  function resize(w, h) {
    W = w; Hh = h; R.setPixelRatio(dpr); R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); vis = 2 * Math.tan(cam.fov * Math.PI / 360);
    d0 = Math.max(3.3 / (vis * cam.aspect), 4.6 / vis); const kurz = cam.aspect < .8 ? Math.min(1.34, 1 + Math.max(0, cam.aspect - .49) * 3) : 1; // kurzer Bildschirm: Hand kleiner und hoeher, damit das Line-up frei steht
    d1 = Math.max(2.86 / (vis * cam.aspect), 4.6 / vis) * kurz; lift = (cam.aspect < .8 ? .215 + (kurz - 1) * .2 : .13) * d1 * vis;
  }
  function render(s, time, intro = 1, still) {
    const p = oldP(s), t = still ? 0 : time, dt = Math.min(.05, Math.max(0, t - lp)); lp = t;
    { const k = 1 - Math.exp(-dt * 3.2); ux += (tx - ux) * k; uy += (ty - uy) * k; mx += (ux - mx) * k; my += (uy - my) * k; }
    /* Kamera */
    const go = seg(s, .45, 2.45), fly = go < .5 ? 2 * go * go : 1 - 2 * (1 - go) ** 2, i0 = out(intro);
    cam.position.set(0, 0, mix(d0 - .55 * ease(seg(p, 0, 1)) + (1 - i0) * 1.6, HZ + d1, fly)); cam.rotation.set(0, 0, Math.sin(go * Math.PI) * .46);
    const cz = cam.position.z, rot = s * 1.5 + mx * .6 + Math.sin(t * .32) * .22 + (1 - i0) * 2.4, swp = ((t * .85) % 5.2) - 2.6;
    scene.environmentRotation.set(0, p * .9 + mx * .5 + Math.sin(t * .35) * .16 + (1 - i0) * 2.4, 0); scene.environmentIntensity = mix(.02, 1, ease(seg(intro, .1, .8)));
    logoM.uniforms.uRot.value = rot; logoM.uniforms.uSweep.value = swp;
    /* Einspieler: Wort 1 macht das Neon aus, Wort 2 schlaegt es wieder an und pumpt mit 150 BPM */
    const aus = seg(s, .88, 1.02), an = seg(s, 1.4, 1.5), beat = still ? 0 : (1 - (t * 2.5) % 1) ** 3 * seg(s, 1.46, 1.52) * (1 - seg(s, 1.74, 1.9)), strom = (an > 0 ? kf(an, [[0, .016], [.25, 1.5], [.5, .5], [.7, 1.35], [1, 1]]) : kf(aus, [[0, 1], [.3, .3], [.5, .85], [1, .016]])) * (1 + beat * .4);
    scene.environmentIntensity *= mix(.16, 1, Math.min(1, strom)); tunnel.scale.setScalar(1 + beat * .014);
    /* Logo */
    const fl = inn(seg(p, .06, .92)); logo.visible = cz > -1 && fl < 1; shadow.material.opacity = (1 - seg(p, .04, .3)) * seg(intro, .4, .75);
    glyphs.forEach((g, i) => {
      const d = i % 2 ? 1 : -1, a = out(seg(intro, i * .022, .3 + i * .022)), side = i - 3.5;
      g.position.set(g.userData.x * (1 + fl * 2.2) + (1 - a) * d * 2.6, fl * (d * 1.5) + (1 - a) * d * .3, fl * (d0 - .3) * (.8 + .06 * i) + (1 - a) * 1.5);
      g.rotation.set(fl * d * 1.1, (1 - a) * d * 2.2 + fl * side * .22, fl * side * .1);
    });
    logo.rotation.y = mx * .08 + Math.sin(t * .6) * .025; logo.rotation.x = -my * .06;
    /* Herz */
    core.visible = cz > -3; const nb = mix(.42, 1, ease(seg(p, .6, 1.6))) * ease(seg(intro, .2, .7)) * strom; neonT.color.setRGB(nb, .085 * nb, .045 * nb); glowM.color.setScalar(nb);
    if (core.visible) {
      const sp1 = ease(seg(p, .1, 1.25)), op = ease(seg(p, 1.12, 1.72));
      heart.rotation.y = sp1 * Math.PI * 2 + mx * .3 + Math.sin(t * .5) * .09; heart.rotation.x = -my * .18;
      halves[0].position.x = op * 2.1; halves[1].position.x = -op * 2.1; halves[0].rotation.y = op * 1.1; halves[1].rotation.y = -op * 1.1;
      const pulse = 1 + Math.max(0, Math.sin(t * 4.6)) ** 12 * .018; heart.scale.setScalar(pulse * mix(.7, 1, out(seg(intro, .25, .9))));
      chain.rotation.x = -my * .11; chain.rotation.y = mx * .18 + Math.sin(t * .5) * .05 - sp1 * .5 * (1 - op); chain.scale.setScalar(mix(1.9, 1, out(seg(intro, .35, 1))));
      layChain(t * .035 + p * .8, inn(seg(p, .75, 1.7)) * 1.6);
      drips.forEach(d => { d.visible = op < .02; d.scale.set(1, d.userData.l * (.8 + .2 * Math.sin(t * d.userData.f + d.userData.o)) * out(seg(intro, .6, 1)) * (1 - seg(p, .3, .8)) + .001, 1); });
      glow1.material.opacity = 1 - op;
    }
    /* Woerter: klein aus der Mitte, kurz stehen, dann nach aussen weg */
    words.forEach((w, i) => {
      const k = seg(s, ...WORD_T[i]); w.g.visible = k > 0 && k < .94; if (!w.g.visible) return;
      const RD = 6, e = inn(seg(k, .72, .94)), D = 1 / (k < .32 ? mix(.012, 1 / RD, ease(k / .32)) : mix(1 / RD, 1 / (RD * .93), seg(k, .32, .72))), sc = wordScale(w);
      w.g.scale.setScalar(sc * (1 + beat * .06)); w.g.position.set(0, .012 * vis * RD, -D); w.g.rotation.set(-my * .1, mx * .2 + Math.sin(t * .7 + i) * .07, 0);
      w.m.uniforms.uRot.value = rot; w.m.uniforms.uSweep.value = cam.position.x + swp; w.m.uniforms.uLit.value = seg(k, 0, .16);
      w.L.forEach((h, j) => { const u = h.userData, d = j % 2 ? 1 : -1; h.position.set(u.x * (1 + e * 1.8), u.y + e * d * 700, e * (D - .4) / sc * (.75 + .25 * Math.abs(u.x) / (w.w / 2))); h.rotation.set(e * d * .9, e * Math.sign(u.x) * .7, e * d * .2); });
    });
    /* Hand + CD */
    stage.visible = sparks.visible = true; stage.visible = p > 1.6;
    if (stage.visible) {
      const rise = out(seg(p, 2.55, 3.35)), drop = out(seg(p, 2.75, 3.6)); spin += dt * (.5 + 7 * Math.sin(seg(p, 2.8, 3.9) * Math.PI)); if (still) spin = .4;
      stage.position.y = lift - .05;
      grip.position.set(.05 * rise, mix(-3.58, 0, rise) - (1 - ease(seg(s, 1.6, 2))) * 3, 0); grip.rotation.set(-my * .1, mix(1.62, GY, rise) + mx * .17 + Math.sin(t * .55) * .06, Math.sin(t * .4) * .02);
      cd.visible = p > 2.75; { const a = (1 - drop) * 4.4; cd.position.copy(cdPos).addScaledVector(cdUp, a).addScaledVector(cdVor, Math.max(0, a - .45) * .7); } // kommt von vorne oben, das letzte Stueck gleitet sie flach unter den Daumen
      cdM.uniforms.uSpin.value = spin; cdM.uniforms.uSh.value = Math.sin(t * .5) * .7 + mx * 1.5 + p;
      halo.rotation.z = (1 - rise) * 1.6; halo.scale.setScalar(mix(.6, 1, rise));
    }
    smoke.forEach((s, i) => { s.position.x = s.userData.x + Math.sin(t * .14 + s.userData.k) * .35; s.material.rotation = s.userData.k + t * .03 * (i % 2 ? 1 : -1); s.visible = i < 3 ? cz > 2 : p > 2; });
    sparks.position.y = (t * .12) % 1.2;
    R.render(scene, cam);
  }
  return { resize, render, R, setWords, pendant() { layChain(0, 0); const g = new T.Group(); for (const h of halves) { const m = new T.Mesh(h.geometry, h.material); m.scale.x = h.scale.x; g.add(m); } for (const o of [links, spikes]) { const c = o.clone(); c.instanceMatrix.needsUpdate = true; g.add(c); } return g; }, parts: { words: () => words, scene, cam, logo, core, heart, chain, tunnel, stage, hand, cd, grip, halo, smoke, sparks, shadow, layChain, cdM }, look: (x, y) => { tx = x; ty = y; }, get dpr() { return dpr; }, setDpr(v) { dpr = v; resize(W, Hh); }, dispose: () => R.dispose() };
}
