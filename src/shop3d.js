/* Drehbare 3D-Artikel im Shop. EIN Renderer zeichnet alle sichtbaren Artikel nacheinander und kopiert sie in deren Canvas.
   Modelle: tee, hood, poster, sticker, stickerpack, heart. motif = eigenes Druckbild (sonst Herz, Logo usw.). */
function createShop3D({ logo, heartSrc, fromStage, calm }) {
  const V3 = T.Vector3, R = new T.WebGLRenderer({ antialias: true, alpha: true }), scene = new T.Scene(), cam = new T.PerspectiveCamera(26, .9, .1, 20);
  R.setPixelRatio(1); R.setClearColor(0, 0); R.toneMapping = T.NeutralToneMapping; cam.position.set(0, .1, 4.5); cam.lookAt(0, -.02, 0);
  const mix = (a, b, t) => a + (b - a) * t, clampS = (x, a, b) => Math.min(b, Math.max(a, x)), load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  { // Studio fuer die Spiegelungen + Licht: weiss von vorn, rot von hinten
    const e = new T.Scene(), p = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
    p(5, 3, -4, 4, 5, 0xffffff, 6); p(3, 5, 6, 2, 3, 0xffffff, 3.5); p(1, 9, -7, 0, 1, 0xffffff, 5); p(9, 2, 0, -6, 3, 0xff2010, 3); p(3, 7, 6, -1, -5, 0xff2010, 4); p(3, 7, -6, -1, -5, 0xff2010, 4);
    const g = new T.PMREMGenerator(R); scene.environment = g.fromScene(e, .02).texture; g.dispose(); scene.environmentIntensity = .8;
    const l = (c, k, x, y, z) => { const d = new T.DirectionalLight(c, k); d.position.set(x, y, z); scene.add(d); };
    l(0xffffff, 3.2, -2.5, 3, 4); l(0xdfe6ff, 1.2, 4, 1, 2.5); l(0xff2a18, 7, -3.5, .8, -3); l(0xff2a18, 7, 3.5, .8, -3);
  }
  const neon = new T.MeshBasicMaterial({ color: new T.Color(1, .1, .055), toneMapped: false }), floor = new T.Group();
  for (const [r, t] of [[.86, .008], [.98, .004]]) { const m = new T.Mesh(new T.TorusGeometry(r, t, 6, 90), neon); m.rotation.x = Math.PI / 2; floor.add(m); } floor.position.y = -.98; scene.add(floor);

  /* ---------- Stoff ---------- */
  const canvas = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const bump = (n, f, x, y) => { const t = new T.CanvasTexture(canvas(n, n, f)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(x, y); return t; };
  const weave = bump(64, (x, w) => { const d = x.createImageData(w, w); for (let i = 0; i < w * w; i++) { const a = i % w, b = i / w | 0, v = 128 + 50 * Math.sin(a * .785) * Math.cos(b * .785) + Math.random() * 60; d.data.set([v, v, v, 255], i * 4); } x.putImageData(d, 0, 0); }, 14, 10);
  const ribs = bump(32, (x, w) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#000'); g.addColorStop(.5, '#fff'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(0, 0, w, w); }, 60, 1);
  const cloth = new T.MeshStandardMaterial({ color: 0x1b1c21, roughness: .78, metalness: 0, bumpMap: weave, bumpScale: .7, side: T.DoubleSide, envMapIntensity: .55 });
  const rib = new T.MeshStandardMaterial({ color: 0x141519, roughness: .85, bumpMap: ribs, bumpScale: 3, side: T.DoubleSide, envMapIntensity: .5 });
  const steel = new T.MeshStandardMaterial({ color: 0xe8eaee, metalness: 1, roughness: .12 });
  // Haut ueber Ringe ziehen; at(u,v) liefert den Punkt
  function skin(at, nu, nv, mat, u0 = 0, u1 = 1) {
    const pos = [], uv = [], idx = [], round = u1 - u0 > .999;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = at(mix(u0, u1, i / nu), j / nv); pos.push(q.x, q.y, q.z); uv.push(i / nu, j / nv); if (i < nu && j < nv) { const a = j * (nu + 1) + i, b = a + nu + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (round) { const n = g.attributes.normal, v = new V3(); for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } }
    return new T.Mesh(g, mat);
  }
  const lane = keys => v => { // weiche Kurve durch Stuetzwerte [v, a, b, ...]
    let i = 0; while (i < keys.length - 2 && v > keys[i + 1][0]) i++; const p1 = keys[i], p2 = keys[i + 1], p0 = keys[i - 1] || p1, p3 = keys[i + 2] || p2, h = p2[0] - p1[0], t = clampS((v - p1[0]) / h, 0, 1), t2 = t * t, t3 = t2 * t;
    return p1.slice(1).map((a, k) => { const b = p2[k + 1], m1 = (b - p0[k + 1]) / (p2[0] - p0[0]) * h, m2 = (p3[k + 1] - a) / (p3[0] - p1[0]) * h; return (2 * t3 - 3 * t2 + 1) * a + (t3 - 2 * t2 + t) * m1 + (3 * t2 - 2 * t3) * b + (t3 - t2) * m2; });
  };
  const E = 2.5, pw = (x, e) => Math.sign(x) * Math.abs(x) ** e;
  function body(hood) {
    const L = lane(hood ? [[0, -.76, .47, .2], [.3, -.4, .52, .25], [.55, -.02, .52, .25], [.72, .27, .52, .24], [.84, .45, .48, .21], [.92, .56, .38, .175], [1, .64, .2, .14]]
      : [[0, -.8, .5, .19], [.3, -.42, .485, .205], [.55, -.02, .485, .215], [.72, .27, .505, .215], [.84, .45, .485, .185], [.92, .56, .39, .15], [1, .645, .19, .115]]);
    const at = (u, v) => {
      const [y, w, d] = L(v), a = u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), x = w * pw(c, 2 / E), z = d * pw(s, 2 / E), low = (1 - v) ** 1.5, side = Math.abs(x) / w;
      const f = (.022 * Math.sin(x * 17 + y * 3 + (z > 0 ? 0 : 2)) * low + .014 * Math.sin(y * 15 + Math.abs(x) * 13) * side * clampS(1.6 - v * 1.4, 0, 1) + .009 * Math.sin(x * 9 - y * 12)) * Math.min(1, (1 - v) * 5) * Math.abs(s) ** .5;
      return new V3(x, y - (s > 0 ? (hood ? .05 : .115) * s * clampS((v - .86) / .14, 0, 1) ** 1.6 : 0), z + Math.sign(s) * f);
    };
    // Punkt vorne (side 1) oder hinten (-1) an Stelle x,y: fuer Drucke und Taschen
    const on = (x, y, side) => { let a = 0, b = 1; for (let i = 0; i < 18; i++) { const m = (a + b) / 2; L(m)[0] < y ? a = m : b = m; } const w = L(a)[1], c = clampS(pw(x / w, E / 2), -1, 1), t = Math.acos(c) / (Math.PI * 2); return at(side > 0 ? t : 1 - t, a); };
    return { at, on };
  }
  const patch = (on, side, x0, y0, w, h, mat, off = .008, n = 26) => { const m = skin((u, v) => { const x = x0 + (u - .5) * w * side, q = on(x, y0 + (v - .5) * h, side); q.y = y0 + (v - .5) * h; q.z += side * off; return q; }, n, n, mat, 0, .9999); return m; };
  const arm = (pts, rad, mat, m) => { // Aermel als Schlauch entlang einer Kurve in der x/y-Ebene
    const c = new T.CatmullRomCurve3(pts.map(p => new V3(m * p[0], p[1], p[2] || 0))), r = lane(rad);
    return skin((u, v) => { const q = c.getPoint(v), t = c.getTangent(v), a = u * Math.PI * 2 * m, [w, d] = r(v), k = 1 + .045 * Math.sin(v * 30 + Math.cos(a) * 3) * Math.min(1, v * 3) * (1 - v * .5), nx = t.y * m, ny = -t.x * m; return new V3(q.x + nx * Math.cos(a) * w * k * -1, q.y + ny * Math.cos(a) * w * k * -1, q.z + Math.sin(a) * d * k); }, 40, 40, mat);
  };
  const print = c => { const t = tex(c); return new T.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .32, transparent: true, roughness: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); };

  /* ---------- Motive ---------- */
  const chrome = (x, y0, y1) => { const g = x.createLinearGradient(0, y0, 0, y1); [[0, '#fff'], [.42, '#c3c6cc'], [.52, '#4d5057'], [.6, '#a4a7ae'], [.82, '#fff'], [1, '#d8402f']].forEach(s => g.addColorStop(...s)); return g; };
  const drawLogo = (x, cx, cy, w, fill) => { const k = w / (logo.w + 640); x.save(); x.translate(cx - w / 2 + 540 * k, cy + 350 * k); x.scale(k, -k); x.fillStyle = fill || (() => { const g = x.createLinearGradient(0, 760, 0, -60); [[0, '#fff'], [.45, '#b9bcc2'], [.54, '#5b5e64'], [.75, '#f2f3f5'], [1, '#d8402f']].forEach(s => g.addColorStop(...s)); return g; })(); x.beginPath(); logo.g.forEach(g => g.c.forEach(c => { c.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] + g.x, p[1])); x.closePath(); })); x.fill('evenodd'); x.restore(); };
  const text = (x, s, cx, cy, w, fill, f = 'Sektor') => { s = s.toUpperCase(); x.font = '100px ' + f; const z = 100 * w / x.measureText(s).width; x.font = z + 'px ' + f; x.textAlign = 'center'; x.fillStyle = fill || chrome(x, cy - z * .7, cy); x.fillText(s, cx, cy); return z * .7; };
  const contain = (x, im, a, b, w, h) => { const k = Math.min(w / im.width, h / im.height); x.drawImage(im, a + (w - im.width * k) / 2, b + (h - im.height * k) / 2, im.width * k, im.height * k); };
  // Aufkleber: weisser Rand rund um die Form, Rueckseite aus Papier
  const holo = { value: 0 };
  function sticker(w, h, draw, shiny) {
    const N = 512, H = Math.round(N * h / w), art = canvas(N, H, draw), cut = (fill) => canvas(N, H, x => { for (let i = 0; i < 40; i++) x.drawImage(art, Math.cos(i * .157) * 15, Math.sin(i * .157) * 15); x.globalCompositeOperation = 'source-in'; x.fillStyle = fill; x.fillRect(0, 0, N, H); x.globalCompositeOperation = 'source-over'; });
    const front = cut('#f4f5f7'); front.getContext('2d').drawImage(art, 0, 0); const back = cut('#b9bcc2'), bx = back.getContext('2d'); bx.translate(N, 0); bx.scale(-1, 1); bx.globalCompositeOperation = 'source-atop'; for (let y = 30; y < H; y += 74) for (const q of [-.1, .5, 1.1]) drawLogo(bx, N * (q + (y / 74 % 2 | 0) * .3), y, 230, 'rgba(120,20,12,.35)');
    const mf = new T.MeshStandardMaterial({ map: tex(front), roughness: .16, metalness: shiny ? .5 : .05, alphaTest: .5, side: T.FrontSide }), mb = new T.MeshStandardMaterial({ map: tex(back), roughness: .8, alphaTest: .5, side: T.BackSide });
    if (shiny) mf.onBeforeCompile = s => { s.uniforms.uH = holo; s.fragmentShader = 'uniform float uH;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `float hh=vMapUv.x*1.6+vMapUv.y*1.1+uH+dot(normal,normalize(vViewPosition))*2.;vec3 rb=.5+.5*cos(6.2832*(hh+vec3(0.,.33,.67)));float br=smoothstep(.55,1.,sin(hh*9.)*.5+.5);outgoingLight+=rb*(.16+.42*br);\n#include <opaque_fragment>`); };
    const g = new T.PlaneGeometry(w, h, 20, 20), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / w, b = p.getY(i) / h, k = Math.max(0, a + b - .45); p.setZ(i, a * a * .1 + k * k * 1.1); } g.computeVertexNormals();
    const o = new T.Group(); o.add(new T.Mesh(g, mf), new T.Mesh(g, mb)); return o;
  }
  const disc = (x, N, fill) => { x.fillStyle = fill; x.beginPath(); x.arc(N / 2, N / 2, N * .45, 0, 7); x.fill(); };
  const plate = (x, a, b, w, h, c, fill) => { x.fillStyle = fill; x.beginPath(); [[a + c, b], [a + w, b], [a + w, b + h - c], [a + w - c, b + h], [a, b + h], [a, b + c]].forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.fill(); };

  /* ---------- Artikel ---------- */
  const build = {
    async tee(m) {
      const g = new T.Group(), b = body(false), im = await load(m || heartSrc); g.add(skin(b.at, 110, 80, cloth));
      for (const s of [1, -1]) { g.add(arm([[.3, .43], [.5, .27], [.68, .06], [.75, -.04]], [[0, .15, .15], [.4, .19, .165], [1, .175, .13]], cloth, s)); }
      g.add(skin((u, v) => { const q = b.at(u, .985), a = v * Math.PI * 2, s = 1 + .16 * Math.cos(a); return new V3(q.x * s, q.y + .012 + Math.sin(a) * .024, q.z * s); }, 90, 8, rib));
      g.add(patch(b.on, 1, 0, .04, .8, .8, print(canvas(768, 768, x => { contain(x, im, 40, 10, 688, 688); if (!m) drawLogo(x, 384, 372, 760); }))));
      g.add(patch(b.on, -1, 0, .12, .8, .606, print(canvas(1024, 776, x => { drawLogo(x, 512, 210, 960); text(x, 'No mercy', 512, 500, 760); text(x, 'Just techno', 512, 640, 620, '#e8321f'); })))); return g;
    },
    async hood(m) {
      const g = new T.Group(), b = body(true); g.add(skin(b.at, 110, 80, cloth));
      g.add(skin((u, v) => { const q = b.at(u, 0), k = 1 + .05 * Math.sin(v * Math.PI); return new V3(q.x * .97 * k, -.76 - v * .11, q.z * .97 * k); }, 110, 8, rib));
      for (const s of [1, -1]) {
        const p = [[.28, .42], [.52, .2], [.68, -.14, .03], [.7, -.52, .1]]; g.add(arm(p, [[0, .15, .17], [.35, .185, .175], [.7, .15, .145], [1, .115, .11]], cloth, s));
        g.add(arm([[.7, -.5, .095], [.7, -.56, .11], [.695, -.63, .125]], [[0, .1, .098], [.5, .088, .086], [1, .082, .08]], rib, s));
        const c = new T.CatmullRomCurve3([[.075, .53, .17], [.085, .44, .25], [.09, .3, .275], [.1 + s * .012, .14, .29]].map(q => new V3(q[0] * s, q[1], q[2]))); g.add(new T.Mesh(new T.TubeGeometry(c, 20, .0095, 7), new T.MeshStandardMaterial({ color: 0xdfe1e5, roughness: .7 })));
        const tip = new T.Mesh(new T.LatheGeometry([[0, -.05], [.012, -.045], [.016, .02], [.0, .03]].map(q => new T.Vector2(...q)), 12), steel); tip.position.set((.1 + s * .012) * s, .115, .292); g.add(tip);
      }
      // Kapuze: Kugelschale mit Gesichtsoeffnung, innen leer und dunkel
      const open = .98, shell = (r, mat) => skin((u, v) => { const a = u * Math.PI * 2, t = mix(open, Math.PI, v), s = Math.sin(t), y = Math.sin(a) * s, k = y > 0 ? 1 + .14 * y : 1 + .08 * -y; return new V3(Math.cos(a) * s * .275 * r * (y < 0 ? 1 - .16 * y * y : 1), .83 + y * .3 * r * k + .012 * Math.sin(a * 6 + v * 9) * s, Math.cos(t) * .3 * r - .03 + y * .03); }, 72, 40, mat);
      const dark = cloth.clone(); dark.color.set(0x050506); g.add(shell(1, cloth), shell(.94, dark));
      g.add(skin((u, v) => { const a = u * Math.PI * 2, t = open, s = Math.sin(t), y = Math.sin(a) * s, k = y > 0 ? 1 + .14 * y : 1 + .08 * -y, q = 1 + .06 * Math.cos(v * 6.2832), w = (y < 0 ? 1 - .16 * y * y : 1); return new V3(Math.cos(a) * s * .272 * q * w, .83 + y * .297 * k * q, Math.cos(t) * .3 - .03 + y * .03 + .02 * Math.sin(v * 6.2832)); }, 72, 8, cloth));
      // Kaengurutasche mit echter Kante
      const pk = (u, v) => { const y = mix(-.7, -.36, v), w = v < .3 ? .33 : mix(.33, .2, (v - .3) / .7), x = (.5 - u) * 2 * w * -1, q = b.on(x, y, 1); q.y = y; q.z += .012 + .02 * Math.sin(v * Math.PI) * Math.sin(u * Math.PI) ** .3; return q; }; g.add(skin(pk, 40, 26, cloth, 0, .9999));
      const seam = new T.MeshStandardMaterial({ color: 0x3a3c43, roughness: .8 }), edge = [...Array(9)].map((_, i) => [0, i / 8]).concat([...Array(8)].map((_, i) => [(i + 1) / 8.001, 1]), [...Array(8)].map((_, i) => [.9999, 1 - (i + 1) / 8])).map(([u, v]) => { const q = pk(u, v); q.z += .004; return q; }); g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(edge, false, 'catmullrom', .1), 90, .004, 5), seam));
      const im = await load(m || heartSrc);
      g.add(patch(b.on, 1, 0, -.09, m ? .5 : .72, m ? .5 : .3, print(m ? canvas(640, 640, x => contain(x, im, 0, 0, 640, 640)) : canvas(1024, 426, x => drawLogo(x, 512, 215, 1000)))));
      g.add(patch(b.on, -1, 0, -.06, .76, .82, print(canvas(900, 970, x => { contain(x, im, 110, 0, 680, 680); text(x, 'Our taste', 450, 790, 720); text(x, 'Your pleasure', 450, 910, 820, '#e8321f'); })))); g.position.y = -.12; g.scale.setScalar(.9); const o = new T.Group(); o.add(g); return o;
    },
    async poster(m) {
      const im = await load(m || heartSrc), front = canvas(800, 1120, (x, w, h) => {
        if (m) { const k = Math.max(w / im.width, h / im.height); return x.drawImage(im, (w - im.width * k) / 2, (h - im.height * k) / 2, im.width * k, im.height * k); }
        const g = x.createRadialGradient(400, 520, 40, 400, 520, 700); g.addColorStop(0, '#b3150a'); g.addColorStop(.45, '#3a0503'); g.addColorStop(1, '#050101'); x.fillStyle = g; x.fillRect(0, 0, w, h);
        x.strokeStyle = 'rgba(255,58,38,.55)'; for (let i = 1; i < 7; i++) { const a = i * 74, b = i * 104, c = i * 30; x.lineWidth = 1 + i * .8; x.beginPath(); [[-a + c, -b], [a - c, -b], [a, -b + c], [a, b - c], [a - c, b], [-a + c, b], [-a, b - c], [-a, -b + c]].forEach((p, k) => x[k ? 'lineTo' : 'moveTo'](400 + p[0], 520 + p[1])); x.closePath(); x.stroke(); }
        contain(x, im, 90, 190, 620, 660); drawLogo(x, 400, 110, 640); text(x, 'No mercy', 400, 980, 680); text(x, 'Just techno', 400, 1062, 460, '#ff4a36');
      });
      const back = canvas(400, 560, (x, w, h) => { x.fillStyle = '#d9dbdf'; x.fillRect(0, 0, w, h); x.translate(w, 0); x.scale(-1, 1); drawLogo(x, 200, 270, 260, '#a3130b'); }), g = new T.PlaneGeometry(1.24, 1.736, 40, 40), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, x * x * .16 + .02 * Math.sin(y * 4) + Math.max(0, x + y - 1.05) ** 2 * 1.3); } g.computeVertexNormals();
      const o = new T.Group(); o.add(new T.Mesh(g, new T.MeshStandardMaterial({ map: tex(front), roughness: .32, envMapIntensity: .8 })), new T.Mesh(g, new T.MeshStandardMaterial({ map: tex(back), roughness: .7, side: T.BackSide }))); return o;
    },
    async sticker(m) { const im = await load(m || heartSrc), o = new T.Group(); o.add(sticker(1.55, 1.55, (x, w, h) => contain(x, im, 34, 34, w - 68, h - 68), true)); return o; },
    async stickerpack(m) {
      const im = await load(m || heartSrc), o = new T.Group(), put = (s, x, y, z, r) => { s.position.set(x, y, z); s.rotation.z = r; s.userData.r = r; o.add(s); };
      put(sticker(.92, .92, (x, w, h) => contain(x, im, 34, 34, w - 68, h - 68), true), -.3, .4, .12, .16);
      put(sticker(.8, .8, (x, w) => { disc(x, w, '#d42412'); x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.arc(w / 2, w / 2, w * .4, 0, 7); x.stroke(); text(x, 'No', w / 2, 175, 130, '#fff'); text(x, 'Mercy', w / 2, 285, 350, '#fff'); text(x, 'Just techno', w / 2, 345, 300, '#140202'); }), .42, .16, -.04, -.2);
      put(sticker(1.35, .5, (x, w, h) => { plate(x, 24, 24, w - 48, h - 48, 30, '#0a0a0c'); drawLogo(x, w / 2, h / 2 - 4, 420); }), -.08, -.3, .2, .07);
      put(sticker(1.05, .5, (x, w, h) => { plate(x, 24, 24, w - 48, h - 48, 34, '#f0f1f3'); text(x, 'Our taste', w / 2, h / 2 - 10, 380, '#0a0a0c'); text(x, 'Your pleasure', w / 2, h / 2 + 58, 410, '#d42412'); }), .16, -.68, .02, -.1); return o;
    },
    async heart() { const h = fromStage(); if (!h) throw 0; const o = new T.Group(); h.scale.setScalar(.58); o.add(h); return o; }
  };
  const cache = new Map(), get = p => { const k = p.model + '|' + (p.motif || ''); let c = cache.get(k); if (!c) { c = { o: null }; cache.set(k, c); build[p.model](p.motif).then(o => { o.visible = false; scene.add(o); c.o = o; }, () => { c.fail = Date.now(); setTimeout(() => cache.get(k) === c && cache.delete(k), 1500); }); } return c.o; };

  /* ---------- Anzeige ---------- */
  const views = new Set(); let on = false, last = 0, tick = 0, slow = 0, n = 0, q = 2;
  const io = new IntersectionObserver(es => { es.forEach(e => { const v = [...views].find(v => v.el === e.target); if (v) v.seen = e.isIntersecting; }); wake(); }, { rootMargin: '60px 0px' });
  function add(el, p, big) { const v = { el, p, big, c: el.querySelector('canvas'), a: -.32, turn: !big && !!el.closest('#p-shop'), s: 0, y: 0, seen: false, i: views.size }; views.add(v); io.observe(el); if (el.hasAttribute('data-dreh')) grab(v); }
  function grab(v) {
    let id = null, x = 0, y = 0, x0 = 0; const el = v.el;
    el.addEventListener('pointerdown', e => { if (e.button) return; id = e.pointerId; x = x0 = e.clientX; y = e.clientY; v.hold = true; });
    el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const d = e.clientX - x; if (Math.abs(e.clientX - x0) > 6 && !v.drag) { v.drag = true; try { el.setPointerCapture(id); } catch { } } x = e.clientX; v.a += d * .012; v.s = d * .6; v.y = clampS(v.y + (e.clientY - y) * .004, -.3, .35); y = e.clientY; v.dirty = true; wake(); });
    const end = e => { if (e.pointerId !== id) return; id = null; v.hold = false; setTimeout(() => v.drag = false, 60); }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
    el.addEventListener('click', e => { if (v.drag) { e.preventDefault(); e.stopPropagation(); } });
  }
  const live = () => { for (const v of views) if (!v.el.isConnected) { io.unobserve(v.el); views.delete(v); } const a = [...views].filter(v => v.seen), b = a.filter(v => v.big); return b.length ? b : a; };
  function wake() { if (!on && !document.hidden && live().length) { on = true; last = 0; requestAnimationFrame(frame); } }
  let bw = 0, bh = 0; const still = v => calm || !(v.big || v.turn); // Shop-Uebersicht dreht ganz langsam, Startseite steht
  addEventListener('resize', () => { views.forEach(v => v.dirty = true); wake(); });
  function frame(now) {
    const L = document.hidden ? [] : live(); if (!L.length || L.every(v => still(v) && v.drawn && !v.dirty)) { on = false; return; } requestAnimationFrame(frame);
    const big = L[0].big; if (!big && (tick++ & 1)) return; const dt = last ? Math.min(.06, (now - last) / 1000) : .016; if (last && now - last < 250) { slow += now - last; if (++n === 30) { if (slow / n > (big ? 24 : 45) && q > 1) q = Math.max(big ? 1 : 1.35, q - .35); slow = n = 0; } } last = now;
    const t = now / 1000; holo.value = t * .12;
    const sz = L.map(v => [Math.round(v.el.clientWidth * Math.min(q, devicePixelRatio || 1)), Math.round(v.el.clientHeight * Math.min(q, devicePixelRatio || 1))]), W = Math.max(...sz.map(s => s[0])), H = Math.max(...sz.map(s => s[1])); if (W > bw || H > bh) { bw = Math.max(bw, W); bh = Math.max(bh, H); R.setSize(bw, bh, false); }
    L.forEach((v, i) => {
      const o = get(v.p), [w, h] = sz[i]; if (!o || !w) return; const fix = still(v); if (fix && v.drawn && !v.dirty) return;
      if (v.turn) { if (!fix) v.a = /sticker|poster/.test(v.p.model) ? Math.sin((v.w = (v.w || -.6) + dt * .28)) * .55 : v.a + dt * .15; }
      else if (!v.hold && !fix) { v.s *= Math.exp(-dt * 2.2); v.a += dt * ((Math.cos(v.a) > .35 ? .5 : /sticker|poster/.test(v.p.model) ? 3.2 : 1) + v.s); v.y *= Math.exp(-dt * 1.5); }
      const flat = /sticker|poster/.test(v.p.model), b = v.t0 ||= t, e = !v.big ? 1 : 1 - (1 - Math.min(1, (t - b) / .9)) ** 3; // faehrt drehend rein
      o.visible = true; o.rotation.set(v.y + (flat ? 0 : .06), v.a - (1 - e) * 1.4, 0); const y0 = o.position.y; o.position.y = y0 + (!v.big ? 0 : Math.sin(t * 1.3 + v.i) * .025); o.scale.setScalar(.6 + .4 * e);
      if (v.p.model === 'stickerpack') o.children.forEach((s, k) => { s.rotation.y = !v.big ? 0 : Math.sin(t * .9 + k * 1.7) * .3; s.rotation.z = s.userData.r + (!v.big ? 0 : Math.sin(t * .7 + k) * .04); });
      floor.scale.setScalar(.9 + .1 * e); cam.aspect = w / h; cam.position.z = 4.5 * Math.max(1, .86 / cam.aspect); cam.updateProjectionMatrix();
      R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.render(scene, cam); o.visible = false; o.position.y = y0;
      if (v.c.width !== w || v.c.height !== h) { v.c.width = w; v.c.height = h; } const x = v.c.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(R.domElement, 0, bh - h, w, h, 0, 0, w, h); v.dirty = false; if (!v.drawn) { v.drawn = true; v.el.classList.add('da'); }
    });
  }
  document.addEventListener('visibilitychange', wake);
  return { add, wake, ready: () => [...views].filter(v => v.seen).every(v => v.drawn), get, info: R.info, el: R.domElement };
}
