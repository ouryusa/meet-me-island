(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 生き物図鑑（魚＆虫）・得意なこと（強み）図鑑・できることを増やす・行動ログUI
   */
  MMI.Zukan = {
    unlockStrength(state, strengthDef, evidenceText, owlComment) {
      if (!strengthDef) return { addedPage: false };
      const alreadyHas = (state.zukanPages || []).some((p) => p.strengthId === strengthDef.id);
      if (alreadyHas) return { addedPage: false };

      state.zukanPages.push({
        strengthId: strengthDef.id,
        title: strengthDef.title,
        emoji: strengthDef.emoji,
        evidence: evidenceText,
        owlComment: (owlComment || '').slice(0, 140),
        foundAtDay: state.day,
        createdAt: new Date().toLocaleDateString('ja-JP')
      });
      MMI.Storage.saveState(state);
      return { addedPage: true };
    },

    renderZukanModal(container, state, activeTab) {
      if (!container) return;
      const tab = activeTab || 'creatures';
      const age = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
      const isPreschool = state.ageGroup === 'preschool';
      const isYoung = isPreschool || state.ageGroup === 'elementary';

      const fishCount = Object.keys(state.caughtFishMap || {}).length;
      const bugCount = Object.keys(state.caughtBugMap || {}).length;
      const treasureCount = Object.keys(state.treasuresMap || {}).length;
      const strengthCount = (state.zukanPages || []).length;

      let bodyHtml = '';

      if (tab === 'creatures') {
        const timeLabels = { any: 'いつでも', morning: '☀️あさ', noon: '🌤️ひる', evening: '🌇ゆうがた', night: '🌙よる' };
        const renderCreatureCard = (item, map, unit) => {
          const rec = map[item.id];
          const rmeta = MMI.CONFIG.RARITY_META[item.rarity];
          const tLabel = timeLabels[item.bestTime] || 'いつでも';
          if (rec) {
            return `
              <article class="zukan-card rarity-${item.rarity}">
                <div class="zukan-card-head">
                  <span class="zukan-emoji">${item.emoji}</span>
                  <div>
                    <strong>${item.name}</strong><br />
                    <span class="rarity-pill" style="background:${rmeta.color}">${rmeta.badge}</span>
                  </div>
                </div>
                <p class="zukan-trivia">💡 ${item.trivia || ''}</p>
                <div class="zukan-meta-row">
                  <span>${isPreschool ? 'おおきさ' : '最大'}：<strong>${rec.bestCm || rec.bestMm} ${unit}</strong></span>
                  <span>${tLabel} ／ ${rec.count}${isPreschool ? 'かい' : '回'}</span>
                </div>
              </article>
            `;
          }
          const areaHint = item.area === 'cape'
            ? '🌉 ひみつの みさき'
            : item.area === 'grove'
              ? '🌸 きたの おおきな木'
              : '🏝️ いまの しま';
          return `
            <article class="zukan-card locked">
              <div class="zukan-card-head">
                <span class="zukan-emoji">❔</span>
                <div>
                  <strong>？？？</strong><br />
                  <small>${rmeta.label} ／ ${areaHint} ／ ${tLabel}</small>
                </div>
              </div>
            </article>
          `;
        };

        const fishHtml = MMI.CONFIG.FISH_POOL.map((f) => renderCreatureCard(f, state.caughtFishMap || {}, 'cm')).join('');
        const bugHtml = MMI.CONFIG.BUG_POOL.map((b) => renderCreatureCard(b, state.caughtBugMap || {}, 'mm')).join('');

        bodyHtml = `
          <h3 class="zukan-section-title">🎣 ${isPreschool ? 'さかな ずかん' : '魚図鑑'}（${fishCount} / ${MMI.CONFIG.FISH_POOL.length}）</h3>
          <div class="zukan-grid">${fishHtml}</div>
          <h3 class="zukan-section-title" style="margin-top:16px;">🦋 ${isPreschool ? 'むし ずかん' : '虫図鑑'}（${bugCount} / ${MMI.CONFIG.BUG_POOL.length}）</h3>
          <div class="zukan-grid">${bugHtml}</div>
        `;
      } else if (tab === 'treatures') {
        const tMap = state.treasuresMap || {};
        const tCards = (MMI.CONFIG.TREASURE_POOL || []).map((tr) => {
          const rec = tMap[tr.id];
          const rmeta = MMI.CONFIG.RARITY_META[tr.rarity] || MMI.CONFIG.RARITY_META.normal;
          if (rec) {
            return `
              <article class="zukan-card rarity-${tr.rarity}">
                <div class="zukan-card-head">
                  <span class="zukan-emoji">${tr.emoji}</span>
                  <div>
                    <strong>${tr.name}</strong><br />
                    <span class="rarity-pill" style="background:${rmeta.color}">${rmeta.badge}</span>
                  </div>
                </div>
                <p class="zukan-trivia">${tr.desc}</p>
                <div class="zukan-meta-row">
                  <span>価値：<strong>🪙 ${tr.value}</strong></span>
                  <span>みつけた数：${rec.count}個</span>
                </div>
              </article>
            `;
          }
          return `
            <article class="zukan-card locked">
              <div class="zukan-card-head">
                <span class="zukan-emoji">❔</span>
                <div>
                  <strong>？？？</strong><br />
                  <small>島のキラキラを掘って見つけよう！</small>
                </div>
              </div>
            </article>
          `;
        }).join('');
        bodyHtml = `
          <h3 class="zukan-section-title">🧭 ${isPreschool ? 'たからもの ずかん' : '宝もの図鑑'}（${treasureCount} / ${(MMI.CONFIG.TREASURE_POOL || []).length}）</h3>
          <div class="zukan-grid">${tCards}</div>
        `;
      } else {
        const pages = state.zukanPages || [];
        const landmarks = MMI.CONFIG.ISLAND_LANDMARKS || [];
        const cards = MMI.CONFIG.STRENGTHS.map((def) => {
          const page = pages.find((p) => p.strengthId === def.id);
          const lm = landmarks.find((l) => l.strengthId === def.id);
          const title = isYoung ? def.titleEasy : def.title;
          const summary = isYoung ? def.summaryEasy : def.summary;
          const weak = isYoung ? def.weakEasy : def.weak;

          if (page) {
            return `
              <article class="zukan-card">
                <div class="zukan-card-head">
                  <span class="zukan-emoji">${def.emoji}</span>
                  <div>
                    <strong>${title}</strong><br />
                    <small>${page.createdAt}</small>
                  </div>
                </div>
                ${lm ? `<div class="zukan-landmark-pill">🏝️ 島に建ったもの：${lm.emoji} ${isYoung ? lm.nameEasy : lm.name}</div>` : ''}
                <div class="zukan-mini-good"><strong>✨ ${age.ui.goodTitle}：</strong>${summary}</div>
                <div class="zukan-mini-weak"><strong>🌱 ${age.ui.weakTitle}：</strong>${weak}</div>
                <div class="zukan-evidence">
                  <strong>${age.ui.evidenceTitle}：</strong><br />
                  ${page.evidence.replace(/\n/g, '<br />')}
                </div>
              </article>
            `;
          }
          return `
            <article class="zukan-card locked">
              <div class="zukan-card-head">
                <span class="zukan-emoji">❔</span>
                <div>
                  <strong>${isPreschool ? 'まだ みつかっていないよ' : 'まだ見つかっていないページ'}</strong><br />
                  <small>${lm ? `みつかると ${lm.emoji} ${isYoung ? lm.nameEasy : lm.name} が建つよ！` : '島で遊んでホー博士とふりかえろう！'}</small>
                </div>
              </div>
            </article>
          `;
        }).join('');
        bodyHtml = `
          <p style="margin-top:0;">${isPreschool ? 'みつけた 数' : '見つけたページ'}：<strong>${strengthCount} / ${MMI.CONFIG.STRENGTHS.length}</strong>（強みが増えるほど3Dの島もにぎやかに育ちます）</p>
          <div class="zukan-grid">${cards}</div>
        `;
      }

      container.innerHTML = `
        <div class="zukan-tabs">
          <button type="button" class="btn ${tab === 'creatures' ? 'btn-primary' : 'btn-soft'}" data-ztab="creatures">${age.ui.zukanCreatureTab}（${fishCount + bugCount}/${MMI.CONFIG.FISH_POOL.length + MMI.CONFIG.BUG_POOL.length}）</button>
          <button type="button" class="btn ${tab === 'treatures' ? 'btn-primary' : 'btn-soft'}" data-ztab="treatures">${age.ui.zukanTreasureTab || '🧭 たからもの'}（${treasureCount}/${(MMI.CONFIG.TREASURE_POOL || []).length}）</button>
          <button type="button" class="btn ${tab === 'strengths' ? 'btn-primary' : 'btn-soft'}" data-ztab="strengths">${age.ui.zukanStrengthTab}（${strengthCount}/${MMI.CONFIG.STRENGTHS.length}）</button>
        </div>
        ${bodyHtml}
      `;

      container.querySelectorAll('[data-ztab]').forEach((btn) => {
        btn.addEventListener('click', () => this.renderZukanModal(container, state, btn.dataset.ztab));
      });
    },

    renderUnlocksModal(container, state, onUnlockPurchased) {
      if (!container) return;
      const isPreschool = state.ageGroup === 'preschool';
      const cards = MMI.CONFIG.UNLOCKS.map((u) => {
        const owned = MMI.Storage.hasUnlock(state, u.id);
        const canAfford = state.coins >= u.cost;
        return `
          <div class="unlock-card ${owned ? 'owned' : ''}">
            <div class="unlock-head">
              <span class="unlock-emoji">${u.emoji}</span>
              <div style="flex:1;">
                <span class="scene-step-tag" style="margin-bottom:4px;">STEP ${u.order}・${u.category}</span>
                <h3 style="margin:0;font-size:1.05rem;">${u.name}</h3>
                <p style="margin:4px 0 0;font-size:0.86rem;color:#556677;">${u.desc}</p>
              </div>
            </div>
            <div class="unlock-footer">
              <span class="unlock-effect">✨ ${u.effectText}</span>
              ${owned
                ? `<span class="unlock-done-pill">✅ ${isPreschool ? 'できたよ！' : '解放ずみ！'}</span>`
                : `<button type="button" class="btn ${canAfford ? 'btn-accent' : 'btn-soft'}" data-unlock-id="${u.id}" ${canAfford ? '' : 'disabled'}>🪙 ${u.cost} ${isPreschool ? 'コインで つくる' : 'コインで解放'}</button>`}
            </div>
          </div>
        `;
      }).join('');

      const baitCanBuy = state.coins >= 15;
      const baitCard = `
        <div class="unlock-card" style="border-color:#f0c475;background:#fffdf4;">
          <div class="unlock-head">
            <span class="unlock-emoji">🪱</span>
            <div style="flex:1;">
              <span class="scene-step-tag" style="margin-bottom:4px;">アイテム（なんかいでも買える）</span>
              <h3 style="margin:0;font-size:1.05rem;">まきエサ（いま ${state.baitCount || 0}こ もってるよ）</h3>
              <p style="margin:4px 0 0;font-size:0.86rem;color:#556677;">うみべや もりで つかうと、目のまえに ✨レア以上の魚や虫が すぐ現れるよ！</p>
            </div>
          </div>
          <div class="unlock-footer">
            <span class="unlock-effect">✨ レア呼び寄せアイテム</span>
            <button type="button" class="btn ${baitCanBuy ? 'btn-primary' : 'btn-soft'}" id="btn-buy-bait" ${baitCanBuy ? '' : 'disabled'}>🪙 15コインで 1こ買う</button>
          </div>
        </div>
      `;

      container.innerHTML = `
        <p style="margin-top:0;">
          ${isPreschool
            ? `もっている コイン：<strong>🪙 ${state.coins}</strong> ／ コインを ためると どうぐや あたらしい ばしょが ふえるよ！`
            : `手持ちコイン：<strong>🪙 ${state.coins}</strong> ／ 釣りや虫取りでコインを貯めると、新しい道具やエリアが3Dの島に増えるよ！`}
        </p>
        <div class="unlock-list">${baitCard}${cards}</div>
      `;

      const buyBaitBtn = container.querySelector('#btn-buy-bait');
      if (buyBaitBtn) {
        buyBaitBtn.addEventListener('click', () => {
          if (state.coins < 15) return;
          state.coins -= 15;
          state.baitCount = (state.baitCount || 0) + 1;
          MMI.Storage.saveState(state);
          MMI.Sfx.catchNormal();
          if (onUnlockPurchased) onUnlockPurchased({ id: 'bait', emoji: '🪱', name: 'まきエサ' });
          this.renderUnlocksModal(container, state, onUnlockPurchased);
        });
      }

      container.querySelectorAll('[data-unlock-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const u = MMI.CONFIG.UNLOCKS.find((x) => x.id === btn.dataset.unlockId);
          if (!u || MMI.Storage.hasUnlock(state, u.id) || state.coins < u.cost) return;

          state.coins -= u.cost;
          MMI.Storage.addUnlock(state, u.id);
          MMI.Storage.addActionLog(state, {
            category: 'できることをふやす',
            scene: 'さぎょうだい',
            choice: `「${u.name}」をつくった（${u.cost}コイン）`,
            detail: u.effectText
          });
          MMI.Sfx.unlock();
          if (onUnlockPurchased) onUnlockPurchased(u);
          this.renderUnlocksModal(container, state, onUnlockPurchased);
        });
      });
    },

    renderLogsModal(container, state) {
      if (!container) return;
      const logs = (state.actionLogs || []).slice().reverse();
      if (logs.length === 0) {
        container.innerHTML = '<p class="hint-text">まだ きろくが ありません。しま で つり や むしとり を してみよう！</p>';
        return;
      }

      container.innerHTML = logs.map((log) => `
        <div class="log-item">
          <div class="log-item-head">
            <span><strong>${log.category}</strong>（${log.scene}）</span>
            <span>${log.time || ''}</span>
          </div>
          <div>えらんだこと：<strong>${log.choice}</strong></div>
          <div style="color:#667586;font-size:0.84rem;">${log.detail || ''}</div>
        </div>
      `).join('');
    }
  };
})(window);
