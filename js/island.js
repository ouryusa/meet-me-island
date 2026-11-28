(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 可愛い2Dの島をSVGで描画＋主人公キャラクターが歩いて移動できるモジュール
   * - ホットスポットはホバーしても揺れず、クリックしやすい固定位置
   * - 島の好きな場所をクリックすると主人公がトコトコ歩いて移動
   * - 矢印キー / WASD でも自由に歩ける
   * - スポットをクリックすると、主人公がそこまで歩いて到着してからイベントが開く
   * - 近くに歩いて行くと「ここであそぶ」ボタンや Enter/Space キーでもすぐ開始できる
   */
  const SKY_PALETTES = {
    preschool: { top: '#9fe4ff', mid: '#dff8ff', bot: '#fff8e2', seaTop: '#5fd0f0', seaBot: '#32a9d1', sun: '#ffd447' },
    elementary: { top: '#9fe0ff', mid: '#dff6ff', bot: '#fff8e8', seaTop: '#58c7eb', seaBot: '#2ea3cc', sun: '#ffd447' },
    junior: { top: '#7ec8f2', mid: '#cbeeff', bot: '#eef8ff', seaTop: '#42b3d9', seaBot: '#2482ab', sun: '#ffe07d' },
    high: { top: '#5d7db3', mid: '#a8b8d9', bot: '#ffe0c8', seaTop: '#3a7fa8', seaBot: '#235275', sun: '#ffb978' }
  };

  // 各スポットの到着位置（主人公が立つ座標）
  const SPOTS = {
    bugcatch: { id: 'bugcatch', x: 245, y: 318, label: '🦋 虫取りをする', handlerKey: 'onStartBugCatch' },
    owl: { id: 'owl', x: 382, y: 298, label: '🦉 ホー博士と話す', handlerKey: 'onOpenOwl' },
    karaoke: { id: 'karaoke', x: 300, y: 404, label: '🎤 カラオケする', handlerKey: 'onStartKaraoke' },
    consult: { id: 'consult', x: 505, y: 395, label: '💌 モモちゃんの相談をきく', handlerKey: 'onStartConsult' },
    fishing: { id: 'fishing', x: 642, y: 398, label: '🎣 釣りをする', handlerKey: 'onStartFishing' }
  };

  // 島の中で歩ける範囲（楕円内）に収める
  function clampToIsland(x, y) {
    const cx = 475;
    const cy = 358;
    const rx = 318;
    const ry = 88;
    const nx = (x - cx) / rx;
    const ny = (y - cy) / ry;
    const dist = Math.hypot(nx, ny);
    if (dist <= 1) {
      return { x, y };
    }
    return {
      x: cx + (nx / dist) * rx,
      y: cy + (ny / dist) * ry
    };
  }

  MMI.Island = {
    player: {
      x: 455,
      y: 358,
      facing: 1, // 1: 右向き, -1: 左向き
      stepPhase: 0
    },
    target: null, // { x, y, spotId? }
    keys: {},
    nearbySpotId: null,
    _rafId: null,
    _lastTime: 0,
    _keydownBound: false,
    _handlers: {},
    _container: null,

    movePlayerToSpot(spotId) {
      const spot = SPOTS[spotId];
      if (!spot) return;
      this.player.x = spot.x;
      this.player.y = spot.y;
      this.target = null;
      this.updatePlayerVisual();
    },

    walkToSpot(spotId) {
      const spot = SPOTS[spotId];
      if (!spot) return;
      this.target = { x: spot.x, y: spot.y, spotId };
      this.showDestinationMarker(spot.x, spot.y);
    },

    ensureKeyboardListeners() {
      if (this._keydownBound) return;
      this._keydownBound = true;

      global.addEventListener('keydown', (e) => {
        if (this._handlers.isModalOpen && this._handlers.isModalOpen()) return;
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea') return;

        const key = e.key.toLowerCase();
        if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'w', 'a', 's', 'd'].includes(key)) {
          e.preventDefault();
          this.keys[key] = true;
          // キー操作を始めたらクリック目的地を解除
          this.target = null;
          this.hideDestinationMarker();
        } else if ((e.key === 'Enter' || e.key === ' ') && this.nearbySpotId) {
          e.preventDefault();
          this.triggerSpot(this.nearbySpotId);
        }
      });

      global.addEventListener('keyup', (e) => {
        const key = e.key.toLowerCase();
        if (this.keys[key]) {
          this.keys[key] = false;
        }
      });

      global.addEventListener('blur', () => {
        this.keys = {};
      });
    },

    triggerSpot(spotId) {
      const spot = SPOTS[spotId];
      if (!spot) return;
      const fn = this._handlers[spot.handlerKey];
      if (typeof fn === 'function') {
        this.keys = {};
        this.target = null;
        this.hideDestinationMarker();
        fn();
      }
    },

    startLoop() {
      if (this._rafId) cancelAnimationFrame(this._rafId);
      this._lastTime = performance.now();

      const tick = (now) => {
        const dt = Math.min(0.05, (now - this._lastTime) / 1000);
        this._lastTime = now;

        const modalOpen = this._handlers.isModalOpen && this._handlers.isModalOpen();
        if (!modalOpen) {
          this.stepMovement(dt);
        }

        this._rafId = requestAnimationFrame(tick);
      };
      this._rafId = requestAnimationFrame(tick);
    },

    stepMovement(dt) {
      const speed = 210; // SVG単位/秒
      let dx = 0;
      let dy = 0;

      if (this.keys.arrowleft || this.keys.a) dx -= 1;
      if (this.keys.arrowright || this.keys.d) dx += 1;
      if (this.keys.arrowup || this.keys.w) dy -= 1;
      if (this.keys.arrowdown || this.keys.s) dy += 1;

      let moved = false;

      if (dx !== 0 || dy !== 0) {
        const len = Math.hypot(dx, dy);
        const next = clampToIsland(
          this.player.x + (dx / len) * speed * dt,
          this.player.y + (dy / len) * speed * dt
        );
        if (Math.abs(next.x - this.player.x) > 0.05 || Math.abs(next.y - this.player.y) > 0.05) {
          if (dx < 0) this.player.facing = -1;
          if (dx > 0) this.player.facing = 1;
          this.player.x = next.x;
          this.player.y = next.y;
          this.player.stepPhase += dt * 14;
          moved = true;
        }
      } else if (this.target) {
        const tx = this.target.x - this.player.x;
        const ty = this.target.y - this.player.y;
        const dist = Math.hypot(tx, ty);
        if (dist <= 7) {
          this.player.x = this.target.x;
          this.player.y = this.target.y;
          const arrivedSpot = this.target.spotId;
          this.target = null;
          this.hideDestinationMarker();
          this.player.stepPhase = 0;
          this.updatePlayerVisual();
          if (arrivedSpot) {
            this.triggerSpot(arrivedSpot);
          }
          return;
        }
        const step = Math.min(dist, speed * dt);
        if (tx < -1) this.player.facing = -1;
        if (tx > 1) this.player.facing = 1;
        this.player.x += (tx / dist) * step;
        this.player.y += (ty / dist) * step;
        this.player.stepPhase += dt * 14;
        moved = true;
      }

      if (!moved && this.player.stepPhase !== 0) {
        this.player.stepPhase = 0;
        this.updatePlayerVisual();
      } else if (moved) {
        this.updatePlayerVisual();
      }

      this.updateNearbySpot();
    },

    updatePlayerVisual() {
      if (!this._container) return;
      const g = this._container.querySelector('#island-player');
      if (!g) return;
      const bob = this.player.stepPhase > 0 ? Math.abs(Math.sin(this.player.stepPhase)) * -5 : 0;
      const legSwing = this.player.stepPhase > 0 ? Math.sin(this.player.stepPhase) * 3.5 : 0;

      g.setAttribute('transform', `translate(${this.player.x.toFixed(1)}, ${this.player.y.toFixed(1)})`);
      const body = g.querySelector('#player-body-group');
      if (body) {
        body.setAttribute('transform', `translate(0, ${bob.toFixed(1)}) scale(${this.player.facing}, 1)`);
      }
      const legL = g.querySelector('#player-leg-l');
      const legR = g.querySelector('#player-leg-r');
      if (legL && legR) {
        legL.setAttribute('y2', (16 + legSwing).toFixed(1));
        legR.setAttribute('y2', (16 - legSwing).toFixed(1));
      }
    },

    showDestinationMarker(x, y) {
      if (!this._container) return;
      const marker = this._container.querySelector('#walk-target-marker');
      if (!marker) return;
      marker.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);
      marker.setAttribute('opacity', '0.9');
    },

    hideDestinationMarker() {
      if (!this._container) return;
      const marker = this._container.querySelector('#walk-target-marker');
      if (marker) marker.setAttribute('opacity', '0');
    },

    updateNearbySpot() {
      if (!this._container) return;
      let closestId = null;
      let minDist = 66;

      Object.values(SPOTS).forEach((spot) => {
        const d = Math.hypot(this.player.x - spot.x, this.player.y - spot.y);
        if (d < minDist) {
          minDist = d;
          closestId = spot.id;
        }
      });

      if (closestId === this.nearbySpotId) return;
      this.nearbySpotId = closestId;

      Object.keys(SPOTS).forEach((id) => {
        const el = this._container.querySelector(`#hotspot-${id}`);
        if (el) el.classList.toggle('nearby', id === closestId);
      });

      const actionWrap = this._container.querySelector('#island-nearby-action');
      if (actionWrap) {
        if (closestId) {
          const spot = SPOTS[closestId];
          actionWrap.innerHTML = `<button type="button" class="btn btn-accent" id="btn-enter-nearby">${spot.label}（Enter）</button>`;
          actionWrap.classList.remove('hidden');
          const btn = actionWrap.querySelector('#btn-enter-nearby');
          if (btn) {
            btn.addEventListener('click', (e) => {
              e.stopPropagation();
              this.triggerSpot(closestId);
            });
          }
        } else {
          actionWrap.classList.add('hidden');
          actionWrap.innerHTML = '';
        }
      }
    },

    render(container, state, handlers) {
      if (!container) return;
      this._container = container;
      this._handlers = handlers || {};

      const unlocked = new Set(state.unlockedIslandObjects || []);
      const hasLighthouse = unlocked.has('lighthouse');
      const hasFlowers = unlocked.has('flower_garden');
      const hasWindmill = unlocked.has('windmill');
      const hasBench = unlocked.has('bench');
      const hasMusicArch = unlocked.has('music_arch');
      const hasPicnic = unlocked.has('friend_picnic');

      const pal = SKY_PALETTES[state.ageGroup] || SKY_PALETTES.elementary;
      const consultDone = Boolean(state.consultationDone);

      container.innerHTML = `
        <svg id="island-svg" viewBox="0 0 960 540" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Meet Me Island の2Dイラストマップ">
          <defs>
            <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${pal.top}" />
              <stop offset="65%" stop-color="${pal.mid}" />
              <stop offset="100%" stop-color="${pal.bot}" />
            </linearGradient>
            <linearGradient id="seaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${pal.seaTop}" />
              <stop offset="100%" stop-color="${pal.seaBot}" />
            </linearGradient>
            <linearGradient id="grassGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#a8e882" />
              <stop offset="100%" stop-color="#6fc24d" />
            </linearGradient>
          </defs>

          <!-- 空 -->
          <rect width="960" height="350" fill="url(#skyGrad)" />

          <!-- おひさま -->
          <g transform="translate(845, 80)">
            <circle r="44" fill="${pal.sun}" opacity="0.38" />
            <circle r="29" fill="${pal.sun}" />
          </g>

          <!-- ふわふわ雲 -->
          <g class="anim-cloud" opacity="0.9">
            <g transform="translate(145, 76)">
              <circle cx="0" cy="10" r="22" fill="#ffffff" />
              <circle cx="24" cy="4" r="28" fill="#ffffff" />
              <circle cx="52" cy="12" r="20" fill="#ffffff" />
            </g>
            <g transform="translate(530, 62)">
              <circle cx="0" cy="10" r="19" fill="#ffffff" />
              <circle cx="22" cy="2" r="25" fill="#ffffff" />
              <circle cx="46" cy="10" r="18" fill="#ffffff" />
            </g>
          </g>

          <!-- 海 -->
          <rect y="310" width="960" height="230" fill="url(#seaGrad)" />
          <g stroke="#d2f4ff" stroke-width="4" stroke-linecap="round" opacity="0.6">
            <path d="M40 365 Q70 357 100 365" fill="none" />
            <path d="M100 460 Q135 451 170 460" fill="none" />
            <path d="M780 410 Q815 402 850 410" fill="none" />
            <path d="M700 490 Q740 481 780 490" fill="none" />
          </g>

          <!-- 砂浜 -->
          <ellipse cx="480" cy="382" rx="385" ry="104" fill="#ffe6a3" />
          <ellipse cx="480" cy="372" rx="368" ry="92" fill="#fff0c2" />

          <!-- 緑の島 -->
          <ellipse cx="475" cy="336" rx="330" ry="96" fill="url(#grassGrad)" />
          <!-- 小道 -->
          <path d="M 240 336 Q 430 330 645 395" stroke="#f2d69b" stroke-width="24" stroke-linecap="round" fill="none" />
          <path d="M 386 298 Q 420 350 300 404" stroke="#f2d69b" stroke-width="18" stroke-linecap="round" fill="none" />

          <!-- 成長要素：風車 -->
          ${hasWindmill ? `
            <g transform="translate(535, 198)">
              <polygon points="-20,70 20,70 13,10 -13,10" fill="#fff4e4" stroke="#d59a6a" stroke-width="3" />
              <path d="M-15,12 Q0,-8 15,12 Z" fill="#e67e55" />
              <circle cx="0" cy="20" r="5" fill="#8f5b38" />
              <g stroke="#c7834e" stroke-width="4.5" stroke-linecap="round">
                <line x1="0" y1="20" x2="0" y2="-14" />
                <line x1="0" y1="20" x2="30" y2="20" />
                <line x1="0" y1="20" x2="0" y2="52" />
                <line x1="0" y1="20" x2="-30" y2="20" />
              </g>
              <rect x="-38" y="72" width="76" height="19" rx="9" fill="#fff" opacity="0.92" />
              <text x="0" y="85" text-anchor="middle" font-size="10.5" font-weight="700" fill="#38434f">🌬️ そよ風の風車</text>
            </g>
          ` : ''}

          <!-- 成長要素：灯台 -->
          ${hasLighthouse ? `
            <g transform="translate(755, 208)">
              <ellipse cx="0" cy="94" rx="42" ry="13" fill="#e8d29d" />
              <polygon points="-22,92 22,92 15,16 -15,16" fill="#ffffff" stroke="#d95f59" stroke-width="3" />
              <rect x="-18" y="42" width="36" height="15" fill="#ff7870" />
              <rect x="-15" y="14" width="30" height="13" rx="4" fill="#ffe066" />
              <circle cx="0" cy="20" r="22" fill="#fff3a8" opacity="0.45" />
              <path d="M-19,14 L0,-6 L19,14 Z" fill="#e05a54" />
              <rect x="-46" y="100" width="92" height="21" rx="10" fill="#fff" opacity="0.92" />
              <text x="0" y="114" text-anchor="middle" font-size="11" font-weight="700" fill="#b84a45">🗼 あかりの灯台</text>
            </g>
          ` : `
            <g transform="translate(755, 282)" opacity="0.52">
              <ellipse cx="0" cy="18" rx="34" ry="12" fill="#e2ca90" stroke="#c8ad72" stroke-dasharray="5 4" stroke-width="2" />
              <text x="0" y="22" text-anchor="middle" font-size="10.5" font-weight="700" fill="#6b5c3e">？ 強みで育つ場所</text>
            </g>
          `}

          <!-- 成長要素：花畑 -->
          ${hasFlowers ? `
            <g transform="translate(495, 295)">
              <ellipse cx="0" cy="20" rx="68" ry="24" fill="#8bd662" stroke="#62b33d" stroke-width="2" />
              ${[
                [-42, 12, '#ff7eb6'], [-22, 22, '#ffd447'], [-2, 10, '#ff8f66'],
                [18, 22, '#a68cff'], [38, 12, '#ff7eb6'], [8, 4, '#66d2ff'], [-26, 3, '#fff']
              ].map(([fx, fy, col]) => `
                <g transform="translate(${fx}, ${fy})">
                  <circle cx="0" cy="0" r="6.5" fill="${col}" />
                  <circle cx="0" cy="0" r="2.8" fill="#ffe97f" />
                </g>
              `).join('')}
              <rect x="-54" y="32" width="108" height="20" rx="10" fill="#fff" opacity="0.92" />
              <text x="0" y="46" text-anchor="middle" font-size="11" font-weight="700" fill="#2f704e">💐 にじいろの花畑</text>
            </g>
          ` : `
            <g transform="translate(495, 305)" opacity="0.5">
              <ellipse cx="0" cy="12" rx="48" ry="16" fill="#8ad464" stroke="#5da83e" stroke-dasharray="5 4" stroke-width="2" />
              <text x="0" y="16" text-anchor="middle" font-size="10.5" font-weight="700" fill="#356625">？ 強みで花が咲くよ</text>
            </g>
          `}

          <!-- 成長要素：ベンチ・テント・おんぷのゲート -->
          ${hasBench ? `
            <g transform="translate(422, 392)">
              <rect x="-22" y="-8" width="44" height="9" rx="3" fill="#c7834e" />
              <rect x="-24" y="3" width="48" height="7" rx="3" fill="#b06d3b" />
              <rect x="-18" y="10" width="5" height="9" fill="#7c4c29" />
              <rect x="13" y="10" width="5" height="9" fill="#7c4c29" />
            </g>
          ` : ''}

          ${hasPicnic ? `
            <g transform="translate(650, 290)">
              <polygon points="-28,28 0,-12 28,28" fill="#ff9e80" stroke="#c76448" stroke-width="2.5" />
              <polygon points="-8,28 0,6 8,28" fill="#fff5e6" />
              <rect x="-46" y="30" width="92" height="18" rx="9" fill="#fff" opacity="0.92" />
              <text x="0" y="43" text-anchor="middle" font-size="10" font-weight="700" fill="#9c4830">⛺ みんなのテント</text>
            </g>
          ` : ''}

          ${hasMusicArch ? `
            <g transform="translate(260, 420)">
              <path d="M-34,10 Q0,-36 34,10" fill="none" stroke="#ff9ed2" stroke-width="7" stroke-linecap="round" />
              <text x="0" y="-14" text-anchor="middle" font-size="14">🎶</text>
            </g>
          ` : ''}

          <!-- ① きらきら森（虫取りスポット：揺れない固定ヒット領域） -->
          <g id="hotspot-bugcatch" class="island-clickable" transform="translate(205, 255)" role="button" tabindex="0" aria-label="虫取りをする">
            <rect x="-64" y="-50" width="136" height="136" rx="18" fill="transparent" />
            <ellipse cx="8" cy="72" rx="64" ry="18" fill="#5fb042" opacity="0.4" />
            <rect x="-32" y="28" width="18" height="44" rx="7" fill="#a86d42" />
            <circle cx="-23" cy="12" r="32" fill="#4fa844" />
            <circle cx="-42" cy="22" r="20" fill="#63bd56" />
            <rect x="18" y="34" width="16" height="38" rx="7" fill="#9c6239" />
            <circle cx="26" cy="20" r="28" fill="#5cb84f" />
            <circle cx="44" cy="28" r="18" fill="#72cc65" />
            <text x="4" y="4" text-anchor="middle" font-size="22">🦋</text>
            <rect class="spot-label-bg" x="-56" y="-44" width="122" height="27" rx="13.5" fill="#fffdf7" stroke="#53a649" stroke-width="2.5" />
            <text x="5" y="-26" text-anchor="middle" font-size="12.5" font-weight="700" fill="#2c6b25">🦋 虫取りの森</text>
          </g>

          <!-- ② ホー博士のおうち（揺れない固定ヒット領域） -->
          <g id="hotspot-owl" class="island-clickable" transform="translate(382, 212)" role="button" tabindex="0" aria-label="ホー博士と話す">
            <rect x="-70" y="-46" width="140" height="132" rx="18" fill="transparent" />
            <ellipse cx="0" cy="74" rx="56" ry="17" fill="#5fb042" opacity="0.4" />
            <rect x="-40" y="18" width="80" height="58" rx="18" fill="#d99a64" stroke="#9e6234" stroke-width="3" />
            <path d="M-52,24 Q0,-30 52,24 Z" fill="#5da652" stroke="#3f7c37" stroke-width="3" />
            <circle cx="0" cy="50" r="18" fill="#633f25" />
            <g transform="translate(0, 50)">
              <ellipse cx="0" cy="2" rx="13" ry="14" fill="#8c6244" />
              <ellipse cx="0" cy="6" rx="8.5" ry="8.5" fill="#f5e3c8" />
              <circle cx="-5" cy="-2" r="4.8" fill="#fff" stroke="#38434f" stroke-width="1.5" />
              <circle cx="5" cy="-2" r="4.8" fill="#fff" stroke="#38434f" stroke-width="1.5" />
              <circle cx="-5" cy="-2" r="2" fill="#2c3540" />
              <circle cx="5" cy="-2" r="2" fill="#2c3540" />
              <polygon points="-2,2 2,2 0,6" fill="#f5a623" />
            </g>
            <rect class="spot-label-bg" x="-66" y="-42" width="132" height="26" rx="13" fill="#fffdf7" stroke="#f39c4b" stroke-width="2.5" />
            <text x="0" y="-25" text-anchor="middle" font-size="12.5" font-weight="700" fill="#a85513">🦉 ホー博士と話す</text>
          </g>

          <!-- ③ 海辺のカラオケステージ（揺れない固定ヒット領域） -->
          <g id="hotspot-karaoke" class="island-clickable" transform="translate(245, 412)" role="button" tabindex="0" aria-label="カラオケをする">
            <rect x="-68" y="-70" width="136" height="114" rx="18" fill="transparent" />
            <ellipse cx="0" cy="24" rx="64" ry="18" fill="#e6c47e" />
            <rect x="-48" y="-4" width="96" height="24" rx="10" fill="#ff8fb1" stroke="#c9567b" stroke-width="3" />
            <rect x="-38" y="-12" width="76" height="12" rx="6" fill="#ffe1eb" />
            <text x="-14" y="-18" text-anchor="middle" font-size="22">🎤</text>
            <text x="18" y="-16" text-anchor="middle" font-size="22">🐦</text>
            <rect class="spot-label-bg" x="-62" y="-66" width="124" height="27" rx="13.5" fill="#fffdf7" stroke="#d95f8b" stroke-width="2.5" />
            <text x="0" y="-48" text-anchor="middle" font-size="12.5" font-weight="700" fill="#a12f59">🎤 カラオケする</text>
          </g>

          <!-- ④ ウサギのモモちゃん（悩み相談：揺れない固定ヒット領域） -->
          <g id="hotspot-consult" class="island-clickable" transform="translate(540, 396)" role="button" tabindex="0" aria-label="モモちゃんの相談をきく">
            <rect x="-78" y="-72" width="156" height="104" rx="18" fill="transparent" />
            <ellipse cx="0" cy="18" rx="34" ry="10" fill="#e3c686" opacity="0.65" />
            <ellipse cx="-6" cy="-24" rx="5" ry="12" fill="#ffffff" stroke="#8a6c75" stroke-width="2" />
            <ellipse cx="6" cy="-24" rx="5" ry="12" fill="#ffffff" stroke="#8a6c75" stroke-width="2" />
            <circle cx="0" cy="-8" r="13" fill="#ffffff" stroke="#8a6c75" stroke-width="2" />
            <circle cx="-4" cy="-9" r="2" fill="#38434f" />
            <circle cx="4" cy="-9" r="2" fill="#38434f" />
            <ellipse cx="0" cy="8" rx="11" ry="11" fill="#ffb7c5" stroke="#c97486" stroke-width="2" />
            <rect class="spot-label-bg" x="-74" y="-68" width="148" height="27" rx="13.5" fill="${consultDone ? '#fffdf7' : '#fff0f5'}" stroke="${consultDone ? '#a88496' : '#e85d88'}" stroke-width="2.5" />
            <text x="0" y="-50" text-anchor="middle" font-size="12" font-weight="700" fill="${consultDone ? '#6a4c5b' : '#b82555'}">
              ${consultDone ? '🐰 モモちゃん（相談ずみ）' : '💌 モモちゃんの相談！'}
            </text>
          </g>

          <!-- ⑤ 釣りさんばし（揺れない固定ヒット領域・主人公は島を自由に歩く！） -->
          <g id="hotspot-fishing" class="island-clickable" transform="translate(700, 396)" role="button" tabindex="0" aria-label="釣りをはじめる">
            <rect x="-42" y="-72" width="150" height="128" rx="18" fill="transparent" />
            <rect x="-32" y="0" width="130" height="24" rx="6" fill="#c98850" stroke="#925a2e" stroke-width="3" />
            <line x1="-16" y1="24" x2="-16" y2="50" stroke="#804b24" stroke-width="7" stroke-linecap="round" />
            <line x1="32" y1="24" x2="32" y2="50" stroke="#804b24" stroke-width="7" stroke-linecap="round" />
            <line x1="78" y1="24" x2="78" y2="50" stroke="#804b24" stroke-width="7" stroke-linecap="round" />
            <!-- さんばしに立てかけた釣りざお＆バケツ -->
            <line x1="16" y1="2" x2="64" y2="-26" stroke="#875229" stroke-width="3.5" stroke-linecap="round" />
            <line x1="64" y1="-26" x2="70" y2="38" stroke="#ffffff" stroke-width="1.5" opacity="0.9" />
            <circle cx="70" cy="40" r="5" fill="#ff6666" />
            <rect x="-14" y="-12" width="18" height="14" rx="4" fill="#6dc4e8" stroke="#388bb0" stroke-width="2" />
            <rect class="spot-label-bg" x="-28" y="-66" width="128" height="27" rx="13.5" fill="#fffdf7" stroke="#3b9c79" stroke-width="2.5" />
            <text x="36" y="-48" text-anchor="middle" font-size="12.5" font-weight="700" fill="#23664f">🎣 釣りをする</text>
          </g>

          <!-- クリックした移動先の丸マーカー -->
          <g id="walk-target-marker" opacity="0" pointer-events="none">
            <ellipse cx="0" cy="0" rx="16" ry="7" fill="none" stroke="#fff3a0" stroke-width="3.5" />
            <ellipse cx="0" cy="0" rx="7" ry="3.5" fill="#ffd447" />
          </g>

          <!-- ★ 自由に動かせる主人公キャラクター -->
          <g id="island-player" transform="translate(${this.player.x.toFixed(1)}, ${this.player.y.toFixed(1)})" pointer-events="none">
            <!-- 足元の影 -->
            <ellipse cx="0" cy="17" rx="16" ry="6" fill="rgba(45, 72, 65, 0.25)" />
            <g id="player-body-group">
              <!-- 足（歩くときにパタパタ動く） -->
              <line id="player-leg-l" x1="-5" y1="8" x2="-6" y2="16" stroke="#5b4336" stroke-width="4.5" stroke-linecap="round" />
              <line id="player-leg-r" x1="5" y1="8" x2="6" y2="16" stroke="#5b4336" stroke-width="4.5" stroke-linecap="round" />
              <!-- 体 -->
              <rect x="-11" y="-8" width="22" height="19" rx="8" fill="#4aa889" stroke="#2c6e58" stroke-width="2" />
              <!-- 頭 -->
              <circle cx="0" cy="-22" r="14" fill="#ffe1c4" stroke="#664b3b" stroke-width="2" />
              <!-- ぼうし -->
              <path d="M-15,-24 Q0,-41 15,-24 Z" fill="#ff8f66" stroke="#c95b36" stroke-width="2" />
              <circle cx="0" cy="-35" r="3.5" fill="#ffe066" />
              <!-- 顔（右向きベース、scale(-1,1)で左向き） -->
              <circle cx="-3" cy="-22" r="2" fill="#38434f" />
              <circle cx="6" cy="-22" r="2" fill="#38434f" />
              <circle cx="-6" cy="-19" r="2.2" fill="#ff9fb2" opacity="0.7" />
              <circle cx="9" cy="-19" r="2.2" fill="#ff9fb2" opacity="0.7" />
            </g>
            <!-- 「あなた」タグ（左右反転しないよう外側に配置） -->
            <rect x="-24" y="-56" width="48" height="17" rx="8.5" fill="#2c6e58" opacity="0.9" />
            <text x="0" y="-44.5" text-anchor="middle" font-size="9.5" font-weight="700" fill="#ffffff">あなた</text>
          </g>
        </svg>

        <div class="island-walk-hint">🚶 島をクリック または 矢印キー（↑↓←→）で歩けるよ</div>
        <div id="island-nearby-action" class="island-nearby-action hidden"></div>
      `;

      // SVG内の好きな場所をクリックしたら歩いて移動
      const svg = container.querySelector('#island-svg');
      if (svg) {
        svg.addEventListener('click', (e) => {
          // スポットをクリックした場合は下の個別リスナーに任せる
          if (e.target && e.target.closest && e.target.closest('.island-clickable')) {
            return;
          }
          const rect = svg.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const svgX = ((e.clientX - rect.left) / rect.width) * 960;
          const svgY = ((e.clientY - rect.top) / rect.height) * 540;
          const dest = clampToIsland(svgX, svgY);
          this.target = { x: dest.x, y: dest.y, spotId: null };
          this.showDestinationMarker(dest.x, dest.y);
        });
      }

      // 各スポットをクリックしたら、そこまで主人公が歩いて到着してから開く！
      Object.keys(SPOTS).forEach((spotId) => {
        const el = container.querySelector(`#hotspot-${spotId}`);
        if (!el) return;
        const go = (e) => {
          if (e) e.stopPropagation();
          const spot = SPOTS[spotId];
          const dist = Math.hypot(this.player.x - spot.x, this.player.y - spot.y);
          if (dist <= 38) {
            this.triggerSpot(spotId);
          } else {
            this.walkToSpot(spotId);
          }
        };
        el.addEventListener('click', go);
        el.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            go(e);
          }
        });
      });

      this.ensureKeyboardListeners();
      this.updatePlayerVisual();
      this.nearbySpotId = null;
      this.updateNearbySpot();
      this.startLoop();
    }
  };
})(window);
