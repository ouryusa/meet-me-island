(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  document.addEventListener('DOMContentLoaded', () => {
    let state = MMI.Storage.loadState();
    MMI.Sfx.setMuted(state.soundMuted);
    MMI.Voice.setEnabled(state.voiceEnabled !== false);

    // DOM参照
    const elTopBar = document.getElementById('top-bar');
    const btnToggleMenu = document.getElementById('btn-toggle-menu');
    const elTopActionsNav = document.getElementById('top-actions-nav');
    const elTouchJoystick = document.getElementById('touch-joystick');
    const elTouchKnob = document.getElementById('touch-joystick-knob');
    const elTouchHint = document.getElementById('touch-joystick-hint');
    const elBrandSub = document.getElementById('hud-brand-sub');
    const elWalkGuide = document.getElementById('hud-walk-guide');
    const elHudAge = document.getElementById('hud-age');
    const elHudCoins = document.getElementById('hud-coins');
    const elHudStamina = document.getElementById('hud-stamina');
    const elAppleCount = document.getElementById('hud-apple-count');
    const btnEatApple = document.getElementById('btn-eat-apple');
    const btnRestIsland = document.getElementById('btn-rest-island');
    const elHudCombo = document.getElementById('hud-combo');
    const elHudMode = document.getElementById('hud-mode');
    const elHudMission = document.getElementById('hud-mission-box');
    const elBaitCount = document.getElementById('hud-bait-count');
    const btnChangeTime = document.getElementById('btn-change-time');
    const btnUseBait = document.getElementById('btn-use-bait');
    const elLblUnlocks = document.getElementById('lbl-unlocks');
    const elLblZukan = document.getElementById('lbl-zukan');
    const elBadgeUnlocks = document.getElementById('badge-unlocks');
    const elBadgeZukan = document.getElementById('badge-zukan');
    const elBadgeResidents = document.getElementById('badge-residents');
    const elBadgeDramas = document.getElementById('badge-dramas');
    const elWelcomeCastRow = document.getElementById('welcome-cast-row');
    const elOwlPortraitSlot = document.getElementById('owl-portrait-slot');
    const elGuideText = document.getElementById('island-guide-text');
    const elToast = document.getElementById('celebration-toast');
    const elWorldWrap = document.getElementById('world-3d-wrap');

    const elFightHud = document.getElementById('fishing-fight-hud');
    const elFightStatus = document.getElementById('fight-status-text');
    const elFightProgBar = document.getElementById('fight-progress-bar');
    const elFightProgVal = document.getElementById('fight-progress-val');
    const elFightTensBar = document.getElementById('fight-tension-bar');
    const elFightTensVal = document.getElementById('fight-tension-val');

    const elBugHud = document.getElementById('bug-alert-hud');
    const elBugName = document.getElementById('bug-hud-name');
    const elBugBar = document.getElementById('bug-alert-bar');
    const elBugTip = document.getElementById('bug-hud-tip');

    const btnSneak = document.getElementById('btn-toggle-sneak');
    const btnPrimary = document.getElementById('btn-primary-action');
    const btnSound = document.getElementById('btn-toggle-sound');
    const btnVoice = document.getElementById('btn-toggle-voice');
    const btnTypeCard = document.getElementById('btn-open-typecard');
    const btnSettings = document.getElementById('btn-open-settings');
    const btnTalkOwl = document.getElementById('btn-talk-owl');
    const btnOpenLogs = document.getElementById('btn-open-logs');
    const btnReflect = document.getElementById('btn-owl-reflect');
    const btnToolRod = document.getElementById('tool-rod');
    const btnToolNet = document.getElementById('tool-net');
    const btnToolHand = document.getElementById('tool-hand');

    const modalWelcome = document.getElementById('modal-welcome');
    const modalCatch = document.getElementById('modal-catch');
    const modalUnlocks = document.getElementById('modal-unlocks');
    const modalOwl = document.getElementById('modal-owl');
    const modalZukan = document.getElementById('modal-zukan');
    const modalTypeCard = document.getElementById('modal-typecard');
    const modalLogs = document.getElementById('modal-logs');
    const modalSettings = document.getElementById('modal-settings');
    const modalResidentList = document.getElementById('modal-resident-list');
    const modalResident = document.getElementById('modal-resident');
    const modalShop = document.getElementById('modal-shop');
    const modalGarden = document.getElementById('modal-garden');
    const modalDrama = document.getElementById('modal-drama');
    const modalAvatar = document.getElementById('modal-avatar');
    const modalParentReport = document.getElementById('modal-parent-report');

    const elResidentListBody = document.getElementById('resident-list-body');
    const elResidentBody = document.getElementById('resident-modal-body');
    const elResidentTitle = document.getElementById('resident-modal-title');
    const elShopBody = document.getElementById('shop-body');
    const elGardenBody = document.getElementById('garden-body');
    const elDramaBody = document.getElementById('drama-body');
    const elAvatarBody = document.getElementById('avatar-body');
    const elParentReportBody = document.getElementById('parent-report-body');

    const elCatchInner = document.getElementById('catch-card-inner');
    const elUnlocksBody = document.getElementById('unlocks-body');
    const elOwlChatLog = document.getElementById('owl-chat-log');
    const elOwlSafetyBanner = document.getElementById('owl-safety-banner');
    const elOwlModeLabel = document.getElementById('owl-mode-label');
    const elOwlForm = document.getElementById('owl-chat-form');
    const elOwlInput = document.getElementById('owl-chat-input');
    const elZukanBody = document.getElementById('zukan-body');
    const elTypeCardBody = document.getElementById('typecard-body');
    const elLogsBody = document.getElementById('logs-body');

    const elInputApiKey = document.getElementById('input-api-key');
    const elKeyStatus = document.getElementById('settings-key-status');
    const elModelName = document.getElementById('settings-model-name');

    // タッチ端末判定＆初回タップ時の音声アンロック（ファブレット・タブレット対応）
    const isTouchDevice = Boolean(
      (global.matchMedia && global.matchMedia('(pointer: coarse)').matches) ||
      ('ontouchstart' in global) ||
      (global.navigator && global.navigator.maxTouchPoints > 0)
    );
    if (isTouchDevice) {
      document.body.classList.add('is-touch');
    }

    const PAD_MODE_KEY = 'mmi_touch_pad_mode';
    let padMode = 'auto';
    try {
      const savedPad = global.localStorage && global.localStorage.getItem(PAD_MODE_KEY);
      if (savedPad === 'auto' || savedPad === 'on' || savedPad === 'off') padMode = savedPad;
    } catch (_) {
      // ignore
    }

    function applyPadVisibility() {
      const shouldShow = padMode === 'on'
        ? true
        : padMode === 'off'
          ? false
          : (isTouchDevice || global.innerWidth <= 1024);
      document.body.classList.toggle('pad-visible', shouldShow);
      document.body.classList.toggle('pad-hidden', !shouldShow);
      if (!shouldShow && MMI.World3D && MMI.World3D.setJoystickInput) {
        MMI.World3D.setJoystickInput(0, 0, 0, false);
      }
      document.querySelectorAll('#settings-pad-buttons [data-pad-mode]').forEach((b) => {
        const active = b.dataset.padMode === padMode;
        b.classList.toggle('btn-primary', active);
        b.classList.toggle('btn-soft', !active);
      });
    }
    applyPadVisibility();
    global.addEventListener('resize', applyPadVisibility);

    function unlockMobileAudioOnce() {
      if (MMI.Sfx && MMI.Sfx.unlockAudio) MMI.Sfx.unlockAudio();
      if (MMI.Voice && MMI.Voice.unlockAudio) MMI.Voice.unlockAudio();
    }
    document.addEventListener('pointerdown', unlockMobileAudioOnce, { once: true, passive: true });
    document.addEventListener('touchstart', unlockMobileAudioOnce, { once: true, passive: true });

    // ヘッダー折りたたみメニュー（ファブレット・タブレット向け）
    function closeMobileMenu() {
      if (!elTopBar || !btnToggleMenu) return;
      elTopBar.classList.remove('menu-open');
      btnToggleMenu.setAttribute('aria-expanded', 'false');
      btnToggleMenu.textContent = '☰ メニュー';
    }
    if (btnToggleMenu && elTopBar) {
      btnToggleMenu.addEventListener('click', () => {
        const open = elTopBar.classList.toggle('menu-open');
        btnToggleMenu.setAttribute('aria-expanded', open ? 'true' : 'false');
        btnToggleMenu.textContent = open ? '✕ とじる' : '☰ メニュー';
      });
    }
    if (elTopActionsNav) {
      elTopActionsNav.addEventListener('click', (e) => {
        if (e.target && e.target.closest('button')) closeMobileMenu();
      });
    }

    let resetTouchJoystick = () => {};

    function showModal(modal) {
      elToast.classList.add('hidden');
      closeMobileMenu();
      resetTouchJoystick();
      modal.classList.remove('hidden');
    }
    function hideModal(modal) {
      modal.classList.add('hidden');
      MMI.Voice.stop();
    }

    // 枠外タップでモーダルを閉じる（ウェルカム画面と捕獲リザルト以外）
    [
      modalUnlocks, modalOwl, modalZukan, modalTypeCard, modalLogs, modalSettings,
      modalResidentList, modalResident, modalShop, modalGarden, modalDrama, modalAvatar, modalParentReport
    ].forEach((m) => {
      if (!m) return;
      m.addEventListener('click', (e) => {
        if (e.target === m) hideModal(m);
      });
    });

    function isAnyModalOpen() {
      return [
        modalWelcome, modalCatch, modalUnlocks, modalOwl,
        modalZukan, modalTypeCard, modalLogs, modalSettings,
        modalResidentList, modalResident, modalShop, modalGarden,
        modalDrama, modalAvatar, modalParentReport
      ].some((m) => m && !m.classList.contains('hidden'));
    }

    // 描き下ろしSVGポートレートをウェルカム画面・ホー博士モーダルへ描画
    if (elWelcomeCastRow && MMI.Portraits) {
      elWelcomeCastRow.innerHTML = ['owl', 'ganta', 'mike', 'haru', 'koharu', 'ren']
        .map((cid) => `<div class="welcome-cast-item">${MMI.Portraits.render(cid, { size: 58 })}</div>`)
        .join('');
    }
    if (elOwlPortraitSlot && MMI.Portraits) {
      elOwlPortraitSlot.innerHTML = MMI.Portraits.render('owl', { size: 50 });
    }

    function showToast(message) {
      elToast.textContent = message;
      elToast.classList.remove('hidden');
      clearTimeout(showToast._t);
      showToast._t = setTimeout(() => elToast.classList.add('hidden'), 4800);
    }

    function applyAgeThemeAndCopy(ageGroup) {
      document.body.classList.remove('theme-preschool', 'theme-elementary', 'theme-junior', 'theme-high');
      const ageDef = MMI.CONFIG.AGE_GROUPS[ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
      document.body.classList.add(ageDef.themeClass || 'theme-elementary');

      const ui = ageDef.ui;
      if (elBrandSub) elBrandSub.textContent = ui.brandSub;
      if (elWalkGuide) {
        elWalkGuide.textContent = isTouchDevice
          ? (ageGroup === 'preschool'
            ? '🕹️ スティック / タップで あるく ／ ボタンで つかう'
            : '🕹️ スティック・タップで歩く ／ ボタンでどうぐを使う')
          : ui.walkGuide;
      }
      if (elLblUnlocks) elLblUnlocks.textContent = ui.unlockBtn;
      if (elLblZukan) elLblZukan.textContent = ui.zukanBtn;
      if (btnTypeCard) btnTypeCard.textContent = ui.typeBtn;
      if (btnSettings) btnSettings.textContent = ui.settingsBtn;
      if (btnTalkOwl) btnTalkOwl.textContent = ui.owlBtn;
      if (btnOpenLogs) btnOpenLogs.textContent = ui.logsBtn;
      if (btnReflect) btnReflect.textContent = ui.reflectBtn;
      if (btnToolRod) btnToolRod.innerHTML = `${ui.toolRod} <kbd>1</kbd>`;
      if (btnToolNet) btnToolNet.innerHTML = `${ui.toolNet} <kbd>2</kbd>`;
      const handLabel = (isTouchDevice || global.innerWidth <= 680)
        ? (ageGroup === 'preschool' || ageGroup === 'elementary' ? '🖐️ てぶら' : '🖐️ 手ぶら')
        : ui.toolHand;
      if (btnToolHand) btnToolHand.innerHTML = `${handLabel} <kbd>3</kbd>`;
    }

    function selectTool(tool) {
      MMI.World3D.setEquippedTool(tool);
      document.querySelectorAll('.tool-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.tool === tool);
      });
      updatePrimaryActionLabel(null);
    }

    function updatePrimaryActionLabel(hudInfo) {
      const isPreschool = state.ageGroup === 'preschool';
      const keySuffix = isTouchDevice ? '' : '（Space）';
      const f = hudInfo && hudInfo.fishing;
      if (f && f.phase === 'waiting') {
        btnPrimary.textContent = isPreschool ? '🌊 じっと まってね…' : '🌊 じっと待つ…（押すと引き上げ）';
        btnPrimary.className = 'btn btn-soft btn-lg';
        return;
      }
      if (f && f.phase === 'nibbling') {
        btnPrimary.textContent = '🫧 チョン…（まだ まって！）';
        btnPrimary.className = 'btn btn-soft btn-lg';
        return;
      }
      if (f && f.phase === 'biting') {
        btnPrimary.textContent = `❗ いま！ひっぱる！！${keySuffix}`;
        btnPrimary.className = 'btn btn-accent btn-lg pulse-btn';
        return;
      }
      if (f && f.phase === 'fighting') {
        btnPrimary.textContent = f.thrashing ? '⚠️ あばれてる！すこし まって！' : `🔥 れんだで ひっぱる！！${keySuffix}`;
        btnPrimary.className = f.thrashing ? 'btn btn-danger-soft btn-lg' : 'btn btn-accent btn-lg';
        return;
      }

      if (hudInfo && hudInfo.nearbyInteract) {
        btnPrimary.textContent = hudInfo.nearbyInteract.label;
        btnPrimary.className = 'btn btn-accent btn-lg';
        return;
      }

      const tool = state.equippedTool || 'rod';
      if (tool === 'rod') {
        btnPrimary.textContent = (isPreschool ? '🎣 ウキを なげる' : '🎣 ウキを投げる') + keySuffix;
        btnPrimary.className = 'btn btn-primary btn-lg';
      } else if (tool === 'net') {
        btnPrimary.textContent = '🥅 あみを ふる！' + keySuffix;
        btnPrimary.className = 'btn btn-leaf btn-lg';
      } else {
        btnPrimary.textContent = '🌳 木をゆらす' + keySuffix;
        btnPrimary.className = 'btn btn-soft btn-lg';
      }
    }

    function checkMissionProgress() {
      const completed = MMI.Storage.checkAndClaimMissions(state);
      if (completed.length > 0) {
        const first = completed[0];
        const isYoung = state.ageGroup === 'preschool' || state.ageGroup === 'elementary';
        const title = isYoung ? first.titleEasy : first.title;
        MMI.Sfx.unlock();
        showToast(`🎯 ミッションクリア！「${title}」ボーナス +${first.reward}コイン！`);
      }
    }

    function updateHUD() {
      const ageDef = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
      const hasKey = Boolean(MMI.Storage.getApiKey());
      const slot = MMI.Storage.getCurrentTimeSlot(state);
      applyAgeThemeAndCopy(state.ageGroup);

      if (btnChangeTime) btnChangeTime.textContent = `${slot.label} ↻`;
      if (elHudStamina) {
        const curSt = typeof state.stamina === 'number' ? state.stamina : 100;
        const maxSt = state.maxStamina || 100;
        elHudStamina.textContent = `⚡ たいりょく ${curSt}/${maxSt}`;
        elHudStamina.classList.toggle('low', curSt <= 20);
      }
      if (elAppleCount) elAppleCount.textContent = String(state.apples || 0);
      elHudAge.textContent = ageDef.label;
      elHudCoins.textContent = `🪙 ${state.coins}`;
      if (elBaitCount) elBaitCount.textContent = String(state.baitCount || 0);

      if (elHudCombo) {
        if ((state.combo || 0) >= 2) {
          elHudCombo.textContent = `🔥 ${state.combo}れんぞく！`;
          elHudCombo.classList.remove('hidden');
        } else {
          elHudCombo.classList.add('hidden');
        }
      }

      if (elHudMission) {
        const activeM = MMI.Storage.getActiveMission(state);
        const isYoung = state.ageGroup === 'preschool' || state.ageGroup === 'elementary';
        if (activeM) {
          elHudMission.textContent = `🎯 もくひょう：${isYoung ? activeM.titleEasy : activeM.title}（+${activeM.reward}🪙）`;
        } else {
          elHudMission.textContent = '🏆 すべての もくひょうを クリアしたよ！図鑑コンプをめざそう！';
        }
      }

      elHudMode.textContent = hasKey ? '✨ Gemini AIモード' : '🌱 おためしモード';
      elBadgeUnlocks.textContent = `${(state.unlocks || []).length}/${MMI.CONFIG.UNLOCKS.length}`;

      const totalFound = Object.keys(state.caughtFishMap || {}).length + Object.keys(state.caughtBugMap || {}).length + Object.keys(state.treasuresMap || {}).length;
      elBadgeZukan.textContent = String(totalFound);
      if (elBadgeResidents) {
        const resDoneCount = Object.keys(state.residentEventsDone || {}).length;
        elBadgeResidents.textContent = `${resDoneCount}/${(MMI.RESIDENTS || []).length}`;
      }
      if (elBadgeDramas) {
        const dramaDoneCount = Object.keys(state.dramasDone || {}).length;
        elBadgeDramas.textContent = `${dramaDoneCount}/${(MMI.CONFIG.LIFE_DRAMAS || []).length}`;
      }

      btnSound.textContent = state.soundMuted ? '🔇' : '🔊';
      btnVoice.textContent = state.voiceEnabled !== false ? '🗣️ 声ON' : '🗣️ 声OFF';
      btnVoice.classList.toggle('btn-primary', state.voiceEnabled !== false);
      btnVoice.classList.toggle('btn-soft', state.voiceEnabled === false);

      elOwlModeLabel.textContent = hasKey
        ? `Gemini AIモード（${MMI.CONFIG.GEMINI_MODEL}）`
        : 'おためしモード（せってい から Gemini APIキーを いれると AIと おはなしできるよ）';

      document.querySelectorAll('.tool-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.tool === (state.equippedTool || 'rod'));
      });

      if (MMI.World3D._initialized) {
        MMI.World3D.syncUnlocksAndTheme();
      }
    }

    // 捕獲＆レア演出モーダル（まめちしき＋コンボボーナス＋声の読み上げ対応！）
    function showCatchModal(result) {
      const { kind, spec, sizeText, isNew, isRecord, usedSneak } = result;
      const rmeta = MMI.CONFIG.RARITY_META[spec.rarity] || MMI.CONFIG.RARITY_META.normal;
      const combo = state.combo || 1;
      const comboBonus = combo >= 2 ? Math.round(spec.price * Math.min(0.6, (combo - 1) * 0.15)) : 0;
      const sellPrice = spec.price + comboBonus;
      const shareCoins = Math.max(5, Math.floor(sellPrice * 0.4));
      const isPreschool = state.ageGroup === 'preschool';

      const cheerText = kind === 'fish'
        ? `やったね！${rmeta.label}の ${spec.name}を つりあげたよ！`
        : `やったね！${rmeta.label}の ${spec.name}を つかまえたよ！`;

      MMI.Voice.speak(`${cheerText} ${spec.trivia || ''}`, state.ageGroup, false);

      elCatchInner.className = `modal-card modal-catch catch-rarity-${spec.rarity}`;
      elCatchInner.innerHTML = `
        <div class="catch-banner" style="background:${rmeta.color}">${rmeta.badge}</div>
        <div class="catch-emoji">${spec.emoji}</div>
        <h2 id="catch-title" class="catch-name">${spec.name}</h2>
        <div class="catch-tags">
          <span class="pill">📏 ${sizeText}</span>
          ${result.waitedSec ? `<span class="pill">⏳ ${result.waitedSec}秒まった！</span>` : ''}
          ${combo >= 2 ? `<span class="pill pill-combo">🔥 ${combo}れんぞく（+${comboBonus}🪙）</span>` : ''}
          ${isNew ? '<span class="pill pill-new">🆕 ずかんNEW！</span>' : ''}
          ${!isNew && isRecord ? '<span class="pill pill-new">🏆 しんきろく！</span>' : ''}
          ${usedSneak ? '<span class="pill">🤫 そーっと せいこう！</span>' : ''}
        </div>
        ${spec.trivia ? `<div class="catch-trivia">💡 <strong>まめちしき：</strong>${spec.trivia}</div>` : ''}
        <p class="catch-desc">${cheerText} このあと どうする？</p>
        <div class="choice-list">
          <button type="button" class="choice-btn" id="btn-catch-sell">
            <strong>🪙 ${isPreschool ? `おみせに うる（+${sellPrice}コイン）` : `島のお店に売る（+${sellPrice}コイン）`}</strong>
            <small>${isPreschool ? 'コインを ためて いいどうぐや エサ、はしを つくろう！' : 'コインを貯めて「いい道具・エサ」や「ひがしの橋・きたの大きな木」を増やそう！'}</small>
          </button>
          <button type="button" class="choice-btn" id="btn-catch-share">
            <strong>${kind === 'fish' ? '🎁 みんなに おすそわけする' : '🌿 よくみて もりに かえす'}（+${shareCoins}コイン）</strong>
            <small>${kind === 'fish' ? 'しまの なかまと わけあう やさしい えらびかた' : 'ちいさな いのちを だいじにする やさしい えらびかた'}</small>
          </button>
        </div>
      `;

      const btnSell = elCatchInner.querySelector('#btn-catch-sell');
      const btnShare = elCatchInner.querySelector('#btn-catch-share');
      MMI.Voice.attachHoverSpeech(btnSell, `おみせに うる、${sellPrice}コイン`, state.ageGroup, { speakerId: 'owl' });
      MMI.Voice.attachHoverSpeech(btnShare, kind === 'fish' ? 'みんなに おすそわけする' : 'よくみて もりに かえす', state.ageGroup, { speakerId: 'owl' });

      btnSell.addEventListener('click', () => {
        state.coins += sellPrice;
        state.stats.sellCount += 1;
        MMI.Storage.addActionLog(state, {
          category: kind === 'fish' ? 'つり（うって ためる）' : 'むしとり（うって ためる）',
          scene: `${spec.name}（${rmeta.label}）`,
          choice: `うって ${sellPrice} コイン ためた`,
          detail: `おおきさ：${sizeText}`
        });
        hideModal(modalCatch);
        checkMissionProgress();
        updateHUD();
        showToast(`🪙 ${sellPrice}コイン てにいれたよ！`);
      });

      elCatchInner.querySelector('#btn-catch-share').addEventListener('click', () => {
        state.coins += shareCoins;
        state.stats.shareCount += 1;
        MMI.Storage.addActionLog(state, {
          category: kind === 'fish' ? 'つり（おすそわけ）' : 'むしとり（もりに かえす）',
          scene: `${spec.name}（${rmeta.label}）`,
          choice: kind === 'fish' ? 'しまの みんなに おすそわけした' : 'よく みてから もりに かえした',
          detail: `おおきさ：${sizeText} ／ +${shareCoins}コイン`
        });
        hideModal(modalCatch);
        checkMissionProgress();
        updateHUD();
        showToast(kind === 'fish' ? '🎁 しまの なかまが おおよろこび！' : '🌿 そっと もりに かえして あげたよ！');
      });

      showModal(modalCatch);
    }

    // たからさがし発見モーダル
    function handleTreasureFound() {
      const pool = MMI.CONFIG.TREASURE_POOL || [];
      if (pool.length === 0) return;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      if (!state.treasuresMap) state.treasuresMap = {};
      const prev = state.treasuresMap[picked.id];
      const isNew = !prev;
      state.treasuresMap[picked.id] = { count: (prev ? prev.count : 0) + 1 };
      state.stats.treasuresFound = (state.stats.treasuresFound || 0) + 1;
      MMI.Storage.saveState(state);

      const rmeta = MMI.CONFIG.RARITY_META[picked.rarity] || MMI.CONFIG.RARITY_META.normal;
      const shareCoins = Math.max(8, Math.round(picked.value * 0.45));
      MMI.Voice.speak(`わあ！${picked.name}を みつけたよ！${picked.desc}`, state.ageGroup, false, { speakerId: 'ren' });

      elCatchInner.className = `modal-card modal-catch catch-rarity-${picked.rarity}`;
      elCatchInner.innerHTML = `
        <div class="catch-banner" style="background:${rmeta.color}">🧭 たからもの発見！</div>
        <div class="catch-emoji">${picked.emoji}</div>
        <h2 id="catch-title" class="catch-name">${picked.name}</h2>
        <div class="catch-tags">
          ${isNew ? '<span class="pill pill-new">🆕 たからずかんNEW！</span>' : '<span class="pill">🧭 発見ずみ</span>'}
          <span class="pill">🪙 価値 ${picked.value}コイン</span>
        </div>
        <div class="catch-trivia">✨ ${picked.desc}</div>
        <div class="choice-list">
          <button type="button" class="choice-btn" id="btn-tr-sell">
            <strong>🪙 おみせで買い取ってもらう（+${picked.value}コイン）</strong>
            <small>コインを貯めて島や道具をどんどん育てよう</small>
          </button>
          <button type="button" class="choice-btn" id="btn-tr-share">
            <strong>🎁 島の広場に飾ってみんなに見せる（+${shareCoins}コイン）</strong>
            <small>みんなで発見を分かち合うやさしい選び方</small>
          </button>
        </div>
      `;

      elCatchInner.querySelector('#btn-tr-sell').addEventListener('click', () => {
        state.coins += picked.value;
        state.stats.sellCount += 1;
        MMI.Storage.addActionLog(state, { category: 'たからさがし', scene: picked.name, choice: `売って +${picked.value}コイン貯めた`, detail: picked.desc });
        hideModal(modalCatch);
        checkMissionProgress();
        updateHUD();
        showToast(`🪙 ${picked.name}で +${picked.value}コイン獲得！`);
      });

      elCatchInner.querySelector('#btn-tr-share').addEventListener('click', () => {
        state.coins += shareCoins;
        state.stats.shareCount += 1;
        MMI.Storage.addActionLog(state, { category: 'たからさがし（分かち合い）', scene: picked.name, choice: '島の広場に飾ってみんなに見せた', detail: `お礼 +${shareCoins}コイン` });
        hideModal(modalCatch);
        checkMissionProgress();
        updateHUD();
        showToast(`🎁 住人たちが「すごい宝ものだね！」と喜んでいるよ！`);
      });

      showModal(modalCatch);
    }

    // 3Dワールド起動
    MMI.World3D.init(elWorldWrap, state, {
      isModalOpen: isAnyModalOpen,
      onStatus: (msg) => {
        elGuideText.textContent = msg;
      },
      onSelectTool: (tool) => selectTool(tool),
      onOpenOwl: () => openOwlModal(),
      onOpenUnlocks: () => openUnlocksModal(),
      onOpenShop: () => openShopModal(),
      onOpenGarden: () => openGardenModal(),
      onTreasureFound: () => handleTreasureFound(),
      onOpenResident: (residentId) => openResidentModal(residentId),
      onCatchResult: (result) => {
        checkMissionProgress();
        updateHUD();
        showCatchModal(result);
      },
      onTreeReward: () => {
        checkMissionProgress();
        updateHUD();
      },
      onStaminaChanged: () => {
        updateHUD();
      },
      onStaminaLow: () => {
        updateHUD();
        showToast('😮‍💨 たいりょくが足りないよ！🍎りんごを食べるか、🏕️ひとやすみで回復しよう');
        MMI.Voice.speak('たいりょくが へったよ！りんごを たべるか、ひとやすみ してね！', state.ageGroup, false, { speakerId: 'owl' });
      },
      onHudUpdate: (info) => {
        updatePrimaryActionLabel(info);

        const f = info.fishing;
        if (f && f.phase === 'fighting') {
          elFightHud.classList.remove('hidden');
          elFightStatus.textContent = f.thrashing
            ? '⚠️ さかなが あばれてる！すこし まって！'
            : (isTouchDevice
              ? '🔥 いまが チャンス！ボタンか画面を れんだして ひっぱろう！'
              : '🔥 いまが チャンス！Space / ボタンを れんだして ひっぱろう！');
          elFightProgBar.style.width = `${Math.round(f.progress)}%`;
          elFightProgVal.textContent = `${Math.round(f.progress)}%`;
          elFightTensBar.style.width = `${Math.round(f.tension)}%`;
          elFightTensVal.textContent = `${Math.round(f.tension)}%`;
          elFightTensBar.classList.toggle('danger', f.tension > 70);
        } else {
          elFightHud.classList.add('hidden');
        }

        if (info.nearestBug && state.equippedTool === 'net' && (!f || f.phase === 'idle')) {
          const nb = info.nearestBug;
          const rmeta = MMI.CONFIG.RARITY_META[nb.rarity];
          elBugHud.classList.remove('hidden');
          elBugName.textContent = `${rmeta.badge} ${nb.name}（あと ${nb.dist.toFixed(1)}m）`;
          elBugBar.style.width = `${nb.alert}%`;
          elBugBar.classList.toggle('danger', nb.alert > 65);
          elBugTip.textContent = nb.dist <= 2.7
            ? (isTouchDevice
              ? '✨ ちょうどいい きょり！いま「🥅 あみを ふる！」をおそう！'
              : '✨ ちょうどいい きょり！いま「🥅 あみを ふる！（Space）」をおそう！')
            : info.sneaking
              ? '🤫 そーっと ちかづき中…あとすこし！'
              : '⚠️ あしおとで にげちゃうよ！「🤫 そーっと」を ONにして ちかづこう';
        } else {
          elBugHud.classList.add('hidden');
        }

        btnSneak.textContent = info.sneaking ? '🤫 そーっと：ON' : '🤫 そーっと：OFF';
        btnSneak.classList.toggle('btn-leaf', info.sneaking);
        btnSneak.classList.toggle('btn-soft', !info.sneaking);
      }
    });

    // 道具切替・操作ボタン
    document.querySelectorAll('.tool-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectTool(btn.dataset.tool));
    });

    btnSneak.addEventListener('click', () => {
      MMI.World3D.setSneakToggle(!MMI.World3D.sneakToggle);
    });

    let lastPrimaryPointerAt = 0;
    btnPrimary.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') {
        e.preventDefault();
        lastPrimaryPointerAt = performance.now();
        MMI.World3D.handlePrimaryAction();
      }
    });
    btnPrimary.addEventListener('click', () => {
      if (performance.now() - lastPrimaryPointerAt < 350) return;
      MMI.World3D.handlePrimaryAction();
    });

    // ファブレット・タブレット用バーチャル移動スティック（マルチタッチ対応）
    if (elTouchJoystick && elTouchKnob) {
      const baseEl = elTouchJoystick.querySelector('.joystick-base');
      let joyPointerId = null;

      resetTouchJoystick = () => {
        joyPointerId = null;
        elTouchJoystick.classList.remove('active', 'sneak-zone');
        elTouchKnob.style.transform = 'translate(-50%, -50%)';
        elTouchKnob.textContent = '🚶';
        if (elTouchHint) elTouchHint.textContent = 'うごかす（かるくで そーっと）';
        MMI.World3D.setJoystickInput(0, 0, 0, false);
      };

      const updateStickFromPoint = (clientX, clientY) => {
        if (!baseEl) return;
        const rect = baseEl.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxRadius = Math.max(28, rect.width * 0.38);
        const rawDx = clientX - cx;
        const rawDy = clientY - cy;
        const dist = Math.hypot(rawDx, rawDy);
        const clamped = Math.min(dist, maxRadius);
        const nx = dist > 0.001 ? rawDx / dist : 0;
        const ny = dist > 0.001 ? rawDy / dist : 0;
        const mag = Math.min(1, clamped / maxRadius);

        const moveX = nx * clamped;
        const moveY = ny * clamped;
        elTouchKnob.style.transform = `translate(calc(-50% + ${moveX.toFixed(1)}px), calc(-50% + ${moveY.toFixed(1)}px))`;

        const isGentle = mag > 0.08 && mag < 0.45;
        elTouchJoystick.classList.toggle('sneak-zone', isGentle || MMI.World3D.sneakToggle);
        elTouchKnob.textContent = (isGentle || MMI.World3D.sneakToggle) ? '🤫' : '🚶';
        if (elTouchHint) {
          elTouchHint.textContent = (isGentle || MMI.World3D.sneakToggle)
            ? '🤫 そーっと あるき中'
            : '🏃 あるき中';
        }
        MMI.World3D.setJoystickInput(nx, ny, mag, true);
      };

      elTouchJoystick.addEventListener('pointerdown', (e) => {
        if (isAnyModalOpen()) return;
        e.preventDefault();
        e.stopPropagation();
        joyPointerId = e.pointerId;
        if (elTouchJoystick.setPointerCapture) {
          try { elTouchJoystick.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ }
        }
        elTouchJoystick.classList.add('active');
        updateStickFromPoint(e.clientX, e.clientY);
      });

      elTouchJoystick.addEventListener('pointermove', (e) => {
        if (joyPointerId === null || e.pointerId !== joyPointerId) return;
        e.preventDefault();
        updateStickFromPoint(e.clientX, e.clientY);
      });

      const endStick = (e) => {
        if (joyPointerId === null || e.pointerId !== joyPointerId) return;
        e.preventDefault();
        resetTouchJoystick();
      };
      elTouchJoystick.addEventListener('pointerup', endStick);
      elTouchJoystick.addEventListener('pointercancel', endStick);
      global.addEventListener('blur', resetTouchJoystick);
    }

    if (btnChangeTime) {
      btnChangeTime.addEventListener('click', () => {
        const slot = MMI.Storage.advanceTime(state);
        MMI.World3D.syncUnlocksAndTheme();
        MMI.World3D.refreshWildlifeForTime();
        updateHUD();
        elGuideText.textContent = `${slot.label} になったよ！ ${slot.hint}`;
        showToast(`${slot.label} に時間をすすめたよ（${slot.hint}）`);
      });
    }

    if (btnUseBait) {
      btnUseBait.addEventListener('click', () => {
        if (MMI.World3D.useBait()) {
          updateHUD();
        }
      });
    }

    if (btnEatApple) {
      btnEatApple.addEventListener('click', () => {
        if ((state.apples || 0) <= 0) {
          showToast('🍎 りんごがないよ！木をゆらしたり、ハルのお手伝いでたまに手に入るよ');
          return;
        }
        if ((state.stamina || 0) >= (state.maxStamina || 100)) {
          showToast('⚡ たいりょくは もうまんたんだよ！');
          return;
        }
        state.apples -= 1;
        MMI.Storage.recoverStamina(state, 20);
        MMI.Sfx.catchNormal();
        updateHUD();
        showToast('🍎 貴重なりんごを食べて たいりょくが +20 回復したよ！');
      });
    }

    if (btnRestIsland) {
      btnRestIsland.addEventListener('click', () => {
        const res = MMI.Storage.restAndRecover(state);
        if (!res.rested) {
          showToast(`☀️ まだ「${res.slot.label}」だよ！ぐっすり寝て全回復できるのは「🌙 よる」だけなんだ`);
          return;
        }
        MMI.World3D.syncUnlocksAndTheme();
        MMI.World3D.refreshWildlifeForTime();
        MMI.Sfx.unlock();
        updateHUD();
        const interestNote = res.interest > 0 ? `（ちょきんばこに +${res.interest}コイン利息がついたよ！）` : '';
        const msg = `🌅 ぐっすり寝て元気まんたん！あたらしい朝（${state.day}日目）がきたよ。${interestNote}`;
        elGuideText.textContent = `${msg} ${res.slot.hint}`;
        showToast(msg);
      });
    }

    btnSound.addEventListener('click', () => {
      state.soundMuted = !state.soundMuted;
      MMI.Sfx.setMuted(state.soundMuted);
      MMI.Storage.saveState(state);
      updateHUD();
    });

    btnVoice.addEventListener('click', () => {
      state.voiceEnabled = !(state.voiceEnabled !== false);
      MMI.Voice.setEnabled(state.voiceEnabled);
      MMI.Storage.saveState(state);
      updateHUD();
      if (state.voiceEnabled) {
        MMI.Voice.speak('こえの よみあげを オンにしたよ！', state.ageGroup, true);
      }
    });

    // はじめにモーダル
    if (state.hasSelectedAge) hideModal(modalWelcome);
    else showModal(modalWelcome);

    document.querySelectorAll('#age-selector .age-card').forEach((card) => {
      card.addEventListener('click', () => {
        document.querySelectorAll('#age-selector .age-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        state.ageGroup = card.dataset.age;
        // 小学生までは自動で声ON、中学生・高校生はデフォルトOFF
        state.voiceEnabled = MMI.Voice.isDefaultEnabledForAge(state.ageGroup);
        MMI.Voice.setEnabled(state.voiceEnabled);
        applyAgeThemeAndCopy(state.ageGroup);
        MMI.World3D.syncUnlocksAndTheme();
      });
    });

    document.getElementById('btn-start-island').addEventListener('click', () => {
      state.hasSelectedAge = true;
      state.voiceEnabled = MMI.Voice.isDefaultEnabledForAge(state.ageGroup);
      MMI.Voice.setEnabled(state.voiceEnabled);
      MMI.Storage.saveState(state);
      hideModal(modalWelcome);
      updateHUD();
      const ageDef = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
      elGuideText.textContent = ageDef.ui.guideInit;
      MMI.Voice.speak(ageDef.ui.guideInit, state.ageGroup, false, { speakerId: 'owl' });
    });

    // できることを増やす（アンロック）モーダル
    function openUnlocksModal() {
      MMI.Zukan.renderUnlocksModal(elUnlocksBody, state, (unlockedItem) => {
        checkMissionProgress();
        updateHUD();
        if (unlockedItem.id === 'east_bridge') {
          MMI.World3D.spawnFish(true);
          MMI.World3D.spawnFish(true);
        } else if (unlockedItem.id === 'north_grove') {
          MMI.World3D.spawnBug(true);
          MMI.World3D.spawnBug(true);
        }
        const msg = unlockedItem.id === 'bait'
          ? 'まきエサを 1こ かったよ！'
          : `やったね！${unlockedItem.name}が できたよ！3Dのしまを みてみよう！`;
        MMI.Voice.speak(msg, state.ageGroup, false);
        showToast(`🎉 ${unlockedItem.emoji} ${msg}`);
      });
      showModal(modalUnlocks);
    }

    document.getElementById('btn-open-unlocks').addEventListener('click', openUnlocksModal);
    document.getElementById('btn-close-unlocks').addEventListener('click', () => hideModal(modalUnlocks));

    // 住人イベント＆会話モーダル
    function openResidentModal(residentId) {
      const res = MMI.Residents.getById(residentId);
      if (elResidentTitle) {
        elResidentTitle.textContent = `${res.emoji} ${res.name}（${res.species}）`;
      }
      MMI.Residents.renderModal(elResidentBody, state, residentId, {
        onEventCompleted: (r, firstTime) => {
          checkMissionProgress();
          updateHUD();
          if (firstTime) {
            showToast(`💌 ${r.name}とのお話しイベント完了！お礼 +20コイン！`);
          }
        },
        onStudyCompleted: (r, giftText) => {
          checkMissionProgress();
          updateHUD();
          showToast(`🤝 ${r.name}のお手伝いクリア！（お礼：${giftText || '+25コイン'}）`);
        },
        onOpenShop: () => {
          hideModal(modalResident);
          openShopModal();
        },
        onOpenDrama: () => {
          hideModal(modalResident);
          openDramaModal();
        }
      });
      hideModal(modalResidentList);
      showModal(modalResident);
    }

    function openResidentListModal() {
      const isYoung = state.ageGroup === 'preschool' || state.ageGroup === 'elementary';
      const doneMap = state.residentEventsDone || {};
      const html = (MMI.RESIDENTS || []).map((r) => {
        const done = doneMap[r.id];
        const pHtml = MMI.Portraits ? MMI.Portraits.render(r.id, { size: 64 }) : `<span class="unlock-emoji">${r.emoji}</span>`;
        return `
          <div class="unlock-card ${done ? 'owned' : ''}">
            <div class="unlock-head">
              <div class="portrait-frame-sm">${pHtml}</div>
              <div style="flex:1;">
                <span class="scene-step-tag" style="margin-bottom:4px;">${isYoung ? r.eriksonEasy : r.eriksonAxis}</span>
                <h3 style="margin:0;font-size:1.05rem;">${r.name}（${r.species}）</h3>
                <p style="margin:4px 0 0;font-size:0.86rem;color:#556677;">${isYoung ? r.greetEasy : r.greet}</p>
              </div>
            </div>
            <div class="unlock-footer">
              <span class="unlock-effect">${done ? `✅ こたえたこと：「${done.choiceLabel}」` : '💌 相談イベントあり（+20コイン）'}</span>
              <button type="button" class="btn btn-primary" data-talk-res="${r.id}">💬 はなしかける</button>
            </div>
          </div>
        `;
      }).join('');

      elResidentListBody.innerHTML = `
        <p style="margin-top:0;">島の中を歩いて5人の住人に近づいても話しかけられるよ！ここから直接お話しすることもできます。</p>
        <div class="unlock-list">${html}</div>
      `;
      elResidentListBody.querySelectorAll('[data-talk-res]').forEach((btn) => {
        btn.addEventListener('click', () => openResidentModal(btn.dataset.talkRes));
      });
      showModal(modalResidentList);
    }

    // 新アクティビティモーダル群（お店・花壇・相談ドラマ・着せ替え・保護者レポート）
    function openShopModal(tab) {
      MMI.Activities.renderShopModal(elShopBody, state, {
        onUpdated: (msg) => {
          checkMissionProgress();
          updateHUD();
          if (msg) showToast(msg);
        }
      }, tab);
      showModal(modalShop);
    }

    function openGardenModal() {
      MMI.Activities.renderGardenModal(elGardenBody, state, {
        onUpdated: (msg) => {
          checkMissionProgress();
          updateHUD();
          if (msg) showToast(msg);
        },
        onOpenShop: () => {
          hideModal(modalGarden);
          openShopModal('buy');
        }
      });
      showModal(modalGarden);
    }

    function openDramaModal(dramaId) {
      MMI.Activities.renderDramaModal(elDramaBody, state, {
        onUpdated: (msg) => {
          checkMissionProgress();
          updateHUD();
          if (msg) showToast(msg);
        }
      }, dramaId);
      showModal(modalDrama);
    }

    function openAvatarModal() {
      MMI.Activities.renderAvatarModal(elAvatarBody, state, {
        onUpdated: (msg) => {
          updateHUD();
          if (msg) showToast(msg);
        }
      });
      showModal(modalAvatar);
    }

    function openParentReportModal() {
      MMI.Activities.renderParentReportModal(elParentReportBody, state);
      showModal(modalParentReport);
    }

    document.getElementById('btn-open-residents').addEventListener('click', openResidentListModal);
    document.getElementById('btn-close-resident-list').addEventListener('click', () => hideModal(modalResidentList));
    document.getElementById('btn-close-resident').addEventListener('click', () => hideModal(modalResident));
    document.getElementById('btn-open-shop').addEventListener('click', () => openShopModal('buy'));
    document.getElementById('btn-close-shop').addEventListener('click', () => hideModal(modalShop));
    document.getElementById('btn-open-garden').addEventListener('click', openGardenModal);
    document.getElementById('btn-close-garden').addEventListener('click', () => hideModal(modalGarden));
    document.getElementById('btn-open-drama').addEventListener('click', () => openDramaModal(null));
    document.getElementById('btn-close-drama').addEventListener('click', () => hideModal(modalDrama));
    document.getElementById('btn-open-avatar').addEventListener('click', openAvatarModal);
    document.getElementById('btn-close-avatar').addEventListener('click', () => hideModal(modalAvatar));
    document.getElementById('btn-open-parent-report').addEventListener('click', openParentReportModal);
    document.getElementById('btn-close-parent-report').addEventListener('click', () => hideModal(modalParentReport));

    // フクロウ会話モーダル（読み上げボタンつき）
    function escapeHtml(str) {
      return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function renderChatMessages() {
      elOwlChatLog.innerHTML = state.chatHistory.map((m, idx) => `
        <div class="chat-msg ${m.role}">
          <div>${escapeHtml(m.text)}</div>
          ${m.role === 'owl' ? `<button type="button" class="btn-speak-mini" data-speak-idx="${idx}">🔊 きく</button>` : ''}
        </div>
      `).join('');
      elOwlChatLog.querySelectorAll('[data-speak-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = state.chatHistory[Number(btn.dataset.speakIdx)];
          if (item) MMI.Voice.speak(item.text, state.ageGroup, true);
        });
      });
      elOwlChatLog.scrollTop = elOwlChatLog.scrollHeight;
    }

    function appendChatMessage(role, text) {
      state.chatHistory.push({
        role,
        text,
        time: new Date().toLocaleTimeString('ja-JP', { hour: '2-digit', minute: '2-digit' })
      });
      if (state.chatHistory.length > 30) state.chatHistory.shift();
      MMI.Storage.saveState(state);
      renderChatMessages();
      if (role === 'owl') {
        MMI.Voice.speak(text, state.ageGroup, false);
      }
    }

    function openOwlModal() {
      elOwlSafetyBanner.classList.add('hidden');
      if (state.chatHistory.length === 0) {
        const isPreschool = state.ageGroup === 'preschool';
        const greet = isPreschool
          ? 'こんにちは。しまの あんないやくの ホーはかせ だよ。「きょうの あそびを ふりかえる」ボタンを おすと、きみの とくいなことと これから のびるところを みつけて、しまも どんどん そだっていくよ。'
          : 'こんにちは。島の案内役のホー博士です。「今日の遊び方をふりかえる」ボタンを押すと、これまでの遊びから強みが見つかり、島に灯台や花畑が建って育っていきますよ。';
        appendChatMessage('owl', greet);
      } else {
        renderChatMessages();
      }
      showModal(modalOwl);
    }

    document.getElementById('btn-talk-owl').addEventListener('click', openOwlModal);
    document.getElementById('btn-close-owl').addEventListener('click', () => hideModal(modalOwl));

    document.getElementById('btn-owl-reflect').addEventListener('click', async () => {
      const btn = document.getElementById('btn-owl-reflect');
      btn.disabled = true;
      appendChatMessage('system', 'ホー博士があそびのきろくを見ています…');

      const result = await MMI.Gemini.reflectOnLogs(state);
      appendChatMessage('owl', result.text);

      const unlocked = MMI.Zukan.unlockStrength(state, result.strength, result.evidence, result.text);
      checkMissionProgress();
      updateHUD();
      if (unlocked.addedPage) {
        const isYoung = state.ageGroup === 'preschool' || state.ageGroup === 'elementary';
        const title = isYoung ? result.strength.titleEasy : result.strength.title;
        const lm = (MMI.CONFIG.ISLAND_LANDMARKS || []).find((l) => l.strengthId === result.strength.id);
        const lmNote = lm ? ` さらに島に「${lm.emoji} ${isYoung ? lm.nameEasy : lm.name}」が建ったよ！` : '';
        const notice = `🎉 ずかんに『${title}』がふえたよ！${lmNote}`;
        appendChatMessage('system', notice);
        showToast(notice);
        MMI.Sfx.unlock();
      }
      btn.disabled = false;
    });

    document.querySelectorAll('.owl-quick-prompts [data-quick]').forEach((btn) => {
      btn.addEventListener('click', () => {
        elOwlInput.value = btn.dataset.quick;
        elOwlForm.dispatchEvent(new Event('submit', { cancelable: true }));
      });
    });

    elOwlForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = elOwlInput.value.trim();
      if (!text) return;
      elOwlInput.value = '';

      const preCheck = MMI.Safety.inspectUserMessage(text);
      if (preCheck.status === 'pii') {
        elOwlSafetyBanner.innerHTML = preCheck.bannerHtml;
        elOwlSafetyBanner.classList.remove('hidden');
        appendChatMessage('owl', preCheck.owlReply);
        return;
      }

      appendChatMessage('player', text);
      elOwlSafetyBanner.classList.add('hidden');

      const reply = await MMI.Gemini.chatWithOwl(state, text);
      if (reply.safetyBannerHtml) {
        elOwlSafetyBanner.innerHTML = reply.safetyBannerHtml;
        elOwlSafetyBanner.classList.remove('hidden');
      }
      appendChatMessage('owl', reply.text);
    });

    // 図鑑・タイプカード・行動ログ
    document.getElementById('btn-open-zukan').addEventListener('click', () => {
      MMI.Zukan.renderZukanModal(elZukanBody, state, 'creatures');
      showModal(modalZukan);
    });
    document.getElementById('btn-close-zukan').addEventListener('click', () => hideModal(modalZukan));

    document.getElementById('btn-open-typecard').addEventListener('click', () => {
      MMI.TypeCard.renderModal(elTypeCardBody, state);
      showModal(modalTypeCard);
    });
    document.getElementById('btn-close-typecard').addEventListener('click', () => hideModal(modalTypeCard));

    document.getElementById('btn-open-logs').addEventListener('click', () => {
      MMI.Zukan.renderLogsModal(elLogsBody, state);
      showModal(modalLogs);
    });
    document.getElementById('btn-close-logs').addEventListener('click', () => hideModal(modalLogs));

    // 設定モーダル
    function refreshSettingsView() {
      const key = MMI.Storage.getApiKey();
      elInputApiKey.value = key;
      elModelName.textContent = `${MMI.CONFIG.GEMINI_MODEL}（AI音声：${MMI.CONFIG.GEMINI_TTS_MODEL}）`;
      elKeyStatus.textContent = key
        ? '✅ APIキー保存ずみ（ホー博士と住人がGemini AIの自然な声でしゃべります！）'
        : '🌱 APIキー未設定（おためしモード。キーを入れるとGeminiの自然なAI音声で話します）';
    }

    document.getElementById('btn-open-settings').addEventListener('click', () => {
      refreshSettingsView();
      showModal(modalSettings);
    });
    document.getElementById('btn-close-settings').addEventListener('click', () => hideModal(modalSettings));

    document.getElementById('btn-save-key').addEventListener('click', () => {
      MMI.Storage.setApiKey(elInputApiKey.value);
      refreshSettingsView();
      updateHUD();
    });

    document.getElementById('btn-clear-key').addEventListener('click', () => {
      MMI.Storage.setApiKey('');
      refreshSettingsView();
      updateHUD();
    });

    document.querySelectorAll('#settings-age-buttons [data-age]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ageGroup = btn.dataset.age;
        // 小学生までは声ON、中学生・高校生はデフォルトOFFへ自動切替
        state.voiceEnabled = MMI.Voice.isDefaultEnabledForAge(state.ageGroup);
        MMI.Voice.setEnabled(state.voiceEnabled);
        MMI.Storage.saveState(state);
        updateHUD();
        const ageDef = MMI.CONFIG.AGE_GROUPS[state.ageGroup];
        elGuideText.textContent = ageDef.ui.guideInit;
        const vNote = state.voiceEnabled ? '声ON' : '声OFF（ボタンでいつでもONにできます）';
        showToast(`年齢を「${ageDef.label}」に変えたよ（${vNote}）`);
      });
    });

    document.querySelectorAll('#settings-pad-buttons [data-pad-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        padMode = btn.dataset.padMode || 'auto';
        try {
          if (global.localStorage) global.localStorage.setItem(PAD_MODE_KEY, padMode);
        } catch (_) {
          // ignore
        }
        applyPadVisibility();
        const labelMap = { auto: '自動', on: 'いつも表示', off: '非表示' };
        showToast(`🕹️ 移動パッドを「${labelMap[padMode] || padMode}」にしたよ`);
      });
    });

    document.getElementById('btn-reset-progress').addEventListener('click', () => {
      state = MMI.Storage.resetProgress();
      MMI.World3D.state = state;
      MMI.World3D.playerPos = { x: 0, z: 6.5 };
      if (MMI.World3D.refreshPlayerAvatar) MMI.World3D.refreshPlayerAvatar();
      if (MMI.World3D.spawnTreasureSpots) MMI.World3D.spawnTreasureSpots();
      MMI.World3D.syncUnlocksAndTheme();
      hideModal(modalSettings);
      showModal(modalWelcome);
      updateHUD();
      showToast('島のきろくを最初にもどしました');
    });

    updateHUD();
    const initAge = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
    elGuideText.textContent = initAge.ui.guideInit;
  });
})(window);
