(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * Meet Me Island 3D 本格版アクティビティモジュール
   * 1. にじいろマーケット（お買い物＆年齢別お金体験：金融リテラシー）
   * 2. 島の花壇（種まき・水やり・開花・収穫＆プレゼント）
   * 3. 島の相談ドラマ（アンガーマネジメント・仲裁・気持ちの切替・デジタルリテラシー）
   * 4. アバター着せ替え（3D＆ポートレート連動）
   * 5. 保護者・先生向け成長レポート（「今週の良いところ」まとめ）
   */
  function esc(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function isYoung(state) {
    return state.ageGroup === 'preschool' || state.ageGroup === 'elementary';
  }

  MMI.Activities = {
    // =========================================================================
    // 1. にじいろマーケット（おみせ＆年齢別お金体験）
    // =========================================================================
    renderShopModal(container, state, callbacks, activeTab) {
      if (!container) return;
      const tab = activeTab || 'buy';
      const young = isYoung(state);
      const isPreschool = state.ageGroup === 'preschool';
      const portrait = MMI.Portraits ? MMI.Portraits.render('koharu', { size: 68 }) : '🐰';
      const seedsInv = state.seeds || {};
      const savings = state.savings || 0;

      const greet = isPreschool
        ? 'いらっしゃいませ！コハルだよ。おはなの たねや エサを かったり、コインの やりくりを ためせるよ。'
        : 'いらっしゃいませ、コハルです。道具アイテムや花の種のほか、年齢に合わせたお金の体験もできるよ！';

      let bodyHtml = '';

      if (tab === 'buy') {
        const seedCards = (MMI.CONFIG.FLOWER_SEEDS || []).map((sd) => {
          const own = seedsInv[sd.id] || 0;
          const can = state.coins >= sd.cost;
          return `
            <div class="unlock-card">
              <div class="unlock-head">
                <span class="unlock-emoji">${sd.emoji}</span>
                <div style="flex:1;">
                  <span class="scene-step-tag" style="margin-bottom:4px;">はなだんの 種（もってる数：${own}）</span>
                  <h3 style="margin:0;font-size:1rem;">${sd.name}</h3>
                  <p style="margin:4px 0 0;font-size:0.84rem;color:#556677;">水やり${sd.waterNeed}回で開花！咲くと ${sd.sellPrice}コイン に売るか、住人にプレゼントできるよ。</p>
                </div>
              </div>
              <div class="unlock-footer">
                <span class="unlock-effect">🌷 開花売値：🪙 ${sd.sellPrice}</span>
                <button type="button" class="btn ${can ? 'btn-primary' : 'btn-soft'}" data-buy-seed="${sd.id}" ${can ? '' : 'disabled'}>🪙 ${sd.cost}で買う</button>
              </div>
            </div>
          `;
        }).join('');

        const canBait = state.coins >= 15;
        const canApple = state.coins >= 12;

        bodyHtml = `
          <div class="unlock-list">
            <div class="unlock-card" style="border-color:#f0c475;background:#fffdf4;">
              <div class="unlock-head">
                <span class="unlock-emoji">🪱</span>
                <div style="flex:1;">
                  <h3 style="margin:0;font-size:1rem;">まきエサ（もってる数：${state.baitCount || 0}）</h3>
                  <p style="margin:4px 0 0;font-size:0.84rem;color:#556677;">海や森で使うと、レア以上の魚や虫がすぐ近くに寄ってくるよ。</p>
                </div>
              </div>
              <div class="unlock-footer">
                <span class="unlock-effect">✨ レア呼び寄せ</span>
                <button type="button" class="btn ${canBait ? 'btn-primary' : 'btn-soft'}" id="shop-buy-bait" ${canBait ? '' : 'disabled'}>🪙 15で買う</button>
              </div>
            </div>
            <div class="unlock-card">
              <div class="unlock-head">
                <span class="unlock-emoji">🍎</span>
                <div style="flex:1;">
                  <h3 style="margin:0;font-size:1rem;">しまの おいしいりんご（もってる数：${state.apples || 0}）</h3>
                  <p style="margin:4px 0 0;font-size:0.84rem;color:#556677;">食べるとたいりょくが +20 回復するよ。遠出するときのそなえに！</p>
                </div>
              </div>
              <div class="unlock-footer">
                <span class="unlock-effect">⚡ たいりょく +20</span>
                <button type="button" class="btn ${canApple ? 'btn-primary' : 'btn-soft'}" id="shop-buy-apple" ${canApple ? '' : 'disabled'}>🪙 12で買う</button>
              </div>
            </div>
            ${seedCards}
          </div>
        `;
      } else {
        // 年齢別の金融リテラシー体験
        const age = state.ageGroup || 'elementary';
        const savingsBlock = `
          <div class="finance-card">
            <div class="finance-head">
              <strong>🐷 しまの ちょきんばこ（いまの貯金：🪙 ${savings}）</strong>
              <span class="pill pill-day">🌙 ぐっすり寝ると +5% 利息がつくよ！</span>
            </div>
            <p class="finance-desc">${isPreschool
              ? 'ほしいものの ために コインを べつに とっておけるよ。'
              : 'すぐ使うコインと「将来の目標のために残すコイン」を分けて管理してみよう。'}</p>
            <div class="finance-btn-row">
              <button type="button" class="btn btn-primary btn-sm" id="btn-save-10" ${state.coins >= 10 ? '' : 'disabled'}>+10 貯金する</button>
              <button type="button" class="btn btn-primary btn-sm" id="btn-save-30" ${state.coins >= 30 ? '' : 'disabled'}>+30 貯金する</button>
              <button type="button" class="btn btn-soft btn-sm" id="btn-withdraw-all" ${savings > 0 ? '' : 'disabled'}>ぜんぶ引き出す（+${savings}）</button>
            </div>
          </div>
        `;

        let ageSpecialHtml = '';
        if (age === 'preschool' || age === 'elementary') {
          ageSpecialHtml = `
            <div class="finance-card" style="background:#f5fbf7;">
              <strong>🎯 ${isPreschool ? 'おかいもの れんしゅう（やりくり）' : '小学生向け：目標貯金チャレンジ'}</strong>
              <p class="finance-desc">${isPreschool
                ? '「いま すぐ つかう」か「ちょっと がまんして ためる」か えらんでみよう！'
                : 'ほしい道具（40コイン）や東の橋（70コイン）を目指して、手持ちコインの一部を貯金箱に分けておくと計画的に達成できるよ。'}</p>
              <div class="finance-progress-row">
                <span>目標（70コイン）までの達成度：</span>
                <strong>${Math.min(100, Math.round(((state.coins + savings) / 70) * 100))}%</strong>
              </div>
            </div>
          `;
        } else if (age === 'junior') {
          ageSpecialHtml = `
            <div class="finance-card" style="background:#f4f7ff;">
              <strong>🏪 中学生向け：プチお店経営チャレンジ（仕入れ 20コイン）</strong>
              <p class="finance-desc">島のおみやげセットを 20コインで仕入れて売ってみよう！値付けによって売れやすさと利益が変わるよ。</p>
              <div class="choice-list">
                <button type="button" class="choice-btn" data-biz-plan="low" ${state.coins >= 20 ? '' : 'disabled'}>
                  <strong>手ごろ価格で売る（目標利益 +8〜12コイン・安定）</strong>
                  <small>お客さんが買いやすく、ほぼ確実にコツコツ利益が出る戦略</small>
                </button>
                <button type="button" class="choice-btn" data-biz-plan="high" ${state.coins >= 20 ? '' : 'disabled'}>
                  <strong>こだわり高価格で売る（成功で +26コイン／売れ残りリスクあり）</strong>
                  <small>当たれば大きいけれど、売れ残ると仕入れ分が減ることもある戦略</small>
                </button>
              </div>
              <div id="finance-result-box" class="resident-reply-box hidden"></div>
            </div>
          `;
        } else {
          ageSpecialHtml = `
            <div class="finance-card" style="background:#f6f4ff;">
              <strong>📈 高校生向け：島プロジェクト出資＆リスク判断（出資 30コイン）</strong>
              <p class="finance-desc">リターンとリスクのバランスを考えて、30コインの運用方法を選んでみよう。</p>
              <div class="choice-list">
                <button type="button" class="choice-btn" data-invest-plan="safe" ${state.coins >= 30 ? '' : 'disabled'}>
                  <strong>🛡️ 安全な島の定期預金（確実に +6コイン）</strong>
                  <small>元本割れなし。着実に増やしたいときの堅実な選択</small>
                </button>
                <button type="button" class="choice-btn" data-invest-plan="balanced" ${state.coins >= 30 ? '' : 'disabled'}>
                  <strong>⚖️ 分散プロジェクト出資（-4〜+18コイン・バランス型）</strong>
                  <small>漁業・花壇・観光の3つに分散してリスクを抑えながら成長を狙う</small>
                </button>
                <button type="button" class="choice-btn" data-invest-plan="growth" ${state.coins >= 30 ? '' : 'disabled'}>
                  <strong>🚀 新規観光ベンチャー集中出資（-15〜+42コイン・ハイリスク）</strong>
                  <small>成功すれば大きなリターンだが、失敗すると元本が減る可能性もある</small>
                </button>
              </div>
              <div id="finance-result-box" class="resident-reply-box hidden"></div>
            </div>
          `;
        }

        bodyHtml = `${savingsBlock}${ageSpecialHtml}`;
      }

      container.innerHTML = `
        <div class="scene-dialogue resident-hero-card" style="margin-top:0;">
          <div class="portrait-frame">${portrait}</div>
          <div style="flex:1;">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
              <strong>コハルの「にじいろマーケット」</strong>
              <span class="pill pill-coin">手持ち：🪙 ${state.coins} ／ 貯金：🐷 ${savings}</span>
            </div>
            <p style="margin:6px 0 0;font-size:0.9rem;">${greet}</p>
          </div>
        </div>
        <div class="zukan-tabs" style="margin-top:12px;">
          <button type="button" class="btn ${tab === 'buy' ? 'btn-primary' : 'btn-soft'}" data-shoptab="buy">🛍️ ${young ? 'おかいもの' : 'アイテム・花の種'}</button>
          <button type="button" class="btn ${tab === 'money' ? 'btn-primary' : 'btn-soft'}" data-shoptab="money">💰 ${young ? 'ちょきん・おかねたいけん' : '貯金・金融リテラシー体験'}</button>
        </div>
        ${bodyHtml}
      `;

      // タブ切替
      container.querySelectorAll('[data-shoptab]').forEach((b) => {
        b.addEventListener('click', () => this.renderShopModal(container, state, callbacks, b.dataset.shoptab));
      });

      const refresh = (toastMsg) => {
        MMI.Storage.saveState(state);
        if (callbacks && callbacks.onUpdated) callbacks.onUpdated(toastMsg);
        this.renderShopModal(container, state, callbacks, tab);
      };

      const buyBait = container.querySelector('#shop-buy-bait');
      if (buyBait) {
        buyBait.addEventListener('click', () => {
          if (state.coins < 15) return;
          state.coins -= 15;
          state.baitCount = (state.baitCount || 0) + 1;
          state.stats.shopActions = (state.stats.shopActions || 0) + 1;
          MMI.Storage.addActionLog(state, { category: 'おみせ', scene: 'にじいろマーケット', choice: 'まきエサを買った', detail: '-15コイン' });
          MMI.Sfx.catchNormal();
          refresh('🪱 まきエサを買ったよ！');
        });
      }

      const buyApple = container.querySelector('#shop-buy-apple');
      if (buyApple) {
        buyApple.addEventListener('click', () => {
          if (state.coins < 12) return;
          state.coins -= 12;
          state.apples = (state.apples || 0) + 1;
          state.stats.shopActions = (state.stats.shopActions || 0) + 1;
          MMI.Storage.addActionLog(state, { category: 'おみせ', scene: 'にじいろマーケット', choice: 'りんごを買った', detail: '-12コイン' });
          MMI.Sfx.catchNormal();
          refresh('🍎 おいしいりんごを買ったよ！');
        });
      }

      container.querySelectorAll('[data-buy-seed]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sd = (MMI.CONFIG.FLOWER_SEEDS || []).find((x) => x.id === btn.dataset.buySeed);
          if (!sd || state.coins < sd.cost) return;
          state.coins -= sd.cost;
          if (!state.seeds) state.seeds = {};
          state.seeds[sd.id] = (state.seeds[sd.id] || 0) + 1;
          state.stats.shopActions = (state.stats.shopActions || 0) + 1;
          MMI.Storage.addActionLog(state, { category: 'おみせ', scene: 'にじいろマーケット', choice: `${sd.name}を買った`, detail: `-${sd.cost}コイン` });
          MMI.Sfx.catchNormal();
          refresh(`${sd.emoji} ${sd.name}を買ったよ！花壇にまいてみよう！`);
        });
      });

      const doSave = (amt) => {
        if (state.coins < amt) return;
        state.coins -= amt;
        state.savings = (state.savings || 0) + amt;
        state.stats.shopActions = (state.stats.shopActions || 0) + 1;
        MMI.Storage.addActionLog(state, { category: 'おかねの体験', scene: 'ちょきんばこ', choice: `${amt}コイン貯金した`, detail: `貯金合計 ${state.savings}コイン` });
        MMI.Sfx.unlock();
        refresh(`🐷 ${amt}コイン貯金したよ！（合計 ${state.savings}コイン）`);
      };
      const btnS10 = container.querySelector('#btn-save-10');
      const btnS30 = container.querySelector('#btn-save-30');
      const btnW = container.querySelector('#btn-withdraw-all');
      if (btnS10) btnS10.addEventListener('click', () => doSave(10));
      if (btnS30) btnS30.addEventListener('click', () => doSave(30));
      if (btnW) {
        btnW.addEventListener('click', () => {
          const amt = state.savings || 0;
          if (amt <= 0) return;
          state.coins += amt;
          state.savings = 0;
          MMI.Sfx.catchNormal();
          refresh(`🪙 貯金から ${amt}コイン引き出したよ！`);
        });
      }

      // 中学生向けプチお店経営
      container.querySelectorAll('[data-biz-plan]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (state.coins < 20) return;
          const plan = btn.dataset.bizPlan;
          state.coins -= 20;
          state.stats.shopActions = (state.stats.shopActions || 0) + 1;
          let revenue = 0;
          let msg = '';
          if (plan === 'low') {
            revenue = 28 + Math.floor(Math.random() * 5);
            msg = `手ごろ価格が大好評！売上 ${revenue}コイン（利益 +${revenue - 20}コイン）でした。着実な経営判断だね！`;
          } else {
            if (Math.random() < 0.62) {
              revenue = 46;
              msg = `こだわりの価値が伝わって完売！売上 46コイン（利益 +26コイン）！大きな挑戦が実ったね。`;
            } else {
              revenue = 14;
              msg = `少し高くて売れ残ってしまった…売上 14コイン（-6コイン）。価格と需要のバランスを学ぶ良い経験だね！`;
            }
          }
          state.coins += revenue;
          MMI.Storage.addActionLog(state, { category: 'お店経営体験', scene: 'にじいろマーケット', choice: plan === 'low' ? '安定価格で販売' : '高価格に挑戦', detail: `利益 ${revenue - 20 >= 0 ? '+' : ''}${revenue - 20}コイン` });
          MMI.Storage.saveState(state);
          MMI.Sfx.catchRare();
          if (callbacks && callbacks.onUpdated) callbacks.onUpdated(msg);
          this.renderShopModal(container, state, callbacks, 'money');
          const rb = container.querySelector('#finance-result-box');
          if (rb) { rb.classList.remove('hidden'); rb.innerHTML = `<strong>結果：</strong>${esc(msg)}`; }
        });
      });

      // 高校生向け投資判断
      container.querySelectorAll('[data-invest-plan]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (state.coins < 30) return;
          const plan = btn.dataset.investPlan;
          state.coins -= 30;
          state.stats.shopActions = (state.stats.shopActions || 0) + 1;
          let back = 30;
          let msg = '';
          if (plan === 'safe') {
            back = 36;
            msg = '定期預金が満期になり 36コイン（+6コイン）を受け取りました！堅実な資金管理だね。';
          } else if (plan === 'balanced') {
            const delta = Math.random() < 0.78 ? (8 + Math.floor(Math.random() * 11)) : -4;
            back = 30 + delta;
            msg = delta >= 0
              ? `分散出資が順調に成長し ${back}コイン（+${delta}コイン）に！リスク分散が活きたね。`
              : `一部の事業が不調でしたが分散のおかげで損失は小さく、${back}コイン（${delta}コイン）で済みました。`;
          } else {
            const delta = Math.random() < 0.52 ? 42 : -15;
            back = 30 + delta;
            msg = delta >= 0
              ? `新規ベンチャーが大成功！${back}コイン（+${delta}コイン）の大きなリターンを獲得！`
              : `市場の変化で計画どおりにいかず ${back}コイン（${delta}コイン）に。ハイリスクの重みを体感したね。`;
          }
          state.coins += back;
          MMI.Storage.addActionLog(state, { category: '投資判断体験', scene: '島プロジェクト', choice: plan === 'safe' ? '定期預金' : plan === 'balanced' ? '分散出資' : '集中ベンチャー出資', detail: `結果 ${back - 30 >= 0 ? '+' : ''}${back - 30}コイン` });
          MMI.Storage.saveState(state);
          MMI.Sfx.catchRare();
          if (callbacks && callbacks.onUpdated) callbacks.onUpdated(msg);
          this.renderShopModal(container, state, callbacks, 'money');
          const rb = container.querySelector('#finance-result-box');
          if (rb) { rb.classList.remove('hidden'); rb.innerHTML = `<strong>運用結果：</strong>${esc(msg)}`; }
        });
      });
    },

    // =========================================================================
    // 2. 島の花壇（種まき・水やり・収穫＆プレゼント）
    // =========================================================================
    renderGardenModal(container, state, callbacks) {
      if (!container) return;
      if (!Array.isArray(state.gardenPlots) || state.gardenPlots.length < 3) {
        state.gardenPlots = [null, null, null];
      }
      const seedsInv = state.seeds || {};
      const seedsList = MMI.CONFIG.FLOWER_SEEDS || [];
      const totalSeeds = seedsList.reduce((s, sd) => s + (seedsInv[sd.id] || 0), 0);

      const plotsHtml = state.gardenPlots.map((plot, idx) => {
        if (!plot || !plot.seedId) {
          const seedBtns = seedsList
            .filter((sd) => (seedsInv[sd.id] || 0) > 0)
            .map((sd) => `<button type="button" class="btn btn-primary btn-sm" data-plant-idx="${idx}" data-seed-id="${sd.id}">${sd.emoji} ${sd.flowerName}をまく（残${seedsInv[sd.id]}）</button>`)
            .join('');
          return `
            <div class="garden-plot-card">
              <div class="garden-plot-head"><strong>🌱 花壇 #${idx + 1}</strong><span class="pill">あき地</span></div>
              <p style="margin:6px 0 8px;font-size:0.86rem;color:#556677;">好きな花の種をまいてみよう！</p>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                ${seedBtns || '<span style="font-size:0.84rem;color:#7a8896;">種がないよ。にじいろマーケットで買ってきてね！</span>'}
              </div>
            </div>
          `;
        }
        const sd = seedsList.find((x) => x.id === plot.seedId) || seedsList[0];
        const bloomed = plot.watered >= sd.waterNeed;
        return `
          <div class="garden-plot-card ${bloomed ? 'bloomed' : ''}">
            <div class="garden-plot-head">
              <strong>${sd.emoji} 花壇 #${idx + 1}：${sd.flowerName}</strong>
              <span class="pill ${bloomed ? 'pill-new' : ''}">${bloomed ? '✨ まんかい！' : `💧 水やり ${plot.watered}/${sd.waterNeed}`}</span>
            </div>
            <p style="margin:6px 0 10px;font-size:0.86rem;color:#556677;">
              ${bloomed ? 'きれいに咲いたよ！売ってコインにするか、住人にプレゼントできるよ。' : 'お水をあげると3Dの島の花壇でもぐんぐん育つよ！'}
            </p>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${bloomed
                ? `<button type="button" class="btn btn-accent btn-sm" data-harvest-sell="${idx}">🪙 売る（+${sd.sellPrice}コイン）</button>
                   <button type="button" class="btn btn-primary btn-sm" data-harvest-gift="${idx}">🎁 住人にプレゼント（+${Math.round(sd.sellPrice * 0.5)}コイン＆やさしさUP）</button>`
                : `<button type="button" class="btn btn-primary btn-sm" data-water-idx="${idx}">💧 お水をあげる（たいりょく -4）</button>`}
            </div>
          </div>
        `;
      }).join('');

      container.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <p style="margin:0;font-size:0.9rem;">もっている種：<strong>${totalSeeds}こ</strong> ／ 育てた花は3Dの島にも咲くよ！</p>
          <button type="button" class="btn btn-soft btn-sm" id="btn-garden-to-shop">🏪 おみせで種を買う</button>
        </div>
        <div class="garden-grid">${plotsHtml}</div>
      `;

      const toShop = container.querySelector('#btn-garden-to-shop');
      if (toShop && callbacks && callbacks.onOpenShop) {
        toShop.addEventListener('click', () => callbacks.onOpenShop());
      }

      container.querySelectorAll('[data-plant-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.plantIdx);
          const seedId = btn.dataset.seedId;
          if (!state.seeds || (state.seeds[seedId] || 0) <= 0) return;
          state.seeds[seedId] -= 1;
          state.gardenPlots[idx] = { seedId, watered: 0 };
          MMI.Storage.saveState(state);
          MMI.Sfx.catchNormal();
          if (MMI.World3D.syncGardenPlots) MMI.World3D.syncGardenPlots();
          if (callbacks && callbacks.onUpdated) callbacks.onUpdated('🌱 花壇に種をまいたよ！お水をあげて育てよう。');
          this.renderGardenModal(container, state, callbacks);
        });
      });

      container.querySelectorAll('[data-water-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.waterIdx);
          const plot = state.gardenPlots[idx];
          if (!plot) return;
          if (!MMI.Storage.consumeStamina(state, 4)) {
            if (callbacks && callbacks.onUpdated) callbacks.onUpdated('😮‍💨 たいりょくが足りないよ！りんごを食べよう。');
            return;
          }
          plot.watered += 1;
          MMI.Storage.saveState(state);
          MMI.Sfx.nibble();
          if (MMI.World3D.syncGardenPlots) MMI.World3D.syncGardenPlots();
          const sd = seedsList.find((x) => x.id === plot.seedId);
          const done = sd && plot.watered >= sd.waterNeed;
          if (done) MMI.Sfx.catchRare();
          if (callbacks && callbacks.onUpdated) {
            callbacks.onUpdated(done ? `✨ ${sd.flowerName}が満開になったよ！` : '💧 お水をあげたよ！すこし大きくなった！');
          }
          this.renderGardenModal(container, state, callbacks);
        });
      });

      container.querySelectorAll('[data-harvest-sell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.harvestSell);
          const plot = state.gardenPlots[idx];
          if (!plot) return;
          const sd = seedsList.find((x) => x.id === plot.seedId) || seedsList[0];
          state.gardenPlots[idx] = null;
          state.coins += sd.sellPrice;
          state.stats.flowersGrown = (state.stats.flowersGrown || 0) + 1;
          state.stats.sellCount = (state.stats.sellCount || 0) + 1;
          MMI.Storage.addActionLog(state, { category: '花づくり', scene: '島の花壇', choice: `${sd.flowerName}を育てて売った`, detail: `+${sd.sellPrice}コイン` });
          MMI.Storage.saveState(state);
          MMI.Sfx.unlock();
          if (MMI.World3D.syncGardenPlots) MMI.World3D.syncGardenPlots();
          if (callbacks && callbacks.onUpdated) callbacks.onUpdated(`🪙 ${sd.flowerName}が売れて +${sd.sellPrice}コイン！`);
          this.renderGardenModal(container, state, callbacks);
        });
      });

      container.querySelectorAll('[data-harvest-gift]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.dataset.harvestGift);
          const plot = state.gardenPlots[idx];
          if (!plot) return;
          const sd = seedsList.find((x) => x.id === plot.seedId) || seedsList[0];
          const bonus = Math.round(sd.sellPrice * 0.5);
          state.gardenPlots[idx] = null;
          state.coins += bonus;
          state.stats.flowersGrown = (state.stats.flowersGrown || 0) + 1;
          state.stats.shareCount = (state.stats.shareCount || 0) + 1;
          MMI.Storage.addActionLog(state, { category: '花づくり（プレゼント）', scene: '島の花壇', choice: `育てた${sd.flowerName}を住人に贈った`, detail: `お礼 +${bonus}コイン` });
          MMI.Storage.saveState(state);
          MMI.Sfx.unlock();
          if (MMI.World3D.syncGardenPlots) MMI.World3D.syncGardenPlots();
          if (callbacks && callbacks.onUpdated) callbacks.onUpdated(`🎁 住人が大よろこび！お礼に +${bonus}コインもらったよ。`);
          this.renderGardenModal(container, state, callbacks);
        });
      });
    },

    // =========================================================================
    // 3. 島のライフスキル相談ドラマ（アンガーマネジメント・仲裁・気持ち・デジタル）
    // =========================================================================
    renderDramaModal(container, state, callbacks, selectedDramaId) {
      if (!container) return;
      const dramas = MMI.CONFIG.LIFE_DRAMAS || [];
      const doneMap = state.dramasDone || {};
      const young = isYoung(state);

      if (!selectedDramaId) {
        const listHtml = dramas.map((d) => {
          const done = doneMap[d.id];
          const pHtml = MMI.Portraits ? MMI.Portraits.render(d.characterId, { size: 60 }) : '💬';
          return `
            <div class="unlock-card ${done ? 'owned' : ''}">
              <div class="unlock-head">
                <div class="portrait-frame-sm">${pHtml}</div>
                <div style="flex:1;">
                  <span class="scene-step-tag" style="margin-bottom:4px;">${young ? d.skillEasy : d.skill}</span>
                  <h3 style="margin:0;font-size:1.02rem;">${young ? d.titleEasy : d.title}</h3>
                  <p style="margin:4px 0 0;font-size:0.85rem;color:#556677;">${done ? `✅ えらんだこと：「${esc(done.choiceLabel)}」` : 'しまの 日常で おきた できごと。あなたなら どうする？'}</p>
                </div>
              </div>
              <div class="unlock-footer">
                <span class="unlock-effect">${done ? '✨ もう1回考え直すこともできるよ' : '🪙 体験お礼 +20〜30コイン'}</span>
                <button type="button" class="btn btn-primary btn-sm" data-open-drama="${d.id}">${done ? 'もう一度みる' : '体験してみる'}</button>
              </div>
            </div>
          `;
        }).join('');

        container.innerHTML = `
          <p style="margin-top:0;font-size:0.9rem;">正解・不正解はありません。島の暮らしで起きる場面で「自分ならどう選ぶか」を体験すると、強み図鑑や振り返りがもっと深まります。</p>
          <div class="unlock-list">${listHtml}</div>
        `;
        container.querySelectorAll('[data-open-drama]').forEach((b) => {
          b.addEventListener('click', () => this.renderDramaModal(container, state, callbacks, b.dataset.openDrama));
        });
        return;
      }

      const d = dramas.find((x) => x.id === selectedDramaId) || dramas[0];
      const pHtml = MMI.Portraits ? MMI.Portraits.render(d.characterId, { size: 76, mood: 'think' }) : '💬';
      const sceneText = young ? d.sceneEasy : d.scene;

      container.innerHTML = `
        <button type="button" class="btn btn-soft btn-sm" id="btn-drama-back" style="margin-bottom:10px;">← いちらんに戻る</button>
        <div class="scene-dialogue resident-hero-card" style="margin-top:0;">
          <div class="portrait-frame">${pHtml}</div>
          <div style="flex:1;">
            <span class="scene-step-tag" style="margin-bottom:4px;">${young ? d.skillEasy : d.skill}</span>
            <h3 style="margin:2px 0 6px;font-size:1.05rem;">${young ? d.titleEasy : d.title}</h3>
            <p style="margin:0;line-height:1.65;">${esc(sceneText)}</p>
          </div>
        </div>
        <div class="choice-list" style="margin-top:12px;">
          ${d.choices.map((ch) => `
            <button type="button" class="choice-btn drama-choice-btn" data-dchoice="${ch.id}">
              <strong>${esc(young ? ch.labelEasy : ch.label)}</strong>
              <small>${esc(young ? ch.descEasy : ch.desc)}</small>
            </button>
          `).join('')}
        </div>
        <div id="drama-reply-box" class="resident-reply-box hidden" style="margin-top:12px;"></div>
      `;

      MMI.Voice.speak(sceneText, state.ageGroup, false, { speakerId: d.characterId });

      container.querySelector('#btn-drama-back').addEventListener('click', () => {
        this.renderDramaModal(container, state, callbacks, null);
      });

      container.querySelectorAll('.drama-choice-btn').forEach((btn) => {
        const ch = d.choices.find((c) => c.id === btn.dataset.dchoice);
        if (!ch) return;
        const label = young ? ch.labelEasy : ch.label;
        MMI.Voice.attachHoverSpeech(btn, label, state.ageGroup, { speakerId: d.characterId });
        btn.addEventListener('click', () => {
          const reply = young ? ch.replyEasy : ch.reply;
          const first = !state.dramasDone || !state.dramasDone[d.id];
          if (!state.dramasDone) state.dramasDone = {};
          state.dramasDone[d.id] = {
            choiceId: ch.id,
            choiceLabel: label,
            skill: d.skill,
            trait: ch.trait
          };
          if (first) {
            state.coins += ch.reward || 25;
            MMI.Sfx.unlock();
          } else {
            MMI.Sfx.catchNormal();
          }
          MMI.Storage.addActionLog(state, {
            category: `相談ドラマ（${d.skill}）`,
            scene: d.title,
            choice: label,
            detail: first ? `お礼 +${ch.reward || 25}コイン` : '考えを更新'
          });
          MMI.Storage.saveState(state);

          const rb = container.querySelector('#drama-reply-box');
          if (rb) {
            rb.classList.remove('hidden');
            rb.innerHTML = `
              <div>${esc(reply)}</div>
              ${first ? `<div style="margin-top:6px;font-weight:700;color:#2c7a5b;">🪙 お礼に +${ch.reward || 25}コインもらったよ！</div>` : ''}
            `;
          }
          MMI.Voice.speak(reply, state.ageGroup, false, { speakerId: d.characterId });
          if (callbacks && callbacks.onUpdated) {
            callbacks.onUpdated(first ? `💬 相談ドラマ完了！+${ch.reward || 25}コイン` : '💬 選んだ気持ちを記録したよ');
          }
        });
      });
    },

    // =========================================================================
    // 4. アバター着せ替え（3D＆ポートレート連動）
    // =========================================================================
    renderAvatarModal(container, state, callbacks) {
      if (!container) return;
      if (!state.avatar) {
        state.avatar = { hairId: 'brown', shirtId: 'emerald', hatStyle: 'cap', hatColorId: 'orange', bagColorId: 'tan' };
      }
      const av = state.avatar;
      const opts = MMI.CONFIG.AVATAR_OPTIONS;

      const getHex = (list, id) => {
        const f = (list || []).find((x) => x.id === id);
        return f ? f.hex : '#3b9c79';
      };

      const portraitHtml = MMI.Portraits ? MMI.Portraits.render('player', {
        size: 112,
        avatar: {
          hairHex: getHex(opts.hairColors, av.hairId),
          shirtHex: getHex(opts.shirtColors, av.shirtId),
          hatHex: getHex(opts.hatColors, av.hatColorId),
          hatStyle: av.hatStyle
        }
      }) : '🧑';

      const swatchRow = (title, list, currentId, field) => `
        <div class="avatar-row">
          <div class="avatar-row-title">${title}</div>
          <div class="avatar-swatches">
            ${list.map((it) => `
              <button type="button" class="swatch-btn ${it.id === currentId ? 'active' : ''}" data-av-field="${field}" data-av-val="${it.id}">
                ${it.hex ? `<span class="swatch-dot" style="background:${it.hex};"></span>` : ''}
                <span>${it.label}</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;

      container.innerHTML = `
        <div class="avatar-editor">
          <div class="avatar-preview-box">
            ${portraitHtml}
            <p style="margin:8px 0 0;font-size:0.86rem;color:#556677;">えらぶと3Dの主人公もすぐ変わるよ！</p>
          </div>
          <div class="avatar-controls">
            ${swatchRow('💇 かみの色', opts.hairColors, av.hairId, 'hairId')}
            ${swatchRow('👕 ふくの色', opts.shirtColors, av.shirtId, 'shirtId')}
            ${swatchRow('🎩 ぼうし・かざり', opts.hatStyles, av.hatStyle, 'hatStyle')}
            ${swatchRow('🎨 ぼうしの色', opts.hatColors, av.hatColorId, 'hatColorId')}
            ${swatchRow('🎒 リュックの色', opts.bagColors, av.bagColorId, 'bagColorId')}
          </div>
        </div>
      `;

      container.querySelectorAll('[data-av-field]').forEach((btn) => {
        btn.addEventListener('click', () => {
          state.avatar[btn.dataset.avField] = btn.dataset.avVal;
          MMI.Storage.saveState(state);
          MMI.Sfx.catchNormal();
          if (MMI.World3D.refreshPlayerAvatar) MMI.World3D.refreshPlayerAvatar();
          this.renderAvatarModal(container, state, callbacks);
          if (callbacks && callbacks.onUpdated) callbacks.onUpdated('👗 きせかえを反映したよ！');
        });
      });
    },

    // =========================================================================
    // 5. 保護者・先生向け「成長レポート」（今週の良いところまとめ）
    // =========================================================================
    renderParentReportModal(container, state) {
      if (!container) return;
      const age = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
      const s = state.stats || {};
      const profile = MMI.TypeCard ? MMI.TypeCard.computeProfile(state) : null;
      const pages = state.zukanPages || [];
      const dramas = state.dramasDone || {};
      const resDone = state.residentEventsDone || {};

      const strengthsList = pages.length > 0
        ? pages.map((p) => `<li><strong>${p.emoji} ${esc(p.title)}</strong>（${esc(p.createdAt || '')}）</li>`).join('')
        : '<li>まだ振り返り前のため、これから遊びの中で見つかっていきます。</li>';

      const lifeSkillNotes = [];
      if (s.longestWaitSec >= 4 || s.sneakCatches > 0) {
        lifeSkillNotes.push(`・<strong>自己調整・観察</strong>：釣りで最長${s.longestWaitSec || 0}秒じっと待つ／そーっと接近${s.sneakCatches || 0}回など、落ち着いてタイミングを見る姿が見られました。`);
      }
      if ((state.savings || 0) > 0 || (s.shopActions || 0) > 0) {
        lifeSkillNotes.push(`・<strong>金融リテラシー</strong>：お店・貯金体験を${s.shopActions || 1}回実施（現在の貯金 ${state.savings || 0}コイン）。計画的なやりくりを経験しています。`);
      }
      if (s.shareCount > 0 || Object.keys(resDone).length > 0) {
        lifeSkillNotes.push(`・<strong>対人関係・思いやり</strong>：おすそわけ・森へ返す選択を${s.shareCount || 0}回、住人との対話を${Object.keys(resDone).length}人と行いました。`);
      }
      Object.keys(dramas).forEach((did) => {
        const dr = dramas[did];
        lifeSkillNotes.push(`・<strong>${esc(dr.skill)}</strong>：「${esc(dr.choiceLabel)}」を選択しました。`);
      });
      if (lifeSkillNotes.length === 0) {
        lifeSkillNotes.push('・島での探索を始めたところです。釣り・お店・花壇・相談ドラマなどで遊ぶと、行動の傾向がここに整理されます。');
      }

      const praiseTip = profile
        ? `「ゲームの中で『${profile.displayName}』みたいに進めていたね。特に${profile.goodText}ところが素敵だったよ」と、結果ではなく工夫や選び方を言葉にして伝えると自己肯定感が育ちやすくなります。`
        : '結果の成功・失敗だけでなく、「どう考えて選んだか」を一緒に聴いてあげると安心感につながります。';

      const plainText = [
        `【Meet Me Island 成長レポート（${age.label}）】`,
        `発達段階のテーマ：${age.eriksonStage}`,
        `プレイ記録：魚 ${s.fishSuccess || 0}匹／虫 ${s.bugSuccess || 0}匹／宝もの ${s.treasuresFound || 0}個／花 ${s.flowersGrown || 0}輪／島ランドマーク ${pages.length}/5`,
        profile ? `見えた傾向：${profile.displayName}（${profile.displayTagline}）` : '',
        `おうちでの声かけヒント：${praiseTip}`
      ].filter(Boolean).join('\n');

      container.innerHTML = `
        <div class="parent-report-wrap">
          <div class="reframe-block" style="background:#f3f8fc;border-color:#c9dfee;">
            <strong>👨‍👩‍👧 今週のプレイから見えた「良いところ」まとめ（${age.label}）</strong>
            <p style="margin:6px 0 0;font-size:0.88rem;color:#4a5d6e;">
              エリクソン発達段階：<strong>${age.eriksonStage}</strong> ／ 育った島のランドマーク：<strong>${pages.length} / 5</strong>
            </p>
          </div>

          <div class="good-weak-grid" style="margin-top:10px;">
            <div class="reframe-block block-good">
              <strong>🌟 見つかった強み（じぶん図鑑）</strong>
              <ul style="margin:6px 0 0;padding-left:18px;font-size:0.88rem;">${strengthsList}</ul>
            </div>
            <div class="reframe-block">
              <strong>📊 体験したアクティビティ</strong>
              <div style="margin-top:6px;font-size:0.88rem;line-height:1.7;">
                🐟 魚：${s.fishSuccess || 0}匹 ／ 🦋 虫：${s.bugSuccess || 0}匹<br />
                🧭 宝もの：${s.treasuresFound || 0}個 ／ 🌷 花づくり：${s.flowersGrown || 0}輪<br />
                🏪 おみせ・貯金：${s.shopActions || 0}回 ／ 💬 相談ドラマ：${Object.keys(dramas).length}件
              </div>
            </div>
          </div>

          <div class="reframe-block" style="margin-top:10px;">
            <strong>🧭 ライフスキル体験のようす</strong>
            <div style="margin-top:6px;font-size:0.88rem;line-height:1.7;">${lifeSkillNotes.join('<br />')}</div>
          </div>

          <div class="reframe-block block-weak" style="margin-top:10px;">
            <strong>💬 ご家庭・支援者の方への声かけヒント</strong>
            <p style="margin:6px 0 0;font-size:0.88rem;line-height:1.65;">${esc(praiseTip)}</p>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-top:12px;">
            <small style="color:#667586;">※ このレポートはこの端末内のプレイ記録のみから作成され、外部送信されません。</small>
            <button type="button" class="btn btn-primary btn-sm" id="btn-copy-parent-report">📋 テキストをコピー</button>
          </div>
        </div>
      `;

      const copyBtn = container.querySelector('#btn-copy-parent-report');
      if (copyBtn && global.navigator && global.navigator.clipboard) {
        copyBtn.addEventListener('click', () => {
          global.navigator.clipboard.writeText(plainText).then(() => {
            copyBtn.textContent = '✅ コピーしました！';
            setTimeout(() => { copyBtn.textContent = '📋 テキストをコピー'; }, 2000);
          }).catch(() => {});
        });
      }
    }
  };
})(window);
