(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 悩みを持った住人の相談イベント
   * ウサギのモモちゃんが友達との意見の違いで悩んで相談に来る。
   * どう答えるかで価値観が映し出され、行動ログに記録される。
   */
  MMI.Consult = {
    session: null,

    start(container, state, callbacks) {
      this.session = {
        step: 'story',
        choice: null,
        choiceLabel: '',
        freeNote: '',
        momoReply: ''
      };
      this.container = container;
      this.state = state;
      this.callbacks = callbacks;
      this.render();
    },

    render() {
      const s = this.session;
      if (!this.container || !s) return;

      if (s.step === 'story') {
        this.renderStoryStep();
      } else if (s.step === 'reply') {
        this.renderReplyStep();
      }
    },

    renderStoryStep() {
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">💌 住人からの相談イベント（対人関係・価値観）</span>
          <h3 class="scene-title">ウサギのモモちゃんが、ちょっと困った顔でやってきたよ</h3>
          <div class="scene-dialogue">
            <span class="char-badge">🐰</span>
            <div>
              <strong>ウサギのモモちゃん</strong><br />
              「あのね、ちょっと聞いてくれる？今度の島のおまつりで、仲良しの友達と一緒に出し物をすることになったんだ。<br />
              わたしは<strong>『工作の屋台』</strong>をやりたいんだけど、友達は<strong>『ダンスのステージ』</strong>がやりたいみたい。<br />
              自分の気持ちも大事にしたいけど、友達とも気まずくなりたくなくて…あなたなら、どうアドバイスする？」
            </div>
          </div>

          <div class="choice-list">
            <button type="button" class="choice-btn" data-choice="combine" data-label="工作とダンスの両方を組み合わせるアイデアを提案した">
              <strong>💡 両方を組み合わせるアイデアを一緒に考えよう！</strong>
              <small>「ダンスで使う小物を工作で作ったら、どっちの夢もかなうかも！」</small>
            </button>
            <button type="button" class="choice-btn" data-choice="listen_both" data-label="まずお互いの『やりたい理由』をゆっくり聴き合うことをすすめた">
              <strong>🤝 まずお互いの「どうしてやりたいか」をゆっくり聴き合おう</strong>
              <small>「理由がわかると、納得できる答えが見つかりやすいよ」</small>
            </button>
            <button type="button" class="choice-btn" data-choice="honest" data-label="自分の気持ちも素直に言葉にして伝えてみようと背中を押した">
              <strong>💬 我慢しすぎず、自分の気持ちも素直に伝えてみよう</strong>
              <small>「本当の気持ちをやさしく伝えることも、友達を信じることだよ」</small>
            </button>
            <button type="button" class="choice-btn" data-choice="compromise" data-label="今回は友達に譲って、次の機会に自分の案を出す提案をした">
              <strong>🌿 今回は友達の案を応援して、次のイベントで工作をやろう</strong>
              <small>「順番にかなえていけば、どっちも楽しく続けられるね」</small>
            </button>
          </div>

          <div style="margin-top:12px;">
            <label for="consult-free-note" class="setting-label" style="font-size:0.88rem;">モモちゃんへのひとこと（任意・書かなくてもOK）</label>
            <input
              type="text"
              id="consult-free-note"
              class="chat-input"
              style="width:100%;"
              maxlength="120"
              placeholder="例：きっと大丈夫だよ！応援してるね"
              autocomplete="off"
            />
          </div>
          <div id="consult-safety-banner" class="safety-banner hidden" style="margin-top:10px;"></div>
        </div>
      `;

      const noteInput = this.container.querySelector('#consult-free-note');
      const safetyBanner = this.container.querySelector('#consult-safety-banner');

      this.container.querySelectorAll('.choice-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const choice = btn.dataset.choice;
          const label = btn.dataset.label;
          const freeNote = (noteInput ? noteInput.value : '').trim();

          // 自由入力がある場合、子ども向け安全チェック
          if (freeNote) {
            const check = MMI.Safety.inspectUserMessage(freeNote);
            if (!check.allowSendToAI) {
              if (safetyBanner) {
                safetyBanner.innerHTML = check.bannerHtml || `<strong>🛡️ あんぜんガード</strong>${check.owlReply}`;
                safetyBanner.classList.remove('hidden');
              }
              return;
            }
          }

          this.container.querySelectorAll('.choice-btn').forEach((b) => { b.disabled = true; });
          this.session.choice = choice;
          this.session.choiceLabel = label;
          this.session.freeNote = freeNote;

          const traitMap = {
            combine: { pace: 'challenge', social: 'together', style: 'create' },
            listen_both: { pace: 'careful', social: 'together', style: 'explore' },
            honest: { pace: 'challenge', social: 'solo', style: 'create' },
            compromise: { pace: 'careful', social: 'together', style: 'create' }
          };

          MMI.Storage.addActionLog(this.state, {
            category: '住人の悩み相談（価値観）',
            scene: 'モモちゃんの友達との意見の違い相談',
            choice: label,
            detail: freeNote ? `かけた言葉：「${freeNote}」` : 'やさしいアドバイスを届けた',
            traits: traitMap[choice] || { social: 'together' }
          });

          this.state.consultationDone = true;
          this.state.coins += 25;
          MMI.Storage.saveState(this.state);

          // モモちゃんの返事（Gemini APIまたはお試しモード）
          this.session.momoReply = await MMI.Gemini.replyAsMomo(this.state, label, freeNote);
          this.session.step = 'reply';
          this.render();
        });
      });
    },

    renderReplyStep() {
      const s = this.session;
      this.container.innerHTML = `
        <div class="scene-box">
          <span class="scene-step-tag">🐰 モモちゃんからのお返事</span>
          <h3 class="scene-title">相談にのってくれてありがとう！</h3>
          <div class="scene-dialogue">
            <span class="char-badge">🐰</span>
            <div style="white-space:pre-wrap;">
              <strong>ウサギのモモちゃん</strong><br />
              ${this.escapeHtml(s.momoReply)}
            </div>
          </div>
          <p class="hint-text">
            モモちゃんとのやりとりが行動ログに記録されたよ！（お礼コイン <strong>+25</strong>）<br />
            この相談での選び方も、ホー博士のふりかえりや「タイプカード」に反映されるよ。
          </p>
          <div class="fishing-actions">
            <button type="button" class="btn btn-accent btn-lg" id="btn-consult-to-owl">🦉 ホー博士とふりかえる</button>
            <button type="button" class="btn btn-primary" id="btn-consult-to-card">🃏 タイプカードを見る</button>
            <button type="button" class="btn btn-soft" id="btn-consult-back">島にもどる</button>
          </div>
        </div>
      `;

      this.container.querySelector('#btn-consult-to-owl').addEventListener('click', () => {
        if (this.callbacks.onCompleteAndTalkOwl) this.callbacks.onCompleteAndTalkOwl();
      });
      this.container.querySelector('#btn-consult-to-card').addEventListener('click', () => {
        if (this.callbacks.onOpenTypeCard) this.callbacks.onOpenTypeCard();
      });
      this.container.querySelector('#btn-consult-back').addEventListener('click', () => {
        if (this.callbacks.onClose) this.callbacks.onClose();
      });
    },

    escapeHtml(str) {
      return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    }
  };
})(window);
