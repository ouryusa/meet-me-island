(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 3Dの島に暮らす住人たち（5人）と、エリクソンの発達課題に沿ったイベント＆音声付きAI会話モジュール
   * 過度なキャラ語尾を抑え、どの年齢層にも親しまれる自然で温かみのある話し方に整えています。
   * - 🐻 クマのガンタ：勤勉性（コツコツ続ける・工夫してやりきる力）
   * - 🐱 ネコのミケ：自主性（じぶんが何をしたいのか・やってみたい気持ち）
   * - 🐶 イヌのハル：アイデンティティ・対人関係（自分らしさと仲間との関わり）
   * - 🐰 ウサギのコハル：計画性・くらしとお金（育ててやりくりする力）
   * - 🦊 キツネのレン：探究心・判断力（よく考えて確かめる力）
   */
  MMI.RESIDENTS = [
    {
      id: 'ganta',
      name: 'ガンタ',
      species: '大工のクマ',
      emoji: '🐻',
      pos: { x: 8.6, z: 2.2 },
      bodyColor: 0x8b5a34,
      shirtColor: 0x466b91,
      accentColor: 0xd94f4f,
      voicePitch: 0.92,
      voiceRate: 0.96,
      eriksonAxis: '勤勉性（コツコツ続ける力）',
      eriksonEasy: 'コツコツ がんばる ちから',
      greetEasy: 'こんにちは、ガンタだよ。しまの はしや ベンチを つくっているんだ。',
      greet: 'こんにちは、大工のガンタです。島の橋やベンチをコツコツ作っているよ。',
      eventTitleEasy: 'ガンタからの そうだん（コツコツ つづける）',
      eventTitle: 'ガンタの相談：むずかしい作業、どう進める？（勤勉性）',
      promptEasy: 'おおきな ベンチを つくっているんだけど、とちゅうで むずかしくて つかれちゃったんだ。きみなら こういうとき、どうする？',
      prompt: '大きなベンチを作っているんだけど、思ったより難しくて途中で手が止まってしまったんだ。君なら、すぐうまくいかないときどう進める？',
      choices: [
        {
          id: 'step_by_step',
          labelEasy: 'ちいさく わけて 1つずつ コツコツ やる',
          label: '小さく分けて、1つずつコツコツ進める',
          descEasy: 'きょうは ここまでと きめて すこしずつ すすめるよ',
          desc: 'ゴールを小さく区切って着実に積み上げる進め方',
          replyEasy: 'それ、いいね！1つずつなら がんばれそうだよ。きみは コツコツ つづけるのが とくいなんだね。',
          reply: 'なるほど、小さく分けて1つずつなら気持ちが軽くなるね。地道に積み上げる力がすごく頼もしいよ。',
          trait: 'diligence'
        },
        {
          id: 'change_way',
          labelEasy: 'やりかたを かえて あたらしい くふうを ためす',
          label: 'やり方を変えて、別の工夫を試してみる',
          descEasy: 'べつの どうぐや つくりかたを かんがえてみるよ',
          desc: 'うまくいかない原因を見て別ルートを試す工夫',
          replyEasy: 'あたらしい くふうを かんがえるんだね。あきらめずに やりかたを かえるのって すてきだな。',
          reply: '違う方法を試してみるんだね。壁にぶつかったときに工夫できる力は、ものづくりでも勉強でも大きな力になるよ。',
          trait: 'diligence'
        },
        {
          id: 'rest_retry',
          labelEasy: 'ちょっと やすんでから また チャレンジする',
          label: 'いったん休んで気分を切り替えてから再開する',
          descEasy: 'しんこきゅうして げんきを もどしてから がんばるよ',
          desc: '無理しすぎず自分のペースを整えて続ける力',
          replyEasy: 'たしかに、ちょっと ひとやすみすると また やるきが でるよね。じぶんの ペースを だいじに できるんだね。',
          reply: '疲れ切ったまま続けるより、一度リセットするほうがうまくいくよね。自分の調子を守れるのも大事な力だよ。',
          trait: 'self_pace'
        },
        {
          id: 'ask_help',
          labelEasy: 'ともだちと いっしょに てつだってもらう',
          label: '誰かに相談したり手伝ってもらって一緒にやる',
          descEasy: 'ひとりで かかえこまずに なかまと ちからを あわせるよ',
          desc: 'まわりの人と協力してやり切る力',
          replyEasy: 'いっしょに やったら たのしいし はやいね。だれかを たよれるのも すてきな ちからだよ。',
          reply: 'ひとりで抱え込まずに仲間と力を合わせるんだね。頼る勇気があるからこそ、大きなことにも挑戦できると思うよ。',
          trait: 'together'
        }
      ]
    },
    {
      id: 'mike',
      name: 'ミケ',
      species: '探検ずきのネコ',
      emoji: '🐱',
      pos: { x: -5.8, z: 3.6 },
      bodyColor: 0xf4c583,
      shirtColor: 0xe86f8c,
      accentColor: 0x43a688,
      voicePitch: 1.08,
      voiceRate: 1.0,
      eriksonAxis: '自主性（じぶんが何をしたいか）',
      eriksonEasy: 'じぶんが やりたい きもち',
      greetEasy: 'こんにちは、ミケだよ！きょうは しま で なにをしようか わくわくしてるんだ。',
      greet: 'こんにちは、探検ずきのミケだよ。今日は島でどんな発見があるか楽しみだね。',
      eventTitleEasy: 'ミケからの しつもん（なにが したい？）',
      eventTitle: 'ミケの問いかけ：いま一番やってみたいことは？（自主性）',
      promptEasy: 'この しま で「じぶんが いちばん やってみたいこと」って どれに ちかい？おもったまま えらんでみて。',
      prompt: '誰かに決められるのではなく、自分の気持ちで「いま一番やってみたいこと」はどれに近い？直感で教えてくれる？',
      choices: [
        {
          id: 'want_rare',
          labelEasy: 'まだ みたことない レアないきものや たからを さがしたい',
          label: 'まだ見たことのないレアな生き物や宝ものを探したい',
          descEasy: 'ドキドキする はっけんを したいきもち',
          desc: '未知のものへの好奇心とチャレンジ精神',
          replyEasy: 'ワクワクするね！じぶんの「みてみたい！」って きもちが ぐんぐん うごいているんだね。',
          reply: 'まだ見ぬ発見にワクワクするんだね。「自分の目で確かめたい」という好奇心がすごく輝いているよ。',
          trait: 'autonomy_explore'
        },
        {
          id: 'want_grow',
          labelEasy: 'コインを ためて しまを どんどん そだてたい',
          label: 'コインを貯めて道具や橋・花畑をどんどん増やしたい',
          descEasy: 'できることを ふやしていく たのしみ',
          desc: '自分で目標を立てて形にしていく達成感',
          replyEasy: 'すてきだね！じぶんの ちからで しまが かわっていくのって うれしいよね。',
          reply: '自分で計画して世界を広げていくのが好きなんだね。目標に向かって動ける自主性がとても素敵だよ。',
          trait: 'autonomy_build'
        },
        {
          id: 'want_chill',
          labelEasy: 'じぶんの ペースで のんびり しまを さんぽしたい',
          label: '自分のペースでのんびり島を歩いて楽しみたい',
          descEasy: 'けしきや おとを ゆっくり あじわう きもち',
          desc: '自分の心地よさや感性を大切にするスタイル',
          replyEasy: 'うんうん、じぶんが ここちいい ペースを しっているのって とっても だいじなことだよ。',
          reply: '急がずに景色や時間を楽しめる感性って素敵だね。自分のペースを大事にできるのは大きな魅力だよ。',
          trait: 'autonomy_chill'
        },
        {
          id: 'want_talk',
          labelEasy: 'しまの なかまと たくさん おはなし したい',
          label: '島の住人たちといろいろ話して仲良くなりたい',
          descEasy: 'みんなと つながる たのしみ',
          desc: '人との関わりや会話から広がる世界',
          replyEasy: 'うれしいな！また いつでも おはなししに きてね。',
          reply: '人とのやり取りから楽しさや気づきを見つけるのが好きなんだね。いつでも気軽に話しかけてね。',
          trait: 'together'
        }
      ]
    },
    {
      id: 'haru',
      name: 'ハル',
      species: '海辺のイヌ',
      emoji: '🐶',
      pos: { x: 4.5, z: 9.8 },
      bodyColor: 0xe4b782,
      shirtColor: 0x4f8ec9,
      accentColor: 0xffffff,
      voicePitch: 1.0,
      voiceRate: 0.96,
      eriksonAxis: 'アイデンティティ・対人関係（自分らしさと仲間）',
      eriksonEasy: 'じぶんらしさと ともだち',
      greetEasy: 'こんにちは、ハルだよ。うみの かぜを ききながら のんびり しているんだ。',
      greet: 'こんにちは、ハルだよ。海辺を散歩しながら、みんなの話を聴くのが好きなんだ。',
      eventTitleEasy: 'ハルからの そうだん（ともだちと きもちが ちがうとき）',
      eventTitle: 'ハルの相談：友達とやりたいことが違うとき（自分らしさ）',
      promptEasy: 'ともだちと「つりをする」か「むしとりをする」かで いけんが わかれちゃったんだ。じぶんの きもちも だいじにしたいけど、けんかは したくなくて…きみなら どうする？',
      prompt: '友達と「何を遊ぶか」で意見が分かれてしまったんだ。自分の気持ちも大事にしたいし、相手とも良い関係でいたいとき、君ならどう選ぶ？',
      choices: [
        {
          id: 'both_turns',
          labelEasy: '「どっちも やろう」と じゅんばんに あそぶ',
          label: '「じゃあ順番にどっちもやろう」と提案する',
          descEasy: 'ふたりの やりたいことを りょうほう かなえるよ',
          desc: 'お互いの希望をどちらも大切にする解決策',
          replyEasy: 'どっちの きもちも だいじに できるんだね。それなら ふたりとも にこにこ できそうだよ。',
          reply: 'お互いの「やりたい」を両方かなえる提案だね。自分も相手も大切にしようとするバランス感覚が素敵だよ。',
          trait: 'identity_harmony'
        },
        {
          id: 'say_honest',
          labelEasy: '「ぼくは これが したいな」と やさしく つたえる',
          label: '我慢しすぎず、自分の気持ちをやさしく言葉で伝える',
          descEasy: 'じぶんの ほんとうの きもちも ちゃんというよ',
          desc: '自分らしさを守りながら誠実に伝える姿勢',
          replyEasy: 'じぶんの きもちを やさしく つたえるのって ゆうきが いるけど、とっても だいじだよね。',
          reply: '自分の本音を穏やかに言葉にできるってすごく大事だね。相手を信じているからこそ伝えられるんだと思うよ。',
          trait: 'identity_honest'
        },
        {
          id: 'listen_first',
          labelEasy: 'まず ともだちの「やりたい りゆう」を きいてみる',
          label: 'まず相手がどうしてそれをやりたいのか話を聴く',
          descEasy: 'あいての きもちを しってから いっしょに かんがえるよ',
          desc: '相手の立場を理解してから判断する力',
          replyEasy: 'まず きいてあげるんだね。あいての りゆうが わかると、いい こたえが みつかりそうだね。',
          reply: 'まず相手の背景を聴こうとするんだね。そうやって寄り添ってくれると、相手も安心して話せるよ。',
          trait: 'identity_empathy'
        },
        {
          id: 'separate_ok',
          labelEasy: '「べつべつに あそんで あとで はなそう」にする',
          label: '「今はそれぞれ好きなことをして後で報告しよう」にする',
          descEasy: 'むりに あわせなくても なかよしで いられるよ',
          desc: 'お互いの違いを認め合う自立した関係づくり',
          replyEasy: 'なるほど、ちがう あそびを しても あとで はなせば たのしいね！',
          reply: '無理に合わせなくても仲良しでいられるって落ち着いた視点だね。互いの個性を認め合える関係って素敵だよ。',
          trait: 'identity_independent'
        }
      ]
    },
    {
      id: 'koharu',
      name: 'コハル',
      species: 'お花とおみせのウサギ',
      emoji: '🐰',
      pos: { x: -8.0, z: -2.2 },
      bodyColor: 0xfff5ec,
      shirtColor: 0x63b58c,
      accentColor: 0xff8fb6,
      voicePitch: 1.10,
      voiceRate: 0.96,
      eriksonAxis: '計画性・くらしとお金（育ててやりくりする力）',
      eriksonEasy: 'そだてて つかう ちから',
      greetEasy: 'こんにちは、コハルだよ。しまの おみせと おはなだんを おせわ しているよ。',
      greet: 'こんにちは、コハルです。にじいろマーケットと島の花壇を担当しているよ。',
      eventTitleEasy: 'コハルからの そうだん（コインの つかいかた）',
      eventTitle: 'コハルの相談：がんばって貯めたコイン、どう使う？（金融リテラシー）',
      promptEasy: 'おてつだいで たくさんの コインが たまったんだ！すぐ すきなものを かうか、あとで おおきな ゆめの ために とっておくか まよってるよ。きみなら どうする？',
      prompt: '頑張ってコインが貯まったとき、「今ほしいものにすぐ使う」「大きな目標のために貯金する」「半分ずつ分ける」なら、君はどれに近いかな？',
      choices: [
        {
          id: 'save_goal',
          labelEasy: 'おおきな 目標の ために しっかり ちょきんする',
          label: '大きな目標（橋や新しい道具）のためにしっかり貯める',
          descEasy: 'さきの たのしみの ために コツコツ ためるよ',
          desc: '未来の目標を見据えて計画的に貯蓄するスタイル',
          replyEasy: 'すごいね！さきの たのしみの ために ためられるのって、とても しっかりしているね。',
          reply: '先の目標を見据えて貯められるんだね。計画的に積み上げられる力は、暮らしでも夢を叶えるときも大きな支えになるよ。',
          trait: 'money_plan'
        },
        {
          id: 'split_half',
          labelEasy: 'はんぶんは つかって、はんぶんは ちょきんする',
          label: '半分は今を楽しみ、半分は将来やもしものために残す',
          descEasy: 'いまも みらいも どちらも だいじに するよ',
          desc: 'バランスよく予算配分するやりくり上手なスタイル',
          replyEasy: 'わあ、バランスが すごく いいね！いまも たのしみながら、あんしんも のこせるんだね。',
          reply: '今の楽しみと未来への備えを両立するバランス感覚が素晴らしいね！無理なく続けられる素敵なやりくりだよ。',
          trait: 'money_balance'
        },
        {
          id: 'invest_grow',
          labelEasy: 'おはなの たねや どうぐなど「また ふえるもの」に つかう',
          label: '花の種や良い道具など、次の実りにつながるものに使う',
          descEasy: 'つかった コインが つぎの よろこびに つながるよ',
          desc: '未来の価値を育てる「生きた使い方（投資視点）」',
          replyEasy: 'なるほど！おはなの たねを そだてたら、もっと たくさんの よろこびが ふえるもんね。',
          reply: '消費するだけでなく、次の実りにつながるものに使う視点だね！ものごとを長い目で見られる素敵な発想だよ。',
          trait: 'money_invest'
        },
        {
          id: 'gift_friends',
          labelEasy: 'だれかが よろこぶ おみやげや しまの かざりに つかう',
          label: '住人やみんなが笑顔になる花や飾り付けに使う',
          descEasy: 'みんなが うれしくなる つかいかたを えらぶよ',
          desc: '周囲とのつながりや豊かさを大切にする使い方',
          replyEasy: 'やさしい つかいかただね！だれかの 笑顔を おもいうかべて えらべるのって すてきだよ。',
          reply: '誰かの笑顔を思い浮かべて使えるのは温かいね。自分の楽しみと両方バランスをとりながら続けられるといいね。',
          trait: 'together'
        }
      ]
    },
    {
      id: 'ren',
      name: 'レン',
      species: '知恵ぶくろのキツネ',
      emoji: '🦊',
      pos: { x: -3.4, z: -7.4 },
      bodyColor: 0xe48a47,
      shirtColor: 0x5b6ea8,
      accentColor: 0xe59a4b,
      voicePitch: 0.96,
      voiceRate: 0.98,
      eriksonAxis: '探究心・判断力（確かめて考える力）',
      eriksonEasy: 'よく かんがえて たしかめる ちから',
      greetEasy: 'こんにちは、レンだよ。しまの たからものの ちずや、みんなの そうだんを しらべているんだ。',
      greet: 'こんにちは、レンだよ。島の宝ものの手がかりや、みんなの困りごとを整理するのが好きなんだ。',
      eventTitleEasy: 'レンからの そうだん（あたらしい ことに であったとき）',
      eventTitle: 'レンの相談：知らない場所や新しいことに挑むとき（探究心）',
      promptEasy: 'まだ いったことのない ばしょや、はじめての あそびを するとき、きみは どんなふうに はじめることが多い？',
      prompt: 'まだ知らない場所を探検するときや、初めてのことに挑戦するとき、君はどんな進め方をすることが多いかな？',
      choices: [
        {
          id: 'research_first',
          labelEasy: 'まず まわりを よく みて ヒントを あつめてから うごく',
          label: 'まず地図や周りの様子をよく観察して準備してから動く',
          descEasy: 'あんぜんに しっかり しらべてから すすむよ',
          desc: '情報収集と事前準備を大切にする分析型スタイル',
          replyEasy: 'じっくり みてから うごくんだね。ちいさな ヒントにも きづける すごい かんさつりょくだよ。',
          reply: 'まず観察して準備を整えるんだね。見落としを防ぎながら確実に進める冷静さがとても頼もしいよ。',
          trait: 'explore_careful'
        },
        {
          id: 'try_small',
          labelEasy: 'ちいさく いっぽ ためしてみて、やりながら かんがえる',
          label: 'まず小さく試してみて、結果を見ながらやり方を調整する',
          descEasy: 'うごきながら コツを つかんでいくよ',
          desc: '行動と振り返りを素早く回す実践型スタイル',
          replyEasy: 'まず やってみて かんがえるんだね！うごきながら じょうずに なおしていけるのって かっこいいよ。',
          reply: '小さく試して修正していくんだね。実験しながら最適解を見つけられるしなやかな探究心だよ。',
          trait: 'explore_agile'
        },
        {
          id: 'ask_experienced',
          labelEasy: 'くわたしい ひとに コツを きいてから チャレンジする',
          label: '先に経験した人や詳しい住人にコツを聴いてから挑む',
          descEasy: 'みんなの ちえを かりて じぶんの ちからに するよ',
          desc: '周囲の知恵を素直に取り入れて伸びる学習スタイル',
          replyEasy: 'だれかに きいてから チャレンジするんだね。すなおに まなべるのって ぐんぐん のびる ヒケツだよ。',
          reply: '他の人の知見を素直に活かせるんだね。学ぶ力と人とのつながりの両方を大切にできる素晴らしい進め方だよ。',
          trait: 'together'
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
      const portraitHtml = MMI.Portraits ? MMI.Portraits.render(res.id, { size: 76 }) : `<span class="char-badge">${res.emoji}</span>`;

      const choicesHtml = res.choices.map((ch) => `
        <button type="button" class="choice-btn resident-choice-btn" data-choice-id="${ch.id}">
          <strong>${isYoung ? ch.labelEasy : ch.label}</strong>
          <small>${isYoung ? ch.descEasy : ch.desc}</small>
        </button>
      `).join('');

      const renderChatHtml = (list) => {
        if (!list || list.length === 0) {
          const defaultLine = isPreschool
            ? `${res.name}だよ。なにか はなしたいことや ききたいことが あったら おしえてね。`
            : `${res.name}です。いま気になっていることや、島でやってみたいことがあれば気軽に話しかけてね。`;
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

      const quickActivityBtn = res.id === 'koharu'
        ? `<button type="button" class="btn btn-accent btn-sm" id="btn-res-open-shop">🏪 おみせ・花壇をひらく</button>`
        : res.id === 'ren'
          ? `<button type="button" class="btn btn-accent btn-sm" id="btn-res-open-drama">💬 島の相談ドラマをひらく</button>`
          : '';

      container.innerHTML = `
        <div class="resident-modal-wrap">
          <div class="scene-dialogue resident-hero-card" style="margin-top:0;">
            <div class="portrait-frame">${portraitHtml}</div>
            <div style="flex:1;">
              <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px;">
                <div>
                  <strong style="font-size:1.08rem;">${res.name}</strong>（${res.species}）
                  <span class="scene-step-tag" style="margin:0 0 0 6px;">テーマ：${isYoung ? res.eriksonEasy : res.eriksonAxis}</span>
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  ${quickActivityBtn}
                  <button type="button" class="btn btn-soft btn-sm" id="btn-res-speak-greet">🔊 声できく</button>
                </div>
              </div>
              <p style="margin:6px 0 0;line-height:1.6;">${greetText}</p>
            </div>
          </div>

          <div class="resident-event-box">
            <h3 style="margin:0 0 6px;font-size:1rem;">💬 ${isYoung ? res.eventTitleEasy : res.eventTitle} ${alreadyDone ? '<span class="unlock-done-pill">✅ お話しずみ</span>' : '<span class="pill pill-new">🪙 お礼 +20コイン</span>'}</h3>
            <p style="margin:0 0 10px;font-size:0.94rem;line-height:1.6;">${promptText}</p>
            <div class="choice-list" id="resident-choices">${choicesHtml}</div>
            <div id="resident-reply-box" class="resident-reply-box ${alreadyDone ? '' : 'hidden'}">
              ${alreadyDone ? `<strong>${res.name}より：</strong>「${this.escapeHtml(doneMap[res.id].choiceLabel)}」を選んでくれたんだね。またいつでも考えが変わったら選び直せるよ。` : ''}
            </div>
          </div>

          <!-- おべんきょうお手伝いコーナー -->
          <div class="resident-study-box">
            <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
              <h3 style="margin:0;font-size:0.98rem;">🤝 ${res.name}のお手伝いクイズ（${isPreschool ? 'おれい あり' : 'お礼：+25コイン＆たまにりんご'}）</h3>
              <button type="button" class="btn btn-accent btn-sm" id="btn-start-study-help">🙋 ${isPreschool ? 'てつだってあげる！' : '手伝ってあげる！'}</button>
            </div>
            <div id="resident-study-area" class="hidden"></div>
          </div>

          <div class="resident-chat-section">
            <h3 style="margin:0 0 6px;font-size:0.96rem;">🗣️ ${res.name}と自由にお話しする</h3>
            <div class="chat-log" id="resident-chat-log" style="max-height:190px;">${renderChatHtml(history)}</div>
            <form class="chat-form" id="resident-chat-form" style="margin-top:8px;">
              <input type="text" id="resident-chat-input" class="chat-input" placeholder="${res.name}に話しかけてみよう…" maxlength="160" autocomplete="off" />
              <button type="submit" class="btn btn-primary">送る</button>
            </form>
            <div id="resident-safety-banner" class="safety-banner hidden"></div>
          </div>
        </div>
      `;

      // 初回読み上げ
      MMI.Voice.speak(`${greetText} ${alreadyDone ? '' : promptText}`, state.ageGroup, false, voiceOpts);

      const speakGreetBtn = container.querySelector('#btn-res-speak-greet');
      if (speakGreetBtn) {
        speakGreetBtn.addEventListener('click', () => {
          MMI.Voice.speak(`${greetText} ${promptText}`, state.ageGroup, true, voiceOpts);
        });
      }

      const openShopBtn = container.querySelector('#btn-res-open-shop');
      if (openShopBtn && callbacks && callbacks.onOpenShop) {
        openShopBtn.addEventListener('click', () => callbacks.onOpenShop());
      }
      const openDramaBtn = container.querySelector('#btn-res-open-drama');
      if (openDramaBtn && callbacks && callbacks.onOpenDrama) {
        openDramaBtn.addEventListener('click', () => callbacks.onOpenDrama());
      }

      // 選択肢にホバー／読み上げ対応
      container.querySelectorAll('.resident-choice-btn').forEach((btn) => {
        const ch = res.choices.find((c) => c.id === btn.dataset.choiceId);
        if (!ch) return;
        const spokenLabel = isYoung ? ch.labelEasy : ch.label;
        MMI.Voice.attachHoverSpeech(btn, spokenLabel, state.ageGroup, voiceOpts);

        btn.addEventListener('click', () => {
          const replyText = isYoung ? ch.replyEasy : ch.reply;
          const firstTime = !state.residentEventsDone || !state.residentEventsDone[res.id];

          if (!state.residentEventsDone) state.residentEventsDone = {};
          state.residentEventsDone[res.id] = {
            choiceId: ch.id,
            choiceLabel: spokenLabel,
            trait: ch.trait,
            axis: res.eriksonAxis,
            answeredAt: new Date().toLocaleDateString('ja-JP')
          };

          if (firstTime) {
            state.coins += 20;
            MMI.Sfx.unlock();
          } else {
            MMI.Sfx.catchNormal();
          }

          MMI.Storage.addActionLog(state, {
            category: `住人イベント（${res.name}）`,
            scene: res.eriksonAxis,
            choice: spokenLabel,
            detail: firstTime ? 'お礼 +20コイン' : '考えを更新'
          });
          MMI.Storage.saveState(state);

          const replyBox = container.querySelector('#resident-reply-box');
          if (replyBox) {
            replyBox.classList.remove('hidden');
            replyBox.innerHTML = `
              <div><strong>${res.name}：</strong>${this.escapeHtml(replyText)}</div>
              ${firstTime ? '<div style="margin-top:6px;font-weight:700;color:#2c7a5b;">🪙 お礼に 20コイン もらったよ！</div>' : ''}
            `;
          }

          MMI.Voice.speak(replyText, state.ageGroup, false, voiceOpts);
          if (callbacks && callbacks.onEventCompleted) {
            callbacks.onEventCompleted(res, firstTime);
          }
        });
      });

      // おべんきょうお手伝いクイズ
      const startStudyBtn = container.querySelector('#btn-start-study-help');
      const studyArea = container.querySelector('#resident-study-area');
      if (startStudyBtn && studyArea && MMI.StudyQuizzes) {
        const renderQuiz = () => {
          const byRes = MMI.StudyQuizzes[res.id] || MMI.StudyQuizzes.ganta;
          const pool = byRes[state.ageGroup] || byRes.elementary;
          const idxKey = `_quizIdx_${res.id}`;
          const idx = (state[idxKey] || 0) % pool.length;
          state[idxKey] = idx + 1;
          const q = pool[idx];

          studyArea.classList.remove('hidden');
          studyArea.innerHTML = `
            <div class="study-question-card">
              <p class="study-prompt"><strong>${res.name}：</strong>「${this.escapeHtml(q.prompt)}」</p>
              <div class="study-choices">
                ${q.choices.map((c, i) => `<button type="button" class="choice-btn study-choice-btn" data-qidx="${i}"><strong>${this.escapeHtml(c)}</strong></button>`).join('')}
              </div>
              <div id="study-feedback" class="study-feedback hidden"></div>
            </div>
          `;

          MMI.Voice.speak(q.prompt, state.ageGroup, false, voiceOpts);

          studyArea.querySelectorAll('.study-choice-btn').forEach((b) => {
            const cText = q.choices[Number(b.dataset.qidx)];
            MMI.Voice.attachHoverSpeech(b, cText, state.ageGroup, voiceOpts);

            b.addEventListener('click', () => {
              const picked = Number(b.dataset.qidx);
              const fb = studyArea.querySelector('#study-feedback');
              if (picked === q.answerIndex) {
                studyArea.querySelectorAll('.study-choice-btn').forEach((x) => { x.disabled = true; });
                b.classList.add('correct');
                state.coins += 25;
                state.stats.studyHelps = (state.stats.studyHelps || 0) + 1;

                let appleMsg = '';
                const gotApple = Math.random() < 0.35;
                if (gotApple) {
                  state.apples = (state.apples || 0) + 1;
                  appleMsg = ' ＋ 🍎りんご 1個';
                }

                MMI.Storage.addActionLog(state, {
                  category: `お手伝いクイズ（${res.name}）`,
                  scene: state.ageGroup,
                  choice: `「${cText}」で正解`,
                  detail: `お礼 +25コイン${appleMsg}`
                });
                MMI.Storage.saveState(state);
                MMI.Sfx.catchRare();

                if (fb) {
                  fb.classList.remove('hidden');
                  fb.className = 'study-feedback ok';
                  fb.innerHTML = `
                    <div><strong>${res.name}：</strong>${this.escapeHtml(q.praise)}</div>
                    <div style="margin-top:4px;font-weight:700;">🎁 お礼：🪙 +25コイン${appleMsg}</div>
                    <button type="button" class="btn btn-soft btn-sm" id="btn-next-study-quiz" style="margin-top:6px;">もう1もん手伝う</button>
                  `;
                  const nextBtn = fb.querySelector('#btn-next-study-quiz');
                  if (nextBtn) nextBtn.addEventListener('click', renderQuiz);
                }
                MMI.Voice.speak(q.praise, state.ageGroup, false, voiceOpts);
                if (callbacks && callbacks.onStudyCompleted) {
                  callbacks.onStudyCompleted(res, `+25コイン${appleMsg}`);
                }
              } else {
                MMI.Sfx.nibble();
                if (fb) {
                  fb.classList.remove('hidden');
                  fb.className = 'study-feedback hint';
                  fb.innerHTML = `<div>💡 <strong>ヒント：</strong>${this.escapeHtml(q.hint)}（もう一回えらんでみてね）</div>`;
                }
                MMI.Voice.speak(`おしいね。ヒントだよ。${q.hint}`, state.ageGroup, false, voiceOpts);
              }
            });
          });
        };

        startStudyBtn.addEventListener('click', renderQuiz);
      }

      // チャット内読み上げボタン
      const bindChatSpeakButtons = () => {
        container.querySelectorAll('[data-res-speak-text]').forEach((b) => {
          b.addEventListener('click', () => {
            MMI.Voice.speak(b.dataset.resSpeakText, state.ageGroup, true, voiceOpts);
          });
        });
      };
      bindChatSpeakButtons();

      // 自由チャット送信
      const chatForm = container.querySelector('#resident-chat-form');
      const chatInput = container.querySelector('#resident-chat-input');
      const chatLog = container.querySelector('#resident-chat-log');
      const safetyBanner = container.querySelector('#resident-safety-banner');

      if (chatForm && chatInput && chatLog) {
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
