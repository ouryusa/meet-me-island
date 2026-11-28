(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 遊び3：「虫取り」＋行動ログ取得
   * 1) 探索スタイル（じっくり観察して狙うか、どんどん場所を変えて探すか）
   * 2) 虫取りアクション（そっと近づくタイミングミニゲーム＋粘るか場所を変えるか）
   * 3) 見つけた虫をどうするか（図鑑に詳しく調べる／住人に見せる／森に逃がす）
   */
  MMI.BugCatch = {
    session: null,

    start(container, state, callbacks) {
      this.clearTimers();
      this.session = {
        step: 'approach',
        approach: null,
        spotIndex: 0,
        spots: ['大きな木', 'お花ばたけ', 'くさむら'],
        stayedCount: 0,
        movedCount: 0,
        caughtBug: null,
        bugReady: false,
        afterChoice: null
      };
      this.container = container;
      this.state = state;
      this.callbacks = callbacks;
      this.render();
    },

    clearTimers() {
      if (this._appearTimer) {
        clearTimeout(this._appearTimer);
        this._appearTimer = null;
      }
      if (this._flyTimer) {
        clearTimeout(this._flyTimer);
        this._flyTimer = null;
      }
    },

    render() {
      const s = this.session;
      if (!this.container || !s) return;

      if (s.step === 'approach') {
        this.renderApproachStep();
      } else if (s.step === 'forest') {
        this.renderForestStep();
      } else if (s.step === 'after') {
        this.renderAfterStep();
      } else if (s.step === 'summary') {
        this.renderSummaryStep();
      }
    },

    // 選択1：森での探し方
    renderApproachStep() {
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">選択 1 / 3：どうやって探す？（観察とチャレンジ）</span>
          <h3 class="scene-title">きらきら森に虫取りに来たよ！どうやって探してみる？</h3>
          <div class="scene-dialogue">
            <span class="char-badge">🦔</span>
            <div>
              <strong>森のハリネズミ・トゲまる</strong><br />
              「しーっ…今日の森にはめずらしい虫がいるらしいよ！どんな作戦でいく？」
            </div>
          </div>
          <div class="choice-list">
            <button type="button" class="choice-btn" data-approach="observe" data-label="足音や葉っぱの揺れをじっくり観察してから探した">
              <strong>🔍 足音や葉っぱの動きをじっくり観察してから探す</strong>
              <small>ヒントをよく見て、確実に近づく作戦</small>
            </button>
            <button type="button" class="choice-btn" data-approach="rush" data-label="いろんな場所をどんどん探検して回った">
              <strong>🏃‍♀️ いろんな場所をどんどん動き回って探検する</strong>
              <small>行動力いっぱい！たくさんの景色を見ながら探す作戦</small>
            </button>
            <button type="button" class="choice-btn" data-approach="with_friend" data-label="トゲまると手分けして一緒に探した">
              <strong>🤝 トゲまると手分けして、いっしょに探す</strong>
              <small>協力して見つけたら教え合うチーム作戦</small>
            </button>
          </div>
        </div>
      `;

      this.container.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const approach = btn.dataset.approach;
          const label = btn.dataset.label;
          this.session.approach = approach;

          MMI.Storage.addActionLog(this.state, {
            category: '虫取り（探し方・好奇心）',
            scene: '森での虫の探し方',
            choice: label,
            detail: approach === 'observe'
              ? '慎重に観察するスタイル'
              : approach === 'with_friend'
                ? '仲間と協力するスタイル'
                : 'すぐ行動して探検するスタイル',
            traits: {
              pace: approach === 'observe' ? 'careful' : 'challenge',
              social: approach === 'with_friend' ? 'together' : 'solo',
              style: 'explore'
            }
          });

          this.session.step = 'forest';
          this.render();
          this.waitForBug();
        });
      });
    },

    // 虫取りミニゲーム（粘るか、場所を変えるか）
    renderForestStep() {
      const s = this.session;
      const spotName = s.spots[s.spotIndex % s.spots.length];

      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">🦋 きらきら森（いまの場所：${spotName}）</span>
          <div class="forest-stage">
            <div class="fishing-stats">
              <span class="fish-chip">🌳 同じ場所で粘った：${s.stayedCount}回</span>
              <span class="fish-chip">👣 場所を変えた：${s.movedCount}回</span>
            </div>

            <div id="bug-stage" class="fish-bobber-stage">
              🍃 カサカサ…なにかいるかな？
            </div>

            <div class="fishing-actions">
              <button type="button" class="btn btn-primary btn-lg" id="btn-swing-net">🥅 あみをふる！</button>
              <button type="button" class="btn btn-soft" id="btn-change-spot">👣 べつの場所へ移動する</button>
            </div>
          </div>
          <p class="hint-text" style="text-align:center;margin-top:8px;">
            虫が姿をあらわして光った瞬間に「あみをふる！」を押してね。なかなか出ないときは場所を変えてもOK！
          </p>
        </div>
      `;

      this.container.querySelector('#btn-swing-net').addEventListener('click', () => this.handleSwingNet());
      this.container.querySelector('#btn-change-spot').addEventListener('click', () => {
        this.clearTimers();
        s.movedCount += 1;
        s.spotIndex += 1;
        this.render();
        this.waitForBug();
      });
    },

    waitForBug() {
      this.clearTimers();
      const s = this.session;
      if (!s || s.step !== 'forest') return;

      s.bugReady = false;
      const stage = this.container.querySelector('#bug-stage');
      if (stage) {
        stage.classList.remove('biting');
        stage.textContent = '🍃 そっと耳をすませてみよう…';
      }

      const waitMs = 900 + Math.floor(Math.random() * 1000);
      this._appearTimer = setTimeout(() => {
        if (!this.session || this.session.step !== 'forest') return;
        const pool = MMI.CONFIG.BUG_POOL;
        const bug = pool[Math.floor(Math.random() * pool.length)];
        this.session.candidateBug = bug;
        this.session.bugReady = true;

        const st = this.container.querySelector('#bug-stage');
        if (st) {
          st.classList.add('biting');
          st.textContent = `✨ ${bug.emoji} ${bug.name}があらわれた！いま「あみをふる！」`;
        }

        this._flyTimer = setTimeout(() => {
          if (!this.session || this.session.step !== 'forest' || !this.session.bugReady) return;
          this.session.bugReady = false;
          this.session.stayedCount += 1;
          const st2 = this.container.querySelector('#bug-stage');
          if (st2) {
            st2.classList.remove('biting');
            st2.textContent = '💨 飛んでいっちゃった！ここで粘る？それとも場所を変える？';
          }
          setTimeout(() => this.waitForBug(), 900);
        }, 3200);
      }, waitMs);
    },

    handleSwingNet() {
      const s = this.session;
      if (!s || s.step !== 'forest') return;

      if (!s.bugReady) {
        s.stayedCount += 1;
        const st = this.container.querySelector('#bug-stage');
        if (st) st.textContent = '⏳ まだ葉っぱのかげにいるみたい！光るまでそっと待とう';
        return;
      }

      this.clearTimers();
      s.bugReady = false;
      s.caughtBug = s.candidateBug || MMI.CONFIG.BUG_POOL[0];

      const behaviorLabel = s.movedCount > 0
        ? `場所を変えながら探して「${s.caughtBug.name}」を見つけた`
        : `同じ場所でじっくり粘って「${s.caughtBug.name}」を見つけた`;

      MMI.Storage.addActionLog(this.state, {
        category: '虫取り（粘り・切り替え）',
        scene: '森での虫取り結果',
        choice: behaviorLabel,
        detail: `粘り：${s.stayedCount}回 ／ 場所移動：${s.movedCount}回`,
        traits: {
          pace: s.movedCount > 0 ? 'challenge' : 'careful',
          style: 'explore'
        }
      });

      s.step = 'after';
      this.render();
    },

    // 選択3：見つけた虫をどうする？
    renderAfterStep() {
      const bug = this.session.caughtBug || MMI.CONFIG.BUG_POOL[0];
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">選択 3 / 3：見つけたあとの選択（価値観）</span>
          <h3 class="scene-title">${bug.emoji} 「${bug.name}」（${bug.rarity}）をつかまえたよ！どうする？</h3>
          <div class="choice-list">
            <button type="button" class="choice-btn" data-after="research" data-label="色や羽のもようを詳しく調べてノートにまとめた">
              <strong>📓 羽のもようや特徴をじっくり観察してノートに記録する</strong>
              <small>「どうしてこんな色なんだろう？」と不思議を掘り下げる</small>
            </button>
            <button type="button" class="choice-btn" data-after="show_friends" data-label="島の住人たちに見せて喜びを分かち合った">
              <strong>🎉 島の住人たちに見せて、いっしょにわくわくする</strong>
              <small>見つけたうれしさをみんなと共有する</small>
            </button>
            <button type="button" class="choice-btn" data-after="release" data-label="ありがとうと言ってそっと森へ返してあげた">
              <strong>🌿 「見せてくれてありがとう」とそっと森に返してあげる</strong>
              <small>小さな命や森の自然を大切にする</small>
            </button>
          </div>
        </div>
      `;

      this.container.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const after = btn.dataset.after;
          const label = btn.dataset.label;
          this.session.afterChoice = after;

          MMI.Storage.addActionLog(this.state, {
            category: '虫取り（見つけたあと）',
            scene: `${bug.name}を見つけたあとの行動`,
            choice: label,
            detail: after === 'research'
              ? '観察・調べることを大切にした'
              : after === 'show_friends'
                ? '人との共有を大切にした'
                : '自然への思いやりを大切にした',
            traits: {
              social: after === 'show_friends' ? 'together' : 'solo',
              style: after === 'research' ? 'explore' : 'create'
            }
          });

          this.state.coins += 20;
          MMI.Storage.markActivityPlayed(this.state, 'bugcatch');
          MMI.Storage.saveState(this.state);

          this.session.step = 'summary';
          this.render();
        });
      });
    },

    renderSummaryStep() {
      const bug = this.session.caughtBug || MMI.CONFIG.BUG_POOL[0];
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">✨ 森の虫取りがおわったよ！</span>
          <h3 class="scene-title">${bug.emoji} ${bug.name}との出会い</h3>
          <p>
            森での探し方や、虫と出会ったあとの選び方がしっかりきろくされたよ！（お礼コイン <strong>+20</strong>）
          </p>
          <p>
            <strong>ホー博士</strong>とふりかえったり、ほかの遊びや住人のおはなしも聞いてみよう！
          </p>
          <div class="fishing-actions">
            <button type="button" class="btn btn-accent btn-lg" id="btn-go-owl-after-bug">🦉 ホー博士とふりかえる</button>
            <button type="button" class="btn btn-soft" id="btn-back-island-bug">島にもどる</button>
          </div>
        </div>
      `;

      this.container.querySelector('#btn-go-owl-after-bug').addEventListener('click', () => {
        this.state.day += 1;
        MMI.Storage.saveState(this.state);
        if (this.callbacks.onCompleteAndTalkOwl) this.callbacks.onCompleteAndTalkOwl();
      });

      this.container.querySelector('#btn-back-island-bug').addEventListener('click', () => {
        this.state.day += 1;
        MMI.Storage.saveState(this.state);
        if (this.callbacks.onClose) this.callbacks.onClose();
      });
    }
  };
})(window);
