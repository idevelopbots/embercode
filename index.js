// ---------- Galactus-style True Flying Cosmic Giant (3D, Three.js) ----------
(() => {
  if (!document.getElementById('bg')) return;
  const sc = document.createElement('script');
  sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
  sc.onload = start;
  document.head.appendChild(sc);

  function start() {
    const THREE = window.THREE; if (!THREE) return;
    const cv = document.createElement('canvas');
    cv.id = 'giant';
    cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:.95';
    document.body.appendChild(cv);
    let renderer;
    try { renderer = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); }
    catch (e) { cv.remove(); return; }
    renderer.setClearColor(0x000000, 0);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, 1, .1, 500);

    const fit = () => {
      renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
      renderer.setSize(innerWidth, innerHeight, false);
      camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    };
    fit(); addEventListener('resize', fit);

    // Lights
    scene.add(new THREE.AmbientLight(0x6a3a66, 1.0));
    const key = new THREE.DirectionalLight(0xff86d7, 1.5); key.position.set(-10, 12, 15); scene.add(key);
    const rim = new THREE.DirectionalLight(0x9ad0ff, 1.2); rim.position.set(10, -5, -10); scene.add(rim);

    // Starfield stardust stream
    const N = 400, dpos = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      dpos[i * 3] = (Math.random() - .5) * 160;
      dpos[i * 3 + 1] = (Math.random() - .5) * 80;
      dpos[i * 3 + 2] = -10 - Math.random() * 70;
    }
    const dgeo = new THREE.BufferGeometry(); dgeo.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    scene.add(new THREE.Points(dgeo, new THREE.PointsMaterial({ color: 0xffc2ee, size: .4, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })));
    let dustDir = 1;

    // Materials
    const pearl = new THREE.MeshStandardMaterial({ color: 0xf1e2ee, metalness: .6, roughness: .3 });
    const rose  = new THREE.MeshStandardMaterial({ color: 0xff86d7, metalness: .75, roughness: .25, emissive: 0x40102f });
    const dark  = new THREE.MeshStandardMaterial({ color: 0x2b1030, metalness: .4, roughness: .5 });
    const glowW = new THREE.MeshBasicMaterial({ color: 0xffe3f7 });
    const glowP = new THREE.MeshBasicMaterial({ color: 0xff86d7 });
    const capeM = new THREE.MeshStandardMaterial({ color: 0xb23aa0, emissive: 0x2a0630, roughness: .8, metalness: .1, side: THREE.DoubleSide, transparent: true, opacity: .94 });

    const add = (geo, mat, x, y, z, parent, sx = 1, sy = 1, sz = 1) => {
      const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m;
    };
    const box = (w2, h2, d2, mat, x, y, z, parent) => add(new THREE.BoxGeometry(w2, h2, d2), mat, x, y, z, parent);
    const stud = (r, hh, mat, x, y, z, parent) => add(new THREE.CylinderGeometry(r, r, hh, 14), mat, x, y, z, parent);

    // ---------- Logo texture (with pink-star fallback if the host fails) ----------
    const LOGO_URL = 'https://i.ibb.co/wZFnytrx/COASTLINE.png';
    const LOGO_SIZE = 1.7;
    const logoTex = new THREE.TextureLoader().setCrossOrigin('anonymous').load(LOGO_URL, undefined, undefined, () => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'); g.fillStyle = '#ff86d7'; g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 26 : 58;
        const x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath(); g.fill();
      logoTex.image = c; logoTex.needsUpdate = true;
    });

    // Build Giant Rig (Horizontal Galactus Flight Posture)
    const fig = new THREE.Group();
    const hip = new THREE.Group(); fig.add(hip);
    box(2.3, .7, 1.25, dark, 0, 0, 0, hip);

    const torso = new THREE.Group(); torso.position.y = .35; hip.add(torso);
    box(2.6, 2.6, 1.4, pearl, 0, 1.3, 0, torso);
    box(2.65, .3, 1.45, rose, 0, .15, 0, torso);
    box(1.8, 1.3, .22, rose, 0, 1.5, .78, torso);

    // Chest logo (replaces the old diamond core)
    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(LOGO_SIZE, LOGO_SIZE),
      new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, depthWrite: false })
    );
    logo.position.set(0, 1.5, .95); logo.renderOrder = 2; torso.add(logo);

    const coreLight = new THREE.PointLight(0xff86d7, 2.8, 45); coreLight.position.set(0, 1.5, 2); torso.add(coreLight);

    // Head & Crown
    const head = new THREE.Group(); head.position.y = 3.2; torso.add(head);
    add(new THREE.CylinderGeometry(.85, .85, 1.2, 20), pearl, 0, 0, 0, head);
    const crown = new THREE.Group(); crown.position.y = .55; head.add(crown);
    add(new THREE.CylinderGeometry(.95, .95, .25, 16), rose, 0, 0, 0, crown);
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * .42, len = 1.1 + (i === 3 ? .7 : 0) - Math.abs(i - 3) * .08;
      const blade = box(.26, len, .22, i % 2 ? pearl : rose, Math.sin(a) * 1.0, Math.cos(a) * (.9 + len / 2) - .3, 0, crown);
      blade.rotation.z = -a;
    }
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(.4), glowW); gem.position.set(0, 2.9, 0); crown.add(gem);
    const eyeM = new THREE.MeshBasicMaterial({ color: 0xffd0f2 });
    [-1, 1].forEach(sd => box(.26, .32, .12, eyeM, sd * .3, .1, .83, head));

    const gc = document.createElement('canvas'); gc.width = gc.height = 64;
    const gx = gc.getContext('2d'), gg = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gg.addColorStop(0, 'rgba(255,230,248,1)'); gg.addColorStop(.35, 'rgba(255,134,215,.55)'); gg.addColorStop(1, 'rgba(255,134,215,0)');
    gx.fillStyle = gg; gx.fillRect(0, 0, 64, 64);
    const glowTex = new THREE.CanvasTexture(gc);
    const mkGlow = () => new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    const eyeGlows = [-1, 1].map(sd => { const sp = mkGlow(); sp.scale.set(1.5, 1.5, 1); sp.position.set(sd * .3, .1, 1.0); head.add(sp); return sp; });
    const eyeLight = new THREE.PointLight(0xff86d7, 1.8, 20); eyeLight.position.set(0, .1, 1.6); head.add(eyeLight);
    const coreGlow = mkGlow(); coreGlow.scale.set(3.8, 3.8, 1); coreGlow.position.set(0, 1.5, .9); torso.add(coreGlow);
    box(.55, .09, .08, glowP, 0, -.3, .8, head);

    // Rings
    const ringA = new THREE.MeshStandardMaterial({ color: 0xf1e2ee, metalness: .55, roughness: .35, flatShading: true });
    const ringB = new THREE.MeshStandardMaterial({ color: 0xff86d7, metalness: .7, roughness: .3, emissive: 0x40102f, flatShading: true });
    const rings = new THREE.Group(); head.add(rings);
    [[1.7, .09, 0, 0], [2.1, .08, 1.1, .4], [2.5, .07, .5, 1.2]].forEach(([R, r, rx, rz], i) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R, r, 4, 12), i === 1 ? ringB : ringA);
      ring.rotation.set(Math.PI / 2 + rx * .4, 0, rz); ring.userData.sp = (i % 2 ? -1 : 1) * (.35 + i * .15);
      rings.add(ring);
    });

    // Limbs
    const arms = [], fores = [], legs = [], shins = [];
    [-1, 1].forEach(sd => {
      const arm = new THREE.Group(); arm.position.set(sd * 1.75, 2.35, 0); arm.userData.sd = sd; torso.add(arm);
      box(.95, .9, .95, rose, 0, .1, 0, arm);
      stud(.3, .2, rose, 0, .65, 0, arm);
      box(.85, 1.7, .85, rose, 0, -.75, 0, arm);
      const fore = new THREE.Group(); fore.position.y = -1.6; arm.add(fore);
      box(.8, 1.6, .8, pearl, 0, -.8, 0, fore);
      add(new THREE.CylinderGeometry(.45, .45, .7, 14), dark, 0, -1.9, 0, fore);
      arms.push(arm); fores.push(fore);

      const leg = new THREE.Group(); leg.position.set(sd * .6, -.3, 0); leg.userData.sd = sd; hip.add(leg);
      box(1.05, 1.7, 1.15, pearl, 0, -.85, 0, leg);
      const shin = new THREE.Group(); shin.position.y = -1.7; leg.add(shin);
      box(1.0, 1.6, 1.1, pearl, 0, -.8, 0, shin);
      box(1.15, .5, 1.6, rose, 0, -1.85, .2, shin);
      legs.push(leg); shins.push(shin);
    });

    // Cape
    const capeGeo = new THREE.PlaneGeometry(4, 9, 14, 24); capeGeo.translate(0, -4.5, 0);
    const cape = new THREE.Mesh(capeGeo, capeM); cape.position.set(0, 2.5, -.85); torso.add(cape);
    const base = capeGeo.attributes.position.array.slice();

    fig.scale.setScalar(1.4);
    const body = new THREE.Group(); body.add(fig);
    const pivot = new THREE.Group(); pivot.add(body);
    const root = new THREE.Group(); root.add(pivot); scene.add(root);
    root.visible = false;

    // Collect every material on the giant so it can fade in/out as a whole
    const mats = [];
    fig.traverse(o => {
      if (o.material && !mats.includes(o.material)) { mats.push(o.material); o.material.userData.base = o.material.opacity; }
    });
    const applyVis = v => mats.forEach(m => { m.transparent = v < 1 || m.userData.base < 1; m.opacity = m.userData.base * v; });

    // Life cycle: normal -> dying (logo shattered) -> gap -> spawning (new giant fades in) -> normal
    const life = { mode: 'normal', t: 0, vis: 1 };

    // Flight path controller
    const flight = { active: false, wait: 2, p: 0, len: 1, dir: 1, x0: 0, x1: 0, y0: 0, y1: 0, z: -35 };
    const triggerFlight = (inView) => {
      flight.dir = Math.random() < .5 ? -1 : 1;
      flight.z = -(30 + Math.random() * 15);
      const halfH = Math.tan(25 * Math.PI / 180) * -flight.z, halfW = halfH * camera.aspect;
      flight.x0 = inView ? -flight.dir * halfW * .45 : -flight.dir * (halfW + 16);
      flight.x1 = flight.dir * (halfW + 16);
      flight.y0 = (Math.random() - .5) * halfH * .7;
      flight.y1 = flight.y0 + (Math.random() - .5) * halfH * .4;
      flight.len = Math.hypot(flight.x1 - flight.x0, flight.y1 - flight.y0);
      flight.p = 0; flight.active = true; root.visible = true;
    };

    // ---------- Logo shatter ----------
    const shards = [], flashes = [];
    const shatter = () => {
      logo.updateWorldMatrix(true, false);
      const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
      logo.matrixWorld.decompose(p, q, s);
      const ws = s.x, G = 6, S = LOGO_SIZE;

      for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
        const g = new THREE.PlaneGeometry(S / G, S / G);
        const uv = g.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (i + uv.getX(k)) / G, (j + uv.getY(k)) / G);
        const m = new THREE.MeshBasicMaterial({ map: logoTex, transparent: true, side: THREE.DoubleSide, depthWrite: false });
        const mesh = new THREE.Mesh(g, m);
        const off = new THREE.Vector3(((i + .5) / G - .5) * S, ((j + .5) / G - .5) * S, 0);
        const dir = off.clone().normalize().applyQuaternion(q);
        mesh.position.copy(off).multiplyScalar(ws).applyQuaternion(q).add(p);
        mesh.quaternion.copy(q); mesh.scale.setScalar(ws); mesh.renderOrder = 3;
        scene.add(mesh);
        shards.push({
          mesh, age: 0, life: 4.5 + Math.random() * 1.5,
          v: dir.multiplyScalar(1.5 + Math.random() * 3.5).add(new THREE.Vector3((Math.random() - .5) * 2, (Math.random() - .5) * 2, Math.random() * 3)),
          w: new THREE.Vector3((Math.random() - .5) * 3, (Math.random() - .5) * 3, (Math.random() - .5) * 3)
        });
      }

      // flash
      const sp = mkGlow(); sp.position.copy(p); sp.scale.set(6, 6, 1); scene.add(sp);
      flashes.push({ sp, age: 0 });

      logo.visible = false;
      life.mode = 'dying'; life.vis = 1;
    };

    const updateShards = dt => {
      for (let i = shards.length - 1; i >= 0; i--) {
        const s = shards[i]; s.age += dt;
        const a = s.age / s.life;
        s.mesh.position.addScaledVector(s.v, dt);
        s.v.multiplyScalar(1 - .5 * dt);
        s.mesh.rotateX(s.w.x * dt); s.mesh.rotateY(s.w.y * dt); s.mesh.rotateZ(s.w.z * dt);
        s.mesh.material.opacity = a < .25 ? 1 : Math.max(0, 1 - (a - .25) / .75); // slow fade
        if (a >= 1) { scene.remove(s.mesh); s.mesh.geometry.dispose(); s.mesh.material.dispose(); shards.splice(i, 1); }
      }
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i]; f.age += dt;
        const k = f.age / 1.2;
        f.sp.scale.set(6 + f.age * 12, 6 + f.age * 12, 1);
        f.sp.material.opacity = Math.max(0, 1 - k);
        if (k >= 1) { scene.remove(f.sp); f.sp.material.dispose(); flashes.splice(i, 1); }
      }
    };

    // Click on the chest logo -> shatter (the canvas ignores pointer events, so listen on window)
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    addEventListener('pointerdown', e => {
      if (life.mode !== 'normal' || !root.visible || !logo.visible) return;
      ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      if (ray.intersectObject(logo).length) shatter();
    });

    let last = 0;
    const loop = t => {
      const dt = Math.min((t - (last || t)) / 1000, .05); last = t;

      // life cycle
      let sMul = 1, speedMul = 1;
      if (life.mode === 'dying') {
        life.vis -= dt / 2;
        if (life.vis <= 0) { life.vis = 0; life.mode = 'gap'; life.t = 0; flight.active = false; root.visible = false; }
      } else if (life.mode === 'gap') {
        life.t += dt;
        if (life.t > 1.8) { life.mode = 'spawning'; life.vis = 0; logo.visible = true; triggerFlight(true); }
      } else if (life.mode === 'spawning') {
        life.vis = Math.min(1, life.vis + dt / 4.5);
        const e = life.vis; sMul = .35 + .65 * (e * e * (3 - 2 * e));
        speedMul = .5; // slow, majestic arrival
        if (life.vis >= 1) life.mode = 'normal';
      }
      applyVis(life.vis);
      fig.scale.setScalar(1.4 * sMul);

      // flight
      if (life.mode !== 'gap') {
        if (flight.active) {
          flight.p += (1.8 * speedMul * dt) / flight.len;
          const p = Math.min(flight.p, 1);
          const curX = flight.x0 + (flight.x1 - flight.x0) * p;
          const curY = flight.y0 + (flight.y1 - flight.y0) * p + Math.sin(p * Math.PI) * 3;
          root.position.set(curX, curY, flight.z);
          if (flight.p >= 1) { flight.active = false; root.visible = false; flight.wait = 4 + Math.random() * 6; }
        } else if (life.mode === 'normal' && (flight.wait -= dt) <= 0) triggerFlight();
      }

      // Orient body horizontally along flight trajectory
      const rollAngle = -flight.dir * (Math.PI / 2 - 0.2);
      body.rotation.z = rollAngle + Math.sin(t * .001) * .04;
      pivot.rotation.y = Math.sin(t * .0004) * .3 + flight.dir * .1;
      pivot.rotation.x = Math.cos(t * .0005) * .15;
      logo.rotation.z = -body.rotation.z; // keep the logo upright on screen

      rings.children.forEach(r => { r.rotation.z += r.userData.sp * dt; });
      const pu = 1 + Math.sin(t * .005) * .15;
      eyeGlows.forEach(e => e.scale.set(1.5 * pu, 1.5 * pu, 1));
      coreGlow.scale.set(3.8 * pu, 3.8 * pu, 1);
      gem.rotation.y += dt; gem.position.y = 2.9 + Math.sin(t * .002) * .15;

      if (flight.active) dustDir = flight.dir;
      for (let i = 0; i < N; i++) {
        dpos[i * 3] -= dustDir * 3.2 * ((70 + dpos[i * 3 + 2]) / 60) * (flight.active ? 1 : .35) * dt;
        if (dpos[i * 3] < -75) dpos[i * 3] = 75; else if (dpos[i * 3] > 75) dpos[i * 3] = -75;
      }
      dgeo.attributes.position.needsUpdate = true;

      // Regal soaring pose
      const ph = t * .002;
      hip.rotation.x = Math.sin(ph) * .08;
      torso.rotation.x = Math.sin(ph - .5) * .1;
      head.rotation.y = Math.sin(ph * .5) * .2;
      arms.forEach((a, i) => {
        a.rotation.z = a.userData.sd * (.3 + Math.sin(ph + i) * .15);
        a.rotation.x = -1.2 + Math.sin(ph * .8 + i) * .1;
        fores[i].rotation.x = .4 + Math.sin(ph - .5) * .2;
      });
      legs.forEach((l, i) => {
        l.rotation.x = .2 + Math.sin(ph * .7 + i) * .1;
        shins[i].rotation.x = .3;
      });

      coreLight.intensity = (2.8 + Math.sin(t * .004) * .6) * life.vis;
      eyeLight.intensity = 1.8 * life.vis;

      // Cape billowing
      const pos = capeGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], k = -y / 9;
        pos.setX(i, x * (1 + k * .4));
        pos.setZ(i, -k * 2.5 + Math.sin(y * 1.2 + t * .003 + x * .6) * .7 * k);
      }
      pos.needsUpdate = true; capeGeo.computeVertexNormals();

      updateShards(dt);
      renderer.render(scene, camera);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
})();
