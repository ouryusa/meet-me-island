(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * あつ森風 3Dの島ワールド＆リアルタイム釣り・虫取りエンジン（Three.js）
   * - まるっこく温かみのある3D地形・波打つ海・木々・ホー博士のおうち・道具台
   * - 段階的アンロックで「ひがしの橋→ひみつの岬」「きたの大樹」が3Dで出現して歩けるように！
   * - 釣り：魚影→ウキ投げ→フェイクつつき→ドボン！→糸テンション付きファイト勝負
   * - 虫取り：3Dの虫に「そーっと歩き」で近づき、警戒される前にちょうどいい間合いで網を振る！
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
    toolMeshes: {},
    waterMesh: null,
    waterBaseY: null,
    cloudGroups: [],
    bridgeGroup: null,
    brokenBridgeGroup: null,
    capeGroup: null,
    groveGroup: null,
    groveBlockGroup: null,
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
    nearbyInteract: null, // { type: 'owl' | 'workbench' | 'fish' | 'bug', label, target? }

    // 釣り状態マシン（魚影なし・どこにいるかわからない本物の待ち釣り！）
    // idle -> waiting -> nibbling -> biting -> fighting
    baitActiveOnWater: false,
    fishing: {
      phase: 'idle',
      targetFish: null, // { spec, area }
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
      this.buildPlayer();
      this.buildBobberAndLine();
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
    },

    buildScene() {
      const w = this.container.clientWidth || 960;
      const h = this.container.clientHeight || 540;

      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color(0x8ad8ff);
      this.scene.fog = new THREE.Fog(0xd6f3ff, 44, 110);

      this.camera = new THREE.PerspectiveCamera(42, w / h, 0.5, 180);
      this.camera.position.set(0, 17, 25);

      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.outputEncoding = THREE.sRGBEncoding;

      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      // やわらかい太陽光＋環境光（あつ森風の明るい立体感）
      const hemi = new THREE.HemisphereLight(0xfffdf5, 0x6db878, 0.85);
      this.scene.add(hemi);
      this.hemiLight = hemi;

      const sun = new THREE.DirectionalLight(0xfff5d6, 0.95);
      sun.position.set(22, 34, 20);
      sun.castShadow = true;
      sun.shadow.mapSize.width = 1024;
      sun.shadow.mapSize.height = 1024;
      sun.shadow.camera.near = 5;
      sun.shadow.camera.far = 95;
      const d = 34;
      sun.shadow.camera.left = -d;
      sun.shadow.camera.right = d;
      sun.shadow.camera.top = d;
      sun.shadow.camera.bottom = -d;
      sun.shadow.bias = -0.0005;
      this.scene.add(sun);
      this.sunLight = sun;

      // 夜のホタル（夜だけ光ってふわり舞う！）
      this.fireflyGroup = new THREE.Group();
      const ffMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      for (let i = 0; i < 16; i++) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), ffMat);
        dot.position.set(randRange(-11, 11), randRange(1.2, 3.6), randRange(-11, 11));
        dot.userData = { baseY: dot.position.y, phase: Math.random() * 10 };
        this.fireflyGroup.add(dot);
      }
      this.fireflyGroup.visible = false;
      this.scene.add(this.fireflyGroup);
    },

    buildIslandGeometry() {
      // 1. 広がる青い海（頂点がゆらゆら波打つ）
      const waterGeo = new THREE.PlaneGeometry(160, 160, 32, 32);
      waterGeo.rotateX(-Math.PI / 2);
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x35b8de,
        roughness: 0.25,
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

      // 2. 本島の砂浜（丸い島）
      const sandMat = new THREE.MeshStandardMaterial({ color: 0xfbe3a1, roughness: 0.92 });
      const mainSand = new THREE.Mesh(new THREE.CylinderGeometry(15.6, 17.2, 1.0, 40), sandMat);
      mainSand.position.set(0, -0.45, 0);
      mainSand.receiveShadow = true;
      this.scene.add(mainSand);

      // 3. 本島の緑の草地（少し盛り上がったあつ森風の丸い丘）
      const grassMat = new THREE.MeshStandardMaterial({ color: 0x7fd463, roughness: 0.88 });
      const mainGrass = new THREE.Mesh(new THREE.CylinderGeometry(12.8, 13.8, 0.65, 36), grassMat);
      mainGrass.position.set(0, 0.1, 0);
      mainGrass.receiveShadow = true;
      this.scene.add(mainGrass);

      // 小道（砂利タイル風の丸プレート）
      const pathMat = new THREE.MeshStandardMaterial({ color: 0xf1d69c, roughness: 0.95 });
      const pathPoints = [
        [0, 1.5, 2.2], [0, 4.5, 1.7], [0, 7.6, 1.6], [0, 10.6, 1.6], [0, 13.0, 1.5],
        [-3.2, 1.5, 1.4], [-6.0, 2.0, 1.4], [3.5, 1.5, 1.4], [7.0, 1.8, 1.4], [10.4, 2.0, 1.4],
        [0, -1.2, 1.8], [0, -7.8, 1.3], [0, -10.5, 1.3]
      ];
      pathPoints.forEach(([px, pz, r]) => {
        const disc = new THREE.Mesh(new THREE.CylinderGeometry(r, r + 0.1, 0.08, 16), pathMat);
        disc.position.set(px, 0.43, pz);
        disc.receiveShadow = true;
        this.scene.add(disc);
      });

      // 4. 南の木のさんばし（釣りスポット！）
      const woodMat = new THREE.MeshStandardMaterial({ color: 0xb97a45, roughness: 0.85 });
      const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x85522a, roughness: 0.9 });
      const pierGroup = new THREE.Group();
      for (let i = 0; i < 6; i++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.24, 0.95), i % 2 === 0 ? woodMat : new THREE.MeshStandardMaterial({ color: 0xc58650, roughness: 0.85 }));
        plank.position.set(0, 0.35, 13.8 + i * 1.05);
        plank.castShadow = true;
        plank.receiveShadow = true;
        pierGroup.add(plank);
      }
      [[-1.4, 15.0], [1.4, 15.0], [-1.4, 18.8], [1.4, 18.8]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.8, 10), darkWoodMat);
        post.position.set(px, -0.2, pz);
        post.castShadow = true;
        pierGroup.add(post);
      });
      this.scene.add(pierGroup);

      // 5. ホー博士の木のおうち＆3Dフクロウ
      this.buildOwlHouse(0, -4.6);

      // 6. 道具・島づくり作業台（できることを増やす場所）
      this.buildWorkbench(6.6, -2.6);

      // 6.5 島の3D住人たち（クマのガンタ・ネコのミケ・イヌのハル）
      this.buildResidents();

      // 7. はじまりの森（西側）のかわいい3D木々（虫がとまる＆ゆらせる木として登録！）
      const forestTrees = [
        [-9.2, -4.2], [-6.0, -6.5], [-10.0, 0.5], [-7.2, 4.6],
        [-9.4, 5.8], [-4.8, 7.6], [9.0, -6.2], [9.4, 6.2]
      ];
      forestTrees.forEach(([tx, tz]) => {
        const mesh = this.addCuteTree(tx, tz, 1.0, false);
        this.treeSpots.push({ x: tx, z: tz, area: 'any', mesh, shakeTimer: 0, cooldown: 0 });
      });

      // 可愛い小さな花をあちこちに配置
      const flowerColors = [0xff7eb6, 0xffd447, 0xff8f66, 0x99d6ff, 0xffffff];
      for (let i = 0; i < 24; i++) {
        const ang = (i / 24) * Math.PI * 2 + 0.3;
        const rad = 5.2 + (i % 4) * 1.9;
        const fx = Math.cos(ang) * rad;
        const fz = Math.sin(ang) * rad;
        if (Math.hypot(fx, fz + 4.6) < 3.4 || Math.hypot(fx - 6.6, fz + 2.6) < 2.5) continue;
        this.addFlower(fx, fz, flowerColors[i % flowerColors.length]);
      }

      // 8. 東の橋（壊れた状態 vs 開通状態）＆「ひみつの岬」（レア釣りエリア）
      this.buildEastBridgeAndCape();

      // 9. 北の坂道（通行止め vs 開通）＆「きらめきの大樹」（レア虫エリア）
      this.buildNorthGrove();

      // 10. ふわふわ3D雲
      for (let i = 0; i < 6; i++) {
        const cg = this.createCloud();
        cg.position.set(-32 + i * 14, 15 + (i % 3) * 2.5, -24 + (i % 2) * 12);
        this.scene.add(cg);
        this.cloudGroups.push(cg);
      }

      // 11. クリック移動先マーカー
      const ringGeo = new THREE.RingGeometry(0.45, 0.72, 24);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe46b, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
      this.destRing = new THREE.Mesh(ringGeo, ringMat);
      this.destRing.position.y = 0.5;
      this.destRing.visible = false;
      this.scene.add(this.destRing);
    },

    addCuteTree(x, z, scale, isSakura) {
      const g = new THREE.Group();
      const s = scale || 1.0;

      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35 * s, 0.5 * s, 2.2 * s, 10),
        new THREE.MeshStandardMaterial({ color: 0x9b6238, roughness: 0.9 })
      );
      trunk.position.y = 1.1 * s;
      trunk.castShadow = true;
      trunk.receiveShadow = true;
      g.add(trunk);

      const leafColor = isSakura ? 0xff9ec7 : 0x4fb34b;
      const leafColor2 = isSakura ? 0xffb8d7 : 0x62c459;
      const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.8 });
      const leafMat2 = new THREE.MeshStandardMaterial({ color: leafColor2, roughness: 0.8 });

      const c1 = new THREE.Mesh(new THREE.SphereGeometry(1.55 * s, 14, 12), leafMat);
      c1.position.set(0, 2.85 * s, 0);
      c1.castShadow = true;
      g.add(c1);

      const c2 = new THREE.Mesh(new THREE.SphereGeometry(1.1 * s, 12, 10), leafMat2);
      c2.position.set(-0.85 * s, 2.5 * s, 0.5 * s);
      c2.castShadow = true;
      g.add(c2);

      const c3 = new THREE.Mesh(new THREE.SphereGeometry(1.05 * s, 12, 10), leafMat2);
      c3.position.set(0.85 * s, 2.55 * s, -0.4 * s);
      c3.castShadow = true;
      g.add(c3);

      // かわいい実（りんご）
      if (!isSakura) {
        const fruitMat = new THREE.MeshStandardMaterial({ color: 0xff6b6b, roughness: 0.4 });
        [[0.75, 2.3, 1.0], [-0.7, 2.7, 0.95]].forEach(([fx, fy, fz]) => {
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 8, 8), fruitMat);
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
        new THREE.CylinderGeometry(0.05, 0.05, 0.35, 6),
        new THREE.MeshStandardMaterial({ color: 0x3b8c3b })
      );
      stem.position.y = 0.17;
      g.add(stem);

      const petal = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 8, 8),
        new THREE.MeshStandardMaterial({ color: hexColor, roughness: 0.6 })
      );
      petal.scale.y = 0.55;
      petal.position.y = 0.36;
      g.add(petal);

      const center = new THREE.Mesh(
        new THREE.SphereGeometry(0.09, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0xffe45e })
      );
      center.position.y = 0.41;
      g.add(center);

      g.position.set(x, 0.42, z);
      this.scene.add(g);
      return g;
    },

    buildOwlHouse(x, z) {
      const g = new THREE.Group();
      // まるっこい家本体
      const wall = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.25, 2.3, 18),
        new THREE.MeshStandardMaterial({ color: 0xf4e3c1, roughness: 0.85 })
      );
      wall.position.y = 1.15;
      wall.castShadow = true;
      wall.receiveShadow = true;
      g.add(wall);

      // 緑のとんがり屋根
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(2.85, 2.1, 18),
        new THREE.MeshStandardMaterial({ color: 0x4ca66b, roughness: 0.75 })
      );
      roof.position.y = 3.2;
      roof.castShadow = true;
      g.add(roof);

      // ドア
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 1.35, 0.25),
        new THREE.MeshStandardMaterial({ color: 0x8f5732, roughness: 0.8 })
      );
      door.position.set(0, 0.68, 2.12);
      g.add(door);

      // 3Dホー博士（家の前にいる！）
      const owl = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.62, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0x8c6244, roughness: 0.85 })
      );
      body.scale.set(1, 1.15, 0.95);
      body.position.y = 0.7;
      body.castShadow = true;
      owl.add(body);

      const belly = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 12, 10),
        new THREE.MeshStandardMaterial({ color: 0xf7e7cc })
      );
      belly.position.set(0, 0.62, 0.34);
      owl.add(belly);

      [-0.22, 0.22].forEach((ex) => {
        const eyeW = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), new THREE.MeshStandardMaterial({ color: 0xffffff }));
        eyeW.position.set(ex, 0.92, 0.48);
        owl.add(eyeW);
        const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshStandardMaterial({ color: 0x222222 }));
        pupil.position.set(ex, 0.92, 0.63);
        owl.add(pupil);
      });

      const beak = new THREE.Mesh(
        new THREE.ConeGeometry(0.12, 0.26, 8),
        new THREE.MeshStandardMaterial({ color: 0xf5a623 })
      );
      beak.rotation.x = Math.PI / 2;
      beak.position.set(0, 0.78, 0.62);
      owl.add(beak);

      // 博士帽
      const hatTop = new THREE.Mesh(
        new THREE.BoxGeometry(0.8, 0.1, 0.8),
        new THREE.MeshStandardMaterial({ color: 0x384b6b })
      );
      hatTop.position.set(0, 1.4, 0);
      owl.add(hatTop);

      owl.position.set(1.5, 0, 2.3);
      owl.rotation.y = -0.35;
      g.add(owl);
      this.owlMesh = owl;

      g.position.set(x, 0.4, z);
      this.scene.add(g);
    },

    buildWorkbench(x, z) {
      const g = new THREE.Group();
      const top = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.25, 1.3),
        new THREE.MeshStandardMaterial({ color: 0xd99b5e, roughness: 0.8 })
      );
      top.position.y = 0.95;
      top.castShadow = true;
      g.add(top);

      [[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.1, 0.1, 0.95, 8),
          new THREE.MeshStandardMaterial({ color: 0x8c5830 })
        );
        leg.position.set(lx, 0.47, lz);
        g.add(leg);
      });

      // 作業台の上の看板ポール
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(1.0, 0.7, 0.12),
        new THREE.MeshStandardMaterial({ color: 0xffe066, roughness: 0.6 })
      );
      sign.position.set(0, 1.55, -0.5);
      g.add(sign);

      g.position.set(x, 0.4, z);
      this.scene.add(g);
    },

    buildResidents() {
      const list = MMI.RESIDENTS || [];
      list.forEach((res) => {
        const g = new THREE.Group();

        // 足元の影
        const shadow = new THREE.Mesh(
          new THREE.CircleGeometry(0.62, 14),
          new THREE.MeshBasicMaterial({ color: 0x204030, transparent: true, opacity: 0.24 })
        );
        shadow.rotation.x = -Math.PI / 2;
        shadow.position.y = 0.04;
        g.add(shadow);

        const bodyMat = new THREE.MeshStandardMaterial({ color: res.bodyColor, roughness: 0.8 });
        const shirtMat = new THREE.MeshStandardMaterial({ color: res.shirtColor, roughness: 0.75 });

        // 体（服）
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.46, 0.8, 12), shirtMat);
        torso.position.y = 0.72;
        torso.castShadow = true;
        g.add(torso);

        // 頭
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.5, 14, 12), bodyMat);
        head.position.y = 1.48;
        head.castShadow = true;
        g.add(head);

        // 動物ごとの特徴的な耳
        if (res.id === 'ganta') {
          // クマの丸い耳
          [-0.36, 0.36].forEach((ex) => {
            const ear = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), bodyMat);
            ear.position.set(ex, 1.9, 0);
            g.add(ear);
          });
        } else if (res.id === 'mike') {
          // ネコの三角耳
          [-0.3, 0.3].forEach((ex) => {
            const ear = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.36, 6), bodyMat);
            ear.position.set(ex, 1.96, 0);
            ear.rotation.z = ex < 0 ? 0.22 : -0.22;
            g.add(ear);
          });
        } else {
          // イヌの垂れ耳
          [-0.45, 0.45].forEach((ex) => {
            const ear = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: 0x9c6c40, roughness: 0.85 }));
            ear.scale.set(0.65, 1.45, 0.8);
            ear.position.set(ex, 1.44, 0.05);
            g.add(ear);
          });
        }

        // 目＆鼻
        const eyeMat = new THREE.MeshStandardMaterial({ color: 0x222222 });
        [-0.17, 0.17].forEach((ex) => {
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), eyeMat);
          eye.position.set(ex, 1.5, 0.45);
          g.add(eye);
        });
        const snout = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfff0dc }));
        snout.scale.set(1.2, 0.85, 0.9);
        snout.position.set(0, 1.36, 0.45);
        g.add(snout);

        // 頭上のイベント案内マーカー（未クリアのときキラキラ浮く！）
        const marker = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.24, 0),
          new THREE.MeshStandardMaterial({ color: 0xffd447, emissive: 0xf59e0b, emissiveIntensity: 0.55 })
        );
        marker.position.set(0, 2.55, 0);
        g.add(marker);

        g.position.set(res.pos.x, 0.42, res.pos.z);
        this.scene.add(g);
        this.residentMeshes.push({ res, group: g, marker });
      });
    },

    buildEastBridgeAndCape() {
      // 壊れた橋（解放前）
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

      // 開通した立派な木の橋（解放後）
      this.bridgeGroup = new THREE.Group();
      const bridgeWood = new THREE.MeshStandardMaterial({ color: 0xc9884c, roughness: 0.8 });
      for (let i = 0; i < 6; i++) {
        const plank = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.25, 2.7), bridgeWood);
        plank.position.set(13.2 + i * 1.05, 0.42 + Math.sin((i / 5) * Math.PI) * 0.28, 2.0);
        plank.castShadow = true;
        plank.receiveShadow = true;
        this.bridgeGroup.add(plank);
      }
      // 手すり
      [-1.2, 1.2].forEach((rz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, 0.16), darkWood);
        rail.position.set(15.8, 1.25, 2.0 + rz);
        this.bridgeGroup.add(rail);
      });
      this.scene.add(this.bridgeGroup);

      // ひみつの岬（東の小島：遠目から常に見えるけど橋がないと渡れない！）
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

      // 岬のシンボル灯り岩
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
      // 解放前の丸太バリケード
      this.groveBlockGroup = new THREE.Group();
      const logMat = new THREE.MeshStandardMaterial({ color: 0x8d5b34, roughness: 0.9 });
      [-1.0, 0, 1.0].forEach((bx) => {
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 1.2, 10), logMat);
        log.position.set(bx, 0.9, -12.6);
        this.groveBlockGroup.add(log);
      });
      this.scene.add(this.groveBlockGroup);

      // 解放後の「きらめきの大樹」エリア＋連絡路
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

      // 桜色のシンボル大樹（常に見えるが、解放すると歩いて行けてちょうレア虫が湧く！）
      const tBig = this.addCuteTree(0, -25.2, 1.75, true);
      const tLeft = this.addCuteTree(-4.2, -22.2, 1.05, true);
      const tRight = this.addCuteTree(4.2, -22.2, 1.05, true);
      this.treeSpots.push({ x: 0, z: -25.2, area: 'grove', mesh: tBig, shakeTimer: 0, cooldown: 0 });
      this.treeSpots.push({ x: -4.2, z: -22.2, area: 'grove', mesh: tLeft, shakeTimer: 0, cooldown: 0 });
      this.treeSpots.push({ x: 4.2, z: -22.2, area: 'grove', mesh: tRight, shakeTimer: 0, cooldown: 0 });

      // 華やかな花畑
      [[-2.4, -20.5, 0xff7eb6], [2.4, -20.5, 0xffd447], [-3.2, -24.5, 0xa78bfa], [3.2, -24.5, 0x38bdf8]].forEach(([fx, fz, col]) => {
        this.addFlower(fx, fz, col);
      });
    },

    createCloud() {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
      [[0, 0, 0, 1.6], [1.4, -0.2, 0.2, 1.2], [-1.3, -0.15, -0.2, 1.25]].forEach(([cx, cy, cz, r]) => {
        const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 10), mat);
        m.position.set(cx, cy, cz);
        g.add(m);
      });
      return g;
    },

    buildPlayer() {
      this.playerGroup = new THREE.Group();
      this.playerRig = new THREE.Group();

      // 足元の影
      const shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(0.68, 16),
        new THREE.MeshBasicMaterial({ color: 0x204030, transparent: true, opacity: 0.24 })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.04;
      this.playerGroup.add(shadowDisc);

      // 左足・右足
      const legMat = new THREE.MeshStandardMaterial({ color: 0x524037, roughness: 0.85 });
      this.legL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 8), legMat);
      this.legL.position.set(-0.22, 0.28, 0);
      this.legL.castShadow = true;
      this.playerRig.add(this.legL);

      this.legR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 8), legMat);
      this.legR.position.set(0.22, 0.28, 0);
      this.legR.castShadow = true;
      this.playerRig.add(this.legR);

      // まるい胴体（服）
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.38, 0.48, 0.85, 14),
        new THREE.MeshStandardMaterial({ color: 0x3ea683, roughness: 0.75 })
      );
      body.position.y = 0.88;
      body.castShadow = true;
      this.playerRig.add(body);

      // まるい頭
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xffe0c2, roughness: 0.75 })
      );
      head.position.y = 1.65;
      head.castShadow = true;
      this.playerRig.add(head);

      // ぼうし（あつ森風の元気なカラー）
      const hat = new THREE.Mesh(
        new THREE.SphereGeometry(0.58, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: 0xff7f5c, roughness: 0.7 })
      );
      hat.position.y = 1.72;
      hat.castShadow = true;
      this.playerRig.add(hat);

      const brim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, 0.08, 16),
        new THREE.MeshStandardMaterial({ color: 0xff9473, roughness: 0.7 })
      );
      brim.position.set(0, 1.72, 0.12);
      this.playerRig.add(brim);

      // 目＆ほっぺ（+Z方向が正面）
      const eyeMat = new THREE.MeshStandardMaterial({ color: 0x262f3b });
      const cheekMat = new THREE.MeshStandardMaterial({ color: 0xff9eb2 });
      [-0.19, 0.19].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeMat);
        eye.position.set(ex, 1.62, 0.49);
        this.playerRig.add(eye);
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), cheekMat);
        cheek.position.set(ex * 1.5, 1.5, 0.47);
        this.playerRig.add(cheek);
      });

      // 右手ピボット（道具を持つ）
      this.handPivot = new THREE.Group();
      this.handPivot.position.set(0.48, 1.05, 0.15);

      // ① 3D釣りざお
      const rodGroup = new THREE.Group();
      this.rodStick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.06, 2.3, 8),
        new THREE.MeshStandardMaterial({ color: 0x9b6238, roughness: 0.7 })
      );
      this.rodStick.rotation.x = Math.PI * 0.34;
      this.rodStick.position.set(0, 0.55, 0.95);
      rodGroup.add(this.rodStick);
      this.handPivot.add(rodGroup);
      this.toolMeshes.rod = rodGroup;

      // ② 3D虫あみ
      const netGroup = new THREE.Group();
      this.netStick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.05, 1.8, 8),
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
        new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide })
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

      // 釣り糸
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

    syncUnlocksAndTheme() {
      if (!this.state || !this.scene) return;
      const slot = MMI.Storage.getCurrentTimeSlot(this.state);
      this.scene.background = new THREE.Color(slot.skyHex);
      this.scene.fog = new THREE.Fog(slot.fogHex, 46, 115);
      if (this.sunLight) {
        this.sunLight.color.setHex(slot.sunHex);
        this.sunLight.intensity = slot.sunIntensity;
      }
      if (this.hemiLight) {
        this.hemiLight.intensity = slot.hemiIntensity;
      }
      if (this.fireflyGroup) {
        this.fireflyGroup.visible = slot.id === 'night';
      }

      const hasBridge = MMI.Storage.hasUnlock(this.state, 'east_bridge');
      const hasGrove = MMI.Storage.hasUnlock(this.state, 'north_grove');
      const hasRod2 = MMI.Storage.hasUnlock(this.state, 'rod_lv2');
      const hasNet2 = MMI.Storage.hasUnlock(this.state, 'net_lv2');
      const hasMaster = MMI.Storage.hasUnlock(this.state, 'master_gear');

      if (this.bridgeGroup) this.bridgeGroup.visible = hasBridge;
      if (this.brokenBridgeGroup) this.brokenBridgeGroup.visible = !hasBridge;
      if (this.groveGroup) this.groveGroup.visible = hasGrove;
      if (this.groveBlockGroup) this.groveBlockGroup.visible = !hasGrove;

      // 道具の3D見た目アップグレード
      if (this.rodStick) {
        this.rodStick.material.color.setHex(hasMaster ? 0xf5b82e : hasRod2 ? 0x2b8cd6 : 0x9b6238);
      }
      if (this.netRim) {
        this.netRim.material.color.setHex(hasMaster ? 0xf5b82e : hasNet2 ? 0xec4899 : 0x3b9c79);
        const sc = hasMaster ? 1.3 : hasNet2 ? 1.18 : 1.0;
        this.netRim.scale.set(sc, sc, sc);
      }

      this.updateEquippedToolVisual();
    },

    // ---- 生き物（3D虫）のスポーン＆更新（魚影は表示しない！） ----
    spawnInitialWildlife() {
      for (let i = 0; i < 6; i++) this.spawnBug(false);
    },

    refreshWildlifeForTime() {
      // 時間帯が変わったら一部の虫を入れ替え、木のりんご状態もリセット
      this.treeSpots.forEach((ts) => {
        ts.droppedAppleThisSlot = false;
        ts.cooldown = 0;
      });
      while (this.bugs.length > 3) {
        const b = this.bugs.pop();
        this.scene.remove(b.mesh);
      }
      for (let i = 0; i < 3; i++) this.spawnBug(false);
    },

    spawnFish() {
      // 魚影は出さない仕様（互換用no-op）
    },

    updateEquippedToolVisual() {
      const tool = (this.state && this.state.equippedTool) || 'rod';
      if (this.toolMeshes.rod) this.toolMeshes.rod.visible = tool === 'rod';
      if (this.toolMeshes.net) this.toolMeshes.net.visible = tool === 'net';
    },

    setEquippedTool(tool) {
      if (this.fishing.phase !== 'idle') {
        this.cancelFishing();
      }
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

    // ---- 初期虫スポーンは上で定義済み ----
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

      // レア虫にはキラッと光る輪っか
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
        alert: 0, // 0..100 (100で逃げる！)
        phase: Math.random() * 10
      });
    },

    // ---- 地形の歩行可能チェック ----
    isWalkable(x, z) {
      // 本島（砂浜含む）
      if (Math.hypot(x, z) <= 14.9) return true;
      // 南のさんばし
      if (Math.abs(x) <= 1.5 && z >= 13.0 && z <= 19.3) return true;
      // ひがしの橋＆ひみつの岬（解放後）
      if (MMI.Storage.hasUnlock(this.state, 'east_bridge')) {
        if (x >= 12.2 && x <= 19.2 && z >= 0.8 && z <= 3.2) return true;
        if (Math.hypot(x - 24.5, z - 2.0) <= 6.7) return true;
      }
      // きたの坂道＆きらめきの大樹（解放後）
      if (MMI.Storage.hasUnlock(this.state, 'north_grove')) {
        if (Math.abs(x) <= 1.7 && z <= -12.0 && z >= -18.2) return true;
        if (Math.hypot(x, z + 23.5) <= 6.8) return true;
      }
      return false;
    },

    // ---- 入力バインド ----
    bindInputs() {
      if (this._bound) return;
      this._bound = true;

      this._raycaster = new THREE.Raycaster();
      this._mouse = new THREE.Vector2();
      this._groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.4);

      // 釣り中（ヒット・ファイト）はタッチの瞬間に即反応させて連打を超快適にする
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

        // 釣り中ならクリック／タップでアクション（引き上げ／連打）
        if (this.fishing.phase !== 'idle') {
          this.handlePrimaryAction();
          return;
        }

        const hit = new THREE.Vector3();
        if (this._raycaster.ray.intersectPlane(this._groundPlane, hit)) {
          // もしホー博士のおうち付近をクリックしたら、そこへ歩く
          if (Math.hypot(hit.x, hit.z + 4.6) < 3.0) {
            this.moveTarget = { x: 0.8, z: -1.4, onArrive: () => this.callbacks.onOpenOwl && this.callbacks.onOpenOwl() };
            this.showDestRing(0.8, -1.4);
            return;
          }
          // 作業台付近をクリックしたらそこへ歩く
          if (Math.hypot(hit.x - 6.6, hit.z + 2.6) < 2.2) {
            this.moveTarget = { x: 6.4, z: -0.6, onArrive: () => this.callbacks.onOpenUnlocks && this.callbacks.onOpenUnlocks() };
            this.showDestRing(6.4, -0.6);
            return;
          }
          // 住人をクリックしたらそこへ歩いて話しかける
          for (const rm of this.residentMeshes) {
            const rx = rm.res.pos.x;
            const rz = rm.res.pos.z;
            if (Math.hypot(hit.x - rx, hit.z - rz) < 1.9) {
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
          // 海（魚影方向）をクリック＆釣りざお装備＆主人公が水辺にいるならそのままキャスト！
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

    // ---- メインアクション（Space / アクションボタン） ----
    handlePrimaryAction() {
      // 1. 釣り中の処理
      if (this.fishing.phase !== 'idle') {
        this.handleFishingInput();
        return;
      }

      // 2. 近くにホー博士・作業台があれば優先して開く（ただし道具を持って虫や水辺を狙っているときは道具優先）
      if (this.nearbyInteract && this.nearbyInteract.type === 'owl') {
        this.callbacks.onOpenOwl && this.callbacks.onOpenOwl();
        return;
      }
      if (this.nearbyInteract && this.nearbyInteract.type === 'workbench') {
        this.callbacks.onOpenUnlocks && this.callbacks.onOpenUnlocks();
        return;
      }
      if (this.nearbyInteract && this.nearbyInteract.type === 'resident') {
        this.callbacks.onOpenResident && this.callbacks.onOpenResident(this.nearbyInteract.residentId);
        return;
      }

      // 3. 装備している道具のアクション
      const tool = this.state.equippedTool || 'rod';
      if (tool === 'rod') {
        this.startFishingCast();
      } else if (tool === 'net') {
        this.swingNet();
      } else {
        this.shakeNearestTree();
      }
    },

    // ---- まきエサ（海なら次の1投でレア魚が寄ってくる！森ならレア虫が飛んでくる！） ----
    useBait() {
      if ((this.state.baitCount || 0) <= 0) {
        this.notifyStatus('🪱 まきエサがないよ！「🔨 できることをふやす」で15コインで買えるよ。');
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
        this.notifyStatus('🪱 海にまきエサをまいたよ！つぎにウキを投げると ✨レア以上の魚 が寄ってきやすいよ！');
      } else {
        const bx = this.playerPos.x + Math.sin(this.playerYaw) * 3.0;
        const bz = this.playerPos.z + Math.cos(this.playerYaw) * 3.0;
        const onGrove = this.playerPos.z < -15;
        this.spawnBug(onGrove, { x: bx, z: bz }, true);
        this.notifyStatus('🪱 あまいミツをまいたよ！近くに ✨レア虫 が飛んできた！そーっと近づこう！');
      }
      return true;
    },

    // ---- 木ゆらしアクション（手ぶらで木をゆらすとコインやりんご・レア虫が落ちてくる！） ----
    shakeNearestTree() {
      let targetTree = null;
      let minDist = 3.2;
      for (const t of this.treeSpots) {
        const d = Math.hypot(t.x - this.playerPos.x, t.z - this.playerPos.z);
        if (d < minDist) {
          minDist = d;
          targetTree = t;
        }
      }

      if (!targetTree) {
        this.notifyStatus('🌳 木のすぐそばで「Space」を押すと木をゆらせるよ！釣りや虫取りは道具を切り替えてね。');
        return;
      }

      if (targetTree.cooldown > 0) {
        this.notifyStatus('🌳 この木はいまゆらしたばかりだよ。ほかの木をゆらしてみよう！');
        return;
      }

      if (!MMI.Storage.consumeStamina(this.state, 6)) {
        this.notifyStatus('😮‍💨 たいりょくが たりないよ！🍎りんごを たべるか、🏕️ひとやすみ しよう！');
        if (this.callbacks.onStaminaLow) this.callbacks.onStaminaLow();
        return;
      }

      targetTree.shakeTimer = 0.5;
      targetTree.cooldown = 45; // 同じ木はしばらくゆらせない（りんごの乱獲防止）
      this.state.stats.treeShakes = (this.state.stats.treeShakes || 0) + 1;
      MMI.Sfx.swingNet();

      const roll = Math.random();
      if (roll < 0.25 && !targetTree.droppedAppleThisSlot) {
        targetTree.droppedAppleThisSlot = true;
        this.state.apples = (this.state.apples || 0) + 1;
        MMI.Storage.saveState(this.state);
        MMI.Sfx.catchNormal();
        this.notifyStatus('🍎 ガサガサッ！貴重な「回復りんご（+1個）」が落ちてきたよ！大事に使おう。');
        if (this.callbacks.onTreeReward) this.callbacks.onTreeReward(0);
      } else if (roll < 0.60) {
        const bx = targetTree.x + (this.playerPos.x >= targetTree.x ? 1.5 : -1.5);
        const bz = targetTree.z + 1.4;
        this.spawnBug(targetTree.area === 'grove', { x: bx, z: bz }, Math.random() < 0.45);
        MMI.Storage.saveState(this.state);
        this.notifyStatus('🪲 ガサガサッ！木から虫が落ちてきたよ！すぐ「🥅 虫あみ」に変えてそーっと捕まえよう！');
        if (this.callbacks.onTreeReward) this.callbacks.onTreeReward(0);
      } else {
        MMI.Storage.saveState(this.state);
        this.notifyStatus('🍃 ガサガサッ…葉っぱが落ちただけで、なにも落ちてこなかったよ。');
        if (this.callbacks.onTreeReward) this.callbacks.onTreeReward(0);
      }
    },

    // ---- 本物の釣りロジック ----
    startFishingCast() {
      const forwardX = Math.sin(this.playerYaw);
      const forwardZ = Math.cos(this.playerYaw);
      const castX = this.playerPos.x + forwardX * 4.4;
      const castZ = this.playerPos.z + forwardZ * 4.4;

      if (this.isWalkable(castX, castZ)) {
        this.notifyStatus('🌊 海やさんばしのほうを向いて「🎣 投げる」を押してね！');
        return;
      }

      if (!MMI.Storage.consumeStamina(this.state, 10)) {
        this.notifyStatus('😮‍💨 たいりょくが たりないよ！🍎りんごを たべるか、🏕️ひとやすみ して元気を回復しよう！');
        if (this.callbacks.onStaminaLow) this.callbacks.onStaminaLow();
        return;
      }
      if (this.callbacks.onStaminaChanged) this.callbacks.onStaminaChanged();

      this.moveTarget = null;
      if (this.destRing) this.destRing.visible = false;

      // 魚影は見えない！場所（本島 or ひみつの岬）・時間帯・まきエサ・道具から裏側で魚を抽選
      const onCape = this.playerPos.x > 16.5 && MMI.Storage.hasUnlock(this.state, 'east_bridge');
      const pool = MMI.CONFIG.FISH_POOL.filter((f) => (onCape ? true : f.area === 'any'));
      const boosts = this.getRareBoosts();
      const timeId = MMI.Storage.getCurrentTimeSlot(this.state).id;
      const forceRare = Boolean(this.baitActiveOnWater);
      this.baitActiveOnWater = false;

      const spec = pickWeighted(pool, boosts.fishRare, boosts.fishSuper, timeId, forceRare);
      // 約30%は魚がなかなか寄ってこない「静かな時間（ボウズ）」あり！（まきエサ時は必ず来る）
      const isEmptySpot = !forceRare && Math.random() < 0.30;

      // 本物の釣りらしいじっくり待ち時間（大物・レアほど長く静かに待つ！）
      const initialWait = forceRare
        ? randRange(3.2, 5.5)
        : isEmptySpot
          ? randRange(15.0, 22.0) // かなり待っても静かな時間（場所を変える判断も大事！）
          : spec.rarity === 'super_rare'
            ? randRange(10.5, 17.5)
            : spec.rarity === 'rare'
              ? randRange(7.5, 13.5)
              : randRange(4.8, 9.8);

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

      this.notifyStatus('🌊 ウキを投げたよ！海の下に何がひそんでいるかな…？焦らず「ドボン！」を待ってみよう！');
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
          this.notifyStatus(`💦 あっ、早すぎた！（${waited}秒待ったよ）ウキが「ドボン！」と沈むまで待つと釣れるよ`);
        } else {
          this.state.stats.earlyAbandons = (this.state.stats.earlyAbandons || 0) + 1;
          this.notifyStatus(`🎣 ${waited}秒待って引き上げたよ。もう少しじっくり待つか、別の海辺で試してみよう！`);
        }
        MMI.Storage.saveState(this.state);
        this.cancelFishing();
        return;
      }

      if (f.phase === 'biting') {
        // ナイスタイミング！ファイト開始！
        MMI.Sfx.bite();
        f.phase = 'fighting';
        f.progress = 34;
        f.tension = 18;
        f.thrashing = false;
        f.thrashTimer = randRange(0.7, 1.3);
        this.spawnSplash(f.bobberPos.x, -0.25, f.bobberPos.z, 14);
        this.notifyStatus('🔥 ヒット！！暴れてないときに連打でひっぱろう（赤いときに引きすぎると糸が切れるよ！）');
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
          this.failFishing('💥 バチン！魚が暴れているときに引きすぎて糸が切れちゃった…！');
        } else if (f.progress >= 100) {
          this.succeedFishing();
        }
        this.emitHud();
      }
    },

    updateFishing(dt) {
      const f = this.fishing;
      if (f.phase === 'idle') return;

      // 釣り糸を竿先→ウキへつなぐ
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
            this.notifyStatus(`🌊 ${waited}秒じっくり待ったけど、ここは静かだったみたい…別の海辺に投げてみよう！`);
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
            this.notifyStatus('🫧 チョン…（なにかがウキをつついた！まだフェイクかも…！）');
          } else {
            // 本命のドボン！
            f.phase = 'biting';
            const hasRod2 = MMI.Storage.hasUnlock(this.state, 'rod_lv2');
            const hasMaster = MMI.Storage.hasUnlock(this.state, 'master_gear');
            const bonusMs = (hasRod2 ? 160 : 0) + (hasMaster ? 180 : 0);
            f.biteWindow = (f.targetFish.spec.windowMs + bonusMs) / 1000;
            MMI.Sfx.bite();
            this.bobberGroup.position.y = -0.72;
            this.spawnSplash(f.bobberPos.x, -0.25, f.bobberPos.z, 16);
            this.notifyStatus('❗ ドボンッ！！いま「ひっぱる！」（Space）を押して！！');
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
        if (f.biteWindow <= 0) {
          this.failFishing('💦 あっ、タイミングを逃して魚が逃げちゃった！');
        }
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

        if (f.progress <= 0) {
          this.failFishing('💦 力が強すぎて引き込まれ、逃げられちゃった…！');
        }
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
        ? `（逃げた影：${MMI.CONFIG.RARITY_META[fish.spec.rarity].badge}クラス！）`
        : '';
      this.notifyStatus(message + rareSuffix);
      if (fish) this.removeAndRespawnFish(fish);
      this.cancelFishing();
    },

    succeedFishing() {
      const fish = this.fishing.targetFish;
      const spec = fish.spec;
      const waited = Number((this.fishing.waitedSec || 0).toFixed(1));
      this.state.stats.totalWaitSec = Number(((this.state.stats.totalWaitSec || 0) + waited).toFixed(1));
      this.state.stats.longestWaitSec = Math.max(this.state.stats.longestWaitSec || 0, waited);
      if (waited >= 3.5) {
        this.state.stats.patientCatches = (this.state.stats.patientCatches || 0) + 1;
      }

      const sizeCm = Number(randRange(spec.minCm, spec.maxCm).toFixed(1));
      const { isNew, isRecord } = MMI.Storage.recordFishCatch(this.state, spec, sizeCm);

      if (spec.rarity === 'super_rare') MMI.Sfx.catchSuperRare();
      else if (spec.rarity === 'rare') MMI.Sfx.catchRare();
      else MMI.Sfx.catchNormal();

      this.spawnSplash(this.fishing.bobberPos.x, -0.1, this.fishing.bobberPos.z, 22);
      this.cancelFishing();

      if (this.callbacks.onCatchResult) {
        this.callbacks.onCatchResult({
          kind: 'fish',
          spec,
          sizeText: `${sizeCm} cm`,
          waitedSec: waited,
          isNew,
          isRecord
        });
      }
    },

    cancelFishing() {
      this.fishing.phase = 'idle';
      this.fishing.targetFish = null;
      if (this.bobberGroup) this.bobberGroup.visible = false;
      if (this.fishLine) this.fishLine.visible = false;
      this.emitHud();
    },

    removeAndRespawnFish() {
      // 魚影なし仕様のためno-op
    },

    // ---- 本物の虫取りロジック（難易度アップ：そーっと接近＋シビアな間合いで網振り） ----
    swingNet() {
      if (this.netSwingTimer > 0) return;

      if (!MMI.Storage.consumeStamina(this.state, 10)) {
        this.notifyStatus('😮‍💨 たいりょくが たりないよ！🍎りんごを たべるか、🏕️ひとやすみ して元気を回復しよう！');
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
      // 虫取りを本格的に手応えある難易度へ（しっかり間合いを合わせないと空振り！）
      const catchRadius = hasMaster ? 1.88 : hasNet2 ? 1.52 : 1.18;

      const fx = this.playerPos.x + Math.sin(this.playerYaw) * 1.95;
      const fz = this.playerPos.z + Math.cos(this.playerYaw) * 1.95;

      let caught = null;
      let spooked = null;

      for (const b of this.bugs) {
        const d = Math.hypot(b.mesh.position.x - fx, b.mesh.position.z - fz);
        if (d <= catchRadius) {
          // レア以上はそーっと近づいていないと直前でかわされることがある！
          if (b.spec.rarity !== 'normal' && !this.isSneaking() && Math.random() < 0.65) {
            spooked = b;
            break;
          }
          caught = b;
          break;
        }
        if (d <= catchRadius + 3.0) {
          spooked = b;
        }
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
          this.callbacks.onCatchResult({
            kind: 'bug',
            spec,
            sizeText: `${sizeMm} mm`,
            isNew,
            isRecord,
            usedSneak
          });
        }
      } else if (spooked) {
        this.state.stats.bugEscapes += 1;
        MMI.Storage.resetCombo(this.state);
        MMI.Storage.saveState(this.state);
        MMI.Sfx.escape();
        const rareLabel = spooked.spec.rarity !== 'normal' ? `（${MMI.CONFIG.RARITY_META[spooked.spec.rarity].badge}だった！）` : '';
        this.notifyStatus(`💨 あっ、空振りの音で「${spooked.spec.name}」が逃げちゃった！${rareLabel}`);
        this.removeAndRespawnBug(spooked);
      } else {
        this.notifyStatus('🥅 シュッ！木や花の虫に「🤫 そーっと」近づいて振ってみよう！');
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
      // 一番近い虫の警戒度もHUDへ渡す
      let nearestBug = null;
      let minBugDist = 5.8;
      for (const b of this.bugs) {
        const d = Math.hypot(b.mesh.position.x - this.playerPos.x, b.mesh.position.z - this.playerPos.z);
        if (d < minBugDist) {
          minBugDist = d;
          nearestBug = { bug: b, dist: d };
        }
      }

      this.callbacks.onHudUpdate({
        fishing: this.fishing,
        nearbyInteract: this.nearbyInteract,
        nearestBug: nearestBug
          ? {
              name: nearestBug.bug.spec.name,
              rarity: nearestBug.bug.spec.rarity,
              alert: Math.round(nearestBug.bug.alert),
              dist: nearestBug.dist
            }
          : null,
        sneaking: this.isSneaking()
      });
    },

    // ---- メインアニメーションループ ----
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

      // 雲・クリスタル・ホー博士のほのかな動き
      this.cloudGroups.forEach((c, idx) => {
        c.position.x += dt * (0.4 + idx * 0.08);
        if (c.position.x > 46) c.position.x = -46;
      });
      if (this.capeCrystal) {
        this.capeCrystal.rotation.y += dt * 1.1;
        this.capeCrystal.position.y = 1.5 + Math.sin(t * 2.2) * 0.2;
      }
      if (this.owlMesh) {
        this.owlMesh.position.y = Math.abs(Math.sin(t * 2.2)) * 0.08;
      }
      // 夜のホタルのふわふわ動き
      if (this.fireflyGroup && this.fireflyGroup.visible) {
        this.fireflyGroup.children.forEach((dot) => {
          dot.position.y = dot.userData.baseY + Math.sin(t * 2.2 + dot.userData.phase) * 0.35;
        });
      }
      // ゆらした木のアニメーション＆クールダウン
      this.treeSpots.forEach((ts) => {
        if (ts.cooldown > 0) ts.cooldown = Math.max(0, ts.cooldown - dt);
        if (ts.shakeTimer > 0 && ts.mesh) {
          ts.shakeTimer = Math.max(0, ts.shakeTimer - dt);
          ts.mesh.rotation.z = Math.sin(ts.shakeTimer * 48) * 0.14;
          if (ts.shakeTimer === 0) ts.mesh.rotation.z = 0;
        }
      });

      // 3D住人のアイドル動き＆主人公のほうを向く＋イベントマーカー回転
      const doneMap = (this.state && this.state.residentEventsDone) || {};
      this.residentMeshes.forEach((rm, idx) => {
        const dx = this.playerPos.x - rm.res.pos.x;
        const dz = this.playerPos.z - rm.res.pos.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 6.0) {
          rm.group.rotation.y = Math.atan2(dx, dz);
        } else {
          rm.group.rotation.y = Math.sin(t * 0.6 + idx * 2) * 0.45;
        }
        if (rm.marker) {
          const isDone = Boolean(doneMap[rm.res.id]);
          rm.marker.visible = !isDone;
          if (!isDone) {
            rm.marker.rotation.y = t * 2.2;
            rm.marker.position.y = 2.52 + Math.sin(t * 3.2 + idx) * 0.14;
          }
        }
      });

      // 水しぶきパーティクル更新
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

      // カメラを主人公に滑らかに追従（あつ森風のななめ見下ろし！縦画面では少し引いて見やすく）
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
      // 網振りアニメーション
      if (this.netSwingTimer > 0) {
        this.netSwingTimer = Math.max(0, this.netSwingTimer - dt);
        const swingProg = 1 - this.netSwingTimer / 0.34;
        this.handPivot.rotation.x = Math.sin(swingProg * Math.PI) * 1.25;
      } else if (this.isSneaking() && this.state.equippedTool === 'net') {
        // あつ森風のあみ構えポーズ！
        this.handPivot.rotation.x = -0.55;
      } else {
        this.handPivot.rotation.x = 0;
      }

      if (this.fishing.phase !== 'idle') {
        this.legL.rotation.x = 0;
        this.legR.rotation.x = 0;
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
        if (this.isWalkable(nx, nz)) {
          this.playerPos.x = nx;
          this.playerPos.z = nz;
        } else if (this.isWalkable(nx, this.playerPos.z)) {
          this.playerPos.x = nx;
        } else if (this.isWalkable(this.playerPos.x, nz)) {
          this.playerPos.z = nz;
        }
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
        this.legL.rotation.x = swing;
        this.legR.rotation.x = -swing;
        this.playerRig.position.y = Math.abs(Math.sin(this.stepPhase)) * (sneaking ? 0.05 : 0.14);
        this.playerRig.rotation.x = sneaking ? 0.16 : 0;

        this.stepSoundCooldown -= dt;
        if (this.stepSoundCooldown <= 0 && !sneaking) {
          MMI.Sfx.step();
          this.stepSoundCooldown = 0.28;
        }
      } else {
        this.legL.rotation.x = 0;
        this.legR.rotation.x = 0;
        this.playerRig.position.y = 0;
        this.playerRig.rotation.x = sneaking ? 0.12 : 0;
      }
    },

    updateWildlife(dt, t) {
      // 魚の影がゆらゆら泳ぐ
      for (const f of this.fishes) {
        if (this.fishing.targetFish === f) continue;
        f.phase += dt * 0.9;
        const nx = f.homeX + Math.cos(f.phase) * 1.4;
        const nz = f.homeZ + Math.sin(f.phase * 1.2) * 1.1;
        f.mesh.rotation.y = Math.atan2(nx - f.mesh.position.x, nz - f.mesh.position.z);
        f.mesh.position.x = nx;
        f.mesh.position.z = nz;
      }

      // 虫の動き＆警戒ロジック（普通に近づくと逃げる！）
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
          if (!sneaking && playerMoving) {
            // 普通に歩くと足音ですぐ警戒MAXに！そーっと歩き必須！
            b.alert += (108 + b.spec.spookRate * 95) * stealthFactor * dt;
          } else if (sneaking && dist < 1.45) {
            // そーっとでも近づきすぎると気づかれる
            b.alert += 42 * b.spec.spookRate * dt;
          } else if (sneaking && playerMoving) {
            // そーっと歩きでもレア虫は少し警戒する
            b.alert += (b.spec.rarity === 'normal' ? 4 : 16 * b.spec.spookRate) * stealthFactor * dt;
          } else if (sneaking) {
            b.alert = Math.max(0, b.alert - 16 * dt);
          } else {
            b.alert += 28 * b.spec.spookRate * dt;
          }
        } else {
          b.alert = Math.max(0, b.alert - 32 * dt);
        }

        if (b.alert >= 100) {
          this.state.stats.bugEscapes += 1;
          MMI.Storage.resetCombo(this.state);
          MMI.Storage.saveState(this.state);
          MMI.Sfx.escape();
          const rareLabel = b.spec.rarity !== 'normal' ? `（${MMI.CONFIG.RARITY_META[b.spec.rarity].badge}だったのに…！）` : '';
          this.notifyStatus(`💨 足音に気づかれて「${b.spec.name}」が逃げちゃった！「🤫 そーっと」で近づいてみよう${rareLabel}`);
          this.removeAndRespawnBug(b);
        }
      }

      this.emitHud();
    },

    updateNearbyInteract() {
      const distOwl = Math.hypot(this.playerPos.x - 1.1, this.playerPos.z + 2.1);
      const distBench = Math.hypot(this.playerPos.x - 6.6, this.playerPos.z + 1.5);
      const keySuffix = this.isTouchUi() ? '' : '（Space）';

      if (distOwl < 2.9) {
        this.nearbyInteract = { type: 'owl', label: `🦉 ホー博士と話す${keySuffix}` };
        return;
      }
      if (distBench < 2.6) {
        this.nearbyInteract = { type: 'workbench', label: `🔨 できることを増やす${keySuffix}` };
        return;
      }
      for (const rm of this.residentMeshes) {
        const d = Math.hypot(this.playerPos.x - rm.res.pos.x, this.playerPos.z - rm.res.pos.z);
        if (d < 2.8) {
          this.nearbyInteract = {
            type: 'resident',
            residentId: rm.res.id,
            label: `${rm.res.emoji} ${rm.res.name}と話す${keySuffix}`
          };
          return;
        }
      }
      this.nearbyInteract = null;
    }
  };
})(window);
