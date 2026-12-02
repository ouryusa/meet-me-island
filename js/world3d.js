(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * Meet Me Island 3D 本格版ワールドエンジン（Three.js）
   * - 精密な3Dキャラクター（主人公アバター着せ替え対応・ホー博士・5人の動物住人）
   * - 島のランドマーク成長（強み発見で花畑・灯台・噴水広場・展望台・お祭り広場が3D出現）
   * - にじいろマーケット（おみせ）・3D花壇（種まき→成長→開花）・たからさがしスポット
   * - 海岸の波打ち際・ヤシの木・ランタン・夜の星空と月・リアル釣り＆虫取り
   */

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function pickWeighted(items, rareBoost, superRareBoost, timeId, forceRare) {
    const filtered = forceRare ? items.filter((it) => it.rarity !== 'normal') : items;
    const pool = filtered.length > 0 ? filtered : items;
    const weighted = pool.map((it) => {
      let w = 10;
      if (it.rarity === 'rare') w = 3.4 * (1 + rareBoost);
      if (it.rarity === 'super_rare') w = 1.5 * (1 + superRareBoost);
      if (timeId && it.bestTime === timeId) w *= 2.4;
      return { item: it, w };
    });
    const total = weighted.reduce((s, e) => s + e.w, 0);
    let r = Math.random() * total;
    for (const e of weighted) {
      r -= e.w;
      if (r <= 0) return e.item;
    }
    return weighted[0].item;
  }

  MMI.World3D = {
    container: null,
    state: null,
    callbacks: {},
    scene: null,
    camera: null,
    renderer: null,
    clock: null,
    _rafId: null,
    _initialized: false,

    // 3Dオブジェクト参照
    playerGroup: null,
    playerRig: null,
    playerAvatarGroup: null,
    toolMeshes: {},
    waterMesh: null,
    waterBaseY: null,
    foamRing: null,
    cloudGroups: [],
    lanternGlows: [],
    windowGlows: [],
    starGroup: null,
    moonMesh: null,
    bridgeGroup: null,
    brokenBridgeGroup: null,
    capeGroup: null,
    groveGroup: null,
    groveBlockGroup: null,
    landmarkGroups: {},
    lighthouseBeam: null,
    fountainWater: null,
    gardenPlotMeshes: [],
    treasureSpots: [],
    destRing: null,
    bobberGroup: null,
    fishLine: null,
    splashParticles: [],

    // 生き物・住人エンティティ
    fishes: [],
    bugs: [],
    treeSpots: [],
    residentMeshes: [],

    // 入力・移動状態
    keys: {},
    joystickVec: { x: 0, z: 0, mag: 0, active: false },
    sneakToggle: false,
    _lastFastTapAt: 0,
    moveTarget: null,
    playerPos: { x: 0, z: 6.5 },
    playerYaw: 0,
    stepPhase: 0,
    stepSoundCooldown: 0,
    netSwingTimer: 0,
    nearbyInteract: null,

    baitActiveOnWater: false,
    fishing: {
      phase: 'idle',
      targetFish: null,
      bobberPos: { x: 0, z: 0 },
      timer: 0,
      waitedSec: 0,
      nibblesLeft: 0,
      biteWindow: 0,
      progress: 35,
      tension: 15,
      thrashing: false,
      thrashTimer: 0
    },

    init(container, state, callbacks) {
      this.container = container;
      this.state = state;
      this.callbacks = callbacks || {};

      if (typeof global.THREE === 'undefined') {
        container.innerHTML = '<div style="padding:24px;text-align:center;">3Dライブラリの読み込みに失敗しました。ページを再読み込みしてください。</div>';
        return;
      }

      this.cleanup();
      this.buildScene();
      this.buildIslandGeometry();
      this.buildLandmarks();
      this.buildGardenPlots();
      this.buildPlayer();
      this.buildBobberAndLine();
      this.spawnTreasureSpots();
      this.syncUnlocksAndTheme();
      this.spawnInitialWildlife();
      this.bindInputs();

      this._initialized = true;
      this.clock = new THREE.Clock();
      this.animate();
    },

    cleanup() {
      if (this._rafId) cancelAnimationFrame(this._rafId);
      this._rafId = null;
      if (this.renderer && this.renderer.domElement && this.renderer.domElement.parentNode) {
        this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
      }
      if (this.renderer) {
        this.renderer.dispose();
      }
      this.fishes = [];
      this.bugs = [];
      this.treeSpots = [];
      this.residentMeshes = [];
      this.cloudGroups = [];
      this.splashParticles = [];
      this.lanternGlows = [];
      this.windowGlows = [];
      this.landmarkGroups = {};
      this.gardenPlotMeshes = [];
      this.treasureSpots = [];
    },

    buildScene() {
      const w = this.container.clientWidth || 960;
      const h = this.container.clientHeight || 540;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x88d4ff);
      this.scene.fog = new THREE.Fog(0xd8f3ff, 48, 120);

      this.camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 200);
      this.camera.position.set(0, 17, 25);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;

      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      const hemi = new THREE.HemisphereLight(0xfffdf5, 0x6cb87a, 0.9);
      this.scene.add(hemi);
      this.hemiLight = hemi;

      const sun = new THREE.DirectionalLight(0xfff5d6, 1.0);
      sun.position.set(22, 36, 20);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 105;
      const d = 38;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      this.scene.add(sun);
      this.sunLight = sun;

      // 夜のホタル
      this.fireflyGroup = new THREE.Group();
      const ffMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      for (let i = 0; i < 18; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), ffMat);
        dot.position.set(randRange(-12, 12), randRange(1.2, 3.8), randRange(-12, 12));
        dot.userData = { baseY: dot.position.y, phase: Math.random() * 10 };
        this.fireflyGroup.add(dot);
      }
      this.fireflyGroup.visible = false;
      this.scene.add(this.fireflyGroup);

      // 夜の星空＆月
      this.starGroup = new THREE.Group();
      const starMat = new THREE.MeshBasicMaterial({ color: 0xfff8d6 });
      for (let i = 0; i < 42; i++) {
        const s = new THREE.Mesh(new THREE.SphereGeometry(randRange(0.12, 0.24), 5, 5), starMat);
        const ang = Math.random() * Math.PI * 2;
        const rad = randRange(36, 68);
        s.position.set(Math.cos(ang) * rad, randRange(20, 38), Math.sin(ang) * rad - 18);
        this.starGroup.add(s);
      }
      this.moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(2.6, 16, 14),
        new THREE.MeshBasicMaterial({ color: 0xfff4bd })
      );
      this.moonMesh.position.set(-24, 28, -48);
      this.starGroup.add(this.moonMesh);
      this.starGroup.visible = false;
      this.scene.add(this.starGroup);
    },

    buildIslandGeometry() {
      // 1. 広がる青い海
      const waterGeo = new THREE.PlaneGeometry(180, 180, 36, 36);
      waterGeo.rotateX(-Math.PI / 2);
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x34b7dc,
        roughness: 0.22,
        metalness: 0.08,
        flatShading: true
      });
      this.waterMesh = new THREE.Mesh(waterGeo, waterMat);
      this.waterMesh.position.y = -0.45;
      this.waterMesh.receiveShadow = true;
      this.scene.add(this.waterMesh);

      const posAttr = waterGeo.attributes.position;
      this.waterBaseY = new Float32Array(posAttr.count);
      for (let i = 0; i < posAttr.count; i++) {
        this.waterBaseY[i] = posAttr.getY(i);
      }

      // 海岸の白い波打ち際リング
      const foamGeo = new THREE.RingGeometry(16.0, 17.6, 48);
      foamGeo.rotateX(-Math.PI / 2);
      this.foamRing = new THREE.Mesh(
        foamGeo,
        new THREE.MeshBasicMaterial({ color: 0xe6fbff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      this.foamRing.position.y = -0.34;
      this.scene.add(this.foamRing);

      // 2. 本島の砂浜（柔らかな2段海岸）
      const sandMat = new THREE.MeshStandardMaterial({ color: 0xfce4a6, roughness: 0.92 });
      const mainSand = new THREE.Mesh(new THREE.CylinderGeometry(15.8, 17.5, 1.0, 44), sandMat);
      mainSand.position.set(0, -0.45, 0);
      mainSand.receiveShadow = true;
      this.scene.add(mainSand);

      // 砂浜の貝殻＆ヒトデ
      const shellColors = [0xffc2d1, 0xfff5e4, 0xffa67a, 0xc3e8ff];
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + 0.2;
        const rad = randRange(13.6, 15.0);
        const sx = Math.cos(ang) * rad;
        const sz = Math.sin(ang) * rad;
        if (Math.abs(sx) < 2.2 && sz > 12) continue;
        const shell = new THREE.Mesh(
          new THREE.ConeGeometry(0.18, 0.22, 6),
          new THREE.MeshStandardMaterial({ color: shellColors[i % shellColors.length], roughness: 0.6 })
        );
        shell.position.set(sx, 0.12, sz);
        shell.rotation.set(0.4, ang, 0.3);
        this.scene.add(shell);
      }

      // 3. 本島の緑の草地（やわらかい立体縁取り＋中央広場）
      const grassMat = new THREE.MeshStandardMaterial({ color: 0x7fd264, roughness: 0.88 });
      const grassRim = new THREE.Mesh(new THREE.CylinderGeometry(13.2, 14.0, 0.35, 40), new THREE.MeshStandardMaterial({ color: 0x6ec154, roughness: 0.9 }));
      grassRim.position.set(0, -0.02, 0);
      grassRim.receiveShadow = true;
      this.scene.add(grassRim);

      const mainGrass = new THREE.Mesh(new THREE.CylinderGeometry(12.8, 13.4, 0.65, 40), grassMat);
      mainGrass.position.set(0, 0.1, 0);
      mainGrass.receiveShadow = true;
      this.scene.add(mainGrass);

      // 石畳の小道（ぬくもりのある敷石風）
      const pathMat = new THREE.MeshStandardMaterial({ color: 0xf0d9a8, roughness: 0.94 });
      const stoneAccentMat = new THREE.MeshStandardMaterial({ color: 0xe3c78e, roughness: 0.92 });
      const pathPoints = [
        [0, 1.5, 2.4], [0, 4.5, 1.75], [0, 7.6, 1.65], [0, 10.6, 1.6], [0, 13.0, 1.5],
        [-3.2, 1.5, 1.45], [-6.2, 1.8, 1.45], [-7.4, -1.2, 1.5], [-5.2, 4.8, 1.35],
        [3.5, 1.5, 1.45], [7.0, 1.8, 1.45], [10.4, 2.0, 1.4],
        [0, -1.2, 1.8], [0, -7.8, 1.35], [0, -10.5, 1.35]
      ];
      pathPoints.forEach(([px, pz, r], idx) => {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.08, 0.09, 18), idx % 2 === 0 ? pathMat : stoneAccentMat);
        disc.position.set(px, 0.43, pz);
        disc.receiveShadow = true;
        this.scene.add(disc);
      });

      // 4. 南の木のさんばし（ランタン＆ロープ杭つき）
      this.buildPier();

      // 5. ホー博士の木のおうち＆精密3Dフクロウ
      this.buildOwlHouse(0, -4.8);

      // 5.5 にじいろマーケット（おみせ：西側）
      this.buildMarketShop(-8.0, -4.6);

      // 6. 道具・島づくり作業台（東側）
      this.buildWorkbench(6.8, -2.8);

      // 6.5 島の3D住人たち（5人）
      this.buildResidents();

      // 7. 森の木々（広葉樹＋海辺のヤシの木＋低木）
      const forestTrees = [
        [-10.4, -1.6], [-6.2, -8.4], [-10.6, 2.8], [-9.2, 6.2],
        [-2.8, 9.6], [9.2, -6.2], [9.6, 6.2], [5.4, -8.6]
      ];
      forestTrees.forEach(([tx, tz]) => {
        const mesh = this.addCuteTree(tx, tz, randRange(0.95, 1.12), false);
        this.treeSpots.push({ x: tx, z: tz, area: 'any', mesh, shakeTimer: 0, cooldown: 0 });
      });

      // 海辺のヤシの木
      this.addPalmTree(-12.2, 7.5);
      this.addPalmTree(11.8, 7.2);

      // 島の木のベンチ＆ランタン4本＆低木
      this.addWoodenBench(2.8, 4.2, -0.4);
      this.addWoodenBench(-3.2, 1.2, 0.35);
      this.addLantern(2.2, 10.6);
      this.addLantern(-2.2, 10.6);
      this.addLantern(-5.0, -3.2);
      this.addLantern(4.8, -2.0);
      [[-4.2, -6.4], [4.4, -5.8], [8.8, 0.2], [-8.6, 0.6], [7.2, 8.2], [-7.4, 8.4]].forEach(([bx, bz]) => {
        this.addBush(bx, bz);
      });

      // 可愛い花々
      const flowerColors = [0xff7eb6, 0xffd447, 0xff8f66, 0x99d6ff, 0xffffff, 0xc084fc];
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2 + 0.25;
        const rad = 5.4 + (i % 4) * 1.85;
        const fx = Math.cos(ang) * rad;
        const fz = Math.sin(ang) * rad;
        if (Math.hypot(fx, fz + 4.8) < 3.6 || Math.hypot(fx - 6.8, fz + 2.8) < 2.6 || Math.hypot(fx + 8.0, fz + 4.6) < 3.0) continue;
        this.addFlower(fx, fz, flowerColors[i % flowerColors.length]);
      }

      // 8. 東の橋＆ひみつの岬
      this.buildEastBridgeAndCape();

      // 9. 北の坂道＆きらめきの大樹
      this.buildNorthGrove();

      // 10. ふわふわ3D雲
      for (let i = 0; i < 7; i++) {
        const cg = this.createCloud();
        cg.position.set(-36 + i * 13, 15.5 + (i % 3) * 2.5, -26 + (i % 2) * 14);
        this.scene.add(cg);
        this.cloudGroups.push(cg);
      }

      // 11. クリック移動先マーカー
      const ringGeo = new THREE.RingGeometry(0.42, 0.7, 24);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe46b, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
      this.destRing = new THREE.Mesh(ringGeo, ringMat);
      this.destRing.position.y = 0.5;
      this.destRing.visible = false;
      this.scene.add(this.destRing);
    },

    buildPier() {
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xb97a45, roughness: 0.85 });
      const woodMat2 = new THREE.MeshStandardMaterial({ color: 0xc98a52, roughness: 0.85 });
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c4c26, roughness: 0.9 });
      const pierGroup = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.24, 0.96), i % 2 === 0 ? woodMat : woodMat2);
        plank.position.set(0, 0.35, 13.8 + i * 1.05);
        plank.castShadow = true;
        plank.receiveShadow = true;
        pierGroup.add(plank);
      }
      [[-1.55, 14.8], [1.55, 14.8], [-1.55, 19.0], [1.55, 19.0]].forEach(([px, pz], idx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 2.0, 10), darkWoodMat);
        post.position.set(px, -0.1, pz);
        post.castShadow = true;
        pierGroup.add(post);
        // ロープの巻き
        const rope = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.04, 6, 12), new THREE.MeshStandardMaterial({ color: 0xe6cf9c }));
        rope.rotation.x = Math.PI / 2;
        rope.position.set(px, 0.72, pz);
        pierGroup.add(rope);
        // 先端の杭にランタン
        if (idx === 3) {
          const glow = new THREE.Mesh(
            new THREE.CylinderGeometry(0.14, 0.14, 0.28, 8),
            new THREE.MeshStandardMaterial({ color: 0xfff1b8, emissive: 0xffb733, emissiveIntensity: 0.35 })
          );
          glow.position.set(px, 1.08, pz);
          pierGroup.add(glow);
          this.lanternGlows.push(glow);
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.16, 8), darkWoodMat);
          cap.position.set(px, 1.28, pz);
          pierGroup.add(cap);
        }
      });
      // 釣り用バケツ
      const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.36, 10), new THREE.MeshStandardMaterial({ color: 0x5ca6d6, roughness: 0.6 }));
      bucket.position.set(-1.15, 0.64, 18.2);
      bucket.castShadow = true;
      pierGroup.add(bucket);

      this.scene.add(pierGroup);
    },

    addWoodenBench(x, z, rotY) {
      const g = new THREE.Group();
      const wood = new THREE.MeshStandardMaterial({ color: 0xb97b45, roughness: 0.85 });
      const dark = new THREE.MeshStandardMaterial({ color: 0x7b4e29, roughness: 0.9 });
      const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 0.65), wood);
      seat.position.y = 0.48;
      seat.castShadow = true;
      g.add(seat);
      const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.42, 0.12), wood);
      back.position.set(0, 0.82, -0.26);
      back.rotation.x = -0.15;
      back.castShadow = true;
      g.add(back);
      [[-0.75, 0], [0.75, 0]].forEach(([lx]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.54), dark);
        leg.position.set(lx, 0.24, 0);
        g.add(leg);
      });
      g.position.set(x, 0.42, z);
      g.rotation.y = rotY || 0;
      this.scene.add(g);
    },

    addLantern(x, z) {
      const g = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.75, 8), new THREE.MeshStandardMaterial({ color: 0x5a4636, roughness: 0.85 }));
      pole.position.y = 0.88;
      pole.castShadow = true;
      g.add(pole);
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.36, 0.32),
        new THREE.MeshStandardMaterial({ color: 0xfff5cc, emissive: 0xffb833, emissiveIntensity: 0.3 })
      );
      bulb.position.y = 1.85;
      g.add(bulb);
      this.lanternGlows.push(bulb);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.24, 4), new THREE.MeshStandardMaterial({ color: 0x433529 }));
      roof.position.y = 2.15;
      roof.rotation.y = Math.PI / 4;
      g.add(roof);
      g.position.set(x, 0.42, z);
      this.scene.add(g);
    },

    addBush(x, z) {
      const g = new THREE.Group();
      const mat1 = new THREE.MeshStandardMaterial({ color: 0x4ea850, roughness: 0.85 });
      const mat2 = new THREE.MeshStandardMaterial({ color: 0x67bf62, roughness: 0.85 });
      [[0, 0.42, 0, 0.56], [-0.36, 0.34, 0.18, 0.38], [0.36, 0.35, -0.14, 0.4]].forEach(([bx, by, bz, r], i) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), i === 0 ? mat1 : mat2);
        m.position.set(bx, by, bz);
        m.castShadow = true;
        g.add(m);
      });
      // 小さな実や花
      const berryMat = new THREE.MeshStandardMaterial({ color: 0xff8fab });
      [[-0.2, 0.72, 0.32], [0.24, 0.65, 0.35]].forEach(([fx, fy, fz]) => {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), berryMat);
        b.position.set(fx, fy, fz);
        g.add(b);
      });
      g.position.set(x, 0.42, z);
      this.scene.add(g);
    },

    addPalmTree(x, z) {
      const g = new THREE.Group();
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0xb07c4f, roughness: 0.9 });
      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.22 - i * 0.018, 0.28 - i * 0.018, 0.75, 8), trunkMat);
        seg.position.set(i * 0.14, 0.35 + i * 0.66, 0);
        seg.rotation.z = -0.14;
        seg.castShadow = true;
        g.add(seg);
      }
      const leafMat = new THREE.MeshStandardMaterial({ color: 0x4db55c, roughness: 0.75 });
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 1.75), leafMat);
        leaf.position.set(0.6 + Math.sin(ang) * 0.75, 3.45, Math.cos(ang) * 0.75);
        leaf.rotation.y = ang;
        leaf.rotation.x = 0.38;
        leaf.castShadow = true;
        g.add(leaf);
      }
      // ヤシの実
      const cocoMat = new THREE.MeshStandardMaterial({ color: 0x7a4c28 });
      [[0.45, 3.2, 0.2], [0.75, 3.18, -0.18]].forEach(([cx, cy, cz]) => {
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), cocoMat);
        c.position.set(cx, cy, cz);
        g.add(c);
      });
      g.position.set(x, 0.08, z);
      this.scene.add(g);
    },

    addCuteTree(x, z, scale, isSakura) {
      const g = new THREE.Group();
      const s = scale || 1.0;

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32 * s, 0.48 * s, 2.2 * s, 10),
        new THREE.MeshStandardMaterial({ color: 0x935d36, roughness: 0.9 })
      );
      trunk.position.y = 1.1 * s;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      g.add(trunk);

      const leafColor = isSakura ? 0xff9ec7 : 0x4ab04a;
      const leafColor2 = isSakura ? 0xffb8d7 : 0x64c65c;
      const leafColor3 = isSakura ? 0xffd1e5 : 0x7dd46d;
      const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.78 });
      const leafMat2 = new THREE.MeshStandardMaterial({ color: leafColor2, roughness: 0.78 });
      const leafMat3 = new THREE.MeshStandardMaterial({ color: leafColor3, roughness: 0.78 });

      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.5 * s, 14, 12), leafMat);
      c1.position.set(0, 2.85 * s, 0);
      c1.castShadow = true;
      g.add(c1);

      const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.08 * s, 12, 10), leafMat2);
      c2.position.set(-0.85 * s, 2.48 * s, 0.45 * s);
      c2.castShadow = true;
      g.add(c2);

      const c3 = new THREE.Mesh(new THREE.SphereGeometry(1.05 * s, 12, 10), leafMat2);
      c3.position.set(0.85 * s, 2.52 * s, -0.35 * s);
      c3.castShadow = true;
      g.add(c3);

      const c4 = new THREE.Mesh(new THREE.SphereGeometry(0.85 * s, 10, 8), leafMat3);
      c4.position.set(0.1 * s, 3.65 * s, 0.2 * s);
      c4.castShadow = true;
      g.add(c4);

      if (!isSakura) {
        const fruitMat = new THREE.MeshStandardMaterial({ color: 0xff6262, roughness: 0.35 });
        [[0.75, 2.25, 0.98], [-0.68, 2.65, 0.92]].forEach(([fx, fy, fz]) => {
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.19 * s, 8, 8), fruitMat);
          fruit.position.set(fx * s, fy * s, fz * s);
          g.add(fruit);
        });
      }

      g.position.set(x, 0.4, z);
      this.scene.add(g);
      return g;
    },

    addFlower(x, z, hexColor) {
      const g = new THREE.Group();
      const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.36, 6),
        new THREE.MeshStandardMaterial({ color: 0x3b8c3b })
      );
      stem.position.y = 0.18;
      g.add(stem);

      const petalMat = new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.55 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 7), petalMat);
        p.scale.y = 0.5;
        p.position.set(Math.cos(a) * 0.12, 0.36, Math.sin(a) * 0.12);
        g.add(p);
      }

      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xffe45e })
      );
      center.position.y = 0.39;
      g.add(center);

      g.position.set(x, 0.42, z);
      this.scene.add(g);
      return g;
    },

    // ---- ホー博士のおうち＆精密3Dフクロウ ----
    buildOwlHouse(x, z) {
      const g = new THREE.Group();
      // 石の基礎
      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(2.35, 2.5, 0.35, 20),
        new THREE.MeshStandardMaterial({ color: 0xc9c2b2, roughness: 0.92 })
      );
      base.position.y = 0.18;
      g.add(base);

      // まるっこい塗り壁
      const wall = new THREE.Mesh(
        new THREE.CylinderGeometry(2.12, 2.26, 2.25, 20),
        new THREE.MeshStandardMaterial({ color: 0xf7ebd2, roughness: 0.84 })
      );
      wall.position.y = 1.32;
      wall.castShadow = true;
      wall.receiveShadow = true;
      g.add(wall);

      // 緑のとんがり屋根＋縁取り
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.95, 2.15, 20),
        new THREE.MeshStandardMaterial({ color: 0x459f67, roughness: 0.72 })
      );
      roof.position.y = 3.38;
      roof.castShadow = true;
      g.add(roof);

      const chimney = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 1.1, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xc96b53, roughness: 0.85 })
      );
      chimney.position.set(-1.15, 3.6, -0.5);
      chimney.castShadow = true;
      g.add(chimney);

      // アーチ付きドア＋ドアノブ
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.98, 1.4, 0.22),
        new THREE.MeshStandardMaterial({ color: 0x8f5732, roughness: 0.8 })
      );
      door.position.set(0, 0.95, 2.12);
      g.add(door);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf6c95e }));
      knob.position.set(0.32, 0.92, 2.26);
      g.add(knob);

      // 光る丸窓2つ
      [-1.38, 1.38].forEach((wx) => {
        const frame = new THREE.Mesh(
          new THREE.TorusGeometry(0.34, 0.06, 8, 16),
          new THREE.MeshStandardMaterial({ color: 0x7c4c29 })
        );
        frame.position.set(wx, 1.48, 1.72);
        frame.rotation.y = wx < 0 ? -0.55 : 0.55;
        g.add(frame);

        const glass = new THREE.Mesh(
          new THREE.CircleGeometry(0.31, 14),
          new THREE.MeshStandardMaterial({ color: 0xfff3c4, emissive: 0xffb347, emissiveIntensity: 0.25 })
        );
        glass.position.set(wx * 0.99, 1.48, 1.7);
        glass.rotation.y = wx < 0 ? -0.55 : 0.55;
        g.add(glass);
        this.windowGlows.push(glass);
      });

      // 精密3Dホー博士（羽角・ハート顔・丸メガネ・翼・蝶ネクタイ・博士帽）
      const owl = new THREE.Group();
      const brownMat = new THREE.MeshStandardMaterial({ color: 0x845b3f, roughness: 0.8 });
      const darkBrownMat = new THREE.MeshStandardMaterial({ color: 0x65432c, roughness: 0.82 });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xf9eedb, roughness: 0.78 });

      const body = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 14), brownMat);
      body.scale.set(1.02, 1.18, 0.95);
      body.position.y = 0.72;
      body.castShadow = true;
      owl.add(body);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), creamMat);
      belly.scale.set(1, 1.1, 0.75);
      belly.position.set(0, 0.62, 0.34);
      owl.add(belly);

      // 左右の翼
      const wingL = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), darkBrownMat);
      wingL.scale.set(0.45, 1.35, 0.85);
      wingL.position.set(-0.56, 0.68, 0.02);
      wingL.rotation.z = 0.22;
      owl.add(wingL);

      const wingR = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), darkBrownMat);
      wingR.scale.set(0.45, 1.35, 0.85);
      wingR.position.set(0.56, 0.68, 0.02);
      wingR.rotation.z = -0.22;
      owl.add(wingR);
      owl.userData.wingL = wingL;
      owl.userData.wingR = wingR;

      // 頭＆羽角＆フェイスディスク
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 14), brownMat);
      head.position.y = 1.42;
      head.castShadow = true;
      owl.add(head);

      [-0.3, 0.3].forEach((ex) => {
        const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 8), darkBrownMat);
        tuft.position.set(ex, 1.82, 0.02);
        tuft.rotation.z = ex < 0 ? 0.35 : -0.35;
        owl.add(tuft);

        const disc = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), creamMat);
        disc.scale.set(1, 1, 0.45);
        disc.position.set(ex * 0.62, 1.45, 0.38);
        owl.add(disc);

        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: 0x222026 }));
        pupil.position.set(ex * 0.62, 1.45, 0.47);
        owl.add(pupil);

        const spec = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        spec.position.set(ex * 0.62 - 0.025, 1.48, 0.53);
        owl.add(spec);

        // 丸メガネ
        const glassRim = new THREE.Mesh(
          new THREE.TorusGeometry(0.14, 0.022, 8, 16),
          new THREE.MeshStandardMaterial({ color: 0xd49c3d, metalness: 0.4, roughness: 0.3 })
        );
        glassRim.position.set(ex * 0.62, 1.45, 0.5);
        owl.add(glassRim);
      });

      // くちばし
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0xf09d2c }));
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 1.32, 0.5);
      owl.add(beak);

      // 蝶ネクタイ
      const tieMat = new THREE.MeshStandardMaterial({ color: 0x3b9c79 });
      [-0.1, 0.1].forEach((tx) => {
        const bow = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 6), tieMat);
        bow.rotation.z = tx < 0 ? -Math.PI / 2 : Math.PI / 2;
        bow.position.set(tx, 1.02, 0.48);
        owl.add(bow);
      });

      // 博士帽＋タッセル
      const hatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.16, 12), new THREE.MeshStandardMaterial({ color: 0x2f4362 }));
      hatBase.position.y = 1.88;
      owl.add(hatBase);
      const hatTop = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.08, 0.78), new THREE.MeshStandardMaterial({ color: 0x3a5278 }));
      hatTop.position.y = 1.98;
      hatTop.rotation.y = Math.PI / 4;
      owl.add(hatTop);
      const tassel = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshStandardMaterial({ color: 0xf6c945 }));
      tassel.position.set(0.42, 1.82, 0.1);
      owl.add(tassel);

      owl.position.set(1.65, 0.15, 2.35);
      owl.rotation.y = -0.35;
      g.add(owl);
      this.owlMesh = owl;

      g.position.set(x, 0.4, z);
      this.scene.add(g);
    },

    // ---- 新施設：にじいろマーケット（おみせ） ----
    buildMarketShop(x, z) {
      const g = new THREE.Group();
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xc2864d, roughness: 0.85 });
      const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff8eb, roughness: 0.85 });
      const stripeA = new THREE.MeshStandardMaterial({ color: 0xe86f5c, roughness: 0.7 });
      const stripeB = new THREE.MeshStandardMaterial({ color: 0xfffdf5, roughness: 0.75 });

      // カウンター
      const counter = new THREE.Mesh(new THREE.BoxGeometry(3.1, 1.0, 1.4), creamMat);
      counter.position.y = 0.5;
      counter.castShadow = true;
      counter.receiveShadow = true;
      g.add(counter);

      const top = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.16, 1.56), woodMat);
      top.position.y = 1.06;
      top.castShadow = true;
      g.add(top);

      // 4本の柱
      [[-1.4, -0.58], [1.4, -0.58], [-1.4, 0.58], [1.4, 0.58]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.35, 8), woodMat);
        post.position.set(px, 1.18, pz);
        post.castShadow = true;
        g.add(post);
      });

      // ストライプの屋根テント
      for (let i = 0; i < 6; i++) {
        const tile = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 1.9), i % 2 === 0 ? stripeA : stripeB);
        tile.position.set(-1.45 + i * 0.58, 2.45, 0.05);
        tile.rotation.x = 0.18;
        tile.castShadow = true;
        g.add(tile);
      }

      // 陳列された可愛い商品（りんご・花ポット・コイン瓶）
      const appleMat = new THREE.MeshStandardMaterial({ color: 0xff5e5e, roughness: 0.35 });
      [[-0.9, 1.24, 0.25], [-0.65, 1.24, 0.32], [-0.78, 1.24, 0.05]].forEach(([ax, ay, az]) => {
        const a = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), appleMat);
        a.position.set(ax, ay, az);
        g.add(a);
      });
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0xd97b54 }));
      pot.position.set(0.85, 1.24, 0.15);
      g.add(pot);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshStandardMaterial({ color: 0xff8fb6 }));
      fl.position.set(0.85, 1.46, 0.15);
      g.add(fl);
      const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.32, 10), new THREE.MeshStandardMaterial({ color: 0xf7cf46, roughness: 0.3 }));
      jar.position.set(0.1, 1.28, 0.15);
      g.add(jar);

      g.position.set(x, 0.4, z);
      g.rotation.y = 0.42;
      this.scene.add(g);
    },

    buildWorkbench(x, z) {
      const g = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 0.24, 1.35),
        new THREE.MeshStandardMaterial({ color: 0xd99b5e, roughness: 0.78 })
      );
      top.position.y = 0.96;
      top.castShadow = true;
      g.add(top);

      [[-0.9, -0.48], [0.9, -0.48], [-0.9, 0.48], [0.9, 0.48]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.11, 0.96, 8),
          new THREE.MeshStandardMaterial({ color: 0x8c5830 })
        );
        leg.position.set(lx, 0.48, lz);
        g.add(leg);
      });

      // 設計図の巻物＆金づち
      const blueprint = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.04, 0.52),
        new THREE.MeshStandardMaterial({ color: 0x62a8e5, roughness: 0.6 })
      );
      blueprint.position.set(-0.4, 1.1, 0.08);
      blueprint.rotation.y = 0.18;
      g.add(blueprint);

      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.46, 6), new THREE.MeshStandardMaterial({ color: 0x8f5732 }));
      handle.rotation.z = Math.PI / 2;
      handle.position.set(0.55, 1.13, 0.1);
      g.add(handle);
      const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.24), new THREE.MeshStandardMaterial({ color: 0x6e7885, metalness: 0.4 }));
      hammerHead.position.set(0.76, 1.15, 0.1);
      g.add(hammerHead);

      // 看板
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 0.68, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xffe27a, roughness: 0.55 })
      );
      sign.position.set(0, 1.62, -0.55);
      g.add(sign);

      g.position.set(x, 0.4, z);
      this.scene.add(g);
    },

    // ---- 精密3D住人たち（5人：両腕・靴・しっぽ・服・耳ディテールつき） ----
    buildResidents() {
      const list = MMI.RESIDENTS || [];
      list.forEach((res) => {
        const g = new THREE.Group();

        // 足元の影
        const shadow = new THREE.Mesh(
          new THREE.CircleGeometry(0.64, 16),
          new THREE.MeshBasicMaterial({ color: 0x204030, transparent: true, opacity: 0.24 })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.04;
        g.add(shadow);

        const bodyMat = new THREE.MeshStandardMaterial({ color: res.bodyColor, roughness: 0.8 });
        const shirtMat = new THREE.MeshStandardMaterial({ color: res.shirtColor, roughness: 0.72 });
        const accentMat = new THREE.MeshStandardMaterial({ color: res.accentColor || 0xf6d167, roughness: 0.68 });
        const shoeMat = new THREE.MeshStandardMaterial({ color: 0x564336, roughness: 0.8 });

        // 足＆くつ
        [-0.18, 0.18].forEach((lx) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.34, 8), bodyMat);
          leg.position.set(lx, 0.22, 0);
          g.add(leg);
          const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), shoeMat);
          shoe.scale.set(0.95, 0.65, 1.35);
          shoe.position.set(lx, 0.1, 0.05);
          g.add(shoe);
        });

        // 服の胴体（やわらかいAライン）
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 0.72, 14), shirtMat);
        torso.position.y = 0.72;
        torso.castShadow = true;
        g.add(torso);

        // 首元のスカーフ／バンダナ／エプロン
        const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.08, 8, 16), accentMat);
        scarf.rotation.x = Math.PI / 2;
        scarf.position.y = 1.04;
        g.add(scarf);

        // 両腕
        const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.46, 8), bodyMat);
        armL.position.set(-0.43, 0.82, 0.04);
        armL.rotation.z = 0.32;
        armL.castShadow = true;
        g.add(armL);

        const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.46, 8), bodyMat);
        armR.position.set(0.43, 0.82, 0.04);
        armR.rotation.z = -0.32;
        armR.castShadow = true;
        g.add(armR);

        // 動物ごとの尻尾
        const tail = new THREE.Mesh(
          res.id === 'mike' || res.id === 'ren'
            ? new THREE.CylinderGeometry(0.07, 0.14, 0.58, 8)
            : new THREE.SphereGeometry(0.16, 8, 8),
          bodyMat
        );
        tail.position.set(0, 0.56, -0.44);
        if (res.id === 'mike' || res.id === 'ren') {
          tail.rotation.x = -0.85;
          tail.position.set(0, 0.64, -0.52);
        }
        g.add(tail);

        // 頭
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.49, 16, 14), bodyMat);
        head.position.y = 1.48;
        head.castShadow = true;
        g.add(head);

        // 動物ごとの特徴的な耳＆ディテール
        if (res.id === 'ganta') {
          [-0.36, 0.36].forEach((ex) => {
            const ear = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bodyMat);
            ear.position.set(ex, 1.88, 0);
            g.add(ear);
            const inner = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0xd4a074 }));
            inner.position.set(ex, 1.88, 0.1);
            g.add(inner);
          });
        } else if (res.id === 'mike') {
          [-0.28, 0.28].forEach((ex) => {
            const ear = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.38, 8), bodyMat);
            ear.position.set(ex, 1.94, 0);
            ear.rotation.z = ex < 0 ? 0.22 : -0.22;
            g.add(ear);
            const inner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0xf7a8b8 }));
            inner.position.set(ex, 1.92, 0.08);
            inner.rotation.z = ex < 0 ? 0.22 : -0.22;
            g.add(inner);
          });
        } else if (res.id === 'koharu') {
          // ウサギの長い耳＋花飾り
          [-0.2, 0.2].forEach((ex) => {
            const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.64, 10), bodyMat);
            ear.position.set(ex, 2.15, 0);
            ear.rotation.z = ex < 0 ? 0.14 : -0.14;
            ear.castShadow = true;
            g.add(ear);
            const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.44, 8), new THREE.MeshStandardMaterial({ color: 0xf8b8cc }));
            inner.position.set(ex, 2.14, 0.07);
            inner.rotation.z = ex < 0 ? 0.14 : -0.14;
            g.add(inner);
          });
          const flowerPin = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), accentMat);
          flowerPin.position.set(0.32, 1.82, 0.22);
          g.add(flowerPin);
        } else if (res.id === 'ren') {
          // キツネの大きな三角耳
          [-0.3, 0.3].forEach((ex) => {
            const ear = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.46, 8), bodyMat);
            ear.position.set(ex, 1.98, 0);
            ear.rotation.z = ex < 0 ? 0.26 : -0.26;
            g.add(ear);
            const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 6), new THREE.MeshStandardMaterial({ color: 0xfff2df }));
            inner.position.set(ex, 1.95, 0.09);
            inner.rotation.z = ex < 0 ? 0.26 : -0.26;
            g.add(inner);
          });
        } else {
          // イヌの垂れ耳
          [-0.45, 0.45].forEach((ex) => {
            const ear = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0xa67242, roughness: 0.85 }));
            ear.scale.set(0.62, 1.48, 0.82);
            ear.position.set(ex, 1.42, 0.05);
            g.add(ear);
          });
        }

        // 目（ハイライト付き）＋ほっぺ＋口元＋鼻
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0x232026 });
        const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const cheekMat = new THREE.MeshStandardMaterial({ color: 0xff9eb2, roughness: 0.8 });
        [-0.17, 0.17].forEach((ex) => {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), eyeMat);
          eye.position.set(ex, 1.52, 0.44);
          g.add(eye);
          const gl = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), whiteMat);
          gl.position.set(ex - 0.02, 1.545, 0.495);
          g.add(gl);
          const ch = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), cheekMat);
          ch.scale.set(1.2, 0.7, 0.5);
          ch.position.set(ex * 1.65, 1.4, 0.41);
          g.add(ch);
        });

        const snout = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfff3e2 }));
        snout.scale.set(1.25, 0.85, 0.9);
        snout.position.set(0, 1.36, 0.44);
        g.add(snout);

        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshStandardMaterial({ color: res.id === 'koharu' ? 0xee8da4 : 0x3e2a1e }));
        nose.position.set(0, 1.41, 0.56);
        g.add(nose);

        // 未クリア時の頭上キラキラマーカー
        const marker = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.22, 0),
          new THREE.MeshStandardMaterial({ color: 0xffd447, emissive: 0xf59e0b, emissiveIntensity: 0.55 })
        );
        marker.position.set(0, 2.68, 0);
        g.add(marker);

        g.position.set(res.pos.x, 0.42, res.pos.z);
        this.scene.add(g);
        this.residentMeshes.push({ res, group: g, marker, armL, armR, tail });
      });
    },

    // ---- 強み発見で島に建つ5つの3D成長ランドマーク ----
    buildLandmarks() {
      this.landmarkGroups = {};

      // 1. 虹色の花畑＆ガゼボ（kindness）
      const gFlower = new THREE.Group();
      const archMat = new THREE.MeshStandardMaterial({ color: 0xfffaf0, roughness: 0.7 });
      [-1.1, 1.1].forEach((px) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 2.0, 8), archMat);
        pillar.position.set(px, 1.0, 0);
        pillar.castShadow = true;
        gFlower.add(pillar);
      });
      const arch = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.1, 8, 18, Math.PI), archMat);
      arch.position.set(0, 2.0, 0);
      gFlower.add(arch);
      const colors = [0xff6b9d, 0xffd166, 0x6ce5b1, 0x64b5f6, 0xc084fc, 0xff9a62];
      for (let i = 0; i < 16; i++) {
        const fx = -2.2 + (i % 4) * 1.45 + randRange(-0.2, 0.2);
        const fz = -1.6 + Math.floor(i / 4) * 1.1 + randRange(-0.2, 0.2);
        const fl = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshStandardMaterial({ color: colors[i % colors.length] }));
        fl.scale.y = 0.55;
        fl.position.set(fx, 0.32, fz);
        gFlower.add(fl);
      }
      gFlower.position.set(-7.6, 0.42, 7.2);
      gFlower.visible = false;
      this.scene.add(gFlower);
      this.landmarkGroups.flower_garden = gFlower;

      // 2. 海辺の白い灯台（perseverance）
      const gLight = new THREE.Group();
      const towerW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
      const towerR = new THREE.MeshStandardMaterial({ color: 0xe65c53, roughness: 0.65 });
      for (let i = 0; i < 4; i++) {
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.88 - i * 0.12, 1.0 - i * 0.12, 1.15, 16), i % 2 === 0 ? towerW : towerR);
        seg.position.y = 0.58 + i * 1.12;
        seg.castShadow = true;
        gLight.add(seg);
      }
      const lamp = new THREE.Mesh(
        new THREE.CylinderGeometry(0.5, 0.5, 0.72, 12),
        new THREE.MeshStandardMaterial({ color: 0xfff5b8, emissive: 0xffca3a, emissiveIntensity: 0.9 })
      );
      lamp.position.y = 5.05;
      gLight.add(lamp);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.85, 14), towerR);
      roof.position.y = 5.82;
      gLight.add(roof);

      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(1.4, 8.5, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfff3a8, transparent: true, opacity: 0.24, side: THREE.DoubleSide })
      );
      beam.rotation.z = Math.PI / 2;
      beam.position.set(4.2, 5.05, 0);
      const beamPivot = new THREE.Group();
      beamPivot.add(beam);
      gLight.add(beamPivot);
      this.lighthouseBeam = beamPivot;

      gLight.position.set(-10.8, 0.15, 10.6);
      gLight.visible = false;
      this.scene.add(gLight);
      this.landmarkGroups.lighthouse = gLight;

      // 3. みんなの噴水広場（planning）
      const gFountain = new THREE.Group();
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe7e1d3, roughness: 0.8 });
      const poolRim = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 1.9, 0.5, 20), stoneMat);
      poolRim.position.y = 0.25;
      poolRim.castShadow = true;
      gFountain.add(poolRim);
      const poolWater = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.44, 20), new THREE.MeshStandardMaterial({ color: 0x52d1f7, roughness: 0.2 }));
      poolWater.position.y = 0.34;
      gFountain.add(poolWater);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.4, 12), stoneMat);
      col.position.y = 0.95;
      gFountain.add(col);
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.35, 0.32, 16), stoneMat);
      bowl.position.y = 1.65;
      gFountain.add(bowl);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0xd9f7ff, transparent: true, opacity: 0.78 }));
      jet.position.y = 2.15;
      gFountain.add(jet);
      this.fountainWater = jet;

      gFountain.position.set(0, 0.42, 1.4);
      gFountain.visible = false;
      this.scene.add(gFountain);
      this.landmarkGroups.fountain_plaza = gFountain;

      // 4. 星空の展望台（careful_observe）
      const gObs = new THREE.Group();
      const obsWall = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.65, 2.0, 16), new THREE.MeshStandardMaterial({ color: 0xf4f1ea, roughness: 0.8 }));
      obsWall.position.y = 1.0;
      obsWall.castShadow = true;
      gObs.add(obsWall);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.52, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: 0x4b74b8, roughness: 0.5 }));
      dome.position.y = 2.0;
      gObs.add(dome);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.6, 10), new THREE.MeshStandardMaterial({ color: 0xf0c24b, metalness: 0.35 }));
      scope.rotation.z = -0.7;
      scope.position.set(1.0, 2.75, 0.3);
      gObs.add(scope);

      gObs.position.set(8.6, 0.42, -7.8);
      gObs.visible = false;
      this.scene.add(gObs);
      this.landmarkGroups.observatory = gObs;

      // 5. お祭り広場＆ちょうちんやぐら（courage）
      const gFest = new THREE.Group();
      const stage = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 2.6), new THREE.MeshStandardMaterial({ color: 0xc27b43, roughness: 0.85 }));
      stage.position.y = 0.25;
      gFest.add(stage);
      [[-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), new THREE.MeshStandardMaterial({ color: 0xd94848 }));
        post.position.set(px, 1.5, pz);
        gFest.add(post);
      });
      const lanternColors = [0xff6b6b, 0xffd93d, 0x6bcb77, 0x4d96ff];
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const ch = new THREE.Mesh(
          new THREE.SphereGeometry(0.24, 10, 8),
          new THREE.MeshStandardMaterial({ color: lanternColors[i], emissive: lanternColors[i], emissiveIntensity: 0.4 })
        );
        ch.scale.y = 1.25;
        ch.position.set(Math.cos(a) * 1.1, 2.45, Math.sin(a) * 1.1);
        gFest.add(ch);
      }
      gFest.position.set(8.6, 0.42, 7.6);
      gFest.visible = false;
      this.scene.add(gFest);
      this.landmarkGroups.festival_stage = gFest;
    },

    // ---- 3D花壇（3つの区画：種→芽→つぼみ→開花） ----
    buildGardenPlots() {
      const basePos = [
        { x: -5.6, z: 6.4 },
        { x: -4.0, z: 6.4 },
        { x: -2.4, z: 6.4 }
      ];
      this.gardenPlotMeshes = [];
      const frameMat = new THREE.MeshStandardMaterial({ color: 0x9b643b, roughness: 0.9 });
      const soilMat = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.95 });

      basePos.forEach((p, idx) => {
        const g = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.24, 1.3), frameMat);
        box.position.y = 0.12;
        box.castShadow = true;
        g.add(box);

        const soil = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.26, 1.12), soilMat);
        soil.position.y = 0.13;
        g.add(soil);

        const plantHolder = new THREE.Group();
        plantHolder.position.y = 0.26;
        g.add(plantHolder);

        g.position.set(p.x, 0.42, p.z);
        this.scene.add(g);
        this.gardenPlotMeshes.push({ index: idx, pos: p, group: g, plantHolder });
      });
    },

    syncGardenPlots() {
      if (!this.state || !this.gardenPlotMeshes.length) return;
      const plots = this.state.gardenPlots || [];
      this.gardenPlotMeshes.forEach((pm, idx) => {
        while (pm.plantHolder.children.length > 0) {
          pm.plantHolder.remove(pm.plantHolder.children[0]);
        }
        const plot = plots[idx];
        if (!plot || !plot.seedId) return;
        const seedDef = (MMI.CONFIG.FLOWER_SEEDS || []).find((s) => s.id === plot.seedId);
        const col = seedDef ? seedDef.colorHex : 0xff7aa2;
        const need = seedDef ? seedDef.waterNeed : 2;
        const stage = plot.watered >= need ? 2 : plot.watered >= 1 ? 1 : 0;

        const stemMat = new THREE.MeshStandardMaterial({ color: 0x4ca84c });
        if (stage === 0) {
          // 小さな双葉
          const sprout = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), stemMat);
          sprout.scale.set(1.3, 0.5, 0.8);
          sprout.position.y = 0.12;
          pm.plantHolder.add(sprout);
        } else if (stage === 1) {
          // つぼみ
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 6), stemMat);
          stem.position.y = 0.24;
          pm.plantHolder.add(stem);
          const bud = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshStandardMaterial({ color: col }));
          bud.position.y = 0.52;
          pm.plantHolder.add(bud);
        } else {
          // 満開の花3本！
          [[-0.22, -0.1], [0.22, 0.08], [0, 0.2]].forEach(([ox, oz]) => {
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.65, 6), stemMat);
            stem.position.set(ox, 0.32, oz);
            pm.plantHolder.add(stem);
            const bloom = new THREE.Mesh(
              new THREE.SphereGeometry(0.22, 10, 8),
              new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.18 })
            );
            bloom.scale.y = 0.68;
            bloom.position.set(ox, 0.68, oz);
            pm.plantHolder.add(bloom);
          });
        }
      });
    },

    // ---- たからさがしスポット（島にキラキラ出現） ----
    spawnTreasureSpots() {
      this.treasureSpots.forEach((sp) => this.scene.remove(sp.mesh));
      this.treasureSpots = [];

      const candidates = [
        { x: -11.4, z: 4.4 },
        { x: 11.2, z: -2.4 },
        { x: -3.8, z: -10.2 },
        { x: 6.2, z: 11.2 },
        { x: -10.2, z: -7.6 },
        { x: 24.0, z: 4.5, requireUnlock: 'east_bridge' },
        { x: -2.5, z: -22.5, requireUnlock: 'north_grove' }
      ];

      const valid = candidates.filter((c) => !c.requireUnlock || MMI.Storage.hasUnlock(this.state, c.requireUnlock));
      const picked = valid.sort(() => Math.random() - 0.5).slice(0, 3);

      picked.forEach((pos) => {
        const g = new THREE.Group();
        const mound = new THREE.Mesh(
          new THREE.ConeGeometry(0.45, 0.22, 10),
          new THREE.MeshStandardMaterial({ color: 0xdfb878, roughness: 0.9 })
        );
        mound.position.y = 0.1;
        g.add(mound);

        const star = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 0),
          new THREE.MeshStandardMaterial({ color: 0xfff07a, emissive: 0xf59e0b, emissiveIntensity: 0.8 })
        );
        star.position.y = 0.62;
        g.add(star);

        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.38, 0.54, 16),
          new THREE.MeshBasicMaterial({ color: 0xffe46b, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.05;
        g.add(ring);

        g.position.set(pos.x, 0.42, pos.z);
        this.scene.add(g);
        this.treasureSpots.push({ x: pos.x, z: pos.z, mesh: g, star, ring, dug: false });
      });
    },

    buildEastBridgeAndCape() {
      this.brokenBridgeGroup = new THREE.Group();
      const darkWood = new THREE.MeshStandardMaterial({ color: 0x7d4f2d, roughness: 0.95 });
      const p1 = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.22, 2.2), darkWood);
      p1.position.set(13.6, 0.35, 2.0);
      p1.rotation.z = -0.18;
      this.brokenBridgeGroup.add(p1);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.5, 8), new THREE.MeshStandardMaterial({ color: 0xe66a5c }));
      post.position.set(12.7, 1.0, 2.0);
      this.brokenBridgeGroup.add(post);
      this.scene.add(this.brokenBridgeGroup);

      this.bridgeGroup = new THREE.Group();
      const bridgeWood = new THREE.MeshStandardMaterial({ color: 0xc9884c, roughness: 0.8 });
      for (let i = 0; i < 6; i++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.25, 2.7), bridgeWood);
        plank.position.set(13.2 + i * 1.05, 0.42 + Math.sin((i / 5) * Math.PI) * 0.28, 2.0);
        plank.castShadow = true;
        plank.receiveShadow = true;
        this.bridgeGroup.add(plank);
      }
      [-1.2, 1.2].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, 0.16), darkWood);
        rail.position.set(15.8, 1.25, 2.0 + rz);
        this.bridgeGroup.add(rail);
      });
      this.scene.add(this.bridgeGroup);

      this.capeGroup = new THREE.Group();
      const capeSand = new THREE.Mesh(
        new THREE.CylinderGeometry(7.2, 8.2, 0.95, 28),
        new THREE.MeshStandardMaterial({ color: 0xfce6a8, roughness: 0.9 })
      );
      capeSand.position.set(24.5, -0.42, 2.0);
      capeSand.receiveShadow = true;
      this.capeGroup.add(capeSand);

      const capeGrass = new THREE.Mesh(
        new THREE.CylinderGeometry(5.5, 6.1, 0.55, 24),
        new THREE.MeshStandardMaterial({ color: 0x6ec96b, roughness: 0.85 })
      );
      capeGrass.position.set(24.5, 0.12, 2.0);
      capeGrass.receiveShadow = true;
      this.capeGroup.add(capeGrass);

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.95, 0),
        new THREE.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x0ea5e9, emissiveIntensity: 0.45, roughness: 0.2 })
      );
      crystal.position.set(26.5, 1.5, -0.5);
      crystal.castShadow = true;
      this.capeGroup.add(crystal);
      this.capeCrystal = crystal;

      this.scene.add(this.capeGroup);
    },

    buildNorthGrove() {
      this.groveBlockGroup = new THREE.Group();
      const logMat = new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.9 });
      [-1.0, 0, 1.0].forEach((bx) => {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 1.2, 10), logMat);
        log.position.set(bx, 0.9, -12.6);
        this.groveBlockGroup.add(log);
      });
      this.scene.add(this.groveBlockGroup);

      this.groveGroup = new THREE.Group();
      const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6dec8, roughness: 0.9 });
      for (let i = 0; i < 4; i++) {
        const step = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.28, 1.3), stoneMat);
        step.position.set(0, 0.38, -12.8 - i * 1.45);
        step.receiveShadow = true;
        this.groveGroup.add(step);
      }

      const groveSand = new THREE.Mesh(
        new THREE.CylinderGeometry(7.6, 8.6, 0.95, 28),
        new THREE.MeshStandardMaterial({ color: 0xfbe3a1, roughness: 0.92 })
      );
      groveSand.position.set(0, -0.42, -23.5);
      groveSand.receiveShadow = true;
      this.groveGroup.add(groveSand);

      const groveGrass = new THREE.Mesh(
        new THREE.CylinderGeometry(6.5, 7.0, 0.62, 26),
        new THREE.MeshStandardMaterial({ color: 0x8ee07b, roughness: 0.85 })
      );
      groveGrass.position.set(0, 0.1, -23.5);
      groveGrass.receiveShadow = true;
      this.groveGroup.add(groveGrass);

      this.scene.add(this.groveGroup);

      const tBig = this.addCuteTree(0, -25.2, 1.75, true);
      const tLeft = this.addCuteTree(-4.2, -22.2, 1.05, true);
      const tRight = this.addCuteTree(4.2, -22.2, 1.05, true);
      this.treeSpots.push({ x: 0, z: -25.2, area: 'grove', mesh: tBig, shakeTimer: 0, cooldown: 0 });
      this.treeSpots.push({ x: -4.2, z: -22.2, area: 'grove', mesh: tLeft, shakeTimer: 0, cooldown: 0 });
      this.treeSpots.push({ x: 4.2, z: -22.2, area: 'grove', mesh: tRight, shakeTimer: 0, cooldown: 0 });

      [[-2.4, -20.5, 0xff7eb6], [2.4, -20.5, 0xffd447], [-3.2, -24.5, 0xa78bfa], [3.2, -24.5, 0x38bdf8]].forEach(([fx, fz, col]) => {
        this.addFlower(fx, fz, col);
      });
    },

    createCloud() {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
      [[0, 0, 0, 1.65], [1.4, -0.2, 0.2, 1.25], [-1.35, -0.15, -0.2, 1.3]].forEach(([cx, cy, cz, r]) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), mat);
        m.position.set(cx, cy, cz);
        g.add(m);
      });
      return g;
    },

    // ---- 本格3D主人公アバター（着せ替え対応・両腕・髪・スニーカー・リュック） ----
    buildPlayer() {
      this.playerGroup = new THREE.Group();
      this.playerRig = new THREE.Group();

      const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.68, 16),
        new THREE.MeshBasicMaterial({ color: 0x204030, transparent: true, opacity: 0.24 })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.04;
      this.playerGroup.add(shadowDisc);

      // アバター外見ホルダー（着せ替えでここだけ再構築）
      this.playerAvatarGroup = new THREE.Group();
      this.playerRig.add(this.playerAvatarGroup);

      // 右手ピボット（道具を持つ）
      this.handPivot = new THREE.Group();
      this.handPivot.position.set(0.46, 1.02, 0.14);

      // ① 3D釣りざお
      const rodGroup = new THREE.Group();
      this.rodStick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.058, 2.35, 8),
        new THREE.MeshStandardMaterial({ color: 0x9b6238, roughness: 0.65 })
      );
      this.rodStick.rotation.x = Math.PI * 0.34;
      this.rodStick.position.set(0, 0.55, 0.95);
      rodGroup.add(this.rodStick);
      const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), new THREE.MeshStandardMaterial({ color: 0xd9e2ec, metalness: 0.5 }));
      reel.rotation.z = Math.PI / 2;
      reel.position.set(0.06, 0.12, 0.25);
      rodGroup.add(reel);
      this.handPivot.add(rodGroup);
      this.toolMeshes.rod = rodGroup;

      // ② 3D虫あみ
      const netGroup = new THREE.Group();
      this.netStick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.038, 0.05, 1.8, 8),
        new THREE.MeshStandardMaterial({ color: 0xb07542, roughness: 0.7 })
      );
      this.netStick.rotation.x = Math.PI * 0.32;
      this.netStick.position.set(0, 0.45, 0.72);
      netGroup.add(this.netStick);

      this.netRim = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.05, 8, 18),
        new THREE.MeshStandardMaterial({ color: 0x3b9c79, roughness: 0.5 })
      );
      this.netRim.position.set(0, 0.92, 1.62);
      this.netRim.rotation.x = Math.PI * 0.35;
      netGroup.add(this.netRim);

      const netBag = new THREE.Mesh(
        new THREE.ConeGeometry(0.44, 0.85, 12, 1, true),
        new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.62, side: THREE.DoubleSide })
      );
      netBag.position.set(0, 0.7, 1.9);
      netBag.rotation.x = Math.PI * 0.85;
      netGroup.add(netBag);
      this.handPivot.add(netGroup);
      this.toolMeshes.net = netGroup;

      this.playerRig.add(this.handPivot);
      this.playerGroup.add(this.playerRig);
      this.playerGroup.position.set(this.playerPos.x, 0.42, this.playerPos.z);
      this.scene.add(this.playerGroup);

      this.refreshPlayerAvatar();
    },

    refreshPlayerAvatar() {
      if (!this.playerAvatarGroup) return;
      while (this.playerAvatarGroup.children.length > 0) {
        this.playerAvatarGroup.remove(this.playerAvatarGroup.children[0]);
      }

      const av = (this.state && this.state.avatar) || {};
      const opts = MMI.CONFIG.AVATAR_OPTIONS || {};
      const hairOpt = (opts.hairColors || []).find((x) => x.id === av.hairId) || { three: 0x5a3d2b };
      const shirtOpt = (opts.shirtColors || []).find((x) => x.id === av.shirtId) || { three: 0x3b9c79 };
      const hatOpt = (opts.hatColors || []).find((x) => x.id === av.hatColorId) || { three: 0xf27f5c };
      const bagOpt = (opts.bagColors || []).find((x) => x.id === av.bagColorId) || { three: 0xc78a4b };
      const hatStyle = av.hatStyle || 'cap';

      const skinMat = new THREE.MeshStandardMaterial({ color: 0xffe2c6, roughness: 0.72 });
      const hairMat = new THREE.MeshStandardMaterial({ color: hairOpt.three, roughness: 0.8 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: shirtOpt.three, roughness: 0.7 });
      const pantsMat = new THREE.MeshStandardMaterial({ color: 0x455870, roughness: 0.82 });
      const shoeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
      const hatMat = new THREE.MeshStandardMaterial({ color: hatOpt.three, roughness: 0.68 });
      const bagMat = new THREE.MeshStandardMaterial({ color: bagOpt.three, roughness: 0.78 });

      // 両足（ピボット付き＋スニーカー）
      const makeLeg = (xOff) => {
        const pivot = new THREE.Group();
        pivot.position.set(xOff, 0.52, 0);
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.11, 0.42, 10), pantsMat);
        leg.position.y = -0.2;
        leg.castShadow = true;
        pivot.add(leg);
        const shoe = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), shoeMat);
        shoe.scale.set(0.95, 0.62, 1.38);
        shoe.position.set(0, -0.42, 0.06);
        pivot.add(shoe);
        return pivot;
      };
      this.legL = makeLeg(-0.19);
      this.legR = makeLeg(0.19);
      this.playerAvatarGroup.add(this.legL);
      this.playerAvatarGroup.add(this.legR);

      // 胴体（えり＆ボタンつきパーカー）
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.76, 16), shirtMat);
      body.position.y = 0.88;
      body.castShadow = true;
      this.playerAvatarGroup.add(body);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.075, 8, 16), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 1.24;
      this.playerAvatarGroup.add(collar);

      // 背中のリュック
      const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.24), bagMat);
      backpack.position.set(0, 0.92, -0.36);
      backpack.castShadow = true;
      this.playerAvatarGroup.add(backpack);
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.08), new THREE.MeshStandardMaterial({ color: 0xf7e3be }));
      pocket.position.set(0, 0.82, -0.48);
      this.playerAvatarGroup.add(pocket);

      // 両腕（歩くときにスイング！）
      const makeArm = (xOff) => {
        const pivot = new THREE.Group();
        pivot.position.set(xOff, 1.15, 0);
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.36, 8), shirtMat);
        sleeve.position.y = -0.18;
        sleeve.castShadow = true;
        pivot.add(sleeve);
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), skinMat);
        hand.position.y = -0.38;
        pivot.add(hand);
        return pivot;
      };
      this.armL = makeArm(-0.42);
      this.armR = makeArm(0.42);
      this.playerAvatarGroup.add(this.armL);
      this.playerAvatarGroup.add(this.armR);

      // 頭＆髪型（後ろ髪・サイド・前髪）
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.52, 18, 16), skinMat);
      head.position.y = 1.66;
      head.castShadow = true;
      this.playerAvatarGroup.add(head);

      const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.555, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
      backHair.position.set(0, 1.70, -0.05);
      backHair.rotation.x = -0.25;
      backHair.castShadow = true;
      this.playerAvatarGroup.add(backHair);

      // 前髪の毛束
      [-0.22, 0, 0.22].forEach((bx, idx) => {
        const bang = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), hairMat);
        bang.scale.set(1.0, 0.72, 0.6);
        bang.position.set(bx, 1.92 - (idx === 1 ? 0.02 : 0.05), 0.42);
        this.playerAvatarGroup.add(bang);
      });

      // 目（ハイライト入り）＆ほっぺ＆笑顔
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x262f3b });
      const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const cheekMat = new THREE.MeshStandardMaterial({ color: 0xff9eb2 });
      [-0.18, 0.18].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), eyeMat);
        eye.position.set(ex, 1.63, 0.47);
        this.playerAvatarGroup.add(eye);
        const catchLight = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), whiteMat);
        catchLight.position.set(ex - 0.022, 1.655, 0.53);
        this.playerAvatarGroup.add(catchLight);
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), cheekMat);
        cheek.scale.set(1.2, 0.7, 0.5);
        cheek.position.set(ex * 1.55, 1.52, 0.45);
        this.playerAvatarGroup.add(cheek);
      });
      const smile = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 6, 12, Math.PI), new THREE.MeshStandardMaterial({ color: 0x9b5a46 }));
      smile.rotation.z = Math.PI;
      smile.position.set(0, 1.49, 0.5);
      this.playerAvatarGroup.add(smile);

      // 帽子バリエーション
      if (hatStyle === 'cap') {
        const crown = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hatMat);
        crown.position.y = 1.76;
        crown.castShadow = true;
        this.playerAvatarGroup.add(crown);
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.64, 0.07, 16), hatMat);
        brim.position.set(0, 1.77, 0.18);
        this.playerAvatarGroup.add(brim);
      } else if (hatStyle === 'straw') {
        const strawMat = new THREE.MeshStandardMaterial({ color: 0xf4d484, roughness: 0.85 });
        const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.86, 0.07, 20), strawMat);
        brim.position.y = 1.84;
        this.playerAvatarGroup.add(brim);
        const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.54, 0.34, 16), strawMat);
        crown.position.y = 2.02;
        crown.castShadow = true;
        this.playerAvatarGroup.add(crown);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.54, 0.1, 16), hatMat);
        band.position.y = 1.92;
        this.playerAvatarGroup.add(band);
      } else if (hatStyle === 'beret') {
        const beret = new THREE.Mesh(new THREE.SphereGeometry(0.58, 16, 12), hatMat);
        beret.scale.set(1.08, 0.42, 1.05);
        beret.position.set(0.06, 2.06, -0.02);
        beret.rotation.z = -0.18;
        beret.castShadow = true;
        this.playerAvatarGroup.add(beret);
      } else if (hatStyle === 'ribbon') {
        [-0.14, 0.14].forEach((rx) => {
          const loop = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), hatMat);
          loop.scale.set(1.2, 0.75, 0.5);
          loop.position.set(0.28 + rx, 2.1, 0.08);
          loop.rotation.z = rx < 0 ? 0.25 : -0.25;
          this.playerAvatarGroup.add(loop);
        });
      }
    },

    buildBobberAndLine() {
      this.bobberGroup = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: 0xff4d4d, roughness: 0.3 })
      );
      const bot = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 12, 10, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
      );
      this.bobberGroup.add(top);
      this.bobberGroup.add(bot);

      const rippleGeo = new THREE.RingGeometry(0.3, 0.5, 20);
      rippleGeo.rotateX(-Math.PI / 2);
      this.bobberRipple = new THREE.Mesh(
        rippleGeo,
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
      );
      this.bobberRipple.position.y = 0.02;
      this.bobberGroup.add(this.bobberRipple);

      this.bobberGroup.visible = false;
      this.scene.add(this.bobberGroup);

      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, 0)
      ]);
      this.fishLine = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 })
      );
      this.fishLine.visible = false;
      this.scene.add(this.fishLine);
    },

    syncLandmarks() {
      if (!this.state) return;
      const foundStrengthIds = new Set((this.state.zukanPages || []).map((p) => p.strengthId));
      (MMI.CONFIG.ISLAND_LANDMARKS || []).forEach((lm) => {
        const g = this.landmarkGroups[lm.id];
        if (g) g.visible = foundStrengthIds.has(lm.strengthId);
      });
    },

    syncUnlocksAndTheme() {
      if (!this.state || !this.scene) return;
      const slot = MMI.Storage.getCurrentTimeSlot(this.state);
      this.scene.background = new THREE.Color(slot.skyHex);
      this.scene.fog = new THREE.Fog(slot.fogHex, 48, 120);
      if (this.sunLight) {
        this.sunLight.color.setHex(slot.sunHex);
        this.sunLight.intensity = slot.sunIntensity;
      }
      if (this.hemiLight) {
        this.hemiLight.intensity = slot.hemiIntensity;
      }
      const isNight = slot.id === 'night';
      const isWarmLit = slot.id === 'evening' || isNight;
      if (this.fireflyGroup) this.fireflyGroup.visible = isNight;
      if (this.starGroup) this.starGroup.visible = isNight;

      this.lanternGlows.forEach((m) => {
        if (m.material) m.material.emissiveIntensity = isWarmLit ? 1.15 : 0.15;
      });
      this.windowGlows.forEach((m) => {
        if (m.material) m.material.emissiveIntensity = isWarmLit ? 0.95 : 0.12;
      });

      const hasBridge = MMI.Storage.hasUnlock(this.state, 'east_bridge');
      const hasGrove = MMI.Storage.hasUnlock(this.state, 'north_grove');
      const hasRod2 = MMI.Storage.hasUnlock(this.state, 'rod_lv2');
      const hasNet2 = MMI.Storage.hasUnlock(this.state, 'net_lv2');
      const hasMaster = MMI.Storage.hasUnlock(this.state, 'master_gear');

      if (this.bridgeGroup) this.bridgeGroup.visible = hasBridge;
      if (this.brokenBridgeGroup) this.brokenBridgeGroup.visible = !hasBridge;
      if (this.groveGroup) this.groveGroup.visible = hasGrove;
      if (this.groveBlockGroup) this.groveBlockGroup.visible = !hasGrove;

      if (this.rodStick) {
        this.rodStick.material.color.setHex(hasMaster ? 0xf5b82e : hasRod2 ? 0x2b8cd6 : 0x9b6238);
      }
      if (this.netRim) {
        this.netRim.material.color.setHex(hasMaster ? 0xf5b82e : hasNet2 ? 0xec4899 : 0x3b9c79);
        const sc = hasMaster ? 1.3 : hasNet2 ? 1.18 : 1.0;
        this.netRim.scale.set(sc, sc, sc);
      }

      this.syncLandmarks();
      this.syncGardenPlots();
      this.updateEquippedToolVisual();
    },

    spawnInitialWildlife() {
      for (let i = 0; i < 6; i++) this.spawnBug(false);
    },

    refreshWildlifeForTime() {
      this.treeSpots.forEach((ts) => {
        ts.droppedAppleThisSlot = false;
        ts.cooldown = 0;
      });
      while (this.bugs.length > 3) {
        const b = this.bugs.pop();
        this.scene.remove(b.mesh);
      }
      for (let i = 0; i < 3; i++) this.spawnBug(false);
      // 時間帯が変わったらたからスポットも補充
      if (this.treasureSpots.every((s) => s.dug)) {
        this.spawnTreasureSpots();
      }
    },

    spawnFish() {},

    updateEquippedToolVisual() {
      const tool = (this.state && this.state.equippedTool) || 'rod';
      if (this.toolMeshes.rod) this.toolMeshes.rod.visible = tool === 'rod';
      if (this.toolMeshes.net) this.toolMeshes.net.visible = tool === 'net';
    },

    setEquippedTool(tool) {
      if (this.fishing.phase !== 'idle') this.cancelFishing();
      this.state.equippedTool = tool;
      MMI.Storage.saveState(this.state);
      this.updateEquippedToolVisual();
    },

    setSneakToggle(flag) {
      this.sneakToggle = Boolean(flag);
    },

    setJoystickInput(x, z, mag, active) {
      this.joystickVec.x = x || 0;
      this.joystickVec.z = z || 0;
      this.joystickVec.mag = mag || 0;
      this.joystickVec.active = Boolean(active);
      if (active && mag > 0.08) {
        this.moveTarget = null;
        if (this.destRing) this.destRing.visible = false;
      }
    },

    isTouchUi() {
      return Boolean(global.document && global.document.body && global.document.body.classList.contains('is-touch'));
    },

    isSneaking() {
      const gentleStick = this.joystickVec.active && this.joystickVec.mag > 0.08 && this.joystickVec.mag < 0.45;
      return this.sneakToggle || Boolean(this.keys.shift) || gentleStick;
    },

    getRareBoosts() {
      const hasMaster = MMI.Storage.hasUnlock(this.state, 'master_gear');
      const hasRod2 = MMI.Storage.hasUnlock(this.state, 'rod_lv2');
      const hasNet2 = MMI.Storage.hasUnlock(this.state, 'net_lv2');
      const comboBoost = Math.min(0.8, (this.state.combo || 0) * 0.18);
      return {
        fishRare: (hasRod2 ? 0.65 : 0) + (hasMaster ? 0.9 : 0) + comboBoost,
        fishSuper: (hasRod2 ? 0.45 : 0) + (hasMaster ? 1.2 : 0) + comboBoost * 0.6,
        bugRare: (hasNet2 ? 0.65 : 0) + (hasMaster ? 0.9 : 0) + comboBoost,
        bugSuper: (hasNet2 ? 0.45 : 0) + (hasMaster ? 1.2 : 0) + comboBoost * 0.6
      };
    },

    spawnBug(preferGrove, customPos, forceRare) {
      const hasGrove = MMI.Storage.hasUnlock(this.state, 'north_grove');
      const useGrove = hasGrove && (preferGrove || Math.random() < 0.45);
      const pool = MMI.CONFIG.BUG_POOL.filter((b) => (useGrove ? true : b.area === 'any'));
      const boosts = this.getRareBoosts();
      const timeId = MMI.Storage.getCurrentTimeSlot(this.state).id;
      const spec = pickWeighted(pool, boosts.bugRare, boosts.bugSuper, timeId, forceRare);

      let bx = -7, by = 1.2, bz = 0;
      const validTrees = this.treeSpots.filter((t) => (useGrove ? t.area === 'grove' : t.area === 'any'));

      if (customPos) {
        bx = customPos.x;
        bz = customPos.z;
        by = spec.kind === 'fly' ? 1.55 : 0.7;
      } else if (spec.kind === 'tree' && validTrees.length > 0) {
        const t = validTrees[Math.floor(Math.random() * validTrees.length)];
        const sideAng = randRange(0.2, Math.PI - 0.2);
        bx = t.x + Math.cos(sideAng) * 0.56;
        bz = t.z + Math.sin(sideAng) * 0.56;
        by = 1.45;
      } else if (useGrove) {
        bx = randRange(-4.8, 4.8);
        bz = randRange(-26.5, -19.5);
        by = spec.kind === 'fly' ? 1.55 : 0.62;
      } else {
        bx = randRange(-10.5, -2.2);
        bz = randRange(-7.0, 8.2);
        by = spec.kind === 'fly' ? 1.55 : 0.62;
      }

      const group = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: spec.color,
        emissive: spec.rarity === 'super_rare' ? spec.color : 0x000000,
        emissiveIntensity: spec.rarity === 'super_rare' ? 0.45 : 0,
        roughness: 0.35
      });

      let wingL = null;
      let wingR = null;
      if (spec.kind === 'fly') {
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.35, 6), new THREE.MeshStandardMaterial({ color: 0x222222 }));
        core.rotation.x = Math.PI / 2;
        group.add(core);
        const wGeo = new THREE.CircleGeometry(0.32, 10);
        const wMat = new THREE.MeshStandardMaterial({ color: spec.color, side: THREE.DoubleSide, emissive: spec.rarity !== 'normal' ? spec.color : 0x000000, emissiveIntensity: 0.25 });
        wingL = new THREE.Mesh(wGeo, wMat);
        wingL.position.set(-0.24, 0.05, 0);
        wingL.rotation.x = -Math.PI / 2;
        wingR = new THREE.Mesh(wGeo, wMat);
        wingR.position.set(0.24, 0.05, 0);
        wingR.rotation.x = -Math.PI / 2;
        group.add(wingL);
        group.add(wingR);
      } else {
        const shell = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), bodyMat);
        shell.scale.set(0.85, 0.6, 1.25);
        group.add(shell);
      }

      if (spec.rarity !== 'normal') {
        const aura = new THREE.Mesh(
          new THREE.RingGeometry(0.36, 0.48, 16),
          new THREE.MeshBasicMaterial({
            color: spec.rarity === 'super_rare' ? 0xf472b6 : 0xfacc15,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide
          })
        );
        aura.rotation.x = -Math.PI / 2;
        aura.position.y = -0.25;
        group.add(aura);
      }

      group.position.set(bx, by, bz);
      this.scene.add(group);

      this.bugs.push({
        spec,
        mesh: group,
        wingL,
        wingR,
        homeX: bx,
        homeY: by,
        homeZ: bz,
        alert: 0,
        phase: Math.random() * 10
      });
    },

    isWalkable(x, z) {
      if (Math.hypot(x, z) <= 15.1) return true;
      if (Math.abs(x) <= 1.6 && z >= 13.0 && z <= 19.3) return true;
      if (MMI.Storage.hasUnlock(this.state, 'east_bridge')) {
        if (x >= 12.2 && x <= 19.2 && z >= 0.8 && z <= 3.2) return true;
        if (Math.hypot(x - 24.5, z - 2.0) <= 6.7) return true;
      }
      if (MMI.Storage.hasUnlock(this.state, 'north_grove')) {
        if (Math.abs(x) <= 1.7 && z <= -12.0 && z >= -18.2) return true;
        if (Math.hypot(x, z + 23.5) <= 6.8) return true;
      }
      return false;
    },

    bindInputs() {
      if (this._bound) return;
      this._bound = true;

      this._raycaster = new THREE.Raycaster();
      this._mouse = new THREE.Vector2();
      this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4);

      this.container.addEventListener('pointerdown', (e) => {
        if (this.callbacks.isModalOpen && this.callbacks.isModalOpen()) return;
        if (!this.renderer || e.target !== this.renderer.domElement) return;
        if (this.fishing.phase === 'biting' || this.fishing.phase === 'fighting') {
          this._lastFastTapAt = performance.now();
          this.handlePrimaryAction();
        }
      });

      this.container.addEventListener('click', (e) => {
        if (this.callbacks.isModalOpen && this.callbacks.isModalOpen()) return;
        if (!this.renderer || e.target !== this.renderer.domElement) return;
        if (performance.now() - this._lastFastTapAt < 320) return;

        const rect = this.renderer.domElement.getBoundingClientRect();
        this._mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this._mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this._raycaster.setFromCamera(this._mouse, this.camera);

        if (this.fishing.phase !== 'idle') {
          this.handlePrimaryAction();
          return;
        }

        const hit = new THREE.Vector3();
        if (this._raycaster.ray.intersectPlane(this._groundPlane, hit)) {
          // ホー博士のおうち
          if (Math.hypot(hit.x, hit.z + 4.8) < 3.0) {
            this.moveTarget = { x: 0.8, z: -1.6, onArrive: () => this.callbacks.onOpenOwl && this.callbacks.onOpenOwl() };
            this.showDestRing(0.8, -1.6);
            return;
          }
          // にじいろマーケット（おみせ）
          if (Math.hypot(hit.x + 8.0, hit.z + 4.6) < 2.6) {
            this.moveTarget = { x: -6.4, z: -2.4, onArrive: () => this.callbacks.onOpenShop && this.callbacks.onOpenShop() };
            this.showDestRing(-6.4, -2.4);
            return;
          }
          // 花壇エリア
          if (hit.x >= -6.8 && hit.x <= -1.2 && Math.abs(hit.z - 6.4) < 1.5) {
            this.moveTarget = { x: -4.0, z: 4.8, onArrive: () => this.callbacks.onOpenGarden && this.callbacks.onOpenGarden() };
            this.showDestRing(-4.0, 4.8);
            return;
          }
          // 作業台
          if (Math.hypot(hit.x - 6.8, hit.z + 2.8) < 2.2) {
            this.moveTarget = { x: 6.4, z: -0.6, onArrive: () => this.callbacks.onOpenUnlocks && this.callbacks.onOpenUnlocks() };
            this.showDestRing(6.4, -0.6);
            return;
          }
          // たからスポット
          for (const sp of this.treasureSpots) {
            if (!sp.dug && Math.hypot(hit.x - sp.x, hit.z - sp.z) < 1.6) {
              this.moveTarget = {
                x: sp.x,
                z: this.isWalkable(sp.x, sp.z + 1.1) ? sp.z + 1.1 : sp.z,
                onArrive: () => this.digTreasureSpot(sp)
              };
              this.showDestRing(this.moveTarget.x, this.moveTarget.z);
              return;
            }
          }
          // 住人
          for (const rm of this.residentMeshes) {
            const rx = rm.res.pos.x;
            const rz = rm.res.pos.z;
            if (Math.hypot(hit.x - rx, hit.z - rz) < 1.8) {
              const targetZ = rz + 1.5;
              this.moveTarget = {
                x: rx,
                z: this.isWalkable(rx, targetZ) ? targetZ : rz - 1.5,
                onArrive: () => this.callbacks.onOpenResident && this.callbacks.onOpenResident(rm.res.id)
              };
              this.showDestRing(this.moveTarget.x, this.moveTarget.z);
              return;
            }
          }
          // 水辺クリックでそのまま釣り開始
          if (!this.isWalkable(hit.x, hit.z) && this.state.equippedTool === 'rod') {
            const distToHit = Math.hypot(hit.x - this.playerPos.x, hit.z - this.playerPos.z);
            if (distToHit < 9.5) {
              this.playerYaw = Math.atan2(hit.x - this.playerPos.x, hit.z - this.playerPos.z);
              this.startFishingCast();
              return;
            }
          }
          if (this.isWalkable(hit.x, hit.z)) {
            this.moveTarget = { x: hit.x, z: hit.z };
            this.showDestRing(hit.x, hit.z);
          }
        }
      });

      global.addEventListener('keydown', (e) => {
        if (this.callbacks.isModalOpen && this.callbacks.isModalOpen()) return;
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea') return;

        const k = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd', 'shift'].includes(k)) {
          if (k !== 'shift') e.preventDefault();
          this.keys[k] = true;
          if (k !== 'shift') {
            this.moveTarget = null;
            if (this.destRing) this.destRing.visible = false;
          }
        } else if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          this.handlePrimaryAction();
        } else if (k === '1') {
          this.callbacks.onSelectTool && this.callbacks.onSelectTool('rod');
        } else if (k === '2') {
          this.callbacks.onSelectTool && this.callbacks.onSelectTool('net');
        } else if (k === '3') {
          this.callbacks.onSelectTool && this.callbacks.onSelectTool('hand');
        }
      });

      global.addEventListener('keyup', (e) => {
        const k = e.key.toLowerCase();
        if (this.keys[k]) this.keys[k] = false;
      });

      global.addEventListener('blur', () => {
        this.keys = {};
        this.setJoystickInput(0, 0, 0, false);
      });

      const onResize = () => this.resizeViewport();
      global.addEventListener('resize', onResize);
      global.addEventListener('orientationchange', () => {
        setTimeout(onResize, 120);
        setTimeout(onResize, 360);
      });
      if (typeof global.ResizeObserver === 'function' && this.container) {
        this._resizeObserver = new global.ResizeObserver(() => onResize());
        this._resizeObserver.observe(this.container);
      }
    },

    resizeViewport() {
      if (!this.renderer || !this.camera || !this.container) return;
      const w = this.container.clientWidth || 960;
      const h = this.container.clientHeight || 540;
      if (w <= 0 || h <= 0) return;
      this.camera.aspect = w / h;
      this.camera.fov = w < h ? 48 : 42;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    },

    showDestRing(x, z) {
      if (!this.destRing) return;
      this.destRing.position.set(x, 0.48, z);
      this.destRing.visible = true;
    },

    digTreasureSpot(spot) {
      if (!spot || spot.dug) return;
      spot.dug = true;
      spot.mesh.visible = false;
      this.spawnSplash(spot.x, 0.7, spot.z, 14);
      MMI.Sfx.catchRare();
      if (this.callbacks.onTreasureFound) {
        this.callbacks.onTreasureFound();
      }
    },

    handlePrimaryAction() {
      if (this.fishing.phase !== 'idle') {
        this.handleFishingInput();
        return;
      }

      if (this.nearbyInteract) {
        const ni = this.nearbyInteract;
        if (ni.type === 'owl') { this.callbacks.onOpenOwl && this.callbacks.onOpenOwl(); return; }
        if (ni.type === 'workbench') { this.callbacks.onOpenUnlocks && this.callbacks.onOpenUnlocks(); return; }
        if (ni.type === 'shop') { this.callbacks.onOpenShop && this.callbacks.onOpenShop(); return; }
        if (ni.type === 'garden') { this.callbacks.onOpenGarden && this.callbacks.onOpenGarden(); return; }
        if (ni.type === 'treasure') { this.digTreasureSpot(ni.spot); return; }
        if (ni.type === 'resident') { this.callbacks.onOpenResident && this.callbacks.onOpenResident(ni.residentId); return; }
      }

      const tool = this.state.equippedTool || 'rod';
      if (tool === 'rod') this.startFishingCast();
      else if (tool === 'net') this.swingNet();
      else this.shakeNearestTree();
    },

    useBait() {
      if ((this.state.baitCount || 0) <= 0) {
        this.notifyStatus('🪱 まきエサがないよ！おみせや作業台で15コインで買えるよ。');
        return false;
      }
      const fx = this.playerPos.x + Math.sin(this.playerYaw) * 4.2;
      const fz = this.playerPos.z + Math.cos(this.playerYaw) * 4.2;
      const isWater = !this.isWalkable(fx, fz);

      this.state.baitCount -= 1;
      this.state.stats.baitUsed = (this.state.stats.baitUsed || 0) + 1;
      MMI.Storage.saveState(this.state);
      MMI.Sfx.unlock();

      if (isWater) {
        this.baitActiveOnWater = true;
        this.spawnSplash(fx, -0.25, fz, 16);
        this.notifyStatus('🪱 海にまきエサをまいたよ！つぎの1投でレア以上の魚が寄ってきやすいよ。');
      } else {
        const bx = this.playerPos.x + Math.sin(this.playerYaw) * 3.0;
        const bz = this.playerPos.z + Math.cos(this.playerYaw) * 3.0;
        const onGrove = this.playerPos.z < -15;
        this.spawnBug(onGrove, { x: bx, z: bz }, true);
        this.notifyStatus('🪱 あまいミツをまいたよ！近くにレア虫が飛んできたから、そーっと近づこう。');
      }
      return true;
    },

    shakeNearestTree() {
      let targetTree = null;
      let minDist = 3.2;
      for (const t of this.treeSpots) {
        const d = Math.hypot(t.x - this.playerPos.x, t.z - this.playerPos.z);
        if (d < minDist) { minDist = d; targetTree = t; }
      }
      if (!targetTree) {
        this.notifyStatus('🌳 木のそばでアクションボタンを押すと木をゆらせるよ！');
        return;
      }
      if (targetTree.cooldown > 0) {
        this.notifyStatus('🌳 この木はゆらしたばかりだよ。ほかの木をゆらしてみよう。');
        return;
      }
      if (!MMI.Storage.consumeStamina(this.state, 6)) {
        this.notifyStatus('😮‍💨 たいりょくが足りないよ！りんごを食べるか、夜に休んで回復しよう。');
        if (this.callbacks.onStaminaLow) this.callbacks.onStaminaLow();
        return;
      }

      targetTree.shakeTimer = 0.5;
      targetTree.cooldown = 45;
      this.state.stats.treeShakes = (this.state.stats.treeShakes || 0) + 1;
      MMI.Sfx.swingNet();

      const roll = Math.random();
      if (roll < 0.28 && !targetTree.droppedAppleThisSlot) {
        targetTree.droppedAppleThisSlot = true;
        this.state.apples = (this.state.apples || 0) + 1;
        MMI.Storage.saveState(this.state);
        MMI.Sfx.catchNormal();
        this.notifyStatus('🍎 ガサガサッ！回復りんご（+1個）が落ちてきたよ！');
        if (this.callbacks.onTreeReward) this.callbacks.onTreeReward(0);
      } else if (roll < 0.65) {
        const bx = targetTree.x + (this.playerPos.x >= targetTree.x ? 1.5 : -1.5);
        const bz = targetTree.z + 1.4;
        this.spawnBug(targetTree.area === 'grove', { x: bx, z: bz }, Math.random() < 0.45);
        MMI.Storage.saveState(this.state);
        this.notifyStatus('🪲 木から虫が出てきたよ！虫あみに切り替えてそーっと捕まえよう。');
        if (this.callbacks.onTreeReward) this.callbacks.onTreeReward(0);
      } else {
        MMI.Storage.saveState(this.state);
        this.notifyStatus('🍃 葉っぱがひらひら落ちてきたよ。また別の木も試してみよう。');
        if (this.callbacks.onTreeReward) this.callbacks.onTreeReward(0);
      }
    },

    startFishingCast() {
      const forwardX = Math.sin(this.playerYaw);
      const forwardZ = Math.cos(this.playerYaw);
      const castX = this.playerPos.x + forwardX * 4.4;
      const castZ = this.playerPos.z + forwardZ * 4.4;

      if (this.isWalkable(castX, castZ)) {
        this.notifyStatus('🌊 海やさんばしのほうを向いてウキを投げてみてね！');
        return;
      }

      if (!MMI.Storage.consumeStamina(this.state, 10)) {
        this.notifyStatus('😮‍💨 たいりょくが足りないよ！りんごを食べるか、夜にぐっすり休もう。');
        if (this.callbacks.onStaminaLow) this.callbacks.onStaminaLow();
        return;
      }
      if (this.callbacks.onStaminaChanged) this.callbacks.onStaminaChanged();

      this.moveTarget = null;
      if (this.destRing) this.destRing.visible = false;

      const onCape = this.playerPos.x > 16.5 && MMI.Storage.hasUnlock(this.state, 'east_bridge');
      const pool = MMI.CONFIG.FISH_POOL.filter((f) => (onCape ? true : f.area === 'any'));
      const boosts = this.getRareBoosts();
      const timeId = MMI.Storage.getCurrentTimeSlot(this.state).id;
      const forceRare = Boolean(this.baitActiveOnWater);
      this.baitActiveOnWater = false;

      const spec = pickWeighted(pool, boosts.fishRare, boosts.fishSuper, timeId, forceRare);
      const isEmptySpot = !forceRare && Math.random() < 0.25;

      const initialWait = forceRare
        ? randRange(3.0, 5.2)
        : isEmptySpot
          ? randRange(14.0, 20.0)
          : spec.rarity === 'super_rare'
            ? randRange(9.5, 16.0)
            : spec.rarity === 'rare'
              ? randRange(7.0, 12.5)
              : randRange(4.5, 9.0);

      this.state.stats.fishAttempts += 1;
      MMI.Storage.saveState(this.state);
      MMI.Sfx.cast();

      this.fishing = {
        phase: 'waiting',
        targetFish: isEmptySpot ? null : { spec, area: onCape ? 'cape' : 'any' },
        isEmptySpot,
        bobberPos: { x: castX, z: castZ },
        timer: initialWait,
        waitedSec: 0,
        nibblesLeft: isEmptySpot ? 0 : (1 + Math.floor(Math.random() * 3)),
        biteWindow: 0,
        progress: 34,
        tension: 12,
        thrashing: false,
        thrashTimer: 1.0
      };

      this.bobberGroup.position.set(castX, -0.34, castZ);
      this.bobberGroup.visible = true;
      this.fishLine.visible = true;
      this.spawnSplash(castX, -0.3, castZ, 8);

      this.notifyStatus('🌊 ウキを投げたよ！焦らず「ドボン！」と沈む瞬間を待ってみよう。');
      this.emitHud();
    },

    handleFishingInput() {
      const f = this.fishing;
      if (f.phase === 'waiting' || f.phase === 'nibbling') {
        const waited = Number((f.waitedSec || 0).toFixed(1));
        this.state.stats.totalWaitSec = Number(((this.state.stats.totalWaitSec || 0) + waited).toFixed(1));
        this.state.stats.longestWaitSec = Math.max(this.state.stats.longestWaitSec || 0, waited);

        if (f.phase === 'nibbling') {
          this.state.stats.fishEscapes += 1;
          this.state.stats.fishEarlyPulls += 1;
          MMI.Storage.resetCombo(this.state);
          MMI.Sfx.escape();
          this.notifyStatus(`💦 早すぎたみたい（${waited}秒待機）。ウキが大きく沈むまで待つと釣れるよ。`);
        } else {
          this.state.stats.earlyAbandons = (this.state.stats.earlyAbandons || 0) + 1;
          this.notifyStatus(`🎣 ${waited}秒待って引き上げたよ。別の海辺で試してみるのもいいね。`);
        }
        MMI.Storage.saveState(this.state);
        this.cancelFishing();
        return;
      }

      if (f.phase === 'biting') {
        MMI.Sfx.bite();
        f.phase = 'fighting';
        f.progress = 34;
        f.tension = 18;
        f.thrashing = false;
        f.thrashTimer = randRange(0.7, 1.3);
        this.spawnSplash(f.bobberPos.x, -0.25, f.bobberPos.z, 14);
        this.notifyStatus('🔥 ヒット！暴れていないときに連打で引きよせよう！');
        this.emitHud();
        return;
      }

      if (f.phase === 'fighting') {
        const hasRod2 = MMI.Storage.hasUnlock(this.state, 'rod_lv2');
        const hasMaster = MMI.Storage.hasUnlock(this.state, 'master_gear');
        const pullGain = hasMaster ? 12.5 : hasRod2 ? 10.5 : 8.5;
        const tensionCost = f.thrashing
          ? (hasMaster ? 14 : hasRod2 ? 18 : 24)
          : (hasMaster ? 3 : hasRod2 ? 4 : 5.5);

        f.progress = Math.min(100, f.progress + pullGain);
        f.tension = Math.min(100, f.tension + tensionCost);
        MMI.Sfx.reelTick();
        this.spawnSplash(f.bobberPos.x, -0.28, f.bobberPos.z, 4);

        if (f.tension >= 100) {
          this.failFishing('💥 魚が暴れているときに引きすぎて糸が切れてしまったよ…！');
        } else if (f.progress >= 100) {
          this.succeedFishing();
        }
        this.emitHud();
      }
    },

    updateFishing(dt) {
      const f = this.fishing;
      if (f.phase === 'idle') return;

      const rodTip = new THREE.Vector3(0, 1.3, 1.65);
      this.handPivot.localToWorld(rodTip);
      const bobPos = this.bobberGroup.position;
      this.fishLine.geometry.setFromPoints([rodTip, new THREE.Vector3(bobPos.x, bobPos.y + 0.15, bobPos.z)]);

      if (f.phase === 'waiting' || f.phase === 'nibbling') {
        f.waitedSec = (f.waitedSec || 0) + dt;
      }

      if (f.phase === 'waiting') {
        this.bobberGroup.position.y = -0.34 + Math.sin(performance.now() * 0.005) * 0.04;
        f.timer -= dt;
        if (f.timer <= 0) {
          if (!f.targetFish) {
            const waited = Number((f.waitedSec || 0).toFixed(1));
            this.state.stats.totalWaitSec = Number(((this.state.stats.totalWaitSec || 0) + waited).toFixed(1));
            this.state.stats.longestWaitSec = Math.max(this.state.stats.longestWaitSec || 0, waited);
            MMI.Storage.saveState(this.state);
            this.notifyStatus(`🌊 ${waited}秒待ったけれど、ここは静かだったみたい。別の海辺に投げてみよう。`);
            this.cancelFishing();
            return;
          }
          if (f.nibblesLeft > 0) {
            f.nibblesLeft -= 1;
            f.phase = 'nibbling';
            f.timer = 0.25;
            MMI.Sfx.nibble();
            this.bobberGroup.position.y = -0.48;
            this.spawnSplash(f.bobberPos.x, -0.32, f.bobberPos.z, 5);
            this.notifyStatus('🫧 チョン…（少し揺れたよ、まだ待ってみて！）');
          } else {
            f.phase = 'biting';
            const hasRod2 = MMI.Storage.hasUnlock(this.state, 'rod_lv2');
            const hasMaster = MMI.Storage.hasUnlock(this.state, 'master_gear');
            const bonusMs = (hasRod2 ? 160 : 0) + (hasMaster ? 180 : 0);
            f.biteWindow = (f.targetFish.spec.windowMs + bonusMs) / 1000;
            MMI.Sfx.bite();
            this.bobberGroup.position.y = -0.72;
            this.spawnSplash(f.bobberPos.x, -0.25, f.bobberPos.z, 16);
            this.notifyStatus('❗ ドボンッ！いま「ひっぱる！」を押して！');
            this.emitHud();
          }
        }
      } else if (f.phase === 'nibbling') {
        f.timer -= dt;
        if (f.timer <= 0) {
          f.phase = 'waiting';
          f.timer = randRange(0.75, 1.55);
          this.bobberGroup.position.y = -0.34;
        }
      } else if (f.phase === 'biting') {
        this.bobberGroup.position.y = -0.68 + Math.sin(performance.now() * 0.04) * 0.08;
        f.biteWindow -= dt;
        if (f.biteWindow <= 0) this.failFishing('💦 タイミングを逃して魚が逃げてしまったよ！');
      } else if (f.phase === 'fighting') {
        const spec = f.targetFish.spec;
        const hasRod2 = MMI.Storage.hasUnlock(this.state, 'rod_lv2');
        const hasMaster = MMI.Storage.hasUnlock(this.state, 'master_gear');
        const resistFactor = hasMaster ? 0.72 : hasRod2 ? 0.85 : 1.0;

        f.thrashTimer -= dt;
        if (f.thrashTimer <= 0) {
          f.thrashing = !f.thrashing;
          f.thrashTimer = f.thrashing
            ? randRange(0.55, 0.95 + spec.fightPower * 0.5)
            : randRange(0.85, 1.45);
        }

        const pullBack = (11 + spec.fightPower * 22) * resistFactor * (f.thrashing ? 1.35 : 0.75);
        f.progress = Math.max(0, f.progress - pullBack * dt);
        f.tension = Math.max(0, f.tension - (f.thrashing ? 12 : 28) * dt);

        this.bobberGroup.position.x = f.bobberPos.x + Math.sin(performance.now() * 0.03) * (f.thrashing ? 0.45 : 0.14);
        this.bobberGroup.position.y = -0.52;

        if (f.progress <= 0) this.failFishing('💦 力が強くて逃げられてしまったよ…！');
        this.emitHud();
      }
    },

    failFishing(message) {
      const fish = this.fishing.targetFish;
      this.state.stats.fishEscapes += 1;
      MMI.Storage.resetCombo(this.state);
      MMI.Storage.saveState(this.state);
      MMI.Sfx.escape();
      const rareSuffix = fish && fish.spec.rarity !== 'normal'
        ? `（逃げた魚：${MMI.CONFIG.RARITY_META[fish.spec.rarity].badge}クラス）`
        : '';
      this.notifyStatus(message + rareSuffix);
      this.cancelFishing();
    },

    succeedFishing() {
      const fish = this.fishing.targetFish;
      const spec = fish.spec;
      const waited = Number((this.fishing.waitedSec || 0).toFixed(1));
      this.state.stats.totalWaitSec = Number(((this.state.stats.totalWaitSec || 0) + waited).toFixed(1));
      this.state.stats.longestWaitSec = Math.max(this.state.stats.longestWaitSec || 0, waited);
      if (waited >= 3.5) this.state.stats.patientCatches = (this.state.stats.patientCatches || 0) + 1;

      const sizeCm = Number(randRange(spec.minCm, spec.maxCm).toFixed(1));
      const { isNew, isRecord } = MMI.Storage.recordFishCatch(this.state, spec, sizeCm);

      if (spec.rarity === 'super_rare') MMI.Sfx.catchSuperRare();
      else if (spec.rarity === 'rare') MMI.Sfx.catchRare();
      else MMI.Sfx.catchNormal();

      this.spawnSplash(this.fishing.bobberPos.x, -0.1, this.fishing.bobberPos.z, 22);
      this.cancelFishing();

      if (this.callbacks.onCatchResult) {
        this.callbacks.onCatchResult({ kind: 'fish', spec, sizeText: `${sizeCm} cm`, waitedSec: waited, isNew, isRecord });
      }
    },

    cancelFishing() {
      this.fishing.phase = 'idle';
      this.fishing.targetFish = null;
      if (this.bobberGroup) this.bobberGroup.visible = false;
      if (this.fishLine) this.fishLine.visible = false;
      this.emitHud();
    },

    swingNet() {
      if (this.netSwingTimer > 0) return;
      if (!MMI.Storage.consumeStamina(this.state, 10)) {
        this.notifyStatus('😮‍💨 たいりょくが足りないよ！りんごを食べるか、夜に休んで回復しよう。');
        if (this.callbacks.onStaminaLow) this.callbacks.onStaminaLow();
        return;
      }
      if (this.callbacks.onStaminaChanged) this.callbacks.onStaminaChanged();

      this.netSwingTimer = 0.34;
      MMI.Sfx.swingNet();
      this.state.stats.bugAttempts += 1;
      MMI.Storage.saveState(this.state);

      const hasNet2 = MMI.Storage.hasUnlock(this.state, 'net_lv2');
      const hasMaster = MMI.Storage.hasUnlock(this.state, 'master_gear');
      const catchRadius = hasMaster ? 1.88 : hasNet2 ? 1.52 : 1.22;

      const fx = this.playerPos.x + Math.sin(this.playerYaw) * 1.95;
      const fz = this.playerPos.z + Math.cos(this.playerYaw) * 1.95;

      let caught = null;
      let spooked = null;

      for (const b of this.bugs) {
        const d = Math.hypot(b.mesh.position.x - fx, b.mesh.position.z - fz);
        if (d <= catchRadius) {
          if (b.spec.rarity !== 'normal' && !this.isSneaking() && Math.random() < 0.65) {
            spooked = b;
            break;
          }
          caught = b;
          break;
        }
        if (d <= catchRadius + 3.0) spooked = b;
      }

      if (caught) {
        const spec = caught.spec;
        const sizeMm = Math.round(randRange(spec.minMm, spec.maxMm));
        const usedSneak = this.isSneaking();
        const { isNew, isRecord } = MMI.Storage.recordBugCatch(this.state, spec, sizeMm, usedSneak);

        if (spec.rarity === 'super_rare') MMI.Sfx.catchSuperRare();
        else if (spec.rarity === 'rare') MMI.Sfx.catchRare();
        else MMI.Sfx.catchNormal();

        this.removeAndRespawnBug(caught);
        if (this.callbacks.onCatchResult) {
          this.callbacks.onCatchResult({ kind: 'bug', spec, sizeText: `${sizeMm} mm`, isNew, isRecord, usedSneak });
        }
      } else if (spooked) {
        this.state.stats.bugEscapes += 1;
        MMI.Storage.resetCombo(this.state);
        MMI.Storage.saveState(this.state);
        MMI.Sfx.escape();
        this.notifyStatus(`💨 空振りの音で「${spooked.spec.name}」が逃げちゃったよ！`);
        this.removeAndRespawnBug(spooked);
      } else {
        this.notifyStatus('🥅 シュッ！木や花の虫に「そーっと」近づいて振ってみよう。');
      }
    },

    removeAndRespawnBug(bugObj) {
      const idx = this.bugs.indexOf(bugObj);
      if (idx >= 0) {
        this.scene.remove(bugObj.mesh);
        this.bugs.splice(idx, 1);
      }
      setTimeout(() => {
        if (this._initialized) this.spawnBug(bugObj.spec.area === 'grove');
      }, 3000);
    },

    spawnSplash(x, y, z, count) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xe6f9ff });
      for (let i = 0; i < count; i++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), mat);
        drop.position.set(x, y, z);
        this.scene.add(drop);
        this.splashParticles.push({
          mesh: drop,
          vx: randRange(-2.2, 2.2),
          vy: randRange(2.4, 5.2),
          vz: randRange(-2.2, 2.2),
          life: randRange(0.35, 0.65)
        });
      }
    },

    notifyStatus(msg) {
      if (this.callbacks.onStatus) this.callbacks.onStatus(msg);
    },

    emitHud() {
      if (!this.callbacks.onHudUpdate) return;
      let nearestBug = null;
      let minBugDist = 5.8;
      for (const b of this.bugs) {
        const d = Math.hypot(b.mesh.position.x - this.playerPos.x, b.mesh.position.z - this.playerPos.z);
        if (d < minBugDist) { minBugDist = d; nearestBug = { bug: b, dist: d }; }
      }

      this.callbacks.onHudUpdate({
        fishing: this.fishing,
        nearbyInteract: this.nearbyInteract,
        nearestBug: nearestBug
          ? { name: nearestBug.bug.spec.name, rarity: nearestBug.bug.spec.rarity, alert: Math.round(nearestBug.bug.alert), dist: nearestBug.dist }
          : null,
        sneaking: this.isSneaking()
      });
    },

    animate() {
      this._rafId = requestAnimationFrame(() => this.animate());
      const dt = Math.min(0.05, this.clock.getDelta());
      const t = this.clock.elapsedTime;
      const modalOpen = this.callbacks.isModalOpen && this.callbacks.isModalOpen();

      // 波のゆらぎ
      if (this.waterMesh) {
        const pos = this.waterMesh.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          pos.setY(i, this.waterBaseY[i] + Math.sin(x * 0.18 + t * 1.8) * 0.12 + Math.cos(z * 0.16 + t * 1.4) * 0.1);
        }
        pos.needsUpdate = true;
      }
      if (this.foamRing) {
        const s = 1 + Math.sin(t * 1.6) * 0.025;
        this.foamRing.scale.set(s, s, 1);
      }

      // 雲・クリスタル・ランドマークのアニメーション
      this.cloudGroups.forEach((c, idx) => {
        c.position.x += dt * (0.35 + idx * 0.07);
        if (c.position.x > 48) c.position.x = -48;
      });
      if (this.capeCrystal) {
        this.capeCrystal.rotation.y += dt * 1.1;
        this.capeCrystal.position.y = 1.5 + Math.sin(t * 2.2) * 0.2;
      }
      if (this.lighthouseBeam && this.landmarkGroups.lighthouse && this.landmarkGroups.lighthouse.visible) {
        this.lighthouseBeam.rotation.y = t * 0.9;
      }
      if (this.fountainWater && this.landmarkGroups.fountain_plaza && this.landmarkGroups.fountain_plaza.visible) {
        this.fountainWater.scale.y = 0.85 + Math.sin(t * 6) * 0.2;
      }
      if (this.owlMesh) {
        this.owlMesh.position.y = 0.15 + Math.abs(Math.sin(t * 2.0)) * 0.06;
        if (this.owlMesh.userData.wingL) {
          this.owlMesh.userData.wingL.rotation.z = 0.22 + Math.sin(t * 3.0) * 0.08;
          this.owlMesh.userData.wingR.rotation.z = -0.22 - Math.sin(t * 3.0) * 0.08;
        }
      }
      if (this.fireflyGroup && this.fireflyGroup.visible) {
        this.fireflyGroup.children.forEach((dot) => {
          dot.position.y = dot.userData.baseY + Math.sin(t * 2.2 + dot.userData.phase) * 0.35;
        });
      }

      // たからスポットのキラキラ回転
      this.treasureSpots.forEach((sp, i) => {
        if (!sp.dug && sp.star) {
          sp.star.rotation.y = t * 2.4 + i;
          sp.star.position.y = 0.62 + Math.sin(t * 3.2 + i) * 0.15;
          sp.ring.scale.setScalar(1 + Math.sin(t * 3.5 + i) * 0.12);
        }
      });

      // 木ゆらしアニメ
      this.treeSpots.forEach((ts) => {
        if (ts.cooldown > 0) ts.cooldown = Math.max(0, ts.cooldown - dt);
        if (ts.shakeTimer > 0 && ts.mesh) {
          ts.shakeTimer = Math.max(0, ts.shakeTimer - dt);
          ts.mesh.rotation.z = Math.sin(ts.shakeTimer * 48) * 0.14;
          if (ts.shakeTimer === 0) ts.mesh.rotation.z = 0;
        }
      });

      // 住人のアイドル動き＆しっぽ揺れ
      const doneMap = (this.state && this.state.residentEventsDone) || {};
      this.residentMeshes.forEach((rm, idx) => {
        const dx = this.playerPos.x - rm.res.pos.x;
        const dz = this.playerPos.z - rm.res.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 6.0) {
          rm.group.rotation.y = Math.atan2(dx, dz);
        } else {
          rm.group.rotation.y = Math.sin(t * 0.6 + idx * 1.8) * 0.45;
        }
        if (rm.tail) rm.tail.rotation.z = Math.sin(t * 4.5 + idx) * 0.25;
        if (rm.armL && rm.armR) {
          rm.armL.rotation.x = Math.sin(t * 2.2 + idx) * 0.12;
          rm.armR.rotation.x = -Math.sin(t * 2.2 + idx) * 0.12;
        }
        if (rm.marker) {
          const isDone = Boolean(doneMap[rm.res.id]);
          rm.marker.visible = !isDone;
          if (!isDone) {
            rm.marker.rotation.y = t * 2.2;
            rm.marker.position.y = 2.68 + Math.sin(t * 3.2 + idx) * 0.14;
          }
        }
      });

      // パーティクル更新
      for (let i = this.splashParticles.length - 1; i >= 0; i--) {
        const p = this.splashParticles[i];
        p.life -= dt;
        p.vy -= 12 * dt;
        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;
        if (p.life <= 0) {
          this.scene.remove(p.mesh);
          this.splashParticles.splice(i, 1);
        }
      }

      if (!modalOpen) {
        this.updatePlayerMovement(dt);
        this.updateFishing(dt);
        this.updateWildlife(dt, t);
        this.updateNearbyInteract();
      }

      const isPortrait = this.camera && this.camera.aspect < 0.92;
      const camOffsetZ = isPortrait ? 18.8 : 15.5;
      const camHeight = isPortrait ? 17.0 : 14.2;
      const camTargetX = this.playerPos.x * 0.85;
      const camTargetZ = this.playerPos.z + camOffsetZ;
      this.camera.position.x += (camTargetX - this.camera.position.x) * Math.min(1, dt * 5);
      this.camera.position.y += (camHeight - this.camera.position.y) * Math.min(1, dt * 5);
      this.camera.position.z += (camTargetZ - this.camera.position.z) * Math.min(1, dt * 5);
      this.camera.lookAt(this.playerPos.x, 1.0, this.playerPos.z - 1.2);

      this.renderer.render(this.scene, this.camera);
    },

    updatePlayerMovement(dt) {
      if (this.netSwingTimer > 0) {
        this.netSwingTimer = Math.max(0, this.netSwingTimer - dt);
        const swingProg = 1 - this.netSwingTimer / 0.34;
        this.handPivot.rotation.x = Math.sin(swingProg * Math.PI) * 1.25;
      } else if (this.isSneaking() && this.state.equippedTool === 'net') {
        this.handPivot.rotation.x = -0.55;
      } else {
        this.handPivot.rotation.x = 0;
      }

      if (this.fishing.phase !== 'idle') {
        if (this.legL) this.legL.rotation.x = 0;
        if (this.legR) this.legR.rotation.x = 0;
        if (this.armL) this.armL.rotation.x = 0;
        if (this.armR) this.armR.rotation.x = -0.4;
        return;
      }

      let dx = 0;
      let dz = 0;
      if (this.keys.arrowleft || this.keys.a) dx -= 1;
      if (this.keys.arrowright || this.keys.d) dx += 1;
      if (this.keys.arrowup || this.keys.w) dz -= 1;
      if (this.keys.arrowdown || this.keys.s) dz += 1;

      let analogScale = 1;
      if (dx === 0 && dz === 0 && this.joystickVec.active && this.joystickVec.mag > 0.08) {
        dx = this.joystickVec.x;
        dz = this.joystickVec.z;
        analogScale = Math.min(1, Math.max(0.45, this.joystickVec.mag));
      }

      const sneaking = this.isSneaking();
      const speed = (sneaking ? 3.2 : 7.6) * (sneaking ? 1 : analogScale);
      let moving = false;

      if (dx !== 0 || dz !== 0) {
        const len = Math.hypot(dx, dz);
        dx /= len;
        dz /= len;
        const nx = this.playerPos.x + dx * speed * dt;
        const nz = this.playerPos.z + dz * speed * dt;
        if (this.isWalkable(nx, nz)) { this.playerPos.x = nx; this.playerPos.z = nz; }
        else if (this.isWalkable(nx, this.playerPos.z)) { this.playerPos.x = nx; }
        else if (this.isWalkable(this.playerPos.x, nz)) { this.playerPos.z = nz; }
        this.playerYaw = Math.atan2(dx, dz);
        moving = true;
      } else if (this.moveTarget) {
        const tx = this.moveTarget.x - this.playerPos.x;
        const tz = this.moveTarget.z - this.playerPos.z;
        const dist = Math.hypot(tx, tz);
        if (dist <= 0.35) {
          const cb = this.moveTarget.onArrive;
          this.moveTarget = null;
          if (this.destRing) this.destRing.visible = false;
          if (cb) cb();
        } else {
          const step = Math.min(dist, speed * dt);
          const nx = this.playerPos.x + (tx / dist) * step;
          const nz = this.playerPos.z + (tz / dist) * step;
          if (this.isWalkable(nx, nz)) {
            this.playerPos.x = nx;
            this.playerPos.z = nz;
            this.playerYaw = Math.atan2(tx, tz);
            moving = true;
          } else {
            this.moveTarget = null;
            if (this.destRing) this.destRing.visible = false;
          }
        }
      }

      this.playerGroup.position.set(this.playerPos.x, 0.42, this.playerPos.z);
      this.playerRig.rotation.y = this.playerYaw;

      if (moving) {
        this.stepPhase += dt * (sneaking ? 7 : 13);
        const swing = Math.sin(this.stepPhase) * (sneaking ? 0.28 : 0.6);
        if (this.legL) this.legL.rotation.x = swing;
        if (this.legR) this.legR.rotation.x = -swing;
        if (this.armL) this.armL.rotation.x = -swing * 0.8;
        if (this.armR) this.armR.rotation.x = swing * 0.6;
        this.playerRig.position.y = Math.abs(Math.sin(this.stepPhase)) * (sneaking ? 0.05 : 0.14);
        this.playerRig.rotation.x = sneaking ? 0.16 : 0;

        this.stepSoundCooldown -= dt;
        if (this.stepSoundCooldown <= 0 && !sneaking) {
          MMI.Sfx.step();
          this.stepSoundCooldown = 0.28;
        }
      } else {
        if (this.legL) this.legL.rotation.x = 0;
        if (this.legR) this.legR.rotation.x = 0;
        if (this.armL) this.armL.rotation.x = 0;
        if (this.armR) this.armR.rotation.x = 0;
        this.playerRig.position.y = 0;
        this.playerRig.rotation.x = sneaking ? 0.12 : 0;
      }
    },

    updateWildlife(dt, t) {
      const hasNet2 = MMI.Storage.hasUnlock(this.state, 'net_lv2');
      const hasMaster = MMI.Storage.hasUnlock(this.state, 'master_gear');
      const stealthFactor = hasMaster ? 0.55 : hasNet2 ? 0.75 : 1.0;
      const sneaking = this.isSneaking();
      const playerMoving = Boolean(
        this.moveTarget ||
        (this.joystickVec.active && this.joystickVec.mag > 0.08) ||
        this.keys.arrowup || this.keys.arrowdown || this.keys.arrowleft || this.keys.arrowright ||
        this.keys.w || this.keys.a || this.keys.s || this.keys.d
      );

      for (let i = this.bugs.length - 1; i >= 0; i--) {
        const b = this.bugs[i];
        b.phase += dt * (b.spec.kind === 'fly' ? 3.2 : 1.2);

        if (b.spec.kind === 'fly') {
          b.mesh.position.x = b.homeX + Math.sin(b.phase * 0.85) * 1.65;
          b.mesh.position.y = b.homeY + Math.sin(b.phase * 2.5) * 0.28;
          b.mesh.position.z = b.homeZ + Math.cos(b.phase * 0.75) * 1.45;
          if (b.wingL && b.wingR) {
            const flap = Math.sin(t * 20 + b.phase) * 0.7;
            b.wingL.rotation.y = flap;
            b.wingR.rotation.y = -flap;
          }
        }

        const dist = Math.hypot(b.mesh.position.x - this.playerPos.x, b.mesh.position.z - this.playerPos.z);
        const alertRange = (b.spec.alertDist + 0.7) * stealthFactor;

        if (dist < alertRange) {
          if (!sneaking && playerMoving) b.alert += (108 + b.spec.spookRate * 95) * stealthFactor * dt;
          else if (sneaking && dist < 1.45) b.alert += 42 * b.spec.spookRate * dt;
          else if (sneaking && playerMoving) b.alert += (b.spec.rarity === 'normal' ? 4 : 16 * b.spec.spookRate) * stealthFactor * dt;
          else if (sneaking) b.alert = Math.max(0, b.alert - 16 * dt);
          else b.alert += 28 * b.spec.spookRate * dt;
        } else {
          b.alert = Math.max(0, b.alert - 32 * dt);
        }

        if (b.alert >= 100) {
          this.state.stats.bugEscapes += 1;
          MMI.Storage.resetCombo(this.state);
          MMI.Storage.saveState(this.state);
          MMI.Sfx.escape();
          this.notifyStatus(`💨 足音に気づかれて「${b.spec.name}」が逃げちゃったよ。「そーっと」で近づいてみよう。`);
          this.removeAndRespawnBug(b);
        }
      }

      this.emitHud();
    },

    updateNearbyInteract() {
      const keySuffix = this.isTouchUi() ? '' : '（Space）';

      // たからスポット優先
      for (const sp of this.treasureSpots) {
        if (!sp.dug && Math.hypot(this.playerPos.x - sp.x, this.playerPos.z - sp.z) < 2.2) {
          this.nearbyInteract = { type: 'treasure', spot: sp, label: `✨ たからを ほる！${keySuffix}` };
          return;
        }
      }

      if (Math.hypot(this.playerPos.x - 1.1, this.playerPos.z + 2.2) < 2.9) {
        this.nearbyInteract = { type: 'owl', label: `🦉 ホー博士と話す${keySuffix}` };
        return;
      }
      if (Math.hypot(this.playerPos.x + 7.2, this.playerPos.z + 3.2) < 2.9) {
        this.nearbyInteract = { type: 'shop', label: `🏪 にじいろマーケット${keySuffix}` };
        return;
      }
      if (this.playerPos.x >= -6.6 && this.playerPos.x <= -1.4 && Math.abs(this.playerPos.z - 5.4) < 2.1) {
        this.nearbyInteract = { type: 'garden', label: `🌱 花壇のおせわ${keySuffix}` };
        return;
      }
      if (Math.hypot(this.playerPos.x - 6.8, this.playerPos.z + 1.5) < 2.6) {
        this.nearbyInteract = { type: 'workbench', label: `🔨 できることを増やす${keySuffix}` };
        return;
      }
      for (const rm of this.residentMeshes) {
        const d = Math.hypot(this.playerPos.x - rm.res.pos.x, this.playerPos.z - rm.res.pos.z);
        if (d < 2.6) {
          this.nearbyInteract = { type: 'resident', residentId: rm.res.id, label: `${rm.res.emoji} ${rm.res.name}と話す${keySuffix}` };
          return;
        }
      }
      this.nearbyInteract = null;
    }
  };
})(window);
