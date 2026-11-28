(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 遊び2：「カラオケ」＋行動ログ取得
   * 1) 一人で歌うか、住人を誘うか（人との関わり）
   * 2) 得意な曲か、新しい曲に挑戦するか（挑戦型 vs 慎重型）
   * 3) タイミング合わせミニゲーム（リズムタップ）
   * 4) ちょっと音が外れたときの気持ちの切り替え（気持ちのコントロール）
   */
  MMI.Karaoke = {
    session: null,

    start(container, state, callbacks) {
      this.clearTimers();
      this.session = {
        step: 'partner',
        partner: null,
        songType: null,
        beatsTotal: 4,
        beatIndex: 0,
        hits: 0,
        beatActive: false,
        recoveryChoice: null
      };
      this.container = container;
      this.state = state;
      this.callbacks = callbacks;
      this.render();
    },

    clearTimers() {
      if (this._beatTimer) {
        clearTimeout(this._beatTimer);
        this._beatTimer = null;
      }
      if (this._missTimer) {
        clearTimeout(this._missTimer);
        this._missTimer = null;
      }
    },

    render() {
      const s = this.session;
      if (!this.container || !s) return;

      if (s.step === 'partner') {
        this.renderPartnerStep();
      } else if (s.step === 'song') {
        this.renderSongStep();
      } else if (s.step === 'stage') {
        this.renderStageStep();
      } else if (s.step === 'recovery') {
        this.renderRecoveryStep();
      } else if (s.step === 'summary') {
        this.renderSummaryStep();
      }
    },

    // 選択1：一人で遊ぶか、住人を誘うか
    renderPartnerStep() {
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">選択 1 / 3：だれと楽しむ？（人との関わり）</span>
          <h3 class="scene-title">海辺のカラオケステージに着いたよ！どうする？</h3>
          <div class="scene-dialogue">
            <span class="char-badge">🐦</span>
            <div>
              <strong>うた好きのピヨ太</strong><br />
              「やっほー！今日のマイクはバッチリだよ。ひとりでじっくり歌う？それとも誰かを誘ってみる？」
            </div>
          </div>
          <div class="choice-list">
            <button type="button" class="choice-btn" data-choice="invite_all" data-label="島の住人を誘ってみんなで歌った">
              <strong>🎤 住人たちを誘って、みんなでワイワイ歌う</strong>
              <small>手拍子してもらいながら、にぎやかにステージを楽しむ</small>
            </button>
            <button type="button" class="choice-btn" data-choice="duet" data-label="ピヨ太と2人でデュエットした">
              <strong>🎵 ピヨ太と2人でいっしょに歌う</strong>
              <small>安心できる相手と息を合わせてハーモニーをつくる</small>
            </button>
            <button type="button" class="choice-btn" data-choice="solo" data-label="一人でじっくり自分の世界を楽しんだ">
              <strong>🌙 ひとりでじっくり、自分のペースで歌う</strong>
              <small>まわりを気にせず、好きなように声をだしてみる</small>
            </button>
          </div>
        </div>
      `;

      this.container.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const choice = btn.dataset.choice;
          const label = btn.dataset.label;
          this.session.partner = choice;

          MMI.Storage.addActionLog(this.state, {
            category: 'カラオケ（人との関わり）',
            scene: 'カラオケを誰と楽しむか',
            choice: label,
            detail: choice === 'solo' ? '一人でじっくり楽しむ選択' : '住人と一緒に楽しむ選択',
            traits: {
              social: choice === 'solo' ? 'solo' : 'together',
              style: 'create'
            }
          });

          this.session.step = 'song';
          this.render();
        });
      });
    },

    // 選択2：新しい曲に挑戦するか、得意な曲を丁寧に歌うか
    renderSongStep() {
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">選択 2 / 3：どの曲にする？（挑戦と慎重さ）</span>
          <h3 class="scene-title">今日の1曲目をえらぼう！</h3>
          <div class="choice-list">
            <button type="button" class="choice-btn" data-song="new_challenge" data-label="はじめての新しい曲にすぐ挑戦した">
              <strong>🚀 はじめてのアップテンポ新曲にチャレンジ！</strong>
              <small>ちょっと難しそうだけど、ワクワクする新しい曲に挑戦する</small>
            </button>
            <button type="button" class="choice-btn" data-song="original" data-label="自分でリズムをくふうして即興で歌った">
              <strong>🎨 じぶんでメロディをくふうしてアレンジする</strong>
              <small>決まった形にとらわれず、自分らしい歌い方をつくる</small>
            </button>
            <button type="button" class="choice-btn" data-song="favorite" data-label="よく知っている得意な曲を丁寧に歌った">
              <strong>🌿 よく知っているお気に入りの曲をていねいに歌う</strong>
              <small>安心できる曲で、ひとつひとつの音を大事に歌い上げる</small>
            </button>
          </div>
        </div>
      `;

      this.container.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const song = btn.dataset.song;
          const label = btn.dataset.label;
          this.session.songType = song;

          MMI.Storage.addActionLog(this.state, {
            category: 'カラオケ（挑戦・表現）',
            scene: '曲のえらび方',
            choice: label,
            detail: song === 'favorite' ? '慣れた曲を丁寧に歌う慎重な選択' : '新しい表現に踏み出す挑戦の選択',
            traits: {
              pace: song === 'favorite' ? 'careful' : 'challenge',
              style: 'create'
            }
          });

          this.session.step = 'stage';
          this.render();
          this.nextBeat();
        });
      });
    },

    // リズム合わせミニゲーム
    renderStageStep() {
      const s = this.session;
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">🎤 ステージ演奏中（${Math.min(s.beatIndex + 1, s.beatsTotal)} / ${s.beatsTotal} フレーズ）</span>
          <div class="karaoke-stage">
            <div class="fishing-stats">
              <span class="fish-chip">🎵 ナイスタイミング：${s.hits}回</span>
              <span class="fish-chip">${s.partner === 'solo' ? '🌙 ひとりステージ' : '🎉 みんなでステージ'}</span>
            </div>

            <div id="karaoke-note-stage" class="fish-bobber-stage karaoke-note">
              🎶 リズムをきいてね…
            </div>

            <div class="fishing-actions">
              <button type="button" class="btn btn-accent btn-lg" id="btn-sing-now">🎤 いま歌う！（リズムタップ）</button>
              <button type="button" class="btn btn-soft" id="btn-skip-song">歌いきって次へ →</button>
            </div>
          </div>
        </div>
      `;

      this.container.querySelector('#btn-sing-now').addEventListener('click', () => this.handleSingTap());
      this.container.querySelector('#btn-skip-song').addEventListener('click', () => {
        this.clearTimers();
        this.session.step = 'recovery';
        this.render();
      });
    },

    nextBeat() {
      this.clearTimers();
      const s = this.session;
      if (!s || s.step !== 'stage') return;

      if (s.beatIndex >= s.beatsTotal) {
        s.step = 'recovery';
        this.render();
        return;
      }

      s.beatActive = false;
      const stage = this.container.querySelector('#karaoke-note-stage');
      if (stage) {
        stage.classList.remove('biting');
        stage.textContent = '🎶 イントロが流れてるよ…';
      }

      const waitMs = 750 + Math.floor(Math.random() * 650);
      this._beatTimer = setTimeout(() => {
        if (!this.session || this.session.step !== 'stage') return;
        this.session.beatActive = true;
        const st = this.container.querySelector('#karaoke-note-stage');
        if (st) {
          st.classList.add('biting');
          st.textContent = '✨ 🎵 ラララ〜！いま「歌う！」を押そう！';
        }
        this._missTimer = setTimeout(() => {
          if (!this.session || this.session.step !== 'stage' || !this.session.beatActive) return;
          this.session.beatActive = false;
          this.session.beatIndex += 1;
          const st2 = this.container.querySelector('#karaoke-note-stage');
          if (st2) {
            st2.classList.remove('biting');
            st2.textContent = '💨 ちょっとズレちゃった！でも大丈夫♪';
          }
          setTimeout(() => {
            if (this.session && this.session.step === 'stage') {
              this.render();
              this.nextBeat();
            }
          }, 600);
        }, 2800);
      }, waitMs);
    },

    handleSingTap() {
      const s = this.session;
      if (!s || s.step !== 'stage') return;

      if (!s.beatActive) {
        const st = this.container.querySelector('#karaoke-note-stage');
        if (st) st.textContent = '⏳ 音符が光るまであと少し待ってみてね！';
        return;
      }

      this.clearTimers();
      s.beatActive = false;
      s.hits += 1;
      s.beatIndex += 1;

      if (s.beatIndex >= s.beatsTotal) {
        s.step = 'recovery';
        this.render();
        return;
      }
      this.render();
      this.nextBeat();
    },

    // 選択3：気持ちのコントロール（サビで声がひっくり返った！）
    renderRecoveryStep() {
      this.clearTimers();
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">選択 3 / 3：気持ちのコントロール</span>
          <h3 class="scene-title">サビのいちばん盛り上がる所で、ちょっと声がひっくり返っちゃった！</h3>
          <div class="scene-dialogue">
            <span class="char-badge">🐦</span>
            <div>
              <strong>ピヨ太</strong><br />
              「あっ、いまちょっとだけ音程がすべったね！どうする？」
            </div>
          </div>
          <div class="choice-list">
            <button type="button" class="choice-btn" data-choice="laugh_on" data-label="笑い飛ばして最後までノリノリで歌いきった">
              <strong>😄 「あはは！」と笑い飛ばして、最後までノリノリで歌いきる</strong>
              <small>失敗も楽しさに変えてステージを盛り上げる</small>
            </button>
            <button type="button" class="choice-btn" data-choice="breathe_retry" data-label="深呼吸して落ち着いてサビを歌い直した">
              <strong>🕊️ 深呼吸して落ち着き、サビをもう一回ていねいに歌い直す</strong>
              <small>自分の気持ちを整えてから、納得できる形を目指す</small>
            </button>
            <button type="button" class="choice-btn" data-choice="rest_reflect" data-label="いったん休んで次はどう歌うか作戦を立てた">
              <strong>📝 ここで一息ついて、次はどこを工夫するか考える</strong>
              <small>無理に続けず、自分のペースを守って振り返る</small>
            </button>
          </div>
        </div>
      `;

      this.container.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const choice = btn.dataset.choice;
          const label = btn.dataset.label;
          this.session.recoveryChoice = choice;

          MMI.Storage.addActionLog(this.state, {
            category: '気持ちのコントロール（カラオケ）',
            scene: 'サビで少し失敗したときの対応',
            choice: label,
            detail: `リズム成功：${this.session.hits} / ${this.session.beatsTotal}回`,
            traits: {
              pace: choice === 'laugh_on' ? 'challenge' : 'careful',
              style: choice === 'rest_reflect' ? 'explore' : 'create'
            }
          });

          this.state.coins += 20;
          MMI.Storage.markActivityPlayed(this.state, 'karaoke');
          MMI.Storage.saveState(this.state);

          this.session.step = 'summary';
          this.render();
        });
      });
    },

    renderSummaryStep() {
      const s = this.session;
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">✨ カラオケステージがおわったよ！</span>
          <h3 class="scene-title">すてきな歌声が島にひびいたよ</h3>
          <p>
            ナイスリズム：<strong>${s.hits} / ${s.beatsTotal}回</strong> ／
            お礼のコイン：<strong>+20コイン</strong>
          </p>
          <p>
            今日のカラオケでの選び方もしっかりきろくされたよ！<br />
            <strong>ホー博士</strong>とふりかえったり、ほかの遊びにも行ってみよう。
          </p>
          <div class="fishing-actions">
            <button type="button" class="btn btn-accent btn-lg" id="btn-go-owl-after-karaoke">🦉 ホー博士とふりかえる</button>
            <button type="button" class="btn btn-soft" id="btn-back-island-karaoke">島にもどる</button>
          </div>
        </div>
      `;

      this.container.querySelector('#btn-go-owl-after-karaoke').addEventListener('click', () => {
        this.state.day += 1;
        MMI.Storage.saveState(this.state);
        if (this.callbacks.onCompleteAndTalkOwl) this.callbacks.onCompleteAndTalkOwl();
      });

      this.container.querySelector('#btn-back-island-karaoke').addEventListener('click', () => {
        this.state.day += 1;
        MMI.Storage.saveState(this.state);
        if (this.callbacks.onClose) this.callbacks.onClose();
      });
    }
  };
})(window);
