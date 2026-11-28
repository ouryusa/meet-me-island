(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 「釣り」遊び＋4つのライフスキル選択場面
   * 1) 自己管理（夕方までの目標設定）
   * 2) アンガーマネジメント・対人関係（釣り場を横取りされそうになった時の反応）
   *    ＋ 実際の釣りアクション（粘り強さ・達成感の記録）
   * 3) 金融リテラシー（釣った魚を全部売るか、一部を貯めて良い竿のために残すか）
   * 4) 地域への貢献（困っている住人に釣った魚を分けるか）
   */
  MMI.Fishing = {
    session: null,

    start(container, state, callbacks) {
      this.clearTimers();
      this.session = {
        step: 'goal',
        targetCount: 3,
        caughtFish: [],
        attempts: 0,
        misses: 0,
        isBiting: false,
        conflictChoice: null,
        conflictTriggered: false,
        financeChoice: null,
        shareChoice: null,
        earnedCoins: 0,
        savedCoins: 0
      };
      this.container = container;
      this.state = state;
      this.callbacks = callbacks;
      this.render();
    },

    clearTimers() {
      if (this._biteTimer) {
        clearTimeout(this._biteTimer);
        this._biteTimer = null;
      }
      if (this._escapeTimer) {
        clearTimeout(this._escapeTimer);
        this._escapeTimer = null;
      }
    },

    render() {
      const s = this.session;
      if (!this.container || !s) return;

      if (s.step === 'goal') {
        this.renderGoalStep();
      } else if (s.step === 'conflict') {
        this.renderConflictStep();
      } else if (s.step === 'pond') {
        this.renderPondStep();
      } else if (s.step === 'finance') {
        this.renderFinanceStep();
      } else if (s.step === 'share') {
        this.renderShareStep();
      } else if (s.step === 'summary') {
        this.renderSummaryStep();
      }
    },

    // 場面1：自己管理（目標設定）
    renderGoalStep() {
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">選択 1 / 4：じぶんとの約束（自己管理）</span>
          <h3 class="scene-title">夕方までに、何匹つるのを目標にする？</h3>
          <div class="scene-dialogue">
            <span class="char-badge">🦉</span>
            <div>
              <strong>ホー博士</strong><br />
              「さんばしにやってきたね！釣りをはじめるまえに、今日の目標を自分で決めてみようか。」
            </div>
          </div>
          <div class="choice-list">
            <button type="button" class="choice-btn" data-target="2" data-label="むりせず 2匹つる">
              <strong>🌱 むりせず 2匹つる</strong>
              <small>確実にクリアできそうなペースで楽しもう</small>
            </button>
            <button type="button" class="choice-btn" data-target="3" data-label="ちょうどいい 3匹つる">
              <strong>🌻 ちょうどいい 3匹つる</strong>
              <small>ほどよくがんばるスタンダードな目標</small>
            </button>
            <button type="button" class="choice-btn" data-target="5" data-label="チャレンジ！ 5匹つる">
              <strong>🔥 チャレンジ！ 5匹つる</strong>
              <small>たくさん釣れるまでねばってみよう</small>
            </button>
            <button type="button" class="choice-btn" data-target="0" data-label="目標は決めずに気ままにつる">
              <strong>🍃 目標は決めずに、気ままにつる</strong>
              <small>そのときの気分や海の様子に合わせてみよう</small>
            </button>
          </div>
        </div>
      `;

      this.container.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = Number(btn.dataset.target);
          const label = btn.dataset.label;
          this.session.targetCount = target;

          MMI.Storage.addActionLog(this.state, {
            category: '自己管理（目標設定）',
            scene: '釣りの前の目標',
            choice: label,
            detail: target > 0 ? `目標：${target}匹` : '目標を決めずに自由につる',
            traits: {
              pace: target >= 5 ? 'challenge' : 'careful',
              social: target === 0 ? 'solo' : undefined,
              style: target > 0 ? 'explore' : 'create'
            }
          });

          // 最初は1匹釣ったあと、または開始直後に隣の住人イベントへ
          this.session.step = 'pond';
          this.render();
          this.castLine();
        });
      });
    },

    // 実際の釣りミニゲーム
    renderPondStep() {
      const s = this.session;
      const goalText = s.targetCount > 0 ? `目標：${s.caughtFish.length} / ${s.targetCount} 匹` : `釣った数：${s.caughtFish.length} 匹（気ままモード）`;

      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">🎣 島のさんばし（チャレンジ回数：${s.attempts}回）</span>
          <div class="fishing-pond">
            <div class="fishing-stats">
              <span class="fish-chip">${goalText}</span>
              <span class="fish-chip">にがした回数：${s.misses}回</span>
            </div>

            <div id="bobber-stage" class="fish-bobber-stage">
              🌊 ぷかぷか…
            </div>

            <div class="fishing-actions">
              <button type="button" class="btn btn-primary btn-lg" id="btn-reel">🎣 ひっぱる！</button>
              <button type="button" class="btn btn-soft" id="btn-finish-pond">
                ${s.caughtFish.length > 0 ? '釣りをきりあげる →' : '釣らずにもどる'}
              </button>
            </div>
          </div>

          <div class="caught-list" id="caught-list">
            ${s.caughtFish.length === 0
              ? '<span class="hint-text">ウキが「ピコン！」と動いたら「ひっぱる！」を押してね。</span>'
              : s.caughtFish.map((f) => `<span class="fish-chip">${f.emoji} ${f.name}（${f.price}コイン）</span>`).join('')}
          </div>
        </div>
      `;

      const reelBtn = this.container.querySelector('#btn-reel');
      const finishBtn = this.container.querySelector('#btn-finish-pond');

      reelBtn.addEventListener('click', () => this.handleReel());
      finishBtn.addEventListener('click', () => this.finishFishingPond());
    },

    castLine() {
      this.clearTimers();
      const s = this.session;
      if (!s || s.step !== 'pond') return;

      s.isBiting = false;
      const stage = this.container.querySelector('#bobber-stage');
      if (stage) {
        stage.classList.remove('biting');
        stage.textContent = '🌊 魚が近づいてくるよ…まっててね';
      }

      const waitMs = 900 + Math.floor(Math.random() * 900);
      this._biteTimer = setTimeout(() => {
        if (!this.session || this.session.step !== 'pond') return;
        this.session.isBiting = true;
        const st = this.container.querySelector('#bobber-stage');
        if (st) {
          st.classList.add('biting');
          st.textContent = '✨ ピコン！！いま「ひっぱる！」を押そう！';
        }
        // 3.5秒押さなければ魚が逃げる
        this._escapeTimer = setTimeout(() => {
          if (!this.session || this.session.step !== 'pond' || !this.session.isBiting) return;
          this.session.isBiting = false;
          this.session.attempts += 1;
          this.session.misses += 1;
          const st2 = this.container.querySelector('#bobber-stage');
          if (st2) {
            st2.classList.remove('biting');
            st2.textContent = '💦 あっ、逃げちゃった！もう一回やってみよう';
          }
          setTimeout(() => this.castLine(), 850);
        }, 3500);
      }, waitMs);
    },

    handleReel() {
      const s = this.session;
      if (!s || s.step !== 'pond') return;

      s.attempts += 1;

      if (!s.isBiting) {
        s.misses += 1;
        const st = this.container.querySelector('#bobber-stage');
        if (st) {
          st.textContent = '⏳ ちょっと早かったみたい！ウキが光るまでまってみよう';
        }
        return;
      }

      this.clearTimers();
      s.isBiting = false;

      const pool = MMI.CONFIG.FISH_POOL;
      const fish = pool[Math.floor(Math.random() * pool.length)];
      s.caughtFish.push(fish);

      // 1匹目を釣った直後に、隣の住人（釣り場横取りイベント）が発生！
      if (!s.conflictTriggered && s.caughtFish.length >= 1) {
        s.conflictTriggered = true;
        s.step = 'conflict';
        this.render();
        return;
      }

      // 目標達成チェック
      if (s.targetCount > 0 && s.caughtFish.length >= s.targetCount) {
        this.finishFishingPond();
        return;
      }

      this.render();
      this.castLine();
    },

    // 場面2：アンガーマネジメント・対人関係（横取りイベント）
    renderConflictStep() {
      this.clearTimers();
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">選択 2 / 4：気持ちと人づきあい（アンガーマネジメント）</span>
          <h3 class="scene-title">となりの住人が、あなたの釣り場に割りこんできた！</h3>
          <div class="scene-dialogue">
            <span class="char-badge">🐿️</span>
            <div>
              <strong>リスのクルミちゃん</strong><br />
              「わあ、この場所すごくよく釣れそう！ねえ、いまからここ使わせてよ〜！」<br />
              <small>（まだあなたが使っているのに、目の前にウキを投げようとしています…！）</small>
            </div>
          </div>

          <div class="choice-list">
            <button type="button" class="choice-btn" data-choice="talk" data-label="一呼吸おいて気持ちを言葉で伝えた">
              <strong>💬 一呼吸おいて、気持ちを言葉で伝えて話し合う</strong>
              <small>「いま使っていてビックリしたよ。あと少し釣ったら交代しようか？」</small>
            </button>
            <button type="button" class="choice-btn" data-choice="yield" data-label="ぐっとこらえて場所をゆずった">
              <strong>🌿 いったん落ち着いて、場所をゆずる</strong>
              <small>「いいよ、ぼくはとなりの場所にするね」とけんかを避ける</small>
            </button>
            <button type="button" class="choice-btn" data-choice="angry" data-label="ムッとして強い言葉で言い返した">
              <strong>💢 ムッとして「ぼくが先だった！」と言い返す</strong>
              <small>イヤな気持ちをすぐその場でぶつける</small>
            </button>
          </div>
        </div>
      `;

      this.container.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const choice = btn.dataset.choice;
          const label = btn.dataset.label;
          this.session.conflictChoice = choice;

          MMI.Storage.addActionLog(this.state, {
            category: '対人関係・アンガーマネジメント',
            scene: '釣り場を横取りされそうになった場面',
            choice: label,
            detail: choice === 'talk'
              ? '深呼吸してから自分の気持ちと提案を伝えた'
              : choice === 'yield'
                ? '対立を避けて相手にゆずった'
                : '怒りを感じてすぐ言葉で反発した'
          });

          // 目標が1〜でまだ達していなければ釣りを続行、または達成済みなら次へ
          if (this.session.targetCount > 0 && this.session.caughtFish.length >= this.session.targetCount) {
            this.finishFishingPond();
          } else {
            this.session.step = 'pond';
            this.render();
            this.castLine();
          }
        });
      });
    },

    finishFishingPond() {
      this.clearTimers();
      const s = this.session;
      const targetReached = s.targetCount > 0 ? s.caughtFish.length >= s.targetCount : true;

      MMI.Storage.addActionLog(this.state, {
        category: '粘り強さ・達成状況',
        scene: '釣りミニゲームの結果',
        choice: `${s.caughtFish.length}匹釣った（挑戦${s.attempts}回・逃がした${s.misses}回）`,
        detail: s.targetCount > 0
          ? (targetReached ? `目標の${s.targetCount}匹を達成！` : `目標${s.targetCount}匹のところ${s.caughtFish.length}匹で終了`)
          : '気ままに釣りを楽しんで終了'
      });

      // 1匹も釣っていない場合でも最低1匹（おまけの小魚）を拾ったことにして場面3・4を体験できるようにする
      if (s.caughtFish.length === 0) {
        s.caughtFish.push({ id: 'mini_fish', name: 'ちいさなメダカ（おまけ）', emoji: '🐟', price: 10, rarity: 'おまけ' });
      }

      s.step = 'finance';
      this.render();
    },

    // 場面3：金融リテラシー
    renderFinanceStep() {
      const s = this.session;
      const totalValue = s.caughtFish.reduce((sum, f) => sum + f.price, 0);
      const halfEarn = Math.ceil(totalValue / 2);
      const halfSave = totalValue - halfEarn;

      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">選択 3 / 4：お金とのつきあい方（金融リテラシー）</span>
          <h3 class="scene-title">釣った魚（合計 ${totalValue} コイン分）をどうする？</h3>
          <div class="scene-dialogue">
            <span class="char-badge">🦊</span>
            <div>
              <strong>おみせのコンタくん</strong><br />
              「おお、いい魚が釣れたね！ぜんぶ売れば <strong>${totalValue}コイン</strong> になるよ。どうする？」
            </div>
          </div>

          <div class="choice-list">
            <button type="button" class="choice-btn" data-choice="sell_all" data-label="全部売っていま使えるコインにした">
              <strong>🪙 全部売って、いま使える ${totalValue} コインにする</strong>
              <small>すぐにお買い物できる手持ちコインを増やす</small>
            </button>
            <button type="button" class="choice-btn" data-choice="save_half" data-label="半分を売って、残りを良い釣り竿のために貯めた">
              <strong>⚖️ 半分（${halfEarn}コイン）だけ売って、${halfSave}コイン分は「良い釣り竿」用に貯金する</strong>
              <small>いまの楽しみと将来の道具づくりの両方を大切にする</small>
            </button>
            <button type="button" class="choice-btn" data-choice="save_all" data-label="全部を将来の良い釣り竿のために貯めた">
              <strong>🏦 全部（${totalValue}コイン分）を「良い釣り竿」のために貯金する</strong>
              <small>いまはガマンして、次に大きな目標をかなえる準備をする</small>
            </button>
          </div>
        </div>
      `;

      this.container.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const choice = btn.dataset.choice;
          const label = btn.dataset.label;
          s.financeChoice = choice;

          if (choice === 'sell_all') {
            s.earnedCoins = totalValue;
            s.savedCoins = 0;
          } else if (choice === 'save_half') {
            s.earnedCoins = halfEarn;
            s.savedCoins = halfSave;
          } else {
            s.earnedCoins = 0;
            s.savedCoins = totalValue;
          }

          this.state.coins += s.earnedCoins;
          this.state.savedForRod += s.savedCoins;

          MMI.Storage.addActionLog(this.state, {
            category: '金融リテラシー（売る/貯める）',
            scene: '釣った魚の使いみち',
            choice: label,
            detail: `手持ち+${s.earnedCoins}コイン / 竿用貯金+${s.savedCoins}コイン`
          });

          s.step = 'share';
          this.render();
        });
      });
    },

    // 場面4：地域への貢献
    renderShareStep() {
      const s = this.session;
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">選択 4 / 4：みんなとのつながり（地域への貢献）</span>
          <h3 class="scene-title">帰り道、困っている住人に出会った！</h3>
          <div class="scene-dialogue">
            <span class="char-badge">🐢</span>
            <div>
              <strong>カメのカメカメさん</strong><br />
              「ほっほっほ…じつは今日、足をくじいてしまって魚を釣りにいけなかったんじゃ。今夜のおかずがなくて困っておるよ…」
            </div>
          </div>

          <div class="choice-list">
            <button type="button" class="choice-btn" data-choice="share_fish" data-label="釣った魚（またはおすそわけ）を分けてあげた">
              <strong>🎁 釣った魚（おかず分）を分けてあげる</strong>
              <small>困っている住人のために、自分の成果を少しおすそわけする</small>
            </button>
            <button type="button" class="choice-btn" data-choice="help_later" data-label="元気になったら一緒に釣る約束をした">
              <strong>🤝 釣り方のコツを話して「治ったら一緒に釣ろう」と約束する</strong>
              <small>言葉で元気づけて、これからのつながりをつくる</small>
            </button>
            <button type="button" class="choice-btn" data-choice="keep" data-label="今日は自分のために持ち帰ることにした">
              <strong>🏠 「今日はごめんね」と伝えて、自分の分を大切にする</strong>
              <small>自分の計画や頑張りを優先することも大切な選択</small>
            </button>
          </div>
        </div>
      `;

      this.container.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const choice = btn.dataset.choice;
          const label = btn.dataset.label;
          s.shareChoice = choice;

          MMI.Storage.addActionLog(this.state, {
            category: '地域への貢献（おすそわけ）',
            scene: '困っている住人への対応',
            choice: label,
            detail: choice === 'share_fish'
              ? '困っている住人に魚を分けて助けた'
              : choice === 'help_later'
                ? '励ましと次の約束を届けた'
                : '自分の持ち分を守る選択をした',
            traits: {
              social: choice === 'keep' ? 'solo' : 'together',
              pace: choice === 'help_later' ? 'challenge' : 'careful'
            }
          });

          MMI.Storage.markActivityPlayed(this.state, 'fishing');
          s.step = 'summary';
          this.render();
        });
      });
    },

    renderSummaryStep() {
      const s = this.session;
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">✨ 今日の釣りがおわったよ！</span>
          <h3 class="scene-title">行動がきろくされました</h3>
          <p>
            釣った数：<strong>${s.caughtFish.length}匹</strong> ／
            手持ちコイン：<strong>+${s.earnedCoins}</strong> ／
            竿用の貯金：<strong>+${s.savedCoins}</strong>
          </p>
          <p>
            さあ、<strong>ホー博士（フクロウ）</strong>のおうちへ行って、今日の行動をふりかえってみよう！<br />
            あなただけの「強み」が見つかると、<strong>じぶん図鑑</strong>が増えて<strong>島の景色も育つよ</strong>。
          </p>
          <div class="fishing-actions">
            <button type="button" class="btn btn-accent btn-lg" id="btn-go-owl-after-fish">🦉 ホー博士とふりかえる</button>
            <button type="button" class="btn btn-soft" id="btn-back-island">島にもどる</button>
          </div>
        </div>
      `;

      this.container.querySelector('#btn-go-owl-after-fish').addEventListener('click', () => {
        this.state.day += 1;
        MMI.Storage.saveState(this.state);
        if (this.callbacks.onCompleteAndTalkOwl) {
          this.callbacks.onCompleteAndTalkOwl();
        }
      });

      this.container.querySelector('#btn-back-island').addEventListener('click', () => {
        this.state.day += 1;
        MMI.Storage.saveState(this.state);
        if (this.callbacks.onClose) {
          this.callbacks.onClose();
        }
      });
    }
  };
})(window);
