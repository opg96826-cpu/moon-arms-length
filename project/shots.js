/* 3D Kaz: "What if the Moon was at arm's length?" — 12 shots, 56.4 s, 9:16.
   Voiceover: voice.wav (user recording). Cut points from tools/timing.py. */
const K = KAZ, T = K.THREE, PI = Math.PI;
K.config({ leftLabel: 'DISTANCE', rightLabel: 'STATUS', prefix: '', capIn: .08, capOut: .18 });

const B = [0.0, 5.87, 10.38, 14.95, 19.29, 25.44, 30.85, 36.67, 40.99, 45.25, 49.41, 53.85, 56.41];
let n = 0;
const S = o => { const i = n++; K.shot(Object.assign({ dur: (Math.round(B[i + 1] * 30) - Math.round(B[i] * 30)) / 30 }, o)); };
const CORAL = '#ff7a66', GOLD = '#e8c56a';

// ---------- helpers ----------
function starfield(scene, seed = 42, N = 1400) {
  const r = K.rng(seed), sp = [];
  for (let i = 0; i < N; i++) {
    const v = new T.Vector3(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(80 + r() * 30);
    sp.push(v.x, v.y, v.z);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
  scene.add(new T.Points(g, new T.PointsMaterial({ color: 0xdfe6ff, size: .32, sizeAttenuation: true, transparent: true, opacity: .9 })));
}
function glowTex(col) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, col); gr.addColorStop(.25, col.replace('1)', '.35)')); gr.addColorStop(1, col.replace('1)', '0)'));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
const glowSprite = (col, s = 4) => { const sp = new T.Sprite(new T.SpriteMaterial({ map: glowTex(col), transparent: true, blending: T.AdditiveBlending, depthWrite: false })); sp.scale.set(s, s, 1); return sp; };

function moonBody(radius = 3, seed = 7) {
  const g = K.planet({ radius, seed, land: [0x9a9a94, 0x8a8a84, 0xa8a8a0], sea: [0x8f8f89, 0x7f7f79], ice: false, cracks: 0, atmosphere: null });
  const r = K.rng(seed + 3);
  for (let i = 0; i < 16; i++) {
    const v = new T.Vector3(r() - .5, r() - .5, r() - .5).normalize();
    const c = K.mesh(new T.CircleGeometry(.04 * radius + r() * .07 * radius, 10), K.mat(0x6f6f68, { side: T.DoubleSide }), v.x * radius * 1.02, v.y * radius * 1.02, v.z * radius * 1.02);
    c.lookAt(v.x * radius * 2, v.y * radius * 2, v.z * radius * 2); c.castShadow = false; c.receiveShadow = false; g.add(c);
  }
  return g;
}
function earthBody(radius = 3, y = 0, x = 0) {
  const e = K.planet({ radius, seed: 21, cracks: 0, atmosphere: 0x6fb0ff });
  e.position.set(x, y, 0); return e;
}
function skyMoon(r = 8, x = 0, y = 30, z = -150) {
  const g = new T.Group();
  const b = K.ball(r, 0xe8e4d8, 0, 0, 0, 2, { emissive: 0xdfe6ff, emissiveIntensity: .5 }); b.material.fog = false; g.add(b);
  const gl = glowSprite('rgba(220,230,255,1)', r * 4); gl.material.fog = false; g.add(gl);
  g.position.set(x, y, z); return g;
}
function issBody() {
  const g = new T.Group();
  const white = 0xe8ecef, panel = 0x2f5fa8, gold = 0xd9b45a;
  g.add(K.box(10, .22, .22, white, 0, 0, 0));
  const mod = K.cyl(.5, .5, 3.2, white, 0, 0, 0, 10); mod.rotation.x = PI / 2; g.add(mod);
  [-4.2, -2.8, 2.8, 4.2].forEach(x => [-1, 1].forEach(s => { const p = K.box(2.2, 1.4, .06, panel, x, 0, s * 1.1); p.rotation.x = s * .15; g.add(p); }));
  const m2 = K.cyl(.35, .35, 1.6, gold, 0, 0, 1.9, 8); m2.rotation.x = PI / 2; g.add(m2);
  const m3 = K.cyl(.35, .35, 1.6, gold, 0, 0, -1.9, 8); m3.rotation.x = PI / 2; g.add(m3);
  return g;
}
function nightLand() {
  const sc = K.outdoor({ mood: 'night', grass: 0x2c5238, fogNear: 30, fogFar: 150, sunPos: [-15, 30, -40], range: 30 });
  sc.background = K.skyGradient('#03061a', '#2a3a6e'); sc.fog.color.set(0x1a2448);
  sc.add(new T.AmbientLight(0x8fa0d0, 1.1));
  starfield(sc, 7, 1300);
  const walls = [0xc9c2b4, 0xb9ad98, 0xcfd6d2], roofs = [0x4a5a7a, 0x8a4b3c, 0x4f5d53];
  for (let i = 0; i < 6; i++) sc.add(K.house((i % 2 ? -1 : 1) * (9 + (i % 2) * 2), -6 - i * 9, { wall: walls[i % 3], roof: roofs[i % 3], rot: i % 2 ? PI / 2 : -PI / 2 }));
  for (let i = 0; i < 8; i++) sc.add(K.tree((i % 2 ? -1 : 1) * (6 + (i % 3)), -2 - i * 7, 1.1 + (i % 3) * .1, 20 + i));
  sc.add(K.box(6, .2, 4, 0x8a8478, 0, .1, 6));
  return sc;
}
function beachScene() {
  const sc = K.outdoor({ skyTop: '#2b3a67', skyBottom: '#f2a65a', fog: 0xd99a6c, fogNear: 40, fogFar: 170, sunPos: [12, 16, 10], range: 30 });
  const gnd = sc.children.find(o => o.isMesh && o.geometry.type === 'PlaneGeometry'); if (gnd) sc.remove(gnd);
  const sand = K.box(260, .6, 90, 0xead7a2, 0, -.3, 12); sd(sc, sand, .08);
  const land = K.box(260, 4, 80, 0x4f7a3a, 0, -.8, -45); sd(sc, land, 0);
  const water = K.box(500, 6, 320, 0x2f86c4, 0, -3, 154, { roughness: .25, flatShading: false, transparent: true, opacity: .93 }); water.castShadow = false; sc.add(water);
  const foam = K.box(500, .09, 1.0, 0xf4fbff, 0, 0, 0); foam.castShadow = false; sc.add(foam);
  for (let i = 0; i < 5; i++) { const h = K.house(-22 + i * 11, -13 - (i % 2) * 3, { wall: [0xf0e2c4, 0xe6cfa8, 0xd9e2e0][i % 3], roof: [0x3f6f8f, 0xb5503c, 0x4f5d53][i % 3] }); h.position.y = 1.2; h.scale.setScalar(.85); sc.add(h); }
  for (let i = 0; i < 7; i++) { const t2 = K.tree(-30 + i * 9, -7 - (i % 3), 1.2, 40 + i); t2.position.y = 1.2; sc.add(t2); }
  const boat = new T.Group(); boat.add(K.box(1.2, .5, 3, 0xf2efe6, 0, .25, 0), K.box(.08, 2.6, .08, 0x5f381c, 0, 1.5, 0)); sc.add(boat);
  const level = y => { water.position.y = y - 3; const z = 12 - y / .08; foam.position.set(0, y + .02, z); boat.position.set(-7, y, z + 10); boat.rotation.z = .08 * Math.sin(y * 4); };
  level(-.5);
  return { sc, level };
}
function sd(sc, mesh, rot) { if (rot) mesh.rotation.x = rot; sc.add(mesh); }

// ================= SHOTS =================

// 1. normal Moon tonight
S({
  value: '384,400 km', status: 'NORMAL ORBIT', sub: 'TONIGHT',
  caption: 'Socho... aaj raat Moon door nahi,<br>bilkul tumhare haath ki doori par aa jaye.',
  setup() {
    const sc = nightLand(), cam = K.camera(42);
    sc.add(skyMoon(9, -3, 30, -150));
    const hero = K.person(); hero.position.set(0, 0, 3); hero.rotation.y = PI; sc.add(hero);
    const pl = new T.PointLight(0x9fb4ff, 6, 14); pl.position.set(1.5, 3, 4); sc.add(pl);
    return {
      scene: sc, camera: cam, update(t, k) {
        K.idle(hero, t); hero.parts.head.rotation.x = -.5 * K.ramp(t, .3, 1.0);
        K.dolly(cam, k, [1.8, 1.4, 7.5], [1.1, 1.6, 6.4], [0, 8, -60]);
      }
    };
  }
});

// 2. halfway: 192,200 km
S({
  value: '192,200 km', status: 'HALFWAY', sub: 'AVG DISTANCE 384,400 km',
  caption: 'Shuru karte hain aadhi doori se —<br>lagbhag do lakh kilometer.',
  setup() {
    const sc = K.space({ stars: 1500, seed: 3 }), cam = K.camera(40);
    const e = earthBody(2.2, -3.0, 0); sc.add(e);
    const m = moonBody(1.0, 11); m.position.set(0, 2.8, 0); sc.add(m);
    const L = K.label('384,400 km', 1.0, '#8fb4ff'); L.position.set(0, -4.9, 0); sc.add(L);
    const mid = new T.Mesh(new T.TorusGeometry(.3, .035, 8, 24), new T.MeshBasicMaterial({ color: 0xe8c56a, transparent: true, opacity: .8 })); mid.position.set(0, 0, 0); sc.add(mid);
    return {
      scene: sc, camera: cam, update(t, k) {
        e.rotation.y = t * .2; m.rotation.y = t * .3;
        const a = K.ramp(t, .3, 2.4);
        m.position.y = K.lerp(7.4, 2.8, a); m.scale.setScalar(K.lerp(.5, 1, a));
        mid.rotation.z = t; mid.scale.setScalar(1 + .15 * Math.sin(t * 4));
        L.pop(K.pop(t, .2));
        K.dolly(cam, k, [0, .5, 16], [0, .5, 14.5], [0, 0, 0]);
      }
    };
  }
});

// 3. tides 8x
S({
  value: '192,200 km', status: '8× TIDAL FORCE', statusColor: GOLD, sub: 'HALF DISTANCE',
  caption: 'Itne mein hi samundar ki tides<br>aath guna taqatwar ho jayengi.',
  setup() {
    const Bc = beachScene(), cam = K.camera(44);
    return {
      scene: Bc.sc, camera: cam, update(t, k) {
        const rise = K.smooth(t / 4.3);
        Bc.level(K.lerp(-.5, 2.6, rise) + .05 * Math.sin(t * 3));
        K.dolly(cam, k, [-13, 5, 26], [-11, 4.6, 24], [4, .2, 10]);
      }
    };
  }
});

// 4. 20,000 km: Moon fills the sky
S({
  value: '20,000 km', status: 'FILLING THE SKY', sub: 'FROM EARTH',
  caption: 'Bees hazaar kilometer par Moon<br>aasman ka bada hissa bhar dega.',
  setup() {
    const sc = nightLand(), cam = K.camera(50);
    const big = skyMoon(26, 0, 26, -70); sc.add(big);
    const hero = K.person(); hero.position.set(0, 0, 6); hero.rotation.y = PI; sc.add(hero);
    const pl = new T.PointLight(0xbfd0ff, 8, 20); pl.position.set(0, 6, 8); sc.add(pl);
    return {
      scene: sc, camera: cam, update(t, k) {
        K.idle(hero, t); hero.parts.head.rotation.x = -.4;
        const a = K.ramp(t, .3, 2.2);
        big.scale.setScalar(K.lerp(.5, 1, a));
        K.dolly(cam, k, [0, 1.6, 12], [0, 2.6, 10.5], [0, 12, -40]);
      }
    };
  }
});

// 5. Roche limit: the Moon cracks
S({
  value: '18,400 km', status: 'ROCHE LIMIT', statusColor: CORAL, sub: 'BREAKING POINT',
  caption: 'Atharah hazaar kilometer par aati hai Roche limit —<br>Earth ki gravity Moon ko todne lagti hai.',
  setup() {
    const sc = K.space({ stars: 1400, seed: 5 }), cam = K.camera(40);
    const e = earthBody(1.4, -6, 0); sc.add(e);
    const m = moonBody(1.9, 11); m.position.set(0, 2.2, -1); sc.add(m);
    const line = K.box(30, .05, .05, 0xff9a6a, 0, -3.4, 0, { emissive: 0xff5a2a, emissiveIntensity: 2.4, transparent: true, opacity: .9 }); line.castShadow = false; sc.add(line);
    const ll = K.label('ROCHE LIMIT', 1.1, '#ffb090'); ll.position.set(0, -4.4, 0); sc.add(ll);
    const ch = []; for (let i = 0; i < 10; i++) { const s = K.ball(.1 + (i % 3) * .05, 0x8a8a84, 0, 0, 0, 0); s.castShadow = false; sc.add(s); ch.push(s); }
    return {
      scene: sc, camera: cam, update(t, k) {
        e.rotation.y = t * .15; m.rotation.y = t * .25;
        const d = K.ramp(t, .3, 2.6), heat = K.ramp(t, 2.4, 2.6);
        m.position.y = K.lerp(5.0, 1.8, d);
        m.setCracks(heat, t);
        ll.pop(K.pop(t, .8)); line.material.opacity = .5 + .4 * Math.abs(Math.sin(t * 5));
        ch.forEach((s, i) => { const a = i * 1.3 + t * .6; s.position.set(Math.cos(a) * (2.2 + i * .12), m.position.y + Math.sin(a) * .4 + (i % 3) * .3, Math.sin(a) * (2.2 + i * .12)); s.visible = heat > .1; });
        K.dolly(cam, k, [0, 1, 12], [0, 1.6, 10], [0, 0, 0]);
      }
    };
  }
});

// 6. Earth gets a ring (like Saturn)
S({
  value: '18,400 km', status: 'RING SYSTEM', statusColor: GOLD, sub: 'MOON DESTROYED',
  caption: 'Moon toot ke Earth ke chaaron taraf ek ring bana lega —<br>bilkul Saturn jaisa.',
  setup() {
    const sc = K.space({ stars: 1500, seed: 6 }), cam = K.camera(42);
    const e = earthBody(3, 0); sc.add(e);
    const rocks = [];
    for (let i = 0; i < 90; i++) {
      const a = i / 90 * PI * 2, rr = 5.2 + (i % 5) * .45, sc2 = .10 + (i % 4) * .06;
      const r = K.ball(sc2, [0x9a9a94, 0x8a8a84, 0xb0a89a][i % 3], Math.cos(a) * rr, (i % 7 - 3) * .12, Math.sin(a) * rr, 0);
      r.castShadow = false; sc.add(r); rocks.push({ r, a, rr });
    }
    const lb = K.label('A NEW RING', 1.3, GOLD); lb.position.set(0, 4.6, 0); sc.add(lb);
    return {
      scene: sc, camera: cam, update(t, k) {
        e.rotation.y = t * .2;
        rocks.forEach(o => { const a = o.a + t * .35; o.r.position.set(Math.cos(a) * o.rr, o.r.position.y, Math.sin(a) * o.rr); o.r.rotation.y = a * 2; });
        lb.pop(K.pop(t, .6));
        K.dolly(cam, k, [0, 8, 9], [0, 6.5, 8], [0, 0, 0]);
      }
    };
  }
});

// 7. 400 km: the ISS in front of a giant Moon
S({
  value: '400 km', status: 'ISS ALTITUDE', sub: 'ABOVE GROUND',
  caption: "Par maan lo Moon nahi toota, aur chaar sau<br>kilometer upar aa gaya — ISS jitna paas.",
  setup() {
    const sc = K.space({ stars: 1400, seed: 7 }), cam = K.camera(40);
    const e = earthBody(9, -12); sc.add(e);
    const m = moonBody(4, 11); m.position.set(0, 5.5, -14); sc.add(m);
    const st = issBody(); st.scale.setScalar(.5); st.position.set(1.6, 1.6, -2); st.rotation.set(.2, .4, .1); sc.add(st);
    return {
      scene: sc, camera: cam, update(t, k) {
        e.rotation.y = t * .1; m.rotation.y = t * .2; st.rotation.y = .4 + t * .2;
        st.position.x = 1.6 + Math.sin(t * .5) * .2;
        K.dolly(cam, k, [0, 2.2, 12], [0, 2.6, 10.5], [0, 1.6, -6]);
      }
    };
  }
});

// 8. total eclipse: day turns dark
S({
  value: '400 km', status: 'TOTAL ECLIPSE', sub: 'SUN BLOCKED',
  caption: 'Ab woh poora aasman bhar dega.<br>Din mein bhi andhera.',
  setup() {
    const sc = K.outdoor({ skyTop: '#5a90c8', skyBottom: '#e8dcc0', fog: 0xd8ccb0, fogNear: 25, fogFar: 110, sunPos: [8, 14, 6], range: 30 });
    const R = 16;
    const moon = K.ball(R, 0x14161c, 0, 20, -66, 2); moon.material.fog = false; sc.add(moon);
    const corona = new T.Mesh(new T.RingGeometry(R, R + 1.1, 96), new T.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: .85, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending }));
    corona.position.set(0, 20, -65.8); sc.add(corona);
    const gl = glowSprite('rgba(255,220,150,1)', R * 3.2); gl.material.fog = false; gl.position.set(0, 20, -65.8); sc.add(gl);
    for (let i = 0; i < 7; i++) sc.add(K.house((i % 2 ? -1 : 1) * (9 + (i % 3) * 3), -4 - i * 7, { rot: i % 2 ? PI / 2 : -PI / 2 }));
    const hero = K.person(); hero.position.set(0, 0, 5); hero.rotation.y = PI; sc.add(hero);
    const hemi = sc.children.find(o => o.isLight && o.type === 'HemisphereLight');
    const dir = sc.children.find(o => o.isLight && o.type === 'DirectionalLight');
    const bg0 = new T.Color(0x5a90c8), bg1 = new T.Color(0x0a0e1a);
    const cam = K.camera(46);
    return {
      scene: sc, camera: cam, update(t, k) {
        const dark = K.ramp(t, .4, 2.6);
        sc.background = bg0.clone().lerp(bg1, dark);
        sc.fog.color.copy(bg0).lerp(bg1, dark);
        if (hemi) hemi.intensity = 1.1 * (1 - .85 * dark);
        if (dir) dir.intensity = 2.6 * (1 - .9 * dark);
        corona.material.opacity = .2 + .6 * dark; gl.material.opacity = .15 + .5 * dark;
        K.idle(hero, t); hero.parts.head.rotation.x = -.5 * dark;
        K.dolly(cam, k, [0, 2.5, 11], [0, 3.2, 9.8], [0, 15, -46]);
      }
    };
  }
});

// 9. one metre: a wall of Moon above you
S({
  value: '1 m', status: "ARM'S LENGTH", statusColor: CORAL, sub: 'SURFACE TO SURFACE',
  caption: 'Aur ab aakhri step... ek meter.<br>Bilkul haath ki doori par.',
  setup() {
    const sc = nightLand(), cam = K.camera(50);
    const wall = K.box(40, 30, 6, 0x8f8f89, 0, 18, -3); sc.add(wall);
    const r2 = K.rng(9);
    for (let i = 0; i < 26; i++) { const c = K.ball(.4 + r2() * .9, 0x7a7a74, (r2() - .5) * 22, (r2() - .5) * 10 + 14, -2.7, 1); sc.add(c); }
    const hero = K.person(); hero.position.set(0, 0, 1.2); hero.rotation.y = PI; sc.add(hero);
    const pl = new T.PointLight(0xbfd0ff, 7, 16); pl.position.set(0, 4, 3); sc.add(pl);
    return {
      scene: sc, camera: cam, update(t, k) {
        K.idle(hero, t);
        const reach = K.ramp(t, .3, 1.6);
        hero.parts.armR.rotation.x = -2.2 * reach; hero.parts.armR.rotation.z = .2;
        hero.parts.head.rotation.x = -.7 * reach;
        K.dolly(cam, k, [1.6, 2.2, 6.5], [1.0, 2.6, 5.6], [0, 3.5, -3]);
      }
    };
  }
});

// 10. wider than India
S({
  value: '1 m', status: '3,474 KM WIDE', sub: 'WIDER THAN INDIA',
  caption: 'Bas ek problem hai. Moon poore<br>India se bhi zyada chauda hai.',
  card: '<h4>Moon diameter vs India</h4><b>3,474 km</b><div>India north–south ≈ 3,214 km</div>',
  setup() {
    const sc = new T.Scene(); sc.background = new T.Color(0x05060d);
    sc.add(new T.AmbientLight(0x4a5878, .6));
    const L = new T.DirectionalLight(0xfff2e0, 3); L.position.set(-6, 4, 6); sc.add(L);
    starfield(sc, 10, 800);
    const barA = K.box(.5, 2.4, .5, 0x9a9a94, -1.0, 0, 0); sc.add(barA);
    const barB = K.box(.5, 2.2, .5, 0xe8c56a, 1.0, 0, 0, { emissive: 0x8a6a20, emissiveIntensity: 1.2 }); sc.add(barB);
    const la = K.label('MOON', .9, '#dfe6ff'); la.position.set(-1.0, 1.6, 0); sc.add(la);
    const lb = K.label('INDIA', .9, GOLD); lb.position.set(1.0, 1.5, 0); sc.add(lb);
    const cam = K.camera(42);
    return {
      scene: sc, camera: cam, update(t, k) {
        la.pop(K.pop(t, .3)); lb.pop(K.pop(t, .8));
        barA.scale.y = Math.max(.01, K.ramp(t, .3, 1.2)); barB.scale.y = Math.max(.01, K.ramp(t, .8, 1.2));
        barA.position.y = 1.2 * barA.scale.y; barB.position.y = 1.1 * barB.scale.y;
        K.dolly(cam, k, [0, .3, 7.2], [0, .3, 6.6], [0, .5, 0]);
      }
    };
  }
});

// 11. impact
S({
  value: '0 m', status: 'IMPACT', statusColor: CORAL, sub: 'CONTACT',
  caption: 'Chhoone se pehle hi dono takra jayenge...<br>aur sab khatam.',
  setup() {
    const sc = K.space({ stars: 1200, seed: 11 }), cam = K.camera(44);
    const e = earthBody(3.6, -1); sc.add(e);
    const m = moonBody(3.2, 11); m.position.set(0, 1.6, -9.5); sc.add(m);
    const flash = glowSprite('rgba(255,210,140,1)', 2); flash.position.set(0, 1.4, -6.2); sc.add(flash);
    const L = new T.PointLight(0xffd27a, 0, 30); L.position.set(0, 1.5, -6); sc.add(L);
    return {
      scene: sc, camera: cam, update(t, k) {
        e.rotation.y = t * .1; m.rotation.y = t * .15;
        const hit = K.ramp(t, .6, 1.2);
        m.position.z = K.lerp(-9.5, -5.4, hit); m.position.y = K.lerp(1.6, .6, hit);
        flash.material.opacity = Math.min(1, hit * 1.6) * (.7 + .3 * Math.sin(t * 18));
        flash.scale.setScalar(K.lerp(2, 16, hit));
        L.intensity = 26 * hit;
        K.dolly(cam, k, [0, 2, 12], [0, 1.5, 10.4], [0, .6, -3]);
      }
    };
  }
});

// 12. keep it where it is
S({
  value: '384,400 km', status: 'SAFE DISTANCE', sub: 'BACK TO NORMAL',
  caption: 'Toh... Moon ko wahin<br>door hi rehne do?',
  setup() {
    const sc = nightLand(), cam = K.camera(44);
    sc.add(skyMoon(7, 3, 28, -150));
    const hero = K.person(); hero.position.set(0, 0, 3); hero.rotation.y = PI; sc.add(hero);
    const pl = new T.PointLight(0x9fb4ff, 6, 14); pl.position.set(1.5, 3, 4); sc.add(pl);
    return {
      scene: sc, camera: cam, update(t, k) {
        K.idle(hero, t); hero.parts.head.rotation.x = -.4;
        K.dolly(cam, k, [-1.6, 1.5, 7.4], [-1.0, 1.7, 6.3], [0, 7, -60]);
      }
    };
  }
});
