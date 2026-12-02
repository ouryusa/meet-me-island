(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * オリジナルのタイプカード（年齢に合わせた言葉・漢字、「得意なところ／ちょっと苦手なところ」分割＋声で読み上げ対応）
   */
  MMI.TypeCard = {
    computeProfile(state) {
      const s = state.stats || {};
      const isPreschool = state.ageGroup === 'preschool';
      const isYoung = isPreschool || state.ageGroup === 'elementary';
      const age = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;

      const counts = {
        challenge: (s.fishAttempts + s.bugAttempts) + (s.rareFishCaught + s.rareBugCaught) * 2 + (s.treasuresFound || 0) * 3 + (s.fishEscapes + s.bugEscapes),
        careful: s.sneakCatches * 3 + (s.patientCatches || 0) * 3 + (s.longestWaitSec >= 5 ? 3 : 0) + (s.flowersGrown || 0) * 2 + ((state.savings || 0) > 0 ? 3 : 0),
        together: s.shareCount * 3 + Object.keys(state.residentEventsDone || {}).length * 3 + Object.keys(state.dramasDone || {}).length * 3 + (state.chatHistory || []).filter((m) => m.role === 'player').length * 2,
        solo: Math.max(1, s.fishSuccess + s.bugSuccess - s.shareCount),
        create: (state.unlocks || []).length * 3 + (s.flowersGrown || 0) * 3 + (s.shopActions || 0) * 2 + s.sellCount,
        explore: Object.keys(state.caughtFishMap || {}).length * 2 + Object.keys(state.caughtBugMap || {}).length * 2 + (s.treasuresFound || 0) * 3
      };

      const evidenceItems = [];
      if (s.fishAttempts > 0) {
        evidenceItems.push(
          isPreschool
            ? `・つり：${s.fishAttempts}かい やって ${s.fishSuccess}ひき つれたよ（いちばん ながく ${s.longestWaitSec || 0}びょう まてたよ）`
            : `・釣り：${s.fishAttempts}回チャレンジして ${s.fishSuccess}匹つれた（最長${s.longestWaitSec || 0}秒じっと待てた）`
        );
      }
      if (s.bugAttempts > 0) {
        evidenceItems.push(
          isPreschool
            ? `・むしとり：${s.bugAttempts}かい やって ${s.bugSuccess}ひき つかまえたよ`
            : `・虫取り：${s.bugAttempts}回チャレンジして ${s.bugSuccess}匹つかまえた（そーっと${s.sneakCatches}回）`
        );
      }
      if ((state.unlocks || []).length > 0) {
        evidenceItems.push(
          isPreschool
            ? `・できることを ${state.unlocks.length}こ ふやしたよ`
            : `・できることを ${state.unlocks.length}つ増やしたよ`
        );
      }
      if (s.shareCount > 0) {
        evidenceItems.push(
          isPreschool
            ? `・わけたり かえしたりを ${s.shareCount}かい えらんだよ`
            : `・おすそわけや森に返す選択を ${s.shareCount}回えらんだ`
        );
      }
      if ((s.treasuresFound || 0) > 0) {
        evidenceItems.push(
          isPreschool
            ? `・たからさがし：${s.treasuresFound}こ みつけたよ`
            : `・たからさがし：島の宝ものを ${s.treasuresFound}個発見した`
        );
      }
      if ((s.flowersGrown || 0) > 0) {
        evidenceItems.push(
          isPreschool
            ? `・おはなそだて：${s.flowersGrown}こ さかせたよ`
            : `・花づくり：花壇で ${s.flowersGrown}輪咲かせた`
        );
      }
      const dramasDone = state.dramasDone || {};
      Object.keys(dramasDone).forEach((did) => {
        const d = dramasDone[did];
        evidenceItems.push(
          isPreschool
            ? `・しまの そうだん：「${d.choiceLabel}」`
            : `・${d.skill}：「${d.choiceLabel}」`
        );
      });
      const resDone = state.residentEventsDone || {};
      Object.keys(resDone).forEach((rid) => {
        const ev = resDone[rid];
        evidenceItems.push(
          isPreschool
            ? `・じゅうにんとの おはなし：「${ev.choiceLabel}」`
            : `・${ev.axis}：「${ev.choiceLabel}」`
        );
      });

      const paceKey = counts.challenge >= counts.careful ? 'challenge' : 'careful';
      const socialKey = counts.together >= counts.solo ? 'together' : 'solo';
      const styleKey = counts.create >= counts.explore ? 'create' : 'explore';

      const archetypeKey = `${paceKey}-${socialKey}-${styleKey}`;
      const archetype = MMI.CONFIG.TYPE_CARD_ARCHETYPES[archetypeKey] || MMI.CONFIG.TYPE_CARD_ARCHETYPES['careful-solo-explore'];

      const toPercent = (left, right) => {
        const total = left + right;
        if (total === 0) return 50;
        return Math.max(18, Math.min(82, Math.round((left / total) * 100)));
      };

      const axes = [
        {
          leftLabel: isPreschool ? '🚀 どんどん やってみる' : '🚀 挑戦するほう',
          rightLabel: isPreschool ? '🌿 じっくり みてから' : '🌿 慎重にみるほう',
          leftPct: toPercent(counts.challenge, counts.careful)
        },
        {
          leftLabel: isPreschool ? '🤝 みんなと いっしょ' : '🤝 人と一緒',
          rightLabel: isPreschool ? '🌙 じぶんの ペース' : '🌙 じっくり一人',
          leftPct: toPercent(counts.together, counts.solo)
        },
        {
          leftLabel: isPreschool ? '🔨 ふやして そだてる' : '🔨 つくる・育てる',
          rightLabel: isPreschool ? '🔍 さがして みつける' : '🔍 探す・調べる',
          leftPct: toPercent(counts.create, counts.explore)
        }
      ];

      const displayName = isYoung ? archetype.nameEasy : archetype.name;
      const displayTagline = isYoung ? archetype.taglineEasy : archetype.tagline;
      const displayMission = isYoung ? archetype.missionEasy : archetype.mission;

      const goodText = isPreschool
        ? (paceKey === 'challenge'
          ? 'あたらしいことや むずかしいことにも どんどん チャレンジできるのが とくいだよ！'
          : 'あせらず よくみて、そーっと じょうずに できるのが とくいだよ！')
        : isYoung
          ? (paceKey === 'challenge'
            ? 'うまくいかなくても「もう1回！」と挑戦できる行動力がとても得意なところだよ。'
            : 'まわりの様子やタイミングをよく見て、落ち着いて動けるのがとても得意なところだよ。')
          : (paceKey === 'challenge'
            ? '失敗を恐れずにまず動いて試せる実行力と、レア目標にも挑める粘り強さが強みとして表れているよ。'
            : '状況やサインを冷静に観察し、最適なタイミングを見きわめて動ける慎重さが強みとして表れているよ。');

      const weakText = isPreschool
        ? (paceKey === 'challenge'
          ? 'すこし じっと まつのが にがてかも。つぎは「1、2、3」と ゆっくり まってから やってみよう！'
          : 'はじめての ことに すこし ドキドキしやすいかも。ちいさく 1かいだけ ためしてみると たのしいよ！')
        : isYoung
          ? (paceKey === 'challenge'
            ? 'じっと待つ時間や、そーっと動くのはちょっと苦手かも。大事なときだけ一呼吸おくと、レアももっとつかまるよ！'
            : '慎重に考えるぶん、最初の一歩にちょっと迷いやすいかも。「失敗してもOK」と思って試してみるとさらに伸びるよ！')
          : (paceKey === 'challenge'
            ? '勢いで進めるぶん、待つ時間や細かい調整が少し苦手になりやすい傾向があるかも。要所で一呼吸おくと精度がぐんと上がるよ。'
            : '丁寧に考えられるぶん、不確実な場面で少し動き出しが遅くなる傾向があるかも。「まず小さく試す」を足すとさらに強くなるよ。');

      const acceptText = evidenceItems.length > 0
        ? evidenceItems.join('\n')
        : (isPreschool
          ? 'まだ しまに きたばかりだよ！つりや むしとりで あそぶと もっと くわしく わかるよ。'
          : 'まだ島に来たばかりだね！釣りや虫取りで遊ぶほど、もっと詳しく見えてくるよ。');

      return {
        age,
        archetype,
        displayName,
        displayTagline,
        axes,
        evidenceItems,
        acceptText,
        goodText,
        weakText,
        mission: displayMission
      };
    },

    renderModal(container, state) {
      if (!container) return;
      const profile = this.computeProfile(state);
      const age = profile.age;
      const hasApiKey = Boolean(MMI.Storage.getApiKey());
      const fishKinds = Object.keys(state.caughtFishMap || {}).length;
      const bugKinds = Object.keys(state.caughtBugMap || {}).length;
      const isPreschool = state.ageGroup === 'preschool';

      const axesHtml = profile.axes.map((ax) => `
        <div class="axis-row">
          <div class="axis-labels">
            <span>${ax.leftLabel}</span>
            <span>${ax.rightLabel}</span>
          </div>
          <div class="axis-bar-track">
            <div class="axis-bar-fill" style="width:${ax.leftPct}%"></div>
            <div class="axis-bar-dot" style="left:${ax.leftPct}%"></div>
          </div>
        </div>
      `).join('');

      const av = state.avatar || {};
      const opts = MMI.CONFIG.AVATAR_OPTIONS || {};
      const pickHex = (list, id, fb) => {
        const f = (list || []).find((x) => x.id === id);
        return f ? f.hex : fb;
      };
      const playerPortrait = MMI.Portraits
        ? MMI.Portraits.render('player', {
            size: 74,
            avatar: {
              hairHex: pickHex(opts.hairColors, av.hairId, '#5a3d2b'),
              shirtHex: pickHex(opts.shirtColors, av.shirtId, '#3b9c79'),
              hatHex: pickHex(opts.hatColors, av.hatColorId, '#f27f5c'),
              hatStyle: av.hatStyle || 'cap'
            }
          })
        : `<div class="typecard-badge">${profile.archetype.badge}</div>`;

      container.innerHTML = `
        <div class="typecard-wrap">
          <div class="typecard-progress">
            <span class="type-progress-pill ${fishKinds > 0 ? 'done' : ''}">🎣 ${isPreschool ? 'さかな' : '魚'} ${fishKinds}/${MMI.CONFIG.FISH_POOL.length}</span>
            <span class="type-progress-pill ${bugKinds > 0 ? 'done' : ''}">🦋 ${isPreschool ? 'むし' : '虫'} ${bugKinds}/${MMI.CONFIG.BUG_POOL.length}</span>
            <span class="type-progress-pill ${(state.zukanPages || []).length > 0 ? 'done' : ''}">🏝️ 島の成長 ${(state.zukanPages || []).length}/5</span>
            <button type="button" class="btn btn-soft btn-sm" id="btn-speak-typecard">🗣️ ${isPreschool ? 'こえで きく' : '声で読み上げる'}</button>
          </div>

          <div class="typecard-sheet">
            <div class="typecard-top">
              <div class="portrait-frame">${playerPortrait}</div>
              <div>
                <span class="typecard-sub">${isPreschool ? `いまの あそびから みえたよ（${age.label}）` : `ゲームの遊び方から見えたタイプ（${age.label}）`}</span>
                <h3 class="typecard-name">${profile.archetype.badge} ${profile.displayName}</h3>
                <p class="typecard-tagline">${profile.displayTagline}</p>
              </div>
            </div>

            <div class="typecard-axes">${axesHtml}</div>

            <!-- 得意なところ ＆ ちょっと苦手なところ の2分割ボックス -->
            <div class="good-weak-grid">
              <div class="reframe-block block-good">
                <strong>✨ ${age.ui.goodTitle}</strong>
                <p>${this.escapeHtml(profile.goodText)}</p>
              </div>
              <div class="reframe-block block-weak">
                <strong>🌱 ${age.ui.weakTitle}</strong>
                <p>${this.escapeHtml(profile.weakText)}</p>
              </div>
            </div>

            <div class="reframe-block">
              <strong>📝 ${age.ui.evidenceTitle}</strong>
              <p style="white-space:pre-wrap;">${this.escapeHtml(profile.acceptText)}</p>
              <div class="mission-box">🌟 ${age.ui.missionTitle}：${this.escapeHtml(profile.mission)}</div>
            </div>

            <div id="typecard-ai-comment" class="typecard-ai-box hidden"></div>

            <div class="typecard-footer">
              <p class="hint-text" style="margin:0;">
                ${isPreschool
                  ? '※ きめつける ものじゃ ないよ！「いまの あそびでは こうみえたよ」という ヒントだよ。'
                  : '※ 性格を決めつける診断ではありません。「ゲームの遊び方から見えたヒント」です。'}
              </p>
              ${hasApiKey ? '<button type="button" class="btn btn-accent" id="btn-typecard-ai">✨ ホー博士からGemini特別コメントをもらう</button>' : ''}
            </div>
          </div>
        </div>
      `;

      const speakBtn = container.querySelector('#btn-speak-typecard');
      if (speakBtn) {
        speakBtn.addEventListener('click', () => {
          const speech = `${profile.displayName}。${profile.displayTagline}。${age.ui.goodTitle}は、${profile.goodText}。${age.ui.weakTitle}は、${profile.weakText}。${age.ui.missionTitle}、${profile.mission}`;
          MMI.Voice.speak(speech, state.ageGroup, true);
        });
      }

      const aiBtn = container.querySelector('#btn-typecard-ai');
      if (aiBtn) {
        aiBtn.addEventListener('click', async () => {
          aiBtn.disabled = true;
          aiBtn.textContent = 'ホー博士が書いています…';
          const box = container.querySelector('#typecard-ai-comment');
          const msg = await MMI.Gemini.generateTypeCardComment(state, profile);
          if (box) {
            box.innerHTML = `<strong>🦉 ホー博士からの特別メッセージ</strong><p style="white-space:pre-wrap;margin:6px 0 0;">${this.escapeHtml(msg)}</p>`;
            box.classList.remove('hidden');
            MMI.Voice.speak(msg, state.ageGroup, false);
          }
          aiBtn.textContent = '✨ 特別コメントをもらったよ';
        });
      }
    },

    escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }
  };
})(window);
