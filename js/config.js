(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * Meet Me Island 3D 本格版 全体設定
   * ★ Gemini モデル名はここ1か所だけ変更すれば全体に反映されます
   */
  MMI.CONFIG = {
    GEMINI_MODEL: 'gemini-2.5-flash',
    GEMINI_TTS_MODEL: 'gemini-2.5-flash-preview-tts',
    GEMINI_ENDPOINT_BASE: 'https://generativelanguage.googleapis.com/v1beta/models',

    // キャラごとのGemini AI音声プリセット
    GEMINI_VOICES: {
      owl: 'Aoede',
      ganta: 'Charon',
      mike: 'Leda',
      haru: 'Puck',
      koharu: 'Kore',
      ren: 'Fenrir'
    },

    STORAGE_KEYS: {
      API_KEY: 'mmi_gemini_api_key',
      GAME_STATE: 'mmi_game_state_v3_real'
    },

    // 時間帯設定（3Dの空・光・星・ランタン・出やすい生き物が変化）
    TIME_SLOTS: [
      { id: 'morning', label: '☀️ あさ', skyHex: 0xa4e2ff, fogHex: 0xe8f8ff, sunHex: 0xfff8dc, sunIntensity: 0.96, hemiIntensity: 0.90, hint: 'チョウやあさの魚がげんき！花の水やりにもぴったりだよ。' },
      { id: 'noon', label: '🌤️ ひる', skyHex: 0x74cbff, fogHex: 0xd4f2ff, sunHex: 0xfff5d1, sunIntensity: 1.08, hemiIntensity: 0.94, hint: 'トンボやセミ、うみの魚がいっぱい！たからさがし日和だよ。' },
      { id: 'evening', label: '🌇 ゆうがた', skyHex: 0xf09369, fogHex: 0xf8c7a4, sunHex: 0xffb36b, sunIntensity: 0.88, hemiIntensity: 0.74, hint: 'ランタンがともり、めずらしい魚が海べに近づく時間だよ。' },
      { id: 'night', label: '🌙 よる', skyHex: 0x182747, fogHex: 0x223862, sunHex: 0xa5c8ff, sunIntensity: 0.56, hemiIntensity: 0.54, hint: '星空と灯台がきれいな夜。カブトムシや深海のレア魚が出やすいよ。' }
    ],

    // 主人公アバターの着せ替えオプション
    AVATAR_OPTIONS: {
      hairColors: [
        { id: 'brown', label: 'くりいろ', hex: '#5a3d2b', three: 0x5a3d2b },
        { id: 'black', label: 'くろかみ', hex: '#2b2d36', three: 0x2b2d36 },
        { id: 'caramel', label: 'キャラメル', hex: '#b67844', three: 0xb67844 },
        { id: 'navy', label: 'ネイビー', hex: '#394b78', three: 0x394b78 },
        { id: 'berry', label: 'ベリー', hex: '#9e476b', three: 0x9e476b }
      ],
      shirtColors: [
        { id: 'emerald', label: 'みどり', hex: '#3b9c79', three: 0x3b9c79 },
        { id: 'coral', label: 'コーラル', hex: '#e86f5c', three: 0xe86f5c },
        { id: 'sky', label: 'そらいろ', hex: '#4a90d9', three: 0x4a90d9 },
        { id: 'sun', label: 'ひまわり', hex: '#e8a838', three: 0xe8a838 },
        { id: 'lavender', label: 'ラベンダー', hex: '#7c6bc4', three: 0x7c6bc4 },
        { id: 'cream', label: 'クリーム', hex: '#e8d8be', three: 0xe8d8be }
      ],
      hatStyles: [
        { id: 'cap', label: '🧢 キャップ' },
        { id: 'straw', label: '👒 むぎわら' },
        { id: 'beret', label: '🎨 ベレーぼう' },
        { id: 'ribbon', label: '🎀 リボン' },
        { id: 'none', label: '✨ なし' }
      ],
      hatColors: [
        { id: 'orange', label: 'オレンジ', hex: '#f27f5c', three: 0xf27f5c },
        { id: 'mint', label: 'ミント', hex: '#47b39c', three: 0x47b39c },
        { id: 'pink', label: 'さくら', hex: '#ec7ba3', three: 0xec7ba3 },
        { id: 'navy', label: 'ネイビー', hex: '#3a527a', three: 0x3a527a },
        { id: 'yellow', label: 'きいろ', hex: '#f0be43', three: 0xf0be43 }
      ],
      bagColors: [
        { id: 'tan', label: 'キャメル', hex: '#c78a4b', three: 0xc78a4b },
        { id: 'red', label: 'あか', hex: '#d95b5b', three: 0xd95b5b },
        { id: 'teal', label: 'あおみどり', hex: '#3a8f85', three: 0x3a8f85 },
        { id: 'navy', label: 'こんいろ', hex: '#3b4f78', three: 0x3b4f78 }
      ]
    },

    // 強みが見つかると3Dの島に建つ成長ランドマーク（企画書の「島が育つ」体験）
    ISLAND_LANDMARKS: [
      {
        id: 'flower_garden',
        strengthId: 'kindness',
        emoji: '🌷',
        nameEasy: 'にじいろの はなばたけ',
        name: '虹色の花畑＆ガゼボ',
        descEasy: 'やさしい きもちが みつかると、しまに きれいな はなばたけが さくよ！',
        desc: '分かち合う優しさが見つかることで、島に色とりどりの花畑とガゼボが誕生します。'
      },
      {
        id: 'lighthouse',
        strengthId: 'perseverance',
        emoji: '🗼',
        nameEasy: 'うみべの しろい とうだい',
        name: '海辺の白い灯台',
        descEasy: 'あきらめずに がんばる ちからが みつかると、よるに ひかる とうだいが たつよ！',
        desc: '粘り強さが見つかることで、夜の海をやさしく照らす回転ライト付きの灯台が建ちます。'
      },
      {
        id: 'fountain_plaza',
        strengthId: 'planning',
        emoji: '⛲',
        nameEasy: 'みんなの ふんすいひろば',
        name: 'みんなの噴水広場',
        descEasy: 'コツコツ かんがえる ちからが みつかると、しまの まんなかに ふんすいが できるよ！',
        desc: '計画力が見つかることで、住人たちも集まる心地よい噴水広場が整います。'
      },
      {
        id: 'observatory',
        strengthId: 'careful_observe',
        emoji: '🔭',
        nameEasy: 'ほしぞらの てんぼうだい',
        name: '星空の展望台',
        descEasy: 'よくみる ちからが みつかると、ほしや うみを ながめる てんぼうだいが たつよ！',
        desc: '観察力が見つかることで、島の景色や夜空をじっくり眺められる展望台が建ちます。'
      },
      {
        id: 'festival_stage',
        strengthId: 'courage',
        emoji: '🏮',
        nameEasy: 'しまの おまつり ひろば',
        name: '島のお祭り広場＆やぐら',
        descEasy: 'チャレンジする ちからが みつかると、たのしい おまつり ひろばが できるよ！',
        desc: '挑戦心が見つかることで、提灯が揺れるにぎやかなお祭り広場が完成します。'
      }
    ],

    // 島のたからさがし（探検）で発見できる宝物
    TREASURE_POOL: [
      { id: 'ancient_shell', name: 'いにしえの貝がら', emoji: '🐚', value: 28, rarity: 'normal', desc: '耳をあてると、むかしの海の波の音がきこえるきれいな貝がら。' },
      { id: 'sea_glass', name: 'エメラルドの海ガラス', emoji: '💎', value: 34, rarity: 'normal', desc: '長いあいだ波にみがかれて、まるく透きとおった宝もの。' },
      { id: 'old_compass', name: '冒険家の古いコンパス', emoji: '🧭', value: 46, rarity: 'rare', desc: 'どんな霧の日でも進む方向をそっと教えてくれるふしぎな羅針盤。' },
      { id: 'star_fragment', name: 'ながれぼしのかけら', emoji: '🌠', value: 55, rarity: 'rare', desc: '夜になるとほのかに光る、流れ星のおくりもの。' },
      { id: 'amber_leaf', name: '光のこはく', emoji: '🟠', value: 65, rarity: 'rare', desc: 'おおむかしの葉っぱが閉じこめられた、あたたかい色の宝石。' },
      { id: 'time_capsule', name: '思い出のタイムカプセル', emoji: '⏳', value: 90, rarity: 'super_rare', desc: 'むかしの島の住人が「未来の友だちへ」と残した大切な宝ばこ！' }
    ],

    // 花壇で育てる花の種
    FLOWER_SEEDS: [
      { id: 'tulip', name: 'チューリップの種', flowerName: 'チューリップ', emoji: '🌷', cost: 10, sellPrice: 24, colorHex: 0xff7aa2, waterNeed: 2 },
      { id: 'sunflower', name: 'ひまわりの種', flowerName: 'ひまわり', emoji: '🌻', cost: 14, sellPrice: 32, colorHex: 0xffcf40, waterNeed: 2 },
      { id: 'suzuran', name: 'すずらんの種', flowerName: 'すずらん', emoji: '🤍', cost: 18, sellPrice: 40, colorHex: 0xf4f9ff, waterNeed: 3 },
      { id: 'rainbow_rose', name: 'にじいろバラの種', flowerName: 'にじいろバラ', emoji: '🌹', cost: 28, sellPrice: 68, colorHex: 0xc084fc, waterNeed: 3 }
    ],

    // 企画書のライフスキル体験ドラマ（遊びの合間・島イベントで体験）
    LIFE_DRAMAS: [
      {
        id: 'fishing_spot_conflict',
        skill: 'アンガーマネジメント・対人関係',
        skillEasy: 'おこる きもちの あつかい・ゆずりあい',
        characterId: 'ganta',
        titleEasy: 'さんばしで 場所がかさなったとき',
        title: '釣り場が重なったときの対応（アンガーマネジメント）',
        sceneEasy: 'さんばしで つりを しようとしたら、おなじ ばしょに 先に きた じゅうにんが「ここは ぼくが つかうよ！」と いったよ。ちょっと モヤッとしたとき、どうする？',
        scene: '絶好の釣り場でウキを投げようとした瞬間、別の住人が「今日はここを使いたいんだ」と割り込んできた。ちょっとイラッとしたとき、君はどう動く？',
        choices: [
          {
            id: 'breathe_and_talk',
            labelEasy: 'ひとこきゅう おいて「いっしょに ならんで つらない？」と はなす',
            label: '一呼吸おいて「少し離れて一緒に釣ろうか」と話し合う',
            descEasy: 'すぐ おこらずに おたがい いい ほうほうを さがすよ',
            desc: '怒りを落ち着かせてから建設的に提案する選び方',
            replyEasy: 'ひとこきゅう おいて やさしく 提案してくれたんだね。おかげで どちらも 気持ちよく 釣りができたよ！',
            reply: 'すぐ感情的に返さず、一呼吸おいて二人とも納得できる提案をしてくれたね。怒りを上手にコントロールできる素敵な対応だよ！',
            trait: 'anger_calm',
            reward: 25
          },
          {
            id: 'express_feeling',
            labelEasy: '「ぼくも ここで つりたかったんだ」と やさしく つたえる',
            label: '「自分もここで釣りたかったんだ」と落ち着いて気持ちを伝える',
            descEasy: 'がまんしすぎず、でも きつい いいかたは しないよ',
            desc: '自分の気持ちを誠実に言葉にする（アサーション）選び方',
            replyEasy: 'ちゃんと じぶんの きもちを おちついて 伝えてくれてありがとう。「じゃあ こうたいで つろう！」って 決まったよ。',
            reply: '我慢しすぎず、攻撃的にもならず、自分の気持ちを丁寧に言葉にできたね。相手も気づいて交代で使うことになったよ！',
            trait: 'anger_assert',
            reward: 25
          },
          {
            id: 'yield_spot',
            labelEasy: '「いいよ、どうぞ」と ゆずって べつの ばしょを さがす',
            label: '「いいよ」と譲って、別の穴場スポットを探してみる',
            descEasy: 'けんかを さけて あたらしい ばしょに チャレンジするよ',
            desc: '柔軟に気持ちを切り替えて新しい場所を探す選び方',
            replyEasy: 'やさしく ゆずってくれたんだね。べつの ばしょを さがしたら、じつは そこも よく つれる 穴場だったよ！',
            reply: 'すっと譲って新しい場所に切り替えられる柔軟さがすごいね。思わぬ穴場を見つけるきっかけにもなったよ！',
            trait: 'kindness_yield',
            reward: 22
          },
          {
            id: 'say_blunt',
            labelEasy: '「さきに きたのは ぼくだよ！」と はっきり いいかえす',
            label: '「先に準備していたのは自分だよ」とハッキリ主張する',
            descEasy: 'ルールや じゅんばんを まもってほしい きもちを だすよ',
            desc: '公正さやルールを大切にして自分の立場を守る選び方',
            replyEasy: '「じゅんばんは だいじだよね」って おたがいに ルールを かくにんできたよ。つぎは 深呼吸してから 伝えると もっと 伝わりやすいかもね！',
            reply: 'ルールや順番を守りたい気持ちはとても大事だね。そのうえで少しトーンをやわらげると、相手にもっと届きやすくなるよ！',
            trait: 'courage_fair',
            reward: 20
          }
        ]
      },
      {
        id: 'festival_mediation',
        skill: '対人関係・もめ事の仲裁',
        skillEasy: 'ともだちの いけんを まとめる',
        characterId: 'ren',
        titleEasy: 'おまつりの かざりで いけんが わかれた！',
        title: '島のお祭り準備：意見が割れたときの仲裁',
        sceneEasy: 'しまの おまつりで、ミケは「にぎやかな 音楽コーナーがいい！」、コハルは「ゆっくり お花をみる コーナーがいい！」と いけんが わかれちゃった。きみなら どうまとめる？',
        scene: '島のお祭り準備で、ミケは「にぎやかなステージにしたい」、コハルは「落ち着いて花を楽しめる空間にしたい」と意見が対立している。間に入るならどうする？',
        choices: [
          {
            id: 'split_zones',
            labelEasy: '「にぎやかエリア」と「ゆっくりエリア」を りょうほう つくる',
            label: '「にぎやかエリア」と「ゆったり花エリア」を両方つくる提案をする',
            descEasy: 'ふたりの いいところを ぜんぶ いかす アイデアだよ',
            desc: '対立を統合して新しい解決策を生み出す選び方',
            replyEasy: 'わあ、どっちも かなう すばらしい アイデアだね！ミケも コハルも にっこり うなずいたよ。',
            reply: '「どちらか片方」ではなく、両方の良さを活かすアイデアだね！みんなが楽しめる発想力がすごく頼もしいよ。',
            trait: 'mediate_creative',
            reward: 30
          },
          {
            id: 'listen_both',
            labelEasy: 'まず ふたりの「なぜ それにしたいか」を じっくり きく',
            label: 'まず二人がそれぞれ大事にしたい理由を順番にじっくり聴く',
            descEasy: 'みんなの きもちを わかってから いっしょに きめるよ',
            desc: '傾聴して安心感をつくるファシリテーター型の選び方',
            replyEasy: 'しっかり はなしを きいてもらえて、ふたりとも おちついたよ。「みんなに 楽しんでほしい気持ちは同じだね」って気づけたんだ。',
            reply: 'まず双方の思いを丁寧に聴いたことで、二人の気持ちがほぐれたね。安心できる場をつくれるのは大きな強みだよ！',
            trait: 'mediate_listen',
            reward: 30
          },
          {
            id: 'vote_fair',
            labelEasy: 'しまの みんなに きいて じゅんばんや わりあいを きめる',
            label: '島の住人みんなにアンケートして、納得できる決め方にする',
            descEasy: 'みんなが なっとくできる ルールで きめるよ',
            desc: '公平なプロセスで合意形成する選び方',
            replyEasy: 'みんなの 意見を あつめたら、時間わりで どちらも 楽しめることになったよ！公平な進め方がじょうずだね。',
            reply: '感情に流されず、みんなが納得できる手順を考えたね。グループをまとめるときにとても頼りになる進め方だよ！',
            trait: 'planning_fair',
            reward: 28
          }
        ]
      },
      {
        id: 'tough_day_recovery',
        skill: '気持ちのコントロール・回復力',
        skillEasy: 'うまくいかない日の きもちの きりかえ',
        characterId: 'haru',
        titleEasy: 'うまくいかない日の すごしかた',
        title: '失敗が続いたときの気持ちの切り替え（レジリエンス）',
        sceneEasy: 'きょうは さかなにも むしにも なんかいも にげられちゃって、ちょっと しょんぼり…。そんなとき、きみなら どうする？',
        scene: '何をやってもうまくいかず、少し落ち込んでしまった日。こんなとき、君はどうやって自分の気持ちと付き合う？',
        choices: [
          {
            id: 'take_walk',
            labelEasy: 'うみべを のんびり さんぽして しんこきゅうする',
            label: '一度手を止めて海辺を散歩し、深呼吸してリセットする',
            descEasy: 'むりせず きもちを やわらげてから また すすむよ',
            desc: 'セルフケアでコンディションを整える選び方',
            replyEasy: 'そうだね、ちょっと かぜに あたると こころが 軽くなるよね。じぶんを いたわれるのは すてきな力だよ。',
            reply: 'うまくいかないときほど一度立ち止まって整えるのって大事だよね。自分の心の扱い方をよく知っているね！',
            trait: 'emotion_care',
            reward: 25
          },
          {
            id: 'talk_friend',
            labelEasy: 'だれかに「きょうは くやしかったな」と はなしてみる',
            label: '住人や友達に「今日はちょっと悔しかった」と素直に話す',
            descEasy: 'ひとりで かかえこまずに きもちを ことばにするよ',
            desc: '気持ちを言葉にして誰かと共有する選び方',
            replyEasy: 'ことばに して はなすと、すこし スッキリするよね。いつでも ぼくが 聞くからね！',
            reply: '落ち込んだ気持ちを隠さず言葉にできるのは強さだよ。誰かに話せることで、また前を向く力がわいてくるね。',
            trait: 'emotion_share',
            reward: 25
          },
          {
            id: 'small_win',
            labelEasy: 'ちいさく できそうなことから 1つだけ やってみる',
            label: 'ハードルを下げて「確実にできそうな小さな1つ」だけ試す',
            descEasy: 'ちいさな「できた！」から げんきを とりもどすよ',
            desc: '小さな成功体験を積み直して回復する選び方',
            replyEasy: 'おおっ、ちいさな「できた！」を つくると、また やるきが もどってくるよね！すごく いい 工夫だよ。',
            reply: '一気に取り戻そうとせず、小さな一歩から立て直すのはすごく実践的な切り替え方だね！',
            trait: 'emotion_step',
            reward: 25
          }
        ]
      },
      {
        id: 'digital_rumor',
        skill: 'デジタルリテラシー・情報を見分ける力',
        skillEasy: 'うわさや じょうほうを たしかめる力',
        characterId: 'owl',
        titleEasy: 'しまの けいじばんの ふしぎな うわさ',
        title: '島の掲示板のうわさ話：情報を見分ける（デジタルリテラシー）',
        sceneEasy: 'しまの けいじばんに「いますぐ コインを ぜんぶ うめると 10ばいに なるよ！みんなに ひろめて！」と かいてあったよ。きみなら どうする？',
        scene: '島の掲示板に「今だけ！全財産を預けると明日10倍になる裏ワザ！すぐみんなに広めて！」という怪しい書き込みがあった。君ならどう判断する？',
        choices: [
          {
            id: 'verify_source',
            labelEasy: 'すぐ しんじずに、ホーはかせや みんなに たしかめる',
            label: 'すぐ信じたり広めたりせず、信頼できる人や公式情報に確認する',
            descEasy: 'うますぎる はなしは ひとまず たちどまって たしかめるよ',
            desc: '事実確認（ファクトチェック）を優先する選び方',
            replyEasy: 'すばらしい 判断だね！「うますぎる はなし」や「いそがせる はなし」は、まず たしかめるのが とても だいじなんだよ。',
            reply: '完璧な対応だね！「今だけ」「すぐ広めて」と焦らせる情報ほど、一度立ち止まって確認する力が自分も仲間も守ってくれるよ。',
            trait: 'digital_safe',
            reward: 30
          },
          {
            id: 'ignore_no_share',
            labelEasy: 'あやしいから そっとしておいて、だれにも ひろめない',
            label: '怪しいと感じたら反応せず、拡散もしないでおく',
            descEasy: 'たしかでない ことは ひろめないように きをつけるよ',
            desc: '不確かな情報の拡散を防ぐ慎重な選び方',
            replyEasy: 'うん、よく 気づいたね！たしかでない ことを ひろめないだけでも、しまの みんなを まもることに つながるんだよ。',
            reply: '冷静に見送れたね。怪しい情報に反応しない・広めないのは、ネット社会でとても大切な身を守る力だよ。',
            trait: 'digital_calm',
            reward: 28
          },
          {
            id: 'warn_friends',
            labelEasy: '「あやしいかも」と ほごしゃや ホーはかせに しらせる',
            label: '他の人が困らないように、大人や案内役に知らせて相談する',
            descEasy: 'ひとりで かかえこまずに まわりも まもるよ',
            desc: '周囲の安全も考えて信頼できる大人に共有する選び方',
            replyEasy: 'ありがとう！しらせてくれたおかげで、ほかの みんなも あんしんして すごせるよ。やさしい 気くばりだね！',
            reply: '自分だけでなく他の人の安全も考えて知らせてくれたんだね。信頼できる大人や管理者に共有できるのはとても頼もしい力だよ！',
            trait: 'digital_protect',
            reward: 30
          }
        ]
      }
    ],

    // 順番に遊べるミニミッション（クリアでボーナスコイン）
    MISSIONS: [
      { id: 'm1', titleEasy: 'さかなを 1ぴき つってみよう', title: '魚を1匹つってみよう', reward: 25, check: (s) => s.stats.fishSuccess >= 1 },
      { id: 'm2', titleEasy: 'むしを 1ぴき つかまえよう', title: '虫を1匹つかまえよう', reward: 25, check: (s) => s.stats.bugSuccess >= 1 },
      { id: 'm3', titleEasy: 'しまの じゅうにんに 1かい はなしかけよう', title: '島の住人に1回話しかけてみよう', reward: 30, check: (s) => Object.keys(s.residentEventsDone || {}).length >= 1 },
      { id: 'm3b', titleEasy: 'たからさがしで キラキラを 1こ みつけよう', title: '島のキラキラした宝ものを1つ発見しよう', reward: 35, check: (s) => (s.stats.treasuresFound || 0) >= 1 },
      { id: 'm3c', titleEasy: 'おみせで かいもの か ちょきんを してみよう', title: 'にじいろマーケットでお買い物かお金体験をしよう', reward: 35, check: (s) => (s.stats.shopActions || 0) >= 1 },
      { id: 'm4', titleEasy: 'じゅうにんの おてつだいを 1かい しよう', title: '住人の「おべんきょうお手伝い」を1回クリアしよう', reward: 35, check: (s) => (s.stats.studyHelps || 0) >= 1 },
      { id: 'm4b', titleEasy: 'しまの はなだんで おはなを 1つ そだてよう', title: '花壇に種をまいて花を咲かせよう', reward: 40, check: (s) => (s.stats.flowersGrown || 0) >= 1 },
      { id: 'm4c', titleEasy: 'しまの そうだんドラマに 1かい こたえよう', title: '島のライフスキル相談イベントを1回体験しよう', reward: 40, check: (s) => Object.keys(s.dramasDone || {}).length >= 1 },
      { id: 'm5', titleEasy: 'そーっと ちかづいて むしを とろう', title: 'そーっと近づいて虫をつかまえよう', reward: 35, check: (s) => s.stats.sneakCatches >= 1 },
      { id: 'm6', titleEasy: 'ホーはかせと ふりかえって しまを そだてよう', title: 'ホー博士と振り返って島にランドマークを1つ建てよう', reward: 50, check: (s) => (s.zukanPages || []).length >= 1 },
      { id: 'm7', titleEasy: 'きを ゆらして 落ちてきたものを ひろおう', title: '手ぶらで木を1回ゆらしてみよう', reward: 30, check: (s) => s.stats.treeShakes >= 1 },
      { id: 'm8', titleEasy: '✨レアな いきものを 1ぴき みつけよう', title: '✨レア以上の生き物を1匹つかまえよう', reward: 50, check: (s) => (s.stats.rareFishCaught + s.stats.rareBugCaught) >= 1 },
      { id: 'm9', titleEasy: 'できることを 1つ ふやしてみよう', title: '道具や橋を1つ解放してみよう', reward: 45, check: (s) => (s.unlocks || []).length >= 1 },
      { id: 'm10', titleEasy: '5にんの じゅうにん ぜんいんと なかよくなろう', title: '5人の住人全員のイベントに答えよう', reward: 70, check: (s) => Object.keys(s.residentEventsDone || {}).length >= 5 },
      { id: 'm11', titleEasy: '🌈ちょうレアを 1ぴき つかまえよう！', title: '🌈ちょうレアの生き物を1匹つかまえよう！', reward: 100, check: (s) => s.stats.superRareCaught >= 1 }
    ],

    // エリクソンの心理社会的発達段階＆年齢別の自然な言葉づかい設定
    AGE_GROUPS: {
      preschool: {
        id: 'preschool',
        label: '年中・年長さん',
        themeClass: 'theme-preschool',
        eriksonStage: '幼児期（自主性 vs 罪悪感）',
        guidanceFocus: '漢字は使わず、ひらがなとカタカナだけで、みじかくやさしい言葉にする。「とくいなこと」「これから のびるところ」を温かく伝え、やってみる楽しさをほめる。',
        ui: {
          brandSub: 'あそびながら じぶんの いいところを みつける しま',
          unlockBtn: '🔨 できることを ふやす',
          zukanBtn: '📖 ずかん',
          typeBtn: '🃏 じぶんカード',
          settingsBtn: '⚙️ せってい',
          owlBtn: '🦉 ホーはかせ',
          logsBtn: '📝 きろく',
          toolRod: '🎣 つりざお',
          toolNet: '🥅 むしあみ',
          toolHand: '🖐️ てぶら',
          goodTitle: 'とくいな こと（いいところ）',
          weakTitle: 'ちょっと にがて・これから のびるところ',
          evidenceTitle: 'あそびで みえた こと',
          missionTitle: 'おうちでも やってみよう',
          reflectBtn: '✨ きょうの あそびを ふりかえる',
          zukanStrengthTab: '🌟 とくいな こと',
          zukanCreatureTab: '🐟🦋 さかなと むし',
          zukanTreasureTab: '🧭 たからもの',
          guideInit: 'つり・むしとり・たからさがし・おみせ・おはなそだて…すきなことから あそんでみよう！',
          walkGuide: '🚶 やじるし / クリックで あるく ／ Shiftで そーっと ／ Spaceで つかう'
        }
      },
      elementary: {
        id: 'elementary',
        label: '小学生',
        themeClass: 'theme-elementary',
        eriksonStage: '学童期（勤勉性 vs 劣等感）',
        guidanceFocus: 'むずかしい漢字はさけて読みやすくする。「とくいなところ」「これからのびるところ」に分けて、がんばりや工夫を具体的に伝える。',
        ui: {
          brandSub: 'あそびながら 自分の強みと島を育てるゲーム',
          unlockBtn: '🔨 できることを ふやす',
          zukanBtn: '📖 ずかん',
          typeBtn: '🃏 じぶんカード',
          settingsBtn: '⚙️ せってい',
          owlBtn: '🦉 ホー博士',
          logsBtn: '📝 きろく',
          toolRod: '🎣 つりざお',
          toolNet: '🥅 むしあみ',
          toolHand: '🖐️ 手ぶら',
          goodTitle: 'とくいな ところ（強み）',
          weakTitle: 'ちょっと にがて・これから のびるところ',
          evidenceTitle: 'あそびから 見えた きっかけ',
          missionTitle: '日常でためす ミニチャレンジ',
          reflectBtn: '✨ 今日のあそびを ふりかえる',
          zukanStrengthTab: '🌟 じぶんの強み',
          zukanCreatureTab: '🐟🦋 生き物ずかん',
          zukanTreasureTab: '🧭 たからずかん',
          guideInit: '釣り・虫取り・たからさがし・おみせ・花づくり・住人との相談まで自由に遊べるよ！強みが見つかると島も育つよ。',
          walkGuide: '🚶 ↑↓←→ / クリックで歩く ／ Shiftでそーっと ／ Spaceでアクション'
        }
      },
      junior: {
        id: 'junior',
        label: '中学生',
        themeClass: 'theme-junior',
        eriksonStage: '青年期前期（自分らしさの探索）',
        guidanceFocus: '自然で落ち着いた口調で、「強み・得意なところ」と「伸びしろ」を整理し、自分の選び方や価値観に気づける問いかけをする。',
        ui: {
          brandSub: '選択から自分の強みと島が広がるライフシミュレーション',
          unlockBtn: '🔨 できることを増やす',
          zukanBtn: '📖 図鑑',
          typeBtn: '🃏 タイプカード',
          settingsBtn: '⚙️ 設定',
          owlBtn: '🦉 ホー博士',
          logsBtn: '📝 きろく',
          toolRod: '🎣 釣りざお',
          toolNet: '🥅 虫あみ',
          toolHand: '🖐️ 手ぶら',
          goodTitle: '強み・得意なところ',
          weakTitle: 'ちょっと苦手な傾向・伸びしろ',
          evidenceTitle: '行動から見えた根拠',
          missionTitle: '日常で試せる小さなミッション',
          reflectBtn: '✨ 今日の遊び方をふりかえる',
          zukanStrengthTab: '🌟 じぶんの強み',
          zukanCreatureTab: '🐟🦋 生き物図鑑',
          zukanTreasureTab: '🧭 宝もの図鑑',
          guideInit: '釣り・虫取り・宝探し・お店経営・花づくり・住人相談を体験してみよう。振り返るたびに島の景色も育ちます。',
          walkGuide: '🚶 ↑↓←→ / クリックで歩く ／ Shiftでそーっと歩き ／ Spaceでアクション'
        }
      },
      high: {
        id: 'high',
        label: '高校生',
        themeClass: 'theme-high',
        eriksonStage: '青年期（アイデンティティ vs 役割混乱）',
        guidanceFocus: '対等であたたかい言葉づかいで、「強み・得意な面」と「伸ばせる視点」を言語化し、行動にある価値観を一緒に整理する。',
        ui: {
          brandSub: '選択から自分の強みをことばにする島',
          unlockBtn: '🔨 できることを増やす',
          zukanBtn: '📖 図鑑',
          typeBtn: '🃏 タイプカード',
          settingsBtn: '⚙️ 設定',
          owlBtn: '🦉 ホー博士',
          logsBtn: '📝 記録',
          toolRod: '🎣 釣りざお',
          toolNet: '🥅 虫あみ',
          toolHand: '🖐️ 手ぶら',
          goodTitle: '強み（得意な面）',
          weakTitle: '苦手な傾向・これから伸ばせる視点',
          evidenceTitle: 'プレイ行動の根拠',
          missionTitle: '日常で試せる小さなミッション',
          reflectBtn: '✨ 今日の行動をふりかえる',
          zukanStrengthTab: '🌟 自分の強み',
          zukanCreatureTab: '🐟🦋 生き物図鑑',
          zukanTreasureTab: '🧭 宝もの図鑑',
          guideInit: '探索・釣り・虫取り・マーケットの投資判断・住人との対話を通じて、自分の判断軸や強みが島の成長として現れます。',
          walkGuide: '🚶 ↑↓←→ / クリックで移動 ／ Shiftでそーっと移動 ／ Spaceでアクション'
        }
      }
    },

    RARITY_META: {
      normal: { key: 'normal', label: 'ノーマル', badge: '⭐ ノーマル', color: '#4d7c6f' },
      rare: { key: 'rare', label: 'レア！', badge: '✨ レア！！', color: '#d97706' },
      super_rare: { key: 'super_rare', label: 'ちょうレア！！！', badge: '🌈 ちょうレア！！！', color: '#c026d3' }
    },

    // 段階的に増える道具・エリア解放
    UNLOCKS: [
      {
        id: 'rod_lv2',
        order: 1,
        name: 'じょうぶな つりざお',
        emoji: '🎣',
        cost: 40,
        category: 'どうぐ',
        desc: '糸が切れにくくなり、レアな魚に出会いやすくなります。',
        effectText: 'つりやすさUP・レア魚UP'
      },
      {
        id: 'net_lv2',
        order: 2,
        name: 'おおきな むしあみ',
        emoji: '🥅',
        cost: 40,
        category: 'どうぐ',
        desc: '網が広くなり、虫に気づかれにくくなります。',
        effectText: 'つかまえやすさUP・逃げられにくい'
      },
      {
        id: 'east_bridge',
        order: 3,
        name: 'ひがしの はしを かける',
        emoji: '🌉',
        cost: 70,
        category: 'あたらしい場所',
        desc: '橋をなおして「ひみつの岬」へ！ジンベエザメやシーラカンスが泳ぎます。',
        effectText: '「ひみつの岬」＆ちょうレア魚解放'
      },
      {
        id: 'north_grove',
        order: 4,
        name: 'きたの おおきな木への みち',
        emoji: '🌸',
        cost: 90,
        category: 'あたらしい場所',
        desc: '丘の奥の「きらめきの大樹」へ！オオクワガタやヘラクレスに出会えます。',
        effectText: '「きらめきの大樹」＆ちょうレア虫解放'
      },
      {
        id: 'master_gear',
        order: 5,
        name: 'きんいろの どうぐセット',
        emoji: '✨',
        cost: 140,
        category: 'スペシャル',
        desc: '島いちばんの金色の竿＆網！ちょうレアとの出会いが大きく広がります。',
        effectText: 'つり＆虫取りのレア率・操作性が最大'
      }
    ],

    // 実在する本物の魚（全12種）
    FISH_POOL: [
      { id: 'aji', name: 'アジ', emoji: '🐟', rarity: 'normal', price: 15, minCm: 18, maxCm: 32, shadowScale: 0.88, windowMs: 1250, fightPower: 0.34, area: 'any', bestTime: 'any', trivia: '群れで泳ぐ身近な魚。体のよこにかたいウロコ（ぜいご）があります。' },
      { id: 'shirogisu', name: 'シロギス', emoji: '🐟', rarity: 'normal', price: 14, minCm: 14, maxCm: 26, shadowScale: 0.8, windowMs: 1300, fightPower: 0.30, area: 'any', bestTime: 'morning', trivia: '砂浜の近くにすむ魚。透きとおるような白い体がきれいです。' },
      { id: 'kusafugu', name: 'クサフグ', emoji: '🐡', rarity: 'normal', price: 18, minCm: 12, maxCm: 22, shadowScale: 0.85, windowMs: 1180, fightPower: 0.38, area: 'any', bestTime: 'noon', trivia: 'びっくりするとお腹に水や空気を入れてまるくふくらみます。' },
      { id: 'hirame', name: 'ヒラメ', emoji: '🐠', rarity: 'normal', price: 24, minCm: 35, maxCm: 65, shadowScale: 1.15, windowMs: 1150, fightPower: 0.44, area: 'any', bestTime: 'any', trivia: '砂の中に隠れて獲物を待つ名人。お腹を下にすると左側に目があります。' },
      { id: 'suzuki', name: 'スズキ', emoji: '🐟', rarity: 'normal', price: 26, minCm: 48, maxCm: 82, shadowScale: 1.25, windowMs: 1080, fightPower: 0.48, area: 'any', bestTime: 'evening', trivia: '大きくなるとセイゴ→フッコ→スズキと名前が変わる「出世魚」です。' },

      { id: 'madai', name: 'マダイ', emoji: '🐠', rarity: 'rare', price: 44, minCm: 42, maxCm: 75, shadowScale: 1.38, windowMs: 880, fightPower: 0.62, area: 'any', bestTime: 'morning', trivia: 'おめでたい魚として有名。美しい桜色の体と青い星模様がとくちょうです。' },
      { id: 'sake', name: 'サケ', emoji: '🐟', rarity: 'rare', price: 46, minCm: 55, maxCm: 82, shadowScale: 1.45, windowMs: 860, fightPower: 0.66, area: 'any', bestTime: 'noon', trivia: '川で生まれて海へ旅立ち、においをたよりに生まれた川へ戻ってきます。' },
      { id: 'aoriika', name: 'アオリイカ', emoji: '🦑', rarity: 'rare', price: 48, minCm: 28, maxCm: 48, shadowScale: 1.22, windowMs: 830, fightPower: 0.64, area: 'any', bestTime: 'evening', trivia: '気分や周りの景色に合わせて、体の色をすばやく変えることができます。' },
      { id: 'kumanomi', name: 'クマノミ', emoji: '🐠', rarity: 'rare', price: 42, minCm: 8, maxCm: 14, shadowScale: 0.72, windowMs: 840, fightPower: 0.56, area: 'any', bestTime: 'noon', trivia: '毒のあるイソギンチャクの中で暮らして、敵から身を守ります。' },

      { id: 'ryuguu', name: 'リュウグウノツカイ', emoji: '🐉', rarity: 'super_rare', price: 115, minCm: 280, maxCm: 520, shadowScale: 1.9, windowMs: 650, fightPower: 0.86, area: 'cape', bestTime: 'night', trivia: '深い海にすむ長い銀色の魚。赤いトサカのような背びれが神秘的です。' },
      { id: 'jinbeezame', name: 'ジンベエザメ', emoji: '🦈', rarity: 'super_rare', price: 130, minCm: 450, maxCm: 900, shadowScale: 2.15, windowMs: 620, fightPower: 0.90, area: 'cape', bestTime: 'evening', trivia: '世界で一番大きな魚。性格はおだやかで小さなプランクトンを食べます。' },
      { id: 'coelacanth', name: 'シーラカンス', emoji: '🐟', rarity: 'super_rare', price: 140, minCm: 130, maxCm: 195, shadowScale: 1.8, windowMs: 600, fightPower: 0.92, area: 'cape', bestTime: 'night', trivia: '恐竜の時代からほとんど姿が変わっていない「生きた化石」とよばれる魚です。' }
    ],

    // 実在する本物の虫（全12種）
    BUG_POOL: [
      { id: 'monshiro', name: 'モンシロチョウ', emoji: '🦋', rarity: 'normal', price: 14, minMm: 42, maxMm: 56, color: 0xfff8dc, kind: 'fly', alertDist: 3.0, spookRate: 0.45, area: 'any', bestTime: 'morning', trivia: 'キャベツなどの葉っぱが大好き。春から秋までよく見かける身近なチョウです。' },
      { id: 'nanahoshi', name: 'ナナホシテントウ', emoji: '🐞', rarity: 'normal', price: 15, minMm: 7, maxMm: 9, color: 0xe63946, kind: 'tree', alertDist: 2.7, spookRate: 0.38, area: 'any', bestTime: 'morning', trivia: '背中に7つの黒い点があります。植物につくアブラムシを食べてくれる味方です。' },
      { id: 'tonosama', name: 'トノサマバッタ', emoji: '🦗', rarity: 'normal', price: 16, minMm: 45, maxMm: 68, color: 0x70c14b, kind: 'ground', alertDist: 3.3, spookRate: 0.52, area: 'any', bestTime: 'noon', trivia: '強い後ろあしで、自分の体の何十倍もの距離をジャンプできます。' },
      { id: 'shiokara', name: 'シオカラトンボ', emoji: '🪰', rarity: 'normal', price: 18, minMm: 48, maxMm: 58, color: 0x38bdf8, kind: 'fly', alertDist: 3.4, spookRate: 0.54, area: 'any', bestTime: 'noon', trivia: '大人のオスは体が水色の粉でおおわれます。メスは黄色く「ムギワラトンボ」とも呼ばれます。' },
      { id: 'aburazemi', name: 'アブラゼミ', emoji: '🪲', rarity: 'normal', price: 18, minMm: 52, maxMm: 62, color: 0x8b5a2b, kind: 'tree', alertDist: 3.2, spookRate: 0.55, area: 'any', bestTime: 'noon', trivia: '「ジージリジリ…」と油で揚げるような声で鳴きます。茶色い羽がとくちょうです。' },

      { id: 'namiageha', name: 'ナミアゲハ', emoji: '🦋', rarity: 'rare', price: 40, minMm: 75, maxMm: 100, color: 0xfacc15, kind: 'fly', alertDist: 4.0, spookRate: 0.74, area: 'any', bestTime: 'morning', trivia: 'みかんやサンショウの葉で育ちます。ひらひら美しく舞う大きなアゲハチョウです。' },
      { id: 'kabutomushi', name: 'カブトムシ', emoji: '🪲', rarity: 'rare', price: 48, minMm: 55, maxMm: 82, color: 0x5c2c16, kind: 'tree', alertDist: 3.8, spookRate: 0.74, area: 'any', bestTime: 'night', trivia: '自分の体重の20倍もの重さを持ち上げられる、森の力もちチャンピオンです。' },
      { id: 'tamamushi', name: 'ヤマトタマムシ', emoji: '🪲', rarity: 'rare', price: 52, minMm: 30, maxMm: 41, color: 0x10b981, kind: 'tree', alertDist: 4.1, spookRate: 0.80, area: 'any', bestTime: 'noon', trivia: '光のあたり方で緑や赤にキラッと色が変わる、宝石のようにきれいな虫です。' },
      { id: 'nokogiri', name: 'ノコギリクワガタ', emoji: '🪲', rarity: 'rare', price: 50, minMm: 45, maxMm: 74, color: 0x7f1d1d, kind: 'tree', alertDist: 3.9, spookRate: 0.78, area: 'any', bestTime: 'night', trivia: '大きくなるとアゴが水牛のようにぐっと曲がる、かっこいいクワガタです。' },

      { id: 'morpho', name: 'モルフォチョウ', emoji: '🦋', rarity: 'super_rare', price: 110, minMm: 115, maxMm: 150, color: 0x2563eb, kind: 'fly', alertDist: 4.9, spookRate: 1.02, area: 'grove', bestTime: 'morning', trivia: '南アメリカにすむ「生きた宝石」。羽のうろこが光を反射して青くかがやきます。' },
      { id: 'ookuwagata', name: 'オオクワガタ', emoji: '🪲', rarity: 'super_rare', price: 125, minMm: 62, maxMm: 88, color: 0x1e293b, kind: 'tree', alertDist: 4.8, spookRate: 1.04, area: 'grove', bestTime: 'night', trivia: '「黒いダイヤ」とよばれるほどめずらしく、とても用心深いクワガタです。' },
      { id: 'hercules', name: 'ヘラクレスオオカブト', emoji: '🪲', rarity: 'super_rare', price: 145, minMm: 125, maxMm: 170, color: 0xd97706, kind: 'tree', alertDist: 5.0, spookRate: 1.08, area: 'grove', bestTime: 'night', trivia: '世界最大のカブトムシ。長いツノは体の半分ちかくもあります。' }
    ],

    // 得意なところ（強み）＆島の成長ランドマーク連動
    STRENGTHS: [
      {
        id: 'perseverance',
        landmarkId: 'lighthouse',
        emoji: '🔥',
        titleEasy: 'なんかいも がんばれる ちから',
        title: 'あきらめない粘り強さ',
        summaryEasy: 'うまくいかなくても「もういっかい！」と チャレンジできるのが とくいだよ。',
        summary: 'すぐうまくいかなくても、コツをつかむまで諦めずにやり続けられる力。',
        weakEasy: 'うまくいかないとき、すこし あせって ひっぱりすぎることが あるかも。ひとやすみすると もっと じょうずになるよ！',
        weak: '熱中しすぎて力を入れすぎることがあるかも。ときどき一呼吸おいてやり方を見直すとさらに強くなるよ。',
        missionEasy: 'ちょっと むずかしいことに「あと 1かいだけ」やってみよう！',
        nextMission: '現実でも、ちょっとむずかしいことに「あと1回だけ」工夫して挑戦してみよう。'
      },
      {
        id: 'careful_observe',
        landmarkId: 'observatory',
        emoji: '🔍',
        titleEasy: 'よくみて そーっと できる ちから',
        title: 'じっと見きわめる観察力',
        summaryEasy: 'あせらず タイミングを まったり、そーっと ちかづいたり するのが とくいだよ。',
        summary: '相手や状況をよく見て、ちょうどいいタイミングを見きわめて動ける力。',
        weakEasy: 'しんちょうに なりすぎて、はじめの いっぽに すこし じかんが かかることが あるかも。',
        weak: '慎重に考えすぎて最初の一歩が遅くなることがあるかも。「まずは1回試してみる」を少し足すと世界が広がるよ。',
        missionEasy: 'うごくまえに「3びょう よくみる」を おうちでも やってみよう！',
        nextMission: '現実でも、何かを始める前に「3秒よく観察する」を活かしてみよう。'
      },
      {
        id: 'planning',
        landmarkId: 'fountain_plaza',
        emoji: '🧭',
        titleEasy: 'コツコツ ためて すすめられる ちから',
        title: 'コツコツ積み上げる計画力',
        summaryEasy: 'ほしい どうぐや はしのために、コインや じかんを かんがえて つかえるのが とくいだよ。',
        summary: '次の目標に向かって、計画的にコインや貯金・道具・花づくりを進められる力。',
        weakEasy: 'きまった やりかたが くずれると、すこし びっくりしちゃうことが あるかも。',
        weak: '予定通りにいかないと少し焦ることがあるかも。「遠回りも発見のうち」と楽しむ余裕があるとさらに伸びるよ。',
        missionEasy: 'きょう やりたいことを ひとつ きめて やってみよう！',
        nextMission: '現実でも、やりたいことのために小さなステップを1つ決めて動いてみよう。'
      },
      {
        id: 'kindness',
        landmarkId: 'flower_garden',
        emoji: '🌷',
        titleEasy: 'みんなに やさしく できる ちから',
        title: 'みんなで分かち合う優しさ',
        summaryEasy: 'つかまえた いきものを わけたり、みんなの そうだんに のったり、やさしく できるのが とくいだよ。',
        summary: '自分の成果を仲間と分け合ったり、相手の気持ちに寄り添って考えられる力。',
        weakEasy: 'じぶんの ほしいものを すこし がまんしすぎちゃうことが あるかも。「これが したい！」も だいじだよ。',
        weak: '相手を優先して自分の希望を後回しにしやすい面があるかも。自分のやりたい気持ちも大切にしてね。',
        missionEasy: 'かぞくや ともだちに「ありがとう」を 1かい いってみよう！',
        nextMission: '現実でも、身近な人に「ありがとう」や自分の思いを1回言葉にしてみよう。'
      },
      {
        id: 'courage',
        landmarkId: 'festival_stage',
        emoji: '🌟',
        titleEasy: 'あたらしいことに チャレンジする ちから',
        title: 'わくわく飛びこむ挑戦心',
        summaryEasy: 'レアないきものや たからさがし、あたらしい ばしょに どんどん ちょうせんできるのが とくいだよ。',
        summary: '見たことのないエリアや宝探し、難しいレア目標にも臆せず挑んでいける力。',
        weakEasy: 'はやい ペースで すすむぶん、ちいさな サインを みのがしちゃうことが あるかも。',
        weak: '勢いよく進めるぶん、細かい準備や待ち時間が少し苦手なことがあるかも。大事な場面だけゆっくり構えると最強だよ。',
        missionEasy: 'いつもと すこし ちがうことに 1つ チャレンジしてみよう！',
        nextMission: '現実でも、いつもと少し違う新しいことに1つ挑戦してみよう。'
      }
    ],

    TYPE_CARD_ARCHETYPES: {
      'challenge-together-create': {
        nameEasy: 'みんなで わくわく ぼうけんタイプ',
        name: 'ひかりの冒険チャレンジャー',
        badge: '🌟🎣',
        taglineEasy: 'あたらしいことに どんどん ちょうせんして、みんなと たのしむのが とくいみたい！',
        tagline: '新しい場所や大物にワクワクしながら飛びこみ、みんなと楽しさを分かち合える一面があるみたい。',
        missionEasy: 'だれかを さそって あたらしい あそびを やってみよう！',
        mission: '今週、誰かと一緒に「ちょっと新しいこと」にチャレンジしてみよう。'
      },
      'challenge-together-explore': {
        nameEasy: 'みんなと たんけん リーダータイプ',
        name: 'そよ風のなかま探検リーダー',
        badge: '🧭🤝',
        taglineEasy: 'なかまを だいじにしながら、いろんな はっけんを するのが とくいみたい！',
        tagline: '仲間とのつながりを大切にしながら、どんどん新しい発見を広げられる一面があるみたい。',
        missionEasy: 'みつけた おもしろいことを かぞくや ともだちに 1つ はなしてみよう！',
        mission: '今週、見つけた面白いことを身近な人に1つ話してみよう。'
      },
      'challenge-solo-create': {
        nameEasy: 'どんどん ためす ひらめきタイプ',
        name: 'きらめくひらめき開拓者',
        badge: '✨🏝️',
        taglineEasy: 'じぶんの ペースで どんどん ためして、しまを そだてるのが とくいみたい！',
        tagline: '自分のペースでどんどん試し、失敗してもすぐ次に活かせる一面があるみたい。',
        missionEasy: 'おもいついたことを まず 1かい やってみよう！',
        mission: '今週、思いついたアイデアをまず5分だけ試してみよう。'
      },
      'challenge-solo-explore': {
        nameEasy: 'レアを めざす チャレンジャータイプ',
        name: 'ほしぞらのレアハンター',
        badge: '🔭🔥',
        taglineEasy: 'むずかしい ターゲットにも あきらめずに チャレンジするのが とくいみたい！',
        tagline: '難しいターゲットにも粘り強く挑み、自分でコツを見つけ出せる一面があるみたい。',
        missionEasy: 'ちょっと むずかしいことに「あと1かい」がんばってみよう！',
        mission: '今週、ちょっと難しそうなことに「あと1回だけ」粘ってみよう。'
      },
      'careful-together-create': {
        nameEasy: 'やさしく みんなと つくるタイプ',
        name: 'あたたかい島のハーモニーづくり',
        badge: '🌷🏝️',
        taglineEasy: 'おちついて まわりを みながら、みんなが にこにこに なる えらびかたが とくいみたい！',
        tagline: '落ち着いてまわりを見ながら、みんなが笑顔になる選択ができる一面があるみたい。',
        missionEasy: 'まわりの ひとが うれしくなる ひとことを 1かい いってみよう！',
        mission: '今週、まわりの人がほっとする一言を1回かけてみよう。'
      },
      'careful-together-explore': {
        nameEasy: 'よくみて やさしく みまもるタイプ',
        name: 'やさしい見守りナビゲーター',
        badge: '🦉🌿',
        taglineEasy: 'じっくり みる ちからと、やさしい きもちの りょうほうを もっているみたい！',
        tagline: 'じっくり観察する力と、相手を思いやるあたたかさの両方を持っている一面があるみたい。',
        missionEasy: 'ともだちや かぞくの おはなしを さいごまで ニコニコ きいてみよう！',
        mission: '今週、相手の話を最後までじっくり聴く時間をつくってみよう。'
      },
      'careful-solo-create': {
        nameEasy: 'ていねいに コツコツ つくるタイプ',
        name: 'しずかな森のていねい職人',
        badge: '🪵✨',
        taglineEasy: 'あせらず じぶんの ペースで、コツコツ ていねいに すすめるのが とくいみたい！',
        tagline: 'あせらず自分のリズムを大切にして、ひとつひとつ確実にやり切れる一面があるみたい。',
        missionEasy: 'ひとつの ことを ていねいに やりきって、じぶんを ほめてあげよう！',
        mission: '今週、ひとつのことを急がず丁寧にやりきって自分をほめよう。'
      },
      'careful-solo-explore': {
        nameEasy: 'そーっと じっくり みつけるタイプ',
        name: 'みずうみのじっくり観察マスター',
        badge: '🔍💧',
        taglineEasy: 'ちいさな へんかにも きづいて、そーっと タイミングを まつのが とくいみたい！',
        tagline: '小さなサインを見逃さず、そーっと確実にチャンスをつかめる一面があるみたい。',
        missionEasy: 'いつもの ばしょで「ちいさな はっけん」を 1つ みつけてみよう！',
        mission: '今週、いつもの帰り道や部屋の中で「小さな発見」を1つ見つけてみよう。'
      }
    }
  };
})(window);
