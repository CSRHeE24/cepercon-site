/* =====================================================================
   CEPERCON — OBRA 3D DO FUNDO
   ---------------------------------------------------------------------
   Um galpão pré-moldado (inspirado na obra do Centro de Imbuia) é
   montado peça por peça por dois caminhões munck conforme a página rola,
   com a equipe guiando as peças. Usa Three.js r128 (carregado no
   index.html) e algumas coisas de js/site.js:
     S                 estado do scroll (S.story = progresso da montagem)
     setChapter(i)     troca a legenda da etapa
     setObraProgresso  barra de progresso da legenda
     clamp, lerp, smooth, reduce

   Onde ajustar (procure pelo comentário):
     "Céu e sol"                  horário do dia, cor e força do sol
     "Texturas procedurais"       cor do concreto, grama e terra
     "Terreno" / "Árvores"        chão, morros, nuvens e vegetação
     "Caminhão munck"             caminhões e lança
     "Canteiro"                   contêiner com logo, paletes, cones
     "Galpão"                     tamanho da obra e peças de cada etapa
     "Equipe"                     operários
     "Pós-processamento"          oclusão de ambiente, brilho e cor (objeto AJUSTE)
     "Trajetória da câmera"       a lista K define o caminho da câmera:
                                  [momento 0-1, ângulo, distância, altura, altura do alvo]
   ===================================================================== */
(function(){
  if (!window.THREE) return;
  const canvas = document.getElementById('scene');
  const mobile = innerWidth < 760;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { return; }
  // Resolução adaptativa: começa num valor seguro e sobe/desce conforme o aparelho aguenta
  const DPR_MAX = Math.min(devicePixelRatio, mobile ? 1.5 : 2), DPR_MIN = .75;
  let dpr = Math.min(DPR_MAX, mobile ? 1.25 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .62;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  // near/far mais justos = profundidade mais precisa para a oclusão de ambiente
  const camera = new THREE.PerspectiveCamera(36, 1, 1, 3200);
  const UP = new THREE.Vector3(0, 1, 0);

  /* ---- Céu e sol ---- */
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - 13), THREE.MathUtils.degToRad(25));
  if (THREE.Sky) {
    const sky = new THREE.Sky(); sky.scale.setScalar(2600);
    const u = sky.material.uniforms;
    u.turbidity.value = 3.2; u.rayleigh.value = 2.6; u.mieCoefficient.value = .004; u.mieDirectionalG.value = .88;
    u.sunPosition.value.copy(sunDir);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envScene = new THREE.Scene(); envScene.add(sky);
    scene.environment = pmrem.fromScene(envScene).texture;
    scene.add(sky);
  } else scene.background = new THREE.Color(0x6f8fb8);
  scene.fog = new THREE.Fog(0xc2b7aa, 140, 1100);

  const sun = new THREE.DirectionalLight(0xffc58a, 4.6);
  sun.position.copy(sunDir).multiplyScalar(140);
  sun.castShadow = true;
  sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  // Área coberta pela sombra: quanto menor, mais nítida (cobre galpão, muro e caminhões)
  Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 40, far: 260 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .03;
  scene.add(sun, sun.target);
  scene.add(new THREE.HemisphereLight(0xc9d6ee, 0x5a4a38, .35));

  /* ---- Texturas procedurais (sem emendas) ---- */
  function canvasTex(size, base, blotch, noise, dots, repeat){
    const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d');
    x.fillStyle = `rgb(${base})`; x.fillRect(0, 0, size, size);
    for (let i = 0; i < blotch.n; i++) {
      const px = Math.random() * size, py = Math.random() * size, rad = blotch.min + Math.random() * blotch.max;
      const dark = Math.random() < .55, a = .03 + Math.random() * blotch.a;
      for (const ox of [-size, 0, size]) for (const oy of [-size, 0, size]) {
        const cx = px + ox, cy = py + oy;
        if (cx + rad < 0 || cy + rad < 0 || cx - rad > size || cy - rad > size) continue;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, dark ? `rgba(${blotch.dark},${a})` : `rgba(${blotch.light},${a})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }
    }
    const id = x.getImageData(0, 0, size, size), d = id.data;
    for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * noise; d[i] += n; d[i + 1] += n; d[i + 2] += n * .9; }
    x.putImageData(id, 0, 0);
    for (let i = 0; i < dots.n; i++) {
      x.fillStyle = Math.random() < dots.lightRatio ? `rgba(${dots.light},${.3 + Math.random() * .5})` : `rgba(${dots.dark},${.25 + Math.random() * .45})`;
      x.beginPath(); x.arc(Math.random() * size, Math.random() * size, dots.min + Math.random() * dots.max, 0, 7); x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxAniso; t.encoding = THREE.sRGBEncoding;
    if (repeat) t.repeat.set(repeat, repeat);
    return t;
  }
  const concTex = canvasTex(512, '210,206,198', { n: 260, min: 8, max: 70, a: .035, dark: '90,86,80', light: '255,255,250' }, 14, { n: 2600, min: .3, max: 1.4, lightRatio: .15, light: '240,238,232', dark: '50,47,43' });
  const concBump = concTex.clone(); concBump.encoding = THREE.LinearEncoding; concBump.needsUpdate = true;
  const grassTex = canvasTex(512, '78,98,52', { n: 420, min: 10, max: 70, a: .14, dark: '40,56,28', light: '140,150,84' }, 46, { n: 3000, min: .4, max: 1.2, lightRatio: .35, light: '160,170,100', dark: '30,40,20' }, 110);
  const dirtTex = canvasTex(512, '150,132,108', { n: 300, min: 10, max: 80, a: .12, dark: '90,76,60', light: '200,190,172' }, 40, { n: 5200, min: .5, max: 1.8, lightRatio: .5, light: '215,210,200', dark: '80,70,58' }, 10);
  const ribTex = (function(){ const c = document.createElement('canvas'); c.width = 256; c.height = 8; const x = c.getContext('2d');
    for (let i = 0; i < 256; i++) { const v = Math.pow(Math.abs(Math.sin(i / 256 * Math.PI * 10)), .5); const l = Math.round(70 + v * 150); x.fillStyle = `rgb(${l},${l},${l})`; x.fillRect(i, 0, 1, 8); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();

  const concrete = new THREE.MeshStandardMaterial({ map: concTex, bumpMap: concBump, bumpScale: .006, roughness: .96, color: 0xf2ece2, envMapIntensity: .28 });
  const concrete2 = new THREE.MeshStandardMaterial({ map: concTex, bumpMap: concBump, bumpScale: .008, roughness: .97, color: 0xd9d1c4, envMapIntensity: .25 });
  const roofM = new THREE.MeshStandardMaterial({ color: 0x1f8a5a, metalness: .5, roughness: .42, bumpMap: ribTex, bumpScale: .05, envMapIntensity: .9 });

  // Caixa de concreto com bordas chanfradas (como peça real) e textura em metros (não estica)
  function boxGeo(w, h, d){
    const r = Math.min(.035, Math.min(w, h, d) * .22);
    const g = (THREE.RoundedBoxGeometry && r > .004) ? new THREE.RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, S2 = 3.2;
    for (let i = 0; i < p.count; i++) {
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
      if (ax >= ay && ax >= az) uv.setXY(i, p.getZ(i) / S2, p.getY(i) / S2);
      else if (ay >= az) uv.setXY(i, p.getX(i) / S2, p.getZ(i) / S2);
      else uv.setXY(i, p.getX(i) / S2, p.getY(i) / S2);
    }
    return g;
  }
  const gcache = {};
  const geo = (w, h, d) => gcache[w + '|' + h + '|' + d] || (gcache[w + '|' + h + '|' + d] = boxGeo(w, h, d));
  const B1 = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  function mk(g, mat, x, y, z, parent){ const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; (parent || scene).add(m); return m; }

  /* ---- Terreno ---- */
  const grassG = new THREE.PlaneGeometry(2400, 2400, 120, 120);
  (function(){ const pos = grassG.attributes.position, col = []; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i);
    const n = Math.sin(x * .013) * Math.cos(y * .011) * .5 + Math.sin(x * .031 + y * .027) * .3 + Math.sin(x * .004 - y * .006) * .4;
    const v = .78 + n * .16; col.push(v * (1 + n * .05), v, v * (.92 - n * .06)); }
    grassG.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); })();
  const grass = new THREE.Mesh(grassG, new THREE.MeshStandardMaterial({ map: grassTex, vertexColors: true, roughness: 1, envMapIntensity: .4 }));
  grass.rotation.x = -Math.PI / 2; grass.receiveShadow = true; scene.add(grass);
  const pad = new THREE.Mesh(new THREE.PlaneGeometry(82, 56), new THREE.MeshStandardMaterial({ map: dirtTex, roughness: 1, envMapIntensity: .4 }));
  pad.rotation.x = -Math.PI / 2; pad.position.set(-3, .03, 4); pad.receiveShadow = true; scene.add(pad);
  const floor = new THREE.Mesh(boxGeo(26, .12, 20), concrete2); floor.position.set(0, .06, 0); floor.receiveShadow = true; scene.add(floor);

  const hillMat = new THREE.MeshStandardMaterial({ color: 0x3f5a3a, roughness: 1, envMapIntensity: .3 });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2 + Math.random() * .25, R = 720 + Math.random() * 260;
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 16), hillMat);
    h.scale.set(380 + Math.random() * 240, 22 + Math.random() * 38, 200 + Math.random() * 120);
    h.rotation.y = -a; h.position.set(Math.cos(a) * R, -10, Math.sin(a) * R); scene.add(h);
  }

  /* ---- Nuvens ---- */
  (function clouds(){
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    for (let i = 0; i < 26; i++) { const px = 40 + Math.random() * 176, py = 50 + Math.random() * 40 - Math.abs(px - 128) * .15, r = 18 + Math.random() * 30;
      const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    for (let i = 0; i < 16; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, fog: false, color: 0xfff3e6, opacity: .7 + Math.random() * .3 }));
      const a = Math.random() * Math.PI * 2, R = 650 + Math.random() * 600;
      s.position.set(Math.cos(a) * R, 140 + Math.random() * 160, Math.sin(a) * R); s.scale.set(280 + Math.random() * 260, 120 + Math.random() * 70, 1);
      scene.add(s);
    }
  })();

  /* ---- Árvores ---- */
  (function trees(){
    const nA = mobile ? 45 : 90, nR = mobile ? 70 : 150;
    const trunkG = new THREE.CylinderGeometry(.22, .38, 1, 6); trunkG.translate(0, .5, 0);
    const trunkM = new THREE.MeshStandardMaterial({ color: 0x4a3828, roughness: 1 });
    const leafM = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, envMapIntensity: .25 });
    const crownG = new THREE.IcosahedronGeometry(1, 2);
    (function(){ const p = crownG.attributes.position, v = new THREE.Vector3(), m = {};
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = v.x.toFixed(3) + v.y.toFixed(3) + v.z.toFixed(3); if (!(k in m)) m[k] = .82 + Math.random() * .3; v.multiplyScalar(m[k]); p.setXYZ(i, v.x, v.y, v.z); }
      crownG.computeVertexNormals(); })();
    const PER_R = 4, PER_A = 5;
    const trunks = new THREE.InstancedMesh(trunkG, trunkM, nA + nR), crowns = new THREE.InstancedMesh(crownG, leafM, nA * PER_A + nR * PER_R);
    trunks.castShadow = crowns.castShadow = true;
    const o = new THREE.Object3D(), col = new THREE.Color(); let ti = 0, ci = 0;
    const tint = dark => { col.setHSL(.24 + Math.random() * .07, .32 + Math.random() * .18, (dark ? .13 : .17) + Math.random() * .09); crowns.setColorAt(ci, col); };
    const spot = () => { const a = Math.random() * Math.PI * 2, R = 165 + Math.pow(Math.random(), .8) * 260; return [Math.cos(a) * R, Math.sin(a) * R]; };
    for (let i = 0; i < nA; i++) {
      const [x, z] = spot(), H = 15 + Math.random() * 10, W = 4.2 + Math.random() * 2;
      o.position.set(x, 0, z); o.rotation.set(0, 0, 0); o.scale.set(1.1, H, 1.1); o.updateMatrix(); trunks.setMatrixAt(ti++, o.matrix);
      for (let k = 0; k < PER_A; k++) {
        const a = k / PER_A * Math.PI * 2 + Math.random(), r = k === 0 ? 0 : W * .55;
        o.position.set(x + Math.cos(a) * r, H + (k === 0 ? .6 : -.4 + Math.random() * .6), z + Math.sin(a) * r);
        o.rotation.set(0, Math.random() * 6, 0); const s = k === 0 ? W * .8 : W * (.45 + Math.random() * .2);
        o.scale.set(s, s * .32, s); o.updateMatrix(); tint(true); crowns.setMatrixAt(ci++, o.matrix);
      }
    }
    for (let i = 0; i < nR; i++) {
      const [x, z] = spot(), H = 3 + Math.random() * 3.5, s = 2.4 + Math.random() * 2.8;
      o.position.set(x, 0, z); o.rotation.set(0, 0, 0); o.scale.set(1.3, H + s * .5, 1.3); o.updateMatrix(); trunks.setMatrixAt(ti++, o.matrix);
      for (let k = 0; k < PER_R; k++) {
        const a = Math.random() * Math.PI * 2, r = k === 0 ? 0 : s * (.45 + Math.random() * .25), ss = k === 0 ? s : s * (.55 + Math.random() * .25);
        o.position.set(x + Math.cos(a) * r, H + s * .8 + (Math.random() - .3) * s * .6, z + Math.sin(a) * r);
        o.rotation.set(Math.random(), Math.random() * 6, 0); o.scale.set(ss, ss * (.85 + Math.random() * .3), ss); o.updateMatrix(); tint(false); crowns.setMatrixAt(ci++, o.matrix);
      }
    }
    crowns.instanceColor.needsUpdate = true;
    scene.add(trunks, crowns);
  })();

  /* ---- Grama com vento (tufos em volta do canteiro) ---- */
  const grassTime = { value: 0 };
  (function grama(){
    const N = mobile ? 5000 : 16000;
    // Um tufo = 5 folhas finas em leque
    const pos = [], col = [], nor = [];
    for (let b = 0; b < 5; b++) {
      const a = b / 5 * Math.PI + Math.random() * .3, w = .045, h = .32 + Math.random() * .28, lean = (Math.random() - .5) * .3;
      const cx = Math.cos(a), cz = Math.sin(a);
      pos.push(-cx * w, 0, -cz * w, cx * w, 0, cz * w, lean * cz, h, -lean * cx);
      col.push(.05, .085, .025, .05, .085, .025, .2, .26, .07);
      nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0); // normal para cima: luz uniforme como grama real
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 1, envMapIntensity: .3 });
    // Vento: entorta a ponta das folhas com ondas que variam pelo terreno
    mat.onBeforeCompile = sh => {
      sh.uniforms.uTime = grassTime;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec2 ip = instanceMatrix[3].xz;
        #else
          vec2 ip = vec2(0.0);
        #endif
        float sway = sin(uTime * 1.6 + ip.x * .35 + ip.y * .22) * .6 + sin(uTime * 2.7 + ip.x * .9 - ip.y * .4) * .25;
        transformed.x += sway * .22 * position.y;
        transformed.z += sway * .12 * position.y;`);
    };
    const im = new THREE.InstancedMesh(g, mat, N);
    const o = new THREE.Object3D(), c = new THREE.Color();
    let n = 0, tries = 0;
    // Canteiro de terra: x de -44 a 38, z de -24 a 32 (a grama fica em volta, mais densa perto da borda)
    while (n < N && tries++ < N * 8) {
      const x = (Math.random() - .5) * 190 - 3, z = (Math.random() - .5) * 170 + 4;
      const dx = Math.max(-44 - x, 0, x - 38), dz = Math.max(-24 - z, 0, z - 32), d = Math.hypot(dx, dz);
      if (d === 0 || Math.random() > Math.exp(-d / 26)) continue;
      const s = .7 + Math.random() * 1.0;
      o.position.set(x, 0, z); o.rotation.set(0, Math.random() * 6.3, 0); o.scale.set(s, s * (.8 + Math.random() * .7), s);
      o.updateMatrix(); im.setMatrixAt(n, o.matrix);
      c.setHSL(.2 + Math.random() * .07, .3 + Math.random() * .25, .62 + Math.random() * .3); im.setColorAt(n, c);
      n++;
    }
    im.count = n;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.frustumCulled = false;
    scene.add(im);
  })();

  /* ---- Materiais de equipamentos ---- */
  const whiteM = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: .32, metalness: .25, envMapIntensity: 1 });
  const redM = new THREE.MeshStandardMaterial({ color: 0xd8261c, roughness: .36, metalness: .35, envMapIntensity: .9 });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: .7, metalness: .2 });
  const rubberM = new THREE.MeshStandardMaterial({ color: 0x121212, roughness: .95 });
  const rimM = new THREE.MeshStandardMaterial({ color: 0x9aa0a6, metalness: .8, roughness: .35 });
  const glassM = new THREE.MeshStandardMaterial({ color: 0x0e1622, roughness: .05, metalness: .9, envMapIntensity: 1.6 });
  const steelM = new THREE.MeshStandardMaterial({ color: 0xb8bcc2, metalness: .85, roughness: .3 });
  const lightM = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2cc, emissiveIntensity: .6 });
  const amberM = new THREE.MeshStandardMaterial({ color: 0xffa000, emissive: 0xff7a00, emissiveIntensity: 1.2 });
  const blueM = new THREE.MeshStandardMaterial({ color: 0x2e68ff, roughness: .4, metalness: .3 });
  const woodM = new THREE.MeshStandardMaterial({ color: 0x9a7a52, roughness: .95 });
  const coneM = new THREE.MeshStandardMaterial({ color: 0xff5a1a, roughness: .6 });
  const unitBox = new THREE.BoxGeometry(1, 1, 1); unitBox.translate(0, .5, 0);
  const tmpDir = new THREE.Vector3();
  function rod(mat, sx, sz){ const m = new THREE.Mesh(unitBox, mat); m.castShadow = true; m.userData.sx = sx; m.userData.sz = sz; scene.add(m); return m; }
  function between(m, a, b){ tmpDir.subVectors(b, a); const L = Math.max(tmpDir.length(), .001); m.position.copy(a); m.quaternion.setFromUnitVectors(UP, tmpDir.multiplyScalar(1 / L)); m.scale.set(m.userData.sx, L, m.userData.sz); }

  /* ---- Caminhão munck (Volvo branco com lança vermelha, como na frota da Cepercon) ---- */
  function makeTruck(x, z, yaw){
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; scene.add(g);
    const wg = new THREE.CylinderGeometry(.52, .52, .38, 22); wg.rotateX(Math.PI / 2);
    const rg = new THREE.CylinderGeometry(.3, .3, .4, 14); rg.rotateX(Math.PI / 2);
    [3.1, -1.6, -2.9].forEach(ax => [-1.05, 1.05].forEach(s => { mk(wg, rubberM, ax, .52, s, g); mk(rg, rimM, ax, .52, s * 1.02, g); }));
    mk(B1(8.8, .35, 1.1), darkM, -.2, 1.0, 0, g);
    mk(B1(2.1, 2.3, 2.45), whiteM, 3.35, 2.27, 0, g);
    mk(B1(.9, .5, 2.4), whiteM, 3.8, 3.5, 0, g);
    mk(B1(.06, 1.0, 2.2), glassM, 4.42, 2.85, 0, g);
    mk(B1(1.1, .75, .04), glassM, 3.55, 2.85, 1.24, g); mk(B1(1.1, .75, .04), glassM, 3.55, 2.85, -1.24, g);
    mk(B1(.08, .7, 1.7), darkM, 4.44, 1.75, 0, g);
    mk(B1(.28, .38, 2.5), darkM, 4.5, 1.15, 0, g);
    mk(B1(.05, .18, .42), lightM, 4.48, 1.58, .86, g); mk(B1(.05, .18, .42), lightM, 4.48, 1.58, -.86, g);
    mk(B1(.22, .14, .7), amberM, 3.6, 3.8, 0, g);
    mk(B1(1.6, .9, .55), darkM, 2.0, 1.55, 1.0, g); // tanque
    mk(B1(1.2, 1.1, 2.4), redM, 1.6, 1.75, 0, g);   // base da lança
    [1.6, -3.7].forEach(ax => [-1, 1].forEach(s => { mk(B1(.3, .3, 2.0), redM, ax, 1.45, s * 2.0, g); mk(B1(.22, 1.3, .22), darkM, ax, .8, s * 2.95, g); mk(B1(.7, .08, .7), woodM, ax, .05, s * 2.95, g); }));
    mk(B1(5.6, .25, 2.45), darkM, -1.6, 1.32, 0, g);
    mk(boxGeo(4.4, .26, 1.9), concrete, -1.7, 1.58, 0, g); mk(boxGeo(4.4, .26, 1.9), concrete2, -1.7, 1.86, 0, g);
    const turret = mk(new THREE.CylinderGeometry(.48, .58, 1.0, 18), redM, 0, 0, 0);
    const T = { g, turret, boom1: rod(redM, .52, .58), boom2o: rod(redM, .44, .48), boom2m: rod(new THREE.MeshStandardMaterial({ color: 0xb81f17, roughness: .4, metalness: .35 }), .37, .41), boom2i: rod(steelM, .3, .34), cyl: rod(steelM, .16, .16), cyl2: rod(steelM, .14, .14) };
    g.updateMatrixWorld(true);
    T.pivot = g.localToWorld(new THREE.Vector3(1.6, 3.3, 0));
    T.bed = g.localToWorld(new THREE.Vector3(-1.7, 2.0, 0));
    T.op = g.localToWorld(new THREE.Vector3(1.5, 0, 3.6));
    T.yawQ = new THREE.Quaternion().setFromAxisAngle(UP, yaw);
    turret.position.copy(T.pivot).y -= .75;
    T.tip = T.bed.clone().add(new THREE.Vector3(0, 4, 0));
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    T.cable = new THREE.Line(cg, new THREE.LineBasicMaterial({ color: 0x1a1a1a })); scene.add(T.cable);
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    T.slings = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0xffb300 })); scene.add(T.slings);
    T.hook = mk(B1(.45, .6, .35), new THREE.MeshStandardMaterial({ color: 0xffc400, roughness: .5, metalness: .3 }), 0, 0, 0);
    return T;
  }
  const truckA = makeTruck(8, 13.2, Math.PI);       // frente, entre o galpão e o muro
  const truckB = makeTruck(-19.5, 0, -Math.PI / 2); // lateral esquerda
  const trucks = [truckA, truckB];

  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3();
  function poseCrane(T, tip){
    const P = T.pivot;
    v1.set(tip.x - P.x, 0, tip.z - P.z); const hd = v1.length() || 1; v1.multiplyScalar(1 / hd);
    T.turret.rotation.y = Math.atan2(-v1.z, v1.x);
    const a1 = clamp(1.0 + (tip.y - P.y) * .03 - hd * .006, .8, 1.35), L1 = 5.4;
    v2.copy(P).addScaledVector(v1, Math.cos(a1) * L1); v2.y += Math.sin(a1) * L1; // articulação
    between(T.boom1, P, v2);
    v3.subVectors(tip, v2); const L2 = v3.length(); v3.multiplyScalar(1 / L2);
    v4.copy(v2).addScaledVector(v3, Math.min(L2, 6.5));
    between(T.boom2o, v2, v4);
    v4.copy(v2).addScaledVector(v3, Math.min(L2, 12.5)); between(T.boom2m, v2, v4);
    between(T.boom2i, v2, tip);
    v4.copy(P).addScaledVector(v1, .6); v4.y -= .5; v3.copy(P).lerp(v2, .55); between(T.cyl, v4, v3);
    v4.copy(v2).addScaledVector(UP, -.4); v3.copy(v2).lerp(tip, .3); between(T.cyl2, v4, v3);
  }

  /* ---- Canteiro: contêiner com logo, paletes, cones, estoque ---- */
  (function props(){
    const ct = new THREE.Group(); ct.position.set(-31, 0, 19); ct.rotation.y = .35; scene.add(ct);
    mk(boxGeo(6.06, 2.6, 2.44), whiteM, 0, 1.5, 0, ct);
    mk(B1(6.1, .32, 2.48), blueM, 0, 2.62, 0, ct);
    mk(B1(1.0, 2.0, .05), darkM, -2.1, 1.2, 1.23, ct);
    mk(B1(1.4, .8, .05), glassM, 2.0, 1.7, 1.23, ct);
    [-2.6, 2.6].forEach(x => mk(boxGeo(.4, .2, 2.4), concrete2, x, .1, 0, ct));
    new THREE.TextureLoader().load('assets/logo-light.png', t => { t.encoding = THREE.sRGBEncoding; t.anisotropy = maxAniso;
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.15), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: .5 })); pl.position.set(.15, 1.55, 1.235); ct.add(pl); });
    // paletes de blocos (como no pátio do galpão)
    for (let i = 0; i < 8; i++) { const x = -33 + (i % 4) * 1.6, z = -8 + Math.floor(i / 4) * 1.6;
      mk(B1(1.2, .14, 1.2), woodM, x, .07, z); mk(boxGeo(1.15, .9 + Math.random() * .3, 1.15), concrete2, x, .6, z); }
    // estoque de vigas e pilares deitados
    for (let i = 0; i < 4; i++) { mk(B1(.3, .12, 2.4), woodM, -27 + i * 2, .06, -14); }
    for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) mk(boxGeo(7, .45, .45), r % 2 ? concrete : concrete2, -24, .35 + r * .47, -15.5 + k * .55 + r * .27);
    // cones
    const coneG = new THREE.ConeGeometry(.18, .6, 12); coneG.translate(0, .3, 0);
    [[3, 10.4], [13, 10.4], [3, 16.3], [13, 16.3], [-16.5, -4], [-16.5, 4], [-22.5, -4], [-22.5, 4]].forEach(([x, z]) => mk(coneG, coneM, x, 0, z));
  })();

  /* ---- Galpão (inspirado na obra do Centro de Imbuia) ---- */
  const pieces = [];
  const eul = new THREE.Euler();
  function add(phase, w, h, d, x, y, z, mat, rx){
    const m = new THREE.Mesh(geo(w, h, d), mat || concrete); m.castShadow = m.receiveShadow = true; m.visible = false; scene.add(m);
    pieces.push({ m, phase, x, y, z, w, h, d, qT: new THREE.Quaternion().setFromEuler(eul.set(rx || 0, 0, 0)), tall: h > Math.max(w, d) });
  }
  const B = 6, NX = 4, NZ = 3, X0 = -12, Z0 = -9, L1 = 4.8, EAVE = 9, RISE = 2.5;
  const xs = [...Array(NX + 1)].map((_, i) => X0 + i * B), zs = [-9, -3, 3, 9];
  zs.forEach(z => xs.forEach(x => add(0, 1.7, .7, 1.7, x, .47, z, concrete2)));
  zs.forEach(z => xs.forEach(x => { const top = Math.abs(z) === 9 ? EAVE : L1; add(1, .55, top - .8, .55, x, .8 + (top - .8) / 2, z); }));
  zs.forEach(z => { for (let i = 0; i < NX; i++) add(2, B - .55, .7, .4, X0 + i * B + B / 2, L1 - .35, z); });
  xs.forEach(x => { for (let j = 0; j < NZ; j++) add(2, .4, .7, B - .55, x, L1 - .35, Z0 + j * B + B / 2); });
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) for (let k = 0; k < 2; k++)
    add(3, 2.97, .26, B - .1, X0 + i * B + 1.5 + k * 3, L1 + .13, Z0 + j * B + B / 2, k ? concrete2 : concrete);
  // Cobertura em duas águas: vigas de beiral, vigas inclinadas e terças
  const slope = Math.atan(RISE / 9), sLen = Math.hypot(9, RISE);
  [-9, 9].forEach(z => { for (let i = 0; i < NX; i++) add(4, B - .55, .7, .4, X0 + i * B + B / 2, EAVE - .35, z); });
  xs.forEach(x => [-1, 1].forEach(s => add(4, .35, .6, sLen, x, EAVE + .3 + RISE / 2, s * 4.5, concrete, s * slope)));
  const topSurf = z => EAVE + .61 + RISE * (1 - Math.abs(z) / 9);
  [-6, -3, 3, 6].forEach(z => { for (let i = 0; i < NX; i++) add(4, B - .4, .18, .2, X0 + i * B + B / 2, topSurf(z) + .09, z, concrete2, Math.sign(z) * slope); });
  // Telhado metálico verde (como o galpão concluído da Cepercon)
  [-1, 1].forEach(s => { for (let i = 0; i < NX; i++) add(5, B + .02, .05, sLen + .9, X0 + i * B + B / 2, topSurf(4.5) + .2 - .45 * Math.tan(slope), s * 4.95, roofM, s * slope); });
  // Painéis de fechamento
  for (let r = 0; r < 4; r++) {
    const y = .8 + r * 2.1 + 1.03;
    for (let i = 0; i < NX; i++) add(6, B, 2.06, .2, X0 + i * B + B / 2, y, Z0 - .4);
    [0, 3].forEach(i => add(6, B, 2.06, .2, X0 + i * B + B / 2, y, 9.4));
    for (let j = 0; j < NZ; j++) { add(6, .2, 2.06, B, X0 - .4, y, Z0 + j * B + B / 2); add(6, .2, 2.06, B, X0 + NX * B + .4, y, Z0 + j * B + B / 2); }
  }
  // Muro pré-moldado
  const MZ = 18;
  for (let i = 0; i <= 10; i++) add(7, .3, 2.6, .3, -15 + i * 3, 1.3, MZ, concrete2);
  for (let i = 0; i < 10; i++) { if (i === 4 || i === 5) continue; for (let r = 0; r < 4; r++) add(7, 2.72, .5, .09, -15 + i * 3 + 1.5, .28 + r * .52, MZ); }

  // Cada caminhão iça uma peça por vez; cada etapa ocupa a mesma fatia do scroll
  const NPH = 8, SPAN = .92, span = SPAN / NPH;
  for (let k = 0; k < NPH; k++) {
    const ph = pieces.filter(p => p.phase === k);
    [0, 1].forEach(t => {
      const mine = ph.filter(p => (t === 0) === (p.x >= 0)).sort((a, b) => t === 0 ? (Math.abs(a.z - 13) + Math.abs(a.x - 8)) - (Math.abs(b.z - 13) + Math.abs(b.x - 8)) : (a.x - b.x) || (a.z - b.z));
      const gap = span * .9 / Math.max(mine.length, 1);
      mine.forEach((p, i) => { p.truck = trucks[t]; p.s = k * span + i * gap; p.dur = gap * .96; });
    });
  }
  pieces.forEach(p => {
    const T = p.truck;
    p.lyHalf = p.tall ? Math.max(p.w, p.d) / 2 : p.h / 2;
    p.q0 = p.tall ? T.yawQ.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2)) : T.yawQ.clone();
    p.bed = T.bed.clone(); p.bed.y += .2 + p.lyHalf;
    p.top = new THREE.Vector3(p.x, p.y, p.z);
    p.yMax = Math.max(p.y + p.h / 2, p.bed.y) + 3.5;
    const ax = p.w >= p.d && p.w >= p.h ? new THREE.Vector3(1, 0, 0) : p.d >= p.h ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0);
    p.axis = ax.multiplyScalar(Math.max(p.w, p.h, p.d) * .38);
  });

  /* ---- Equipe: operários de capacete e colete ---- */
  const skinMs = [0xc68e62, 0x8d5a3b, 0xe0b48f, 0xa96f4a].map(c => new THREE.MeshStandardMaterial({ color: c, roughness: .8 }));
  const vestM = new THREE.MeshStandardMaterial({ color: 0xd4ff2a, emissive: 0x3a4a00, emissiveIntensity: .25, roughness: .6 });
  const vestO = new THREE.MeshStandardMaterial({ color: 0xff7a1a, emissive: 0x4a1a00, emissiveIntensity: .2, roughness: .6 });
  const shirtM = new THREE.MeshStandardMaterial({ color: 0x2e68ff, roughness: .85 });
  const pantsM = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: .9 });
  const hatW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .3 }), hatY = new THREE.MeshStandardMaterial({ color: 0xffd000, roughness: .3 });
  const headG = new THREE.SphereGeometry(.12, 14, 12), hatG = new THREE.SphereGeometry(.145, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), brimG = new THREE.CylinderGeometry(.18, .18, .02, 16), handG = new THREE.SphereGeometry(.05, 8, 6);
  const workers = [];
  function makeWorker(x, z, role, extra){
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const skin = skinMs[workers.length % skinMs.length];
    const leg = s => { const L = new THREE.Group(); L.position.set(0, .92, s * .1); g.add(L); mk(B1(.15, .88, .16), pantsM, 0, -.44, 0, L); mk(B1(.26, .1, .17), darkM, .05, -.87, 0, L); return L; };
    const arm = s => { const A = new THREE.Group(); A.position.set(0, 1.5, s * .26); g.add(A); mk(B1(.11, .56, .11), shirtM, 0, -.28, 0, A); mk(handG, skin, 0, -.6, 0, A); return A; };
    mk(B1(.26, .62, .44), role === 'op' ? vestO : vestM, 0, 1.24, 0, g);
    mk(B1(.2, .04, .45), new THREE.MeshStandardMaterial({ color: 0xdddddd, metalness: .6, roughness: .2 }), .03, 1.12, 0, g);
    mk(B1(.24, .14, .5), shirtM, 0, 1.5, 0, g);
    mk(headG, skin, 0, 1.72, 0, g);
    const hm = role === 'op' ? hatW : (workers.length % 2 ? hatY : hatW);
    mk(hatG, hm, 0, 1.76, 0, g); mk(brimG, hm, .04, 1.765, 0, g);
    const w = Object.assign({ g, legL: leg(-1), legR: leg(1), armL: arm(-1), armR: arm(1), role, target: new THREE.Vector3(x, 0, z), home: new THREE.Vector3(x, 0, z), phase: Math.random() * 6, speed: 1.25 + Math.random() * .35, face: Math.random() * 6, wait: Math.random() * 3, look: null }, extra || {});
    workers.push(w); return w;
  }
  trucks.forEach((T, i) => {
    makeWorker(T.op.x, T.op.z, 'op', { truck: T });
    makeWorker(T.bed.x + 2, T.bed.z + 3, 'rig', { truck: T, side: 1 });
    makeWorker(T.bed.x - 2, T.bed.z + 3, 'rig', { truck: T, side: -1 });
  });
  const WP = [[-27, -5], [-25, 6], [-28, 14], [-14, 14], [16, 22], [21, 4], [-4, 13], [20, -12], [-20, -13]].map(([x, z]) => new THREE.Vector3(x, 0, z));
  for (let i = 0; i < (mobile ? 2 : 4); i++) { const p = WP[i * 2 % WP.length]; makeWorker(p.x, p.z, 'walk'); }

  function updWorker(w, dt, time){
    const p = w.g.position;
    if (w.role === 'walk' && p.distanceTo(w.target) < .3) { w.wait -= dt; if (w.wait <= 0) { w.target.copy(WP[Math.floor(Math.random() * WP.length)]); w.wait = 2 + Math.random() * 5; } }
    const dx = w.target.x - p.x, dz = w.target.z - p.z, dist = Math.hypot(dx, dz);
    let walk = 0;
    if (dist > .3) { const st = Math.min(w.speed * dt * (dist > 6 ? 1.5 : 1), dist); p.x += dx / dist * st; p.z += dz / dist * st; w.faceT = Math.atan2(-dz, dx); w.phase += dt * w.speed * (dist > 6 ? 8 : 5.6); walk = 1; }
    else if (w.look) w.faceT = Math.atan2(-(w.look.z - p.z), w.look.x - p.x);
    if (w.faceT !== undefined) { let d = w.faceT - w.g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); w.g.rotation.y += d * Math.min(1, dt * 6); }
    w.walkK = (w.walkK || 0) + (walk - (w.walkK || 0)) * Math.min(1, dt * 8);
    const s = Math.sin(w.phase) * .6 * w.walkK;
    w.legL.rotation.z = s; w.legR.rotation.z = -s;
    p.y = Math.abs(Math.sin(w.phase)) * .045 * w.walkK;
    let aL = -s * .8, aR = s * .8;
    if (w.guide && !walk) { aL = 2.55 + Math.sin(time * 3.2 + w.phase) * .28; aR = 1.3 + Math.sin(time * 2.1) * .15; }
    else if (w.role === 'op' && !walk) { aL = aR = 1.05 + Math.sin(time * 1.7) * .05; }
    w.armL.rotation.z += (aL - w.armL.rotation.z) * Math.min(1, dt * 7);
    w.armR.rotation.z += (aR - w.armR.rotation.z) * Math.min(1, dt * 7);
  }

  /* ---- Loop ---- */
  let sp = 0, sc = 0, mx = 0, my = 0, smx = 0, smy = 0, vo = 0;
  addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; }, { passive: true });
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  // Trajetória da câmera: [momento 0-1, ângulo em radianos, distância, altura, altura do ponto que ela olha]
  const K = [[0, .62, 90, 9, 10], [.12, .55, 70, 16, 4.5], [.45, .15, 50, 13, 4], [.75, -.5, 42, 9, 4], [1, 1.1, 46, 6.5, 5]];
  // Curva contínua (spline) passando pelos pontos de K: a câmera não freia em cada ponto
  function camAt(t){
    const n = K.length; t = clamp(t, 0, 1);
    let i = 0; while (i < n - 2 && t > K[i + 1][0]) i++;
    const p0 = K[Math.max(i - 1, 0)], p1 = K[i], p2 = K[i + 1], p3 = K[Math.min(i + 2, n - 1)];
    const span = p2[0] - p1[0], u = clamp((t - p1[0]) / span, 0, 1), u2 = u * u, u3 = u2 * u;
    const out = [];
    for (let c = 1; c < 5; c++) {
      const m1 = (p2[c] - p0[c]) / ((p2[0] - p0[0]) || 1) * span;
      const m2 = (p3[c] - p1[c]) / ((p3[0] - p1[0]) || 1) * span;
      out.push((2 * u3 - 3 * u2 + 1) * p1[c] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[c] + (u3 - u2) * m2);
    }
    return out;
  }
  /* ---- Pós-processamento (acabamento de cinema) ----
     1. Render da cena com antisserrilhado
     2. Oclusão de ambiente (SAO): escurece cantos e encontros entre peças
     3. Brilho (bloom) suave só nos pontos mais claros
     4. Tratamento de cor: contraste, tom quente/frio, vinheta e grão
     Se a biblioteca não carregar, a cena é desenhada do jeito simples. */
  const AJUSTE = {
    // Valores calibrados: mais intensidade ou raio = manchas escuras borradas
    oclusao: { saoIntensity: .012, saoScale: 12, saoKernelRadius: 6, saoBias: 1.4, saoBlurRadius: 3, saoBlurStdDev: 1.5, saoBlurDepthCutoff: .001 },
    brilho: { forca: .16, raio: .55, limite: .9 },
  };
  const GradeShader = {
    uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; varying vec2 vUv;
      void main(){
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = dot(c, vec3(.2126, .7152, .0722));
        c = mix(vec3(l), c, 1.07);                                      // saturação
        c += vec3(.010, .005, -.008) * smoothstep(.25, .9, l);          // luzes mais quentes
        c += vec3(-.004, .0, .010) * (1.0 - smoothstep(.0, .3, l));     // sombras levemente frias
        vec2 d = vUv - .5; c *= 1.0 - dot(d, d) * .32;                  // vinheta
        c = LinearTosRGB(vec4(max(c, 0.0), 1.0)).rgb;
        c = c * 1.04 - .012;                                            // contraste
        float n = fract(sin(dot(vUv * uRes + fract(uTime) * 91.7, vec2(12.9898, 78.233))) * 43758.5453);
        c += (n - .5) * .016;                                           // grão de filme
        gl_FragColor = vec4(c, 1.0);
      }`,
  };
  let composer = null, saoPass = null, bloomPass = null, gradePass = null;
  try {
    if (THREE.EffectComposer && THREE.RenderPass && THREE.ShaderPass) {
      const tam = renderer.getDrawingBufferSize(new THREE.Vector2());
      const rt = (renderer.capabilities.isWebGL2 && THREE.WebGLMultisampleRenderTarget)
        ? new THREE.WebGLMultisampleRenderTarget(tam.x, tam.y, { format: THREE.RGBAFormat }) : undefined;
      if (rt) rt.samples = 4;
      composer = new THREE.EffectComposer(renderer, rt);
      composer.addPass(new THREE.RenderPass(scene, camera));
      if (THREE.SAOPass && !mobile) {
        saoPass = new THREE.SAOPass(scene, camera, false, true);
        Object.assign(saoPass.params, AJUSTE.oclusao);
        composer.addPass(saoPass);
      }
      if (THREE.UnrealBloomPass) {
        bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), AJUSTE.brilho.forca, AJUSTE.brilho.raio, AJUSTE.brilho.limite);
        composer.addPass(bloomPass);
      }
      gradePass = new THREE.ShaderPass(GradeShader);
      composer.addPass(gradePass);
    }
  } catch (e) { composer = null; }
  // Acesso pelo console do navegador para testar ajustes (ex.: OBRA3D.sao.params.saoIntensity = .06)
  window.OBRA3D = { sao: saoPass, brilho: bloomPass, cor: gradePass, renderer };

  function resize(){
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight; camera.fov = innerWidth < 640 ? 50 : 36; camera.updateProjectionMatrix();
    if (composer) { composer.setPixelRatio(dpr); composer.setSize(innerWidth, innerHeight); gradePass.uniforms.uRes.value.set(innerWidth, innerHeight); }
  }
  addEventListener('resize', resize); resize();
  const clock = new THREE.Clock(), tip = new THREE.Vector3(), hookP = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();

  // Suavização do scroll: com a rolagem com inércia ligada, suaviza menos para não atrasar
  const AMORT = (typeof lenis !== 'undefined' && lenis) ? .03 : .002;
  let quadro = 0, parado = 0, mediaDt = 1 / 60, ajusteEm = 0;
  // Oclusão de ambiente só com a página parada (custa caro durante o scroll); entra e sai suave
  let aoPermitido = !!saoPass, aoK = 0;

  function frame(){
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(clock.getDelta(), .05), time = clock.elapsedTime, k = reduce ? 1 : 1 - Math.pow(AMORT, dt);
    const mexendo = Math.abs(S.story - sp) > 1e-4 || Math.abs(S.cam - sc) > 1e-4 || Math.abs(mx - smx) > 1e-3 || Math.abs(my - smy) > 1e-3;
    sp += (S.story - sp) * k; sc += (S.cam - sc) * k;
    smx += (mx - smx) * Math.min(1, dt * 2.4); smy += (my - smy) * Math.min(1, dt * 2.4);
    grassTime.value = time;
    const p = sp;

    // Peças: carroceria → içamento → giro → descida
    let phase = 0, placed = 0;
    trucks.forEach(T => { T.active = null; });
    for (const q of pieces) {
      const t = clamp((p - q.s) / q.dur, 0, 1);
      if (t <= 0) { q.m.visible = false; continue; }
      q.m.visible = true; phase = Math.max(phase, q.phase);
      const m = q.m;
      if (t >= 1) { m.position.copy(q.top); m.quaternion.copy(q.qT); placed++; continue; }
      let rk = 0;
      if (t < .22) { const u = smooth(t / .22); m.position.copy(q.bed); m.position.y = lerp(q.bed.y, q.yMax, u); m.quaternion.copy(q.q0); }
      else if (t < .72) { rk = smooth((t - .22) / .5); m.position.set(lerp(q.bed.x, q.x, rk), q.yMax, lerp(q.bed.z, q.z, rk)); m.quaternion.copy(q.q0).slerp(q.qT, rk); }
      else { rk = 1; const u = easeOut((t - .72) / .28), sw = (1 - u) * .18; m.position.set(q.x + Math.sin(time * 2.4) * sw, lerp(q.yMax, q.y, u), q.z + Math.cos(time * 2) * sw); m.quaternion.copy(q.qT); }
      q.rk = rk; q.t = t;
      q.truck.active = q;
    }
    setChapter(placed === pieces.length ? NPH : phase);
    setObraProgresso(placed / pieces.length);

    // Lanças munck seguem a peça içada
    trucks.forEach(T => {
      const q = T.active;
      if (q) {
        const half = lerp(q.lyHalf, q.h / 2, q.rk);
        tip.set(q.m.position.x, q.m.position.y + half + 3.4, q.m.position.z);
      } else tip.copy(T.bed).add(e1.set(0, 4.2, 0));
      T.tip.lerp(tip, q ? .5 : .06);
      poseCrane(T, T.tip);
      const hy = q ? q.m.position.y + lerp(q.lyHalf, q.h / 2, q.rk) + 1.3 : T.tip.y - 1.6;
      hookP.set(T.tip.x, hy, T.tip.z); T.hook.position.copy(hookP);
      const ca = T.cable.geometry.attributes.position.array; ca[0] = T.tip.x; ca[1] = T.tip.y; ca[2] = T.tip.z; ca[3] = hookP.x; ca[4] = hookP.y + .3; ca[5] = hookP.z; T.cable.geometry.attributes.position.needsUpdate = true;
      if (q) {
        q.m.updateMatrixWorld();
        e1.copy(q.axis); q.m.localToWorld(e1); e2.copy(q.axis).negate(); q.m.localToWorld(e2);
        const ty = q.m.position.y + lerp(q.lyHalf, q.h / 2, q.rk); e1.y = Math.max(e1.y, ty - .05); e2.y = Math.max(e2.y, ty - .05);
        T.slings.geometry.attributes.position.array.set([hookP.x, hookP.y - .3, hookP.z, e1.x, e1.y, e1.z, hookP.x, hookP.y - .3, hookP.z, e2.x, e2.y, e2.z]);
        T.slings.geometry.attributes.position.needsUpdate = true; T.slings.visible = true;
      } else T.slings.visible = false;
    });

    // Equipe
    workers.forEach(w => {
      w.guide = false; w.look = null;
      if (w.role === 'rig') {
        const q = w.truck.active;
        if (q && q.t > .35) { w.target.set(q.x + w.side * 1.9, 0, q.z + (q.z > 12 ? -1.6 : 1.6)); w.look = q.m.position; w.guide = q.t > .6; }
        else if (q) { w.target.set(w.truck.bed.x + w.side * 1.8, 0, w.truck.bed.z + 2.6); w.look = q.m.position; }
        else w.target.copy(w.home);
      } else if (w.role === 'op') { w.look = w.truck.active ? w.truck.active.m.position : w.truck.tip; }
      updWorker(w, dt, time);
    });

    // Câmera
    const [th, r, hgt, ly] = camAt(sc);
    const rr = r * (innerWidth < 640 ? 1.35 : 1), T0 = th + smx * .1;
    camera.position.set(Math.sin(T0) * rr, hgt - smy * 2.5, Math.cos(T0) * rr + 3);
    camera.lookAt(0, ly, 3);
    const want = innerWidth > 1000 ? clamp((S.hero - .5) * 2, 0, 1) * .14 * (1 - S.after) : 0;
    vo += (want - vo) * .08;
    // No celular (tela em pé) a obra sobe um pouco no quadro, longe da legenda de baixo
    const vy = innerWidth < 640 && innerHeight > innerWidth ? innerHeight * .07 * clamp(S.story * 10, 0, 1) * (1 - S.after) : 0;
    if (vo > .002 || vy > 1) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * vo, vy, innerWidth, innerHeight); else camera.clearViewOffset();

    // Parado (sem scroll nem mouse) por mais de 1,5 s: desenha a 30 quadros/s
    // para sobrar fôlego para o vidro e o resto da página
    parado = mexendo ? 0 : parado + dt;
    quadro++;
    if (parado > 1.5 && quadro % 2) return;

    if (saoPass) {
      aoK += ((aoPermitido && parado > .25 ? 1 : 0) - aoK) * Math.min(1, dt * 5);
      saoPass.enabled = aoK > .02;
      saoPass.params.saoIntensity = AJUSTE.oclusao.saoIntensity * aoK;
    }
    if (composer) { gradePass.uniforms.uTime.value = time; composer.render(dt); }
    else renderer.render(scene, camera);

    // Resolução adaptativa: mede o tempo médio dos quadros e ajusta a cada ~2 s
    mediaDt += (dt - mediaDt) * .05;
    ajusteEm += dt;
    if (ajusteEm > 2 && parado < 1.5) {
      ajusteEm = 0;
      let novo = dpr;
      if (mediaDt > 1 / 42 && aoPermitido) { aoPermitido = false; mediaDt = 1 / 60; }   // lento: 1º tira a oclusão
      else if (mediaDt > 1 / 42 && dpr > DPR_MIN) novo = Math.max(DPR_MIN, dpr - .25);                  // depois reduz a resolução
      else if (mediaDt < 1 / 57 && dpr < DPR_MAX) novo = Math.min(DPR_MAX, dpr + .125);                 // folgado: melhora
      if (novo !== dpr) { dpr = novo; renderer.setPixelRatio(dpr); resize(); }
    }
  }
  frame();
})();
