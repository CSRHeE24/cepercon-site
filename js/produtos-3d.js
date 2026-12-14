/* =====================================================================
   CEPERCON — IMAGENS 3D DOS PRODUTOS
   ---------------------------------------------------------------------
   Gera uma imagem de cada peça (pilar, viga, placa...) no navegador,
   logo depois que a página abre, e coloca no cartão do produto.
   Cada cartão diz qual peça desenhar pelo "modelo" em js/config.js.

   Para mudar o formato de uma peça, edite a função com o nome dela
   dentro do objeto M (ex.: "pilar(g)", "escada(g)"). Medidas em metros.
   Para clarear ou escurecer as imagens: toneMappingExposure.
   ===================================================================== */
(function productRenders(){
  if (!window.THREE) return;
  const pics = [...document.querySelectorAll('.pic[data-model]')];
  if (!pics.length) return;
  function run(){
    let r;
    try { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch (e) { return; }
    const W = 720, H = 540;
    r.setPixelRatio(1); r.setSize(W, H, false); r.setClearColor(0x000000, 0);
    r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .72;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;

    // Concreto
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = 'rgb(212,208,200)'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 140; i++) { const px = Math.random() * 256, py = Math.random() * 256, rad = 6 + Math.random() * 40, a = .02 + Math.random() * .04;
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { const g = x.createRadialGradient(px + ox, py + oy, 0, px + ox, py + oy, rad);
        g.addColorStop(0, Math.random() < .5 ? `rgba(90,86,80,${a})` : `rgba(255,255,250,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px + ox - rad, py + oy - rad, rad * 2, rad * 2); } }
    const id = x.getImageData(0, 0, 256, 256), d = id.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * 14; d[i] += n; d[i + 1] += n; d[i + 2] += n; } x.putImageData(id, 0, 0);
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(60,56,52,${.2 + Math.random() * .4})`; x.beginPath(); x.arc(Math.random() * 256, Math.random() * 256, .3 + Math.random() * 1.1, 0, 7); x.fill(); }
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.encoding = THREE.sRGBEncoding; tex.anisotropy = r.capabilities.getMaxAnisotropy();
    const conc = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: .004, color: 0xd8d2c8, roughness: .9 });
    const conc2 = new THREE.MeshStandardMaterial({ map: tex, bumpMap: tex, bumpScale: .004, color: 0xc4bcaf, roughness: .92 });
    const wood = new THREE.MeshStandardMaterial({ color: 0x9a7650, roughness: .95 });
    const steel = new THREE.MeshStandardMaterial({ color: 0x8d949c, roughness: .4, metalness: .8 });
    const lineM = new THREE.LineBasicMaterial({ color: 0xffb300 });

    // Ajuda: UV do box em metros (textura não estica)
    // Caixa com bordas chanfradas e textura em metros
    function boxG(w, h, dd){
      const rr = Math.min(.025, Math.min(w, h, dd) * .2);
      const g = (THREE.RoundedBoxGeometry && rr > .004) ? new THREE.RoundedBoxGeometry(w, h, dd, 2, rr) : new THREE.BoxGeometry(w, h, dd);
      const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
        if (ax >= ay && ax >= az) uv.setXY(i, p.getZ(i) / 1.6, p.getY(i) / 1.6);
        else if (ay >= az) uv.setXY(i, p.getX(i) / 1.6, p.getZ(i) / 1.6);
        else uv.setXY(i, p.getX(i) / 1.6, p.getY(i) / 1.6);
      }
      return g;
    }
    const B = (w, h, dd, m, px, py, pz, p) => { const me = new THREE.Mesh(boxG(w, h, dd), m); me.position.set(px, py, pz); me.castShadow = me.receiveShadow = true; p.add(me); return me; };
    const EXT = (pts, depth, m, p, holes) => { const sh = new THREE.Shape(pts.map(q => new THREE.Vector2(q[0], q[1]))); (holes || []).forEach(h => sh.holes.push(h));
      const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelThickness: .008, bevelSize: .008, bevelSegments: 1, curveSegments: 28 });
      g.attributes.uv.array.forEach((v, i, a) => { a[i] = v / 1.6; });
      const me = new THREE.Mesh(g, m); me.castShadow = me.receiveShadow = true; p.add(me); return me; };
    const loop = (px, py, pz, p, ry) => { const t = new THREE.Mesh(new THREE.TorusGeometry(.07, .013, 8, 18, Math.PI), steel); t.position.set(px, py, pz); t.rotation.y = ry || 0; t.castShadow = true; p.add(t); };
    const bar = (px, py, pz, h, p) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(.016, .016, h, 8), steel); t.position.set(px, py, pz); t.castShadow = true; p.add(t); };
    const sleeper = (px, pz, len, p, alongX) => B(alongX ? len : .14, .1, alongX ? .14 : len, wood, px, .05, pz, p);
    const sling = (p, pts) => { const g = new THREE.BufferGeometry().setFromPoints(pts.map(q => new THREE.Vector3(...q))); p.add(new THREE.LineSegments(g, lineM)); };

    const M = {
      pilar(g){
        B(.4, 4, .4, conc, 0, 2, 0, g);
        EXT([[0, 0], [.34, .26], [.34, .55], [0, .55]], .4, conc, g).position.set(.2, 2.85, -.2);
        bar(-.1, 4.14, -.1, .28, g); bar(.1, 4.14, .1, .28, g);
        sleeper(-.7, 1.1, .7, g); sleeper(2.0, 1.1, .7, g);
        B(4, .4, .4, conc2, .65, .3, 1.1, g);
      },
      viga(g){
        sleeper(-1.8, -.25, 1.2, g); sleeper(1.8, -.25, 1.2, g);
        B(5, .6, .3, conc, 0, .4, 0, g); B(5, .6, .3, conc2, 0, .4, -.55, g);
        loop(-1.5, .7, 0, g); loop(1.5, .7, 0, g); loop(-1.5, .7, -.55, g); loop(1.5, .7, -.55, g);
      },
      placa(g){
        [-1.35, 1.35].forEach((px, k) => {
          B(.5, .15, .5, conc2, px, .075, 0, g);
          B(.3, 2.4, .08, conc2, px, 1.35, .085, g); B(.3, 2.4, .08, conc2, px, 1.35, -.085, g);
          B(.1, 2.4, .1, conc2, px + (k ? .1 : -.1), 1.35, 0, g);
        });
        for (let i = 0; i < 3; i++) B(2.62, .48, .07, conc, 0, .4 + i * .5, 0, g);
        B(2.62, .48, .07, conc, 0, 3.0, 0, g);
        loop(-.8, 3.24, 0, g); loop(.8, 3.24, 0, g);
        sling(g, [[-.8, 3.3, 0], [0, 4.1, 0], [.8, 3.3, 0], [0, 4.1, 0]]);
      },
      braco(g){
        B(.45, 3.4, .45, conc, 0, 1.7, 0, g);
        EXT([[0, 0], [.95, .35], [.95, .62], [0, .62]], .45, conc, g).position.set(.225, 2.4, -.225);
        EXT([[0, 0], [-.95, .35], [-.95, .62], [0, .62]], .45, conc, g).position.set(-.225, 2.4, -.225);
        B(1.5, .45, .3, conc2, 1.05, 3.245, 0, g);
        bar(-.1, 3.54, -.1, .28, g); bar(.1, 3.54, .1, .28, g);
      },
      sapata(g){
        B(1.6, .35, 1.6, conc2, 0, .175, 0, g);
        B(.9, .8, .17, conc, 0, .75, .365, g); B(.9, .8, .17, conc, 0, .75, -.365, g);
        B(.17, .8, .56, conc, .365, .75, 0, g); B(.17, .8, .56, conc, -.365, .75, 0, g);
      },
      escada(g){
        const n = 7, rr = .175, t = .28, pts = [[0, 0]];
        for (let i = 0; i < n; i++) { pts.push([i * t, (i + 1) * rr]); pts.push([(i + 1) * t, (i + 1) * rr]); }
        pts.push([n * t, n * rr - .34]); pts.push([.55, 0]);
        EXT(pts, 1.1, conc, g).position.set(-n * t / 2, 0, -.55);
        B(1.1, .2, 1.1, conc2, n * t / 2 + .55, n * rr - .1, 0, g);
      },
      terca(g){
        sleeper(-1.4, 0, 1.3, g); sleeper(1.4, 0, 1.3, g);
        [-.42, -.14, .14, .42].forEach((pz, i) => B(4, .2, .14, i % 2 ? conc2 : conc, 0, .2, pz, g));
        B(.12, .08, 1.0, wood, -1.4, .34, 0, g); B(.12, .08, 1.0, wood, 1.4, .34, 0, g);
        [-.28, 0, .28].forEach((pz, i) => B(4, .2, .14, i % 2 ? conc : conc2, .15, .48, pz, g));
      },
      laje(g){
        const mk = () => { const hs = []; [-.45, -.225, 0, .225, .45].forEach(hx => { const h = new THREE.Path(); h.absarc(hx, .1, .062, 0, Math.PI * 2, false); hs.push(h); }); return hs; };
        const prof = [[-.6, 0], [.6, 0], [.6, .2], [-.6, .2]];
        sleeper(0, -1.1, 1.4, g, true); sleeper(0, 1.1, 1.4, g, true);
        EXT(prof, 3.2, conc, g, mk()).position.set(0, .1, -1.6);
        B(1.4, .08, .12, wood, 0, .34, -1.1, g); B(1.4, .08, .12, wood, 0, .34, 1.1, g);
        EXT(prof, 3.2, conc2, g, mk()).position.set(0, .38, -1.6);
      },
    };

    pics.forEach(el => {
      const s = new THREE.Scene();
      s.add(new THREE.HemisphereLight(0xdfe8ff, 0x6a5e50, .55));
      const k = new THREE.DirectionalLight(0xffe6c8, 2.1); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -.0005; k.shadow.normalBias = .02; s.add(k, k.target);
      const rim = new THREE.DirectionalLight(0x9fc4ff, 1.1); rim.position.set(-7, 5, -6); s.add(rim);
      const ground = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .4 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; s.add(ground);
      const g = new THREE.Group(); s.add(g);
      (M[el.dataset.model] || M.pilar)(g);
      const box = new THREE.Box3().setFromObject(g), ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
      const R = Math.max(sz.x, sz.y, sz.z), rad = sz.length() / 2;
      const cam = new THREE.PerspectiveCamera(28, W / H, .05, 200);
      const dist = rad / Math.sin(14 * Math.PI / 180) * .8, az = .72, elv = .36;
      cam.position.set(ctr.x + Math.sin(az) * Math.cos(elv) * dist, ctr.y + Math.sin(elv) * dist, ctr.z + Math.cos(az) * Math.cos(elv) * dist);
      cam.lookAt(ctr);
      k.position.copy(ctr).add(new THREE.Vector3(5, 9, 6)); k.target.position.copy(ctr);
      const e = R * 1.1; Object.assign(k.shadow.camera, { left: -e, right: e, top: e, bottom: -e, near: .1, far: 60 }); k.shadow.camera.updateProjectionMatrix();
      r.render(s, cam);
      let url = r.domElement.toDataURL('image/webp', .9); if (url.indexOf('data:image/webp') !== 0) url = r.domElement.toDataURL('image/png');
      const img = new Image(); img.alt = el.dataset.alt || ''; img.decoding = 'async'; img.src = url;
      img.onload = () => { el.innerHTML = ''; el.appendChild(img); el.classList.add('ready'); };
      s.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    });
    r.dispose(); try { r.forceContextLoss(); } catch (e) {}
  }
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 1500 }); else setTimeout(run, 800);
})();
