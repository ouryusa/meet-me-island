(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 3Dの島に暮らす住人たち（3人）と、エリクソンの発達課題に沿ったイベント＆音声付きAI会話モジュール
   * - 🐻 クマのガンタ：勤勉性（コツコツ続ける・工夫してやりきる力）
   * - 🐱 ネコのミケ：自主性（じぶんが何をしたいのか・やってみたい気持ち）
   * - 🐶 イヌのハル：アイデンティティ・対人関係（自分らしさと人との関わり）
   */
  MMI.RESIDENTS = [
    {
      id: 'ganta',
      name: 'ガンタ',
      species: 'クマの大工さん',
      emoji: '🐻',
      pos: { x: 8.6, z: 2.2 },
      bodyColor: 0x8b5a2b,
      shirtColor: 0xe67e22,
      voicePitch: 0.90,
      voiceRate: 0.94,
      eriksonAxis: '勤勉性（コツコツ続ける力）',
      eriksonEasy: 'コツコツ がんばる ちから',
      greetEasy: 'やあ！ぼくは ガンタだよ。しまの はしや ベンチを つくってるんだ！',
      greet: 'やあ！ぼくは島の大工のガンタだよ。橋やベンチをコツコツ作っているんだ！',
      eventTitleEasy: 'ガンタからの しつもん（コツコツ つづける）',
      eventTitle: 'ガンタの相談：むずかしい作業、どう進める？（勤勉性）',
      promptEasy: 'おおきな ベンチを つくってるんだけど、とちゅうで むずかしくて つかれちゃったんだ…。きみなら こういうとき、どうする？',
      prompt: '大きなベンチを作っているんだけど、思ったより難しくて途中で疲れちゃったんだ…。君なら、難しくてすぐうまくいかないときどう進める？',
      choices: [
        {
          id: 'step_by_step',
          labelEasy: 'ちいさく わけて 1つずつ コツコツ やる',
          label: '小さく分けて、1つずつコツコツ進める',
          descEasy: 'きょうは ここまで！と きめて すこしずつ すすめるよ',
          desc: 'ゴールを小さく区切って着実に積み上げる進め方',
          replyEasy: 'おおっ、それいいね！1つずつなら がんばれそう！きみは コツコツ つづけるのが とくい なんだね！',
          reply: 'なるほど！小さく分けて1つずつなら気が楽になるね。地道に積み上げる「勤勉さ」がすごく頼もしいよ！',
          trait: 'diligence'
        },
        {
          id: 'change_way',
          labelEasy: 'やりかたを かえて あたらしい くふうを ためす',
          label: 'やり方を変えて、新しい工夫を試してみる',
          descEasy: 'べつの どうぐや つくりかたを かんがえてみるよ',
          desc: 'うまくいかない原因を見て別ルートを試す工夫',
          replyEasy: 'わあ、あたらしい くふうを かんがえるんだね！あきらめずに やりかたを かえるのって かっこいいな！',
          reply: 'おおっ、違う方法を試してみるんだね！壁にぶつかったときに工夫できる力は、ものづくりでも勉強でも大きな武器になるね！',
          trait: 'diligence'
        },
        {
          id: 'rest_retry',
          labelEasy: 'ちょっと やすんでから また チャレンジする',
          label: 'いったん休んで気分を切り替えてから再開する',
          descEasy: '深呼吸して げんきを もどしてから がんばるよ',
          desc: '無理しすぎず自分のペースを整えて続ける力',
          replyEasy: 'たしかに！ちょっと ひとやすみすると また やるきが でるよね。じぶんの ペースを だいじに できるんだね！',
          reply: 'たしかに、疲れ切ったままより一度リセットするほうがうまくいくよね！自分のコンディションを守りながら続けるのも大事な力だね！',
          trait: 'self_pace'
        },
        {
          id: 'ask_help',
          labelEasy: 'ともだちと いっしょに てつだってもらう',
          label: '誰かに相談したり手伝ってもらって一緒にやる',
          descEasy: 'ひとりで かかえこまずに なかまと ちからを あわせるよ',
          desc: 'まわりの人と協力してやり切る力',
          replyEasy: 'いっしょに やったら たのしいし はやいね！だれかを たよれるのも すてきな ちから だよ！',
          reply: 'ひとりで抱え込まずに仲間と力を合わせるんだね！頼る勇気があるからこそ、大きなことにも挑戦できるんだと思うよ！',
          trait: 'together'
        }
      ]
    },
    {
      id: 'mike',
      name: 'ミケ',
      species: '探検ずきのネコ',
      emoji: '🐱',
      pos: { x: -5.6, z: 3.4 },
      bodyColor: 0xf4b96b,
      shirtColor: 0xec6b96,
      voicePitch: 1.12,
      voiceRate: 1.0,
      eriksonAxis: '自主性（じぶんが何をしたいか）',
      eriksonEasy: 'じぶんが やりたい きもち',
      greetEasy: 'にゃっほー！ミケだよ！きょうは なにをして あそぶか わくわく してるんだ♪',
      greet: 'にゃっほー！探検ずきのミケだよ！今日は島で何しようかワクワクしてるんだ♪',
      eventTitleEasy: 'ミケからの しつもん（なにが したい？）',
      eventTitle: 'ミケの問いかけ：いま一番やってみたいことは？（自主性）',
      promptEasy: 'ねえねえ！この しま で「じぶんが いちばん やってみたいこと」って どれに ちかい？おもったまま えらんでみて！',
      prompt: 'ねえねえ！誰かに決められるんじゃなくて、自分の気持ちで「いま一番やってみたいこと」ってどれに近い？直感で教えて！',
      choices: [
        {
          id: 'want_rare',
          labelEasy: 'まだ みたことない レアないきものを さがしたい！',
          label: 'まだ見たことのないレアな生き物を探してみたい！',
          descEasy: 'ドキドキする はっけんを したいきもち',
          desc: '未知のものへの好奇心とチャレンジ精神',
          replyEasy: 'わあ、ワクワクするね！じぶんの「みてみたい！」って きもちが ぐんぐん うごいてるんだね！',
          reply: 'おおっ、まだ見ぬ発見にワクワクするんだね！「自分の目で確かめたい」という好奇心がすごく輝いてるよ！',
          trait: 'autonomy_explore'
        },
        {
          id: 'want_grow',
          labelEasy: 'コインを ためて しまを どんどん おおきくしたい！',
          label: 'コインを貯めて新しい道具や橋をどんどん増やしたい！',
          descEasy: 'できることを ふやしていく たのしみ',
          desc: '自分で目標を立てて形にしていく達成感',
          replyEasy: 'すごいね！じぶんの ちからで しまが かわっていくのって うれしいよね！',
          reply: '自分で計画して世界を広げていくのが好きなんだね！目標に向かって動ける自主性がすごく素敵だよ！',
          trait: 'autonomy_build'
        },
        {
          id: 'want_chill',
          labelEasy: 'じぶんの ペースで のんびり しまを さんぽしたい！',
          label: '自分のペースでのんびり島を歩いて楽しみたい！',
          descEasy: 'けしきや おとを ゆっくり あじわう きもち',
          desc: '自分の心地よさや感性を大切にするスタイル',
          replyEasy: 'うんうん！じぶんが ここちいい ペースを しってるのって とっても だいじなことだよ♪',
          reply: '急がずに景色や時間を楽しめる感性ってすごく素敵だね！自分のペースを大事にできるのは大きな魅力だよ！',
          trait: 'autonomy_chill'
        },
        {
          id: 'want_talk',
          labelEasy: 'しまの なかまと たくさん おはなし したい！',
          label: '島の住人たちともっといろいろ話して仲良くなりたい！',
          descEasy: 'みんなと わいわい つながる たのしみ',
          desc: '人との関わりや会話から広がる世界',
          replyEasy: 'えへへ、うれしいな！また いつでも おはなししに きてね！',
          reply: '人とのやり取りから楽しさや気づきを見つけるのが好きなんだね！いつでも話しかけてね！',
          trait: 'together'
        }
      ]
    },
    {
      id: 'haru',
      name: 'ハル',
      species: 'やさしいイヌ',
      emoji: '🐶',
      pos: { x: 4.5, z: 9.8 },
      bodyColor: 0xd9a874,
      shirtColor: 0x4b93d6,
      voicePitch: 1.02,
      voiceRate: 0.96,
      eriksonAxis: 'アイデンティティ・対人関係（自分らしさと仲間）',
      eriksonEasy: 'じぶんらしさと ともだち',
      greetEasy: 'ワン！ぼくは ハルだよ。うみの かぜを ききながら のんびり してるんだ。',
      greet: 'こんにちは！ぼくはハルだよ。海辺を散歩しながら、みんなの話をきくのが好きなんだ。',
      eventTitleEasy: 'ハルからの そうだん（ともだちと きもちが ちがうとき）',
      eventTitle: 'ハルの相談：友達とやりたいことが違うとき（自分らしさ）',
      promptEasy: 'じつはね、ともだちと「つりをする」か「むしとりをする」かで いけんが わかれちゃったんだ。じぶんの きもちも だいじにしたいけど、けんかは したくなくて…きみなら どうする？',
      prompt: 'じつはね、友達と「何を遊ぶか」で意見が分かれちゃったんだ。自分のやりたい気持ちも大事にしたいけど、相手とも良い関係でいたいとき、君ならどう選ぶ？',
      choices: [
        {
          id: 'both_turns',
          labelEasy: '「どっちも やろう！」と じゅんばんに あそぶ',
          label: '「じゃあ順番にどっちもやろう！」と提案する',
          descEasy: 'ふたりの やりたいことを りょうほう かなえるよ',
          desc: 'お互いの希望をどちらも大切にする解決策',
          replyEasy: 'わあ、どっちの きもちも だいじに できるんだね！それなら ふたりとも にこにこ できるね！',
          reply: 'お互いの「やりたい」を両方かなえる提案だね！自分も相手も大切にしようとするバランス感覚が素敵だよ！',
          trait: 'identity_harmony'
        },
        {
          id: 'say_honest',
          labelEasy: '「ぼくは これが したいな」と やさしく つたえる',
          label: '我慢しすぎず、自分の気持ちをやさしく言葉で伝える',
          descEasy: 'じぶんの ほんとうの きもちも ちゃんというよ',
          desc: '自分らしさを守りながら誠実に伝える姿勢',
          replyEasy: 'じぶんの きもちを やさしく つたえるのって ゆうきが いるけど、とっても だいじだよね！',
          reply: '自分の本音を穏やかに言葉にできるってすごく大事だね！相手を信じているからこそ伝えられるんだと思うよ！',
          trait: 'identity_honest'
        },
        {
          id: 'listen_first',
          labelEasy: 'まず ともだちの「やりたい りゆう」を きいてみる',
          label: 'まず相手がどうしてそれをやりたいのか話を聴く',
          descEasy: 'あいての きもちを しってから いっしょに かんがえるよ',
          desc: '相手の立場を理解してから判断する力',
          replyEasy: 'まず きいてあげるんだね！あいての りゆうが わかると、いい こたえが みつかりそうだね！',
          reply: 'まず相手の背景を聴こうとするんだね！そうやって寄り添ってくれると、相手も安心して本音を話せるよ！',
          trait: 'identity_empathy'
        },
        {
          id: 'separate_ok',
          labelEasy: '「べつべつに あそんで あとで はなそう！」にする',
          label: '「今はそれぞれ好きなことをして後で報告しよう」にする',
          descEasy: 'むりに あわせなくても なかよしで いられるよ',
          desc: 'お互いの違いを認め合う自立した関係づくり',
          replyEasy: 'なるほど！ちがう あそびを しても、あとで「こんなの あったよ！」って はなせば たのしいね！',
          reply: '無理に合わせなくても仲良しでいられるってすごく大人な視点だね！互いの個性を認め合える関係って素敵だよ！',
          trait: 'identity_independent'
        }
      ]
    }
  ];

  MMI.Residents = {
    getById(id) {
      return MMI.RESIDENTS.find((r) => r.id === id) || MMI.RESIDENTS[0];
    },

    renderModal(container, state, residentId, callbacks) {
      if (!container) return;
      const res = this.getById(residentId);
      const isPreschool = state.ageGroup === 'preschool';
      const isYoung = isPreschool || state.ageGroup === 'elementary';
      const doneMap = state.residentEventsDone || {};
      const alreadyDone = Boolean(doneMap[res.id]);
      const history = (state.residentChats && state.residentChats[res.id]) || [];

      const greetText = isYoung ? res.greetEasy : res.greet;
      const promptText = isYoung ? res.promptEasy : res.prompt;
      const voiceOpts = { speakerId: res.id, pitch: res.voicePitch, rate: res.voiceRate };

      const choicesHtml = res.choices.map((ch) => `
        <button type="button" class="choice-btn resident-choice-btn" data-choice-id="${ch.id}">
          <strong>${isYoung ? ch.labelEasy : ch.label}</strong>
          <small>${isYoung ? ch.descEasy : ch.desc}</small>
        </button>
      `).join('');

      const renderChatHtml = (list) => {
        if (!list || list.length === 0) {
          const defaultLine = `${res.name}だよ！なにか ききたいことや、いま おもっていることが あったら はなしかけてね。`;
          return `
            <div class="chat-msg owl">
              <div>${this.escapeHtml(defaultLine)}</div>
              <button type="button" class="btn-speak-mini" data-res-speak-text="${this.escapeAttr(defaultLine)}">🔊 きく</button>
            </div>
          `;
        }
        return list.map((m) => `
          <div class="chat-msg ${m.role === 'resident' ? 'owl' : 'player'}">
            <div>${this.escapeHtml(m.text)}</div>
            ${m.role === 'resident' ? `<button type="button" class="btn-speak-mini" data-res-speak-text="${this.escapeAttr(m.text)}">🔊 きく</button>` : ''}
          </div>
        `).join('');
      };

      container.innerHTML = `
        <div class="resident-modal-wrap">
          <div class="scene-dialogue" style="margin-top:0;">
            <span class="char-badge">${res.emoji}</span>
            <div style="flex:1;">
              <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
                <div>
                  <strong>${res.name}</strong>（${res.species}）
                  <span class="scene-step-tag" style="margin:0 0 0 6px;">テーマ：${isYoung ? res.eriksonEasy : res.eriksonAxis}</span>
                </div>
                <button type="button" class="btn btn-soft btn-sm" id="btn-speak-resident-intro">🔊 ${res.name}のこえをきく</button>
              </div>
              <p style="margin:6px 0 0;line-height:1.55;">${this.escapeHtml(greetText)}</p>
            </div>
          </div>

          <div class="scene-box" style="margin-bottom:12px;">
            <span class="scene-step-tag">${alreadyDone ? '✅ こたえたイベント（もう1回えらべるよ）' : '💌 イベント（こたえると +20コイン！）'}</span>
            <h3 class="scene-title">${isYoung ? res.eventTitleEasy : res.eventTitle}</h3>
            <p style="margin:0 0 10px;line-height:1.55;">${this.escapeHtml(promptText)}</p>
            <div class="choice-list">${choicesHtml}</div>
            <div id="resident-event-reply" class="typecard-ai-box hidden" style="margin-top:10px;"></div>
          </div>

          <div class="scene-box" style="margin-bottom:12px;" id="resident-study-box"></div>

          <div class="scene-box">
            <span class="scene-step-tag">💬 ${res.name}と じゆうに おはなし（${MMI.Storage.getApiKey() ? 'Gemini AI＆AI音声' : 'おためしモード'}）</span>
            <div id="resident-chat-log" class="owl-chat-log" style="height:165px;margin-top:8px;">
              ${renderChatHtml(history)}
            </div>
            <div id="resident-safety-banner" class="safety-banner hidden"></div>
            <form id="resident-chat-form" class="owl-input-row" style="margin-top:8px;">
              <input type="text" id="resident-chat-input" class="chat-input" maxlength="200" autocomplete="off" placeholder="${res.name}に はなしかけてみよう…" />
              <button type="submit" class="btn btn-primary">おくる</button>
            </form>
          </div>
        </div>
      `;

      const bindChatSpeakButtons = () => {
        container.querySelectorAll('[data-res-speak-text]').forEach((b) => {
          b.addEventListener('click', () => {
            MMI.Voice.speak(b.dataset.resSpeakText, state.ageGroup, true, voiceOpts);
          });
        });
      };
      bindChatSpeakButtons();

      // 話しかけた瞬間に、住人の声であいさつ＋相談を読み上げ（声ONのとき）
      const introSpeech = `${greetText} ${promptText}`;
      MMI.Voice.speak(introSpeech, state.ageGroup, false, voiceOpts);

      const introSpeakBtn = container.querySelector('#btn-speak-resident-intro');
      if (introSpeakBtn) {
        introSpeakBtn.addEventListener('click', () => {
          MMI.Voice.speak(introSpeech, state.ageGroup, true, voiceOpts);
        });
      }

      // 選択肢イベント（小学生まではカーソル合わせで声の読み上げ対応！）
      container.querySelectorAll('.resident-choice-btn').forEach((btn) => {
        const chForHover = res.choices.find((c) => c.id === btn.dataset.choiceId);
        if (chForHover) {
          MMI.Voice.attachHoverSpeech(btn, isYoung ? chForHover.labelEasy : chForHover.label, state.ageGroup, voiceOpts);
        }

        btn.addEventListener('click', () => {
          const ch = res.choices.find((c) => c.id === btn.dataset.choiceId);
          if (!ch) return;

          const firstTime = !alreadyDone;
          if (!state.residentEventsDone) state.residentEventsDone = {};
          state.residentEventsDone[res.id] = {
            choiceId: ch.id,
            choiceLabel: isYoung ? ch.labelEasy : ch.label,
            trait: ch.trait,
            axis: res.eriksonAxis
          };

          if (firstTime) {
            state.coins += 20;
          }

          MMI.Storage.addActionLog(state, {
            category: `住人イベント（${res.eriksonAxis}）`,
            scene: `${res.name}の質問`,
            choice: isYoung ? ch.labelEasy : ch.label,
            detail: `${res.name}（${res.eriksonAxis}）への答え`
          });
          MMI.Storage.saveState(state);

          const replyText = isYoung ? ch.replyEasy : ch.reply;
          const replyBox = container.querySelector('#resident-event-reply');
          if (replyBox) {
            replyBox.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                <strong>${res.emoji} ${res.name}のお返事${firstTime ? '（お礼 +20🪙！）' : ''}</strong>
                <button type="button" class="btn-speak-mini" id="btn-speak-event-reply">🔊 もういちどきく</button>
              </div>
              <p style="margin:6px 0 0;">${this.escapeHtml(replyText)}</p>
            `;
            replyBox.classList.remove('hidden');
            const repBtn = replyBox.querySelector('#btn-speak-event-reply');
            if (repBtn) {
              repBtn.addEventListener('click', () => {
                MMI.Voice.speak(replyText, state.ageGroup, true, voiceOpts);
              });
            }
          }

          MMI.Sfx.catchNormal();
          MMI.Voice.speak(replyText, state.ageGroup, false, voiceOpts);
          if (callbacks && callbacks.onEventCompleted) callbacks.onEventCompleted(res, firstTime);
        });
      });

      // 年齢別「ストーリー連動・ランダムお手伝い」（毎回ではなく約55%で発生！体力 -15 / お礼コイン＋アイテム！）
      const studyBox = container.querySelector('#resident-study-box');
      const hasStudyThisVisit = Math.random() < 0.58;

      const storyLeadMap = {
        ganta: isYoung
          ? 'ちょうど しまの あたらしい はしの いたを きっていたんだ！ちょっと かぞえるのを てつだってくれる？'
          : 'ちょうど島の新しい橋やベンチの材料をそろえているところなんだ。計算を手伝ってくれたらお礼をするよ！',
        mike: isYoung
          ? 'さっき もりで みつけた かんばんの ことばが おもいだせなくて！ちょっと たすけて〜！'
          : 'さっき森を探検していたら古いメモを見つけたんだ。言葉の意味が思い出せなくて、手伝ってくれる？',
        haru: isYoung
          ? 'うみべで みつけた いきものの ふしぎ、なんだか わすれちゃって！いっしょに かんがえてくれる？'
          : '海辺で生き物の観察ノートをつけていたんだけど、大事なところをド忘れしちゃって。手伝ってくれる？'
      };

      const renderStudyQuiz = (quizIdx, forceShow) => {
        if (!studyBox || !MMI.StudyQuizzes) return;
        if (!hasStudyThisVisit && !forceShow) {
          studyBox.innerHTML = `
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;">
              <div>
                <span class="scene-step-tag" style="margin:0;">🌿 いまは のんびり中</span>
                <p style="margin:6px 0 0;font-size:0.88rem;color:#556677;">
                  ${res.name}はいま手が空いているみたい。また別のときに話しかけると、作業のお手伝いを頼まれることがあるよ！
                </p>
              </div>
              <button type="button" class="btn btn-soft btn-sm" id="btn-ask-for-help">🤝 なにか手伝うことある？</button>
            </div>
          `;
          const askBtn = studyBox.querySelector('#btn-ask-for-help');
          if (askBtn) askBtn.addEventListener('click', () => renderStudyQuiz(undefined, true));
          return;
        }

        const ageKey = state.ageGroup || 'elementary';
        const pool = (MMI.StudyQuizzes[res.id] && MMI.StudyQuizzes[res.id][ageKey]) || [];
        if (pool.length === 0) return;

        const idx = typeof quizIdx === 'number' ? (quizIdx % pool.length) : Math.floor(Math.random() * pool.length);
        const q = pool[idx];
        const subjectLabel = res.id === 'ganta'
          ? (isYoung ? 'ものづくり・かず' : '大工のお手伝い・計算')
          : res.id === 'mike'
            ? (isYoung ? 'たんけん・ことば' : '探検メモ・ことば')
            : (isYoung ? 'かんさつ・いきもの' : '観察ノート・理科/社会');
        const curStamina = typeof state.stamina === 'number' ? state.stamina : 100;

        studyBox.innerHTML = `
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
            <span class="scene-step-tag" style="margin:0;">🤝 おてつだい発生！（${subjectLabel}／⚡たいりょく -15 → お礼あり）</span>
            <button type="button" class="btn-speak-mini" id="btn-speak-study-q">🔊 はなしをきく</button>
          </div>
          <p style="margin:8px 0 6px;font-size:0.88rem;color:#4a5d58;">${this.escapeHtml(storyLeadMap[res.id] || '')}</p>
          <p style="margin:0 0 10px;line-height:1.55;font-weight:700;">「${this.escapeHtml(q.prompt)}」</p>
          ${curStamina < 15
            ? '<div class="safety-banner" style="margin:0;">😮‍💨 たいりょくが たりないよ（いま ' + curStamina + ' / 15ひつよう）！🍎りんごを食べるか、🌙よるに寝て回復してから手伝ってね。</div>'
            : `<div class="choice-list">
                ${q.choices.map((c, i) => `
                  <button type="button" class="choice-btn study-choice-btn" data-study-opt="${i}">
                    <strong>${i + 1}. ${this.escapeHtml(c)}</strong>
                  </button>
                `).join('')}
              </div>`}
          <div id="study-feedback" class="typecard-ai-box hidden" style="margin-top:10px;"></div>
        `;

        const speakQBtn = studyBox.querySelector('#btn-speak-study-q');
        if (speakQBtn) {
          speakQBtn.addEventListener('click', () => {
            MMI.Voice.speak(`${storyLeadMap[res.id] || ''} ${q.prompt}`, state.ageGroup, true, voiceOpts);
          });
        }

        studyBox.querySelectorAll('.study-choice-btn').forEach((btn) => {
          const optIdx = Number(btn.dataset.studyOpt);
          const optText = q.choices[optIdx];
          MMI.Voice.attachHoverSpeech(btn, optText, state.ageGroup, voiceOpts);

          btn.addEventListener('click', () => {
            const fb = studyBox.querySelector('#study-feedback');
            if (optIdx === q.answerIndex) {
              if (!MMI.Storage.consumeStamina(state, 15)) {
                renderStudyQuiz(idx, true);
                return;
              }
              state.coins += 25;
              // 住人ごとにお礼アイテムをプレゼント！（ランダムでまきエサやりんごがもらえる！）
              let giftText = '🪙 +25コイン';
              if (res.id === 'ganta') {
                state.baitCount = (state.baitCount || 0) + 1;
                giftText = '🪙 +25コイン ＆ 🪱 まきエサ 1こ';
              } else if (res.id === 'haru' && Math.random() < 0.65) {
                state.apples = (state.apples || 0) + 1;
                giftText = '🪙 +25コイン ＆ 🍎 回復りんご 1こ';
              } else {
                state.baitCount = (state.baitCount || 0) + 1;
                giftText = '🪙 +25コイン ＆ 🪱 まきエサ 1こ';
              }

              state.stats.studyHelps = (state.stats.studyHelps || 0) + 1;
              MMI.Storage.addActionLog(state, {
                category: `住人のお手伝い（${subjectLabel}）`,
                scene: `${res.name}のお願い`,
                choice: `「${optText}」で手伝って解決した！`,
                detail: `お礼：${giftText} ／ 体力 -15`
              });
              MMI.Storage.saveState(state);
              MMI.Sfx.catchRare();
              MMI.Voice.speak(q.praise, state.ageGroup, false, voiceOpts);

              studyBox.querySelectorAll('.study-choice-btn').forEach((b) => { b.disabled = true; });
              if (fb) {
                fb.innerHTML = `
                  <strong>🎉 たすかったよ！（お礼：${giftText} ／ ⚡たいりょく -15）</strong>
                  <p style="margin:6px 0 0;">${this.escapeHtml(q.praise)}</p>
                `;
                fb.classList.remove('hidden');
              }
              if (callbacks && callbacks.onStudyCompleted) callbacks.onStudyCompleted(res, giftText);
            } else {
              MMI.Sfx.nibble();
              const hintMsg = `おしい！ヒントだよ：${q.hint}`;
              MMI.Voice.speak(hintMsg, state.ageGroup, false, voiceOpts);
              if (fb) {
                fb.innerHTML = `<strong>💡 おしい！もう一回かんがえてみよう</strong><p style="margin:6px 0 0;">ヒント：${this.escapeHtml(q.hint)}</p>`;
                fb.classList.remove('hidden');
              }
            }
          });
        });
      };
      renderStudyQuiz(undefined, false);

      // 住人との自由会話（Gemini AI / お試しモード + 声の読み上げ + 安全ガード）
      const chatForm = container.querySelector('#resident-chat-form');
      const chatInput = container.querySelector('#resident-chat-input');
      const chatLog = container.querySelector('#resident-chat-log');
      const safetyBanner = container.querySelector('#resident-safety-banner');

      if (chatForm && chatInput) {
        chatForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          const text = chatInput.value.trim();
          if (!text) return;
          chatInput.value = '';

          const pre = MMI.Safety.inspectUserMessage(text);
          if (pre.status === 'pii') {
            safetyBanner.innerHTML = pre.bannerHtml;
            safetyBanner.classList.remove('hidden');
            return;
          }

          if (!state.residentChats) state.residentChats = {};
          if (!state.residentChats[res.id]) state.residentChats[res.id] = [];
          state.residentChats[res.id].push({ role: 'player', text });
          if (state.residentChats[res.id].length > 16) state.residentChats[res.id].shift();
          MMI.Storage.saveState(state);

          safetyBanner.classList.add('hidden');
          const resReply = await MMI.Gemini.chatWithResident(state, res, text);
          if (resReply.safetyBannerHtml) {
            safetyBanner.innerHTML = resReply.safetyBannerHtml;
            safetyBanner.classList.remove('hidden');
          }

          state.residentChats[res.id].push({ role: 'resident', text: resReply.text });
          MMI.Storage.saveState(state);

          chatLog.innerHTML = renderChatHtml(state.residentChats[res.id]);
          bindChatSpeakButtons();
          chatLog.scrollTop = chatLog.scrollHeight;

          MMI.Voice.speak(resReply.text, state.ageGroup, false, voiceOpts);
        });
      }
    },

    escapeHtml(str) {
      return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    },

    escapeAttr(str) {
      return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }
  };
})(window);
