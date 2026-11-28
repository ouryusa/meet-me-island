(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * Meet Me Island 3D 全体設定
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
      haru: 'Puck'
    },

    STORAGE_KEYS: {
      API_KEY: 'mmi_gemini_api_key',
      GAME_STATE: 'mmi_game_state_v3_real'
    },

    // 時間帯設定（3Dの空・光・出やすい生き物が変化！）
    TIME_SLOTS: [
      { id: 'morning', label: '☀️ あさ', skyHex: 0x9be4ff, fogHex: 0xe3f8ff, sunHex: 0xfff8dc, sunIntensity: 0.95, hemiIntensity: 0.88, hint: 'チョウやあさの魚がげんき！' },
      { id: 'noon', label: '🌤️ ひる', skyHex: 0x76ceff, fogHex: 0xd2f1ff, sunHex: 0xfff5d1, sunIntensity: 1.05, hemiIntensity: 0.92, hint: 'トンボやセミ、うみの魚がいっぱい！' },
      { id: 'evening', label: '🌇 ゆうがた', skyHex: 0xf4976c, fogHex: 0xf9c6a3, sunHex: 0xffb36b, sunIntensity: 0.85, hemiIntensity: 0.72, hint: 'めずらしい魚がうみべに近づく時間！' },
      { id: 'night', label: '🌙 よる', skyHex: 0x1b2b4b, fogHex: 0x243b66, sunHex: 0xa5c8ff, sunIntensity: 0.55, hemiIntensity: 0.52, hint: 'カブトムシ・クワガタ・深海のレア魚が出やすいよ！' }
    ],

    // 順番に遊べるミニミッション（クリアでボーナスコイン！）
    MISSIONS: [
      { id: 'm1', titleEasy: 'さかなを 1ぴき つってみよう', title: '魚を1匹つってみよう', reward: 25, check: (s) => s.stats.fishSuccess >= 1 },
      { id: 'm2', titleEasy: 'むしを 1ぴき つかまえよう', title: '虫を1匹つかまえよう', reward: 25, check: (s) => s.stats.bugSuccess >= 1 },
      { id: 'm3', titleEasy: 'しまの じゅうにんに 1かい はなしかけよう', title: '島の住人（ガンタ・ミケ・ハル）に1回話しかけよう', reward: 30, check: (s) => Object.keys(s.residentEventsDone || {}).length >= 1 },
      { id: 'm4', titleEasy: 'じゅうにんの おべんきょう おてつだいを 1かい しよう', title: '住人の「思い出せない！」おべんきょうお手伝いを1回しよう', reward: 35, check: (s) => (s.stats.studyHelps || 0) >= 1 },
      { id: 'm5', titleEasy: 'そーっと ちかづいて むしを とろう', title: 'そーっと近づいて虫をつかまえよう', reward: 35, check: (s) => s.stats.sneakCatches >= 1 },
      { id: 'm5b', titleEasy: '2かい つづけて つかまえよう（コンボ）', title: '2連続キャッチを達成しよう', reward: 40, check: (s) => s.stats.bestCombo >= 2 },
      { id: 'm6', titleEasy: '3にんの じゅうにん ぜんいんと はなそう', title: '3人の住人全員のイベントに答えよう', reward: 55, check: (s) => Object.keys(s.residentEventsDone || {}).length >= 3 },
      { id: 'm7', titleEasy: 'きを ゆらして 落ちてきたものを ひろおう', title: '手ぶらで木を1回ゆらしてみよう', reward: 30, check: (s) => s.stats.treeShakes >= 1 },
      { id: 'm8', titleEasy: '✨レアな いきものを 1ぴき みつけよう', title: '✨レア以上の生き物を1匹つかまえよう', reward: 50, check: (s) => (s.stats.rareFishCaught + s.stats.rareBugCaught) >= 1 },
      { id: 'm9', titleEasy: 'できることを 1つ ふやしてみよう', title: '道具や橋を1つ解放してみよう', reward: 45, check: (s) => (s.unlocks || []).length >= 1 },
      { id: 'm10', titleEasy: '🌙よるに むしとりか つりを してみよう', title: '夜の時間帯に生き物をつかまえよう', reward: 45, check: (s) => s.stats.nightCatches >= 1 },
      { id: 'm11', titleEasy: '🌈ちょうレアを 1ぴき つかまえよう！', title: '🌈ちょうレアの生き物を1匹つかまえよう！', reward: 100, check: (s) => s.stats.superRareCaught >= 1 }
    ],

    // エリクソンの心理社会的発達段階＆年齢別の言葉づかい・漢字レベル設定
    AGE_GROUPS: {
      preschool: {
        id: 'preschool',
        label: '年中・年長さん',
        themeClass: 'theme-preschool',
        eriksonStage: '幼児期（自主性 vs 罪悪感）',
        guidanceFocus: '漢字は使わず、すべてひらがなとカタカナだけで、みじかくやさしい言葉にする。「とくいなこと」「ちょっとにがてなこと」という言い方にして、やってみる楽しさをほめる。',
        ui: {
          brandSub: 'あそびながら とくいなことを みつける しま',
          unlockBtn: '🔨 できることを ふやす',
          zukanBtn: '📖 ずかん',
          typeBtn: '🃏 じぶんカード',
          settingsBtn: '⚙️ せってい',
          owlBtn: '🦉 ホーはかせ',
          logsBtn: '📝 きろく',
          toolRod: '🎣 つりざお',
          toolNet: '🥅 むしあみ',
          toolHand: '🖐️ てぶら（木をゆらす）',
          goodTitle: 'とくいな こと（いいところ）',
          weakTitle: 'ちょっと にがて・これから のびるところ',
          evidenceTitle: 'あそびで みえた こと',
          missionTitle: 'おうちでも やってみよう！',
          reflectBtn: '✨ きょうの あそびを ふりかえる',
          zukanStrengthTab: '🌟 とくいな こと',
          zukanCreatureTab: '🐟🦋 さかなと むし',
          guideInit: 'うみで「🎣 つり」、もりで「🥅 むしとり」、てぶらで「🌳 木をゆらす」も できるよ！',
          walkGuide: '🚶 やじるし / クリックで あるく ／ Shiftで そーっと ／ Spaceで つかう'
        }
      },
      elementary: {
        id: 'elementary',
        label: '小学生',
        themeClass: 'theme-elementary',
        eriksonStage: '学童期（勤勉性 vs 劣等感）',
        guidanceFocus: 'むずかしい漢字はさけてひらがな多めにする。「とくいなところ」「ちょっとにがて・これからのびるところ」に分けて、がんばりや工夫をわかりやすく伝える。',
        ui: {
          brandSub: 'あそびながら とくいなところを見つける島',
          unlockBtn: '🔨 できることを ふやす',
          zukanBtn: '📖 ずかん',
          typeBtn: '🃏 じぶんカード',
          settingsBtn: '⚙️ せってい',
          owlBtn: '🦉 ホーはかせ（AI）',
          logsBtn: '📝 きろく',
          toolRod: '🎣 つりざお',
          toolNet: '🥅 むしあみ',
          toolHand: '🖐️ てぶら（木をゆらす）',
          goodTitle: 'とくいな ところ（いいところ）',
          weakTitle: 'ちょっと にがて・これから のびるところ',
          evidenceTitle: 'あそびから 見えた きっかけ',
          missionTitle: 'げんじつで ためす ミニチャレンジ',
          reflectBtn: '✨ 今日のあそびを ふりかえる',
          zukanStrengthTab: '🌟 とくいな ところ',
          zukanCreatureTab: '🐟🦋 生き物ずかん',
          guideInit: '海べで「🎣 つり」、森で「🥅 むしとり」、手ぶらで「🌳 木ゆらし」に挑戦！時間も変えてレアをさがそう。',
          walkGuide: '🚶 ↑↓←→ / クリックで あるく ／ Shiftで そーっと ／ Spaceで どうぐを使う'
        }
      },
      junior: {
        id: 'junior',
        label: '中学生',
        themeClass: 'theme-junior',
        eriksonStage: '青年期前期（自分らしさの探索）',
        guidanceFocus: 'わかりやすい言葉で、「強み・得意なところ」と「ちょっと苦手な傾向・伸びしろ」に分けて整理し、自分のやり方に気づける問いかけをする。',
        ui: {
          brandSub: '遊び方から強みと世界が広がる島',
          unlockBtn: '🔨 できることを増やす',
          zukanBtn: '📖 図鑑',
          typeBtn: '🃏 タイプカード',
          settingsBtn: '⚙️ 設定',
          owlBtn: '🦉 ホー博士（AI）',
          logsBtn: '📝 きろく',
          toolRod: '🎣 釣りざお',
          toolNet: '🥅 虫あみ',
          toolHand: '🖐️ 手ぶら（木をゆらす）',
          goodTitle: '強み・得意なところ',
          weakTitle: 'ちょっと苦手なところ・伸びしろ',
          evidenceTitle: '行動から見えた根拠',
          missionTitle: '日常で試せる小さなミッション',
          reflectBtn: '✨ 今日の遊び方をふりかえる',
          zukanStrengthTab: '🌟 じぶんの強み',
          zukanCreatureTab: '🐟🦋 生き物図鑑',
          guideInit: '釣り・虫取り・木ゆらしや時間帯の切り替えでレアを狙おう！コンボやエサも活用してみてね。',
          walkGuide: '🚶 ↑↓←→ / クリックで歩く ／ Shiftでそーっと歩き ／ Spaceでアクション'
        }
      },
      high: {
        id: 'high',
        label: '高校生',
        themeClass: 'theme-high',
        eriksonStage: '青年期（アイデンティティ vs 役割混乱）',
        guidanceFocus: '対等であたたかい言葉で、「強み・得意な面」と「苦手な傾向・伸ばせる視点」に分けて整理し、遊びの選択にある価値観を言語化する。',
        ui: {
          brandSub: '選択から自分の強みをことばにする島',
          unlockBtn: '🔨 できることを増やす',
          zukanBtn: '📖 図鑑',
          typeBtn: '🃏 タイプカード',
          settingsBtn: '⚙️ 設定',
          owlBtn: '🦉 ホー博士（AI）',
          logsBtn: '📝 記録',
          toolRod: '🎣 釣りざお',
          toolNet: '🥅 虫あみ',
          toolHand: '🖐️ 手ぶら（木をゆらす）',
          goodTitle: '強み（得意なところ）',
          weakTitle: '苦手な傾向・これから伸ばせる点',
          evidenceTitle: 'プレイ行動の根拠',
          missionTitle: '日常で試せる小さなミッション',
          reflectBtn: '✨ 今日の行動をふりかえる',
          zukanStrengthTab: '🌟 自分の強み',
          zukanCreatureTab: '🐟🦋 生き物図鑑',
          guideInit: '時間帯やエサ・道具を工夫して実在のレア生物を狙おう。遊び方の傾向はホー博士と振り返れます。',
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
        desc: 'いとが きれにくくなり、✨レアさかなに であいやすくなる！',
        effectText: 'つりやすさUP・レアさかなUP'
      },
      {
        id: 'net_lv2',
        order: 2,
        name: 'おおきな むしあみ',
        emoji: '🥅',
        cost: 40,
        category: 'どうぐ',
        desc: 'あみが ひろくなり、むしに きづかれにくくなる！',
        effectText: 'つかまえやすさUP・にげられにくい'
      },
      {
        id: 'east_bridge',
        order: 3,
        name: 'ひがしの はしを かける',
        emoji: '🌉',
        cost: 70,
        category: 'あたらしい場所',
        desc: 'はしを なおして「ひみつの みさき」へ！ジンベエザメやシーラカンスが およぐよ。',
        effectText: '「ひみつの みさき」＆ちょうレア魚解放'
      },
      {
        id: 'north_grove',
        order: 4,
        name: 'きたの おおきな木への みち',
        emoji: '🌸',
        cost: 90,
        category: 'あたらしい場所',
        desc: 'おかの おくの「きらめきの おおきな木」へ！オオクワガタやヘラクレスが 現れるよ。',
        effectText: '「きらめきの おおきな木」＆ちょうレア虫解放'
      },
      {
        id: 'master_gear',
        order: 5,
        name: 'きんいろの どうぐセット',
        emoji: '✨',
        cost: 140,
        category: 'スペシャル',
        desc: 'しま いちばんの きんいろの さお＆あみ！🌈ちょうレアとの であいが ぐんとUP！',
        effectText: 'つり＆むしとりの レア率・操作性が最大'
      }
    ],

    // 実在する本物の魚（全12種・まめちしき＆出やすい時間帯つき）
    FISH_POOL: [
      { id: 'aji', name: 'アジ', emoji: '🐟', rarity: 'normal', price: 15, minCm: 18, maxCm: 32, shadowScale: 0.88, windowMs: 1250, fightPower: 0.34, area: 'any', bestTime: 'any', trivia: 'むれで およぐ 身近な魚。体のよこに かたいウロコ（ぜいご）があるよ！' },
      { id: 'shirogisu', name: 'シロギス', emoji: '🐟', rarity: 'normal', price: 14, minCm: 14, maxCm: 26, shadowScale: 0.8, windowMs: 1300, fightPower: 0.30, area: 'any', bestTime: 'morning', trivia: 'すなはまの 近くに すむ魚。すきとおるような 白い体が きれいだよ。' },
      { id: 'kusafugu', name: 'クサフグ', emoji: '🐡', rarity: 'normal', price: 18, minCm: 12, maxCm: 22, shadowScale: 0.85, windowMs: 1180, fightPower: 0.38, area: 'any', bestTime: 'noon', trivia: 'びっくりすると おなかに 水や空気を いれて まるく ふくらむよ！' },
      { id: 'hirame', name: 'ヒラメ', emoji: '🐠', rarity: 'normal', price: 24, minCm: 35, maxCm: 65, shadowScale: 1.15, windowMs: 1150, fightPower: 0.44, area: 'any', bestTime: 'any', trivia: 'すなの中に かくれて えものを まつ名人。おなかを 下にすると 左に目があるよ。' },
      { id: 'suzuki', name: 'スズキ', emoji: '🐟', rarity: 'normal', price: 26, minCm: 48, maxCm: 82, shadowScale: 1.25, windowMs: 1080, fightPower: 0.48, area: 'any', bestTime: 'evening', trivia: 'おおきくなると セイゴ→フッコ→スズキと 名前が変わる「出世魚」だよ！' },

      { id: 'madai', name: 'マダイ', emoji: '🐠', rarity: 'rare', price: 44, minCm: 42, maxCm: 75, shadowScale: 1.38, windowMs: 880, fightPower: 0.62, area: 'any', bestTime: 'morning', trivia: 'おめでたい魚として 有名！うつくしい 桜色の体と 青いほし模様がとくちょう。' },
      { id: 'sake', name: 'サケ', emoji: '🐟', rarity: 'rare', price: 46, minCm: 55, maxCm: 82, shadowScale: 1.45, windowMs: 860, fightPower: 0.66, area: 'any', bestTime: 'noon', trivia: '川でうまれて 海へたびだち、においを たよりに 生まれた川へ もどってくるよ！' },
      { id: 'aoriika', name: 'アオリイカ', emoji: '🦑', rarity: 'rare', price: 48, minCm: 28, maxCm: 48, shadowScale: 1.22, windowMs: 830, fightPower: 0.64, area: 'any', bestTime: 'evening', trivia: 'きぶんや まわりの景色に あわせて、体の色を すばやく 変えられるよ！' },
      { id: 'kumanomi', name: 'クマノミ', emoji: '🐠', rarity: 'rare', price: 42, minCm: 8, maxCm: 14, shadowScale: 0.72, windowMs: 840, fightPower: 0.56, area: 'any', bestTime: 'noon', trivia: 'どくのある イソギンチャクの中で くらして、てきから 身をまもるよ！' },

      { id: 'ryuguu', name: 'リュウグウノツカイ', emoji: '🐉', rarity: 'super_rare', price: 115, minCm: 280, maxCm: 520, shadowScale: 1.9, windowMs: 650, fightPower: 0.86, area: 'cape', bestTime: 'night', trivia: 'ふかい海に すむ ながーい銀色の魚。あかいトサカのような背びれが 神秘的！' },
      { id: 'jinbeezame', name: 'ジンベエザメ', emoji: '🦈', rarity: 'super_rare', price: 130, minCm: 450, maxCm: 900, shadowScale: 2.15, windowMs: 620, fightPower: 0.90, area: 'cape', bestTime: 'evening', trivia: 'せかいで 一番大きな魚！でも せいかくは おとなしく 小さなプランクトンを食べるよ。' },
      { id: 'coelacanth', name: 'シーラカンス', emoji: '🐟', rarity: 'super_rare', price: 140, minCm: 130, maxCm: 195, shadowScale: 1.8, windowMs: 600, fightPower: 0.92, area: 'cape', bestTime: 'night', trivia: '恐竜の時代から ほとんど姿が変わっていない「生きた化石」とよばれる魚だよ！' }
    ],

    // 実在する本物の虫（全12種・まめちしき＆出やすい時間帯つき）
    BUG_POOL: [
      { id: 'monshiro', name: 'モンシロチョウ', emoji: '🦋', rarity: 'normal', price: 14, minMm: 42, maxMm: 56, color: 0xfff8dc, kind: 'fly', alertDist: 3.0, spookRate: 0.45, area: 'any', bestTime: 'morning', trivia: 'キャベツなどの 葉っぱが だいすき！春から秋まで よく見かける身近なチョウだよ。' },
      { id: 'nanahoshi', name: 'ナナホシテントウ', emoji: '🐞', rarity: 'normal', price: 15, minMm: 7, maxMm: 9, color: 0xe63946, kind: 'tree', alertDist: 2.7, spookRate: 0.38, area: 'any', bestTime: 'morning', trivia: 'せなかに 7つの黒い点があるよ。植物につく アブラムシを食べてくれる味方！' },
      { id: 'tonosama', name: 'トノサマバッタ', emoji: '🦗', rarity: 'normal', price: 16, minMm: 45, maxMm: 68, color: 0x70c14b, kind: 'ground', alertDist: 3.3, spookRate: 0.52, area: 'any', bestTime: 'noon', trivia: 'つよい後ろあしで 自分の体の 何十倍ものきょりを ジャンプできるよ！' },
      { id: 'shiokara', name: 'シオカラトンボ', emoji: '🪰', rarity: 'normal', price: 18, minMm: 48, maxMm: 58, color: 0x38bdf8, kind: 'fly', alertDist: 3.4, spookRate: 0.54, area: 'any', bestTime: 'noon', trivia: 'おとなのオスは 体が水色の粉でおおわれるよ。メスは黄色くて「ムギワラトンボ」とも呼ばれるよ。' },
      { id: 'aburazemi', name: 'アブラゼミ', emoji: '🪲', rarity: 'normal', price: 18, minMm: 52, maxMm: 62, color: 0x8b5a2b, kind: 'tree', alertDist: 3.2, spookRate: 0.55, area: 'any', bestTime: 'noon', trivia: '「ジージリジリ…」と油で揚げるような声でなくよ。茶色い羽がとくちょう！' },

      { id: 'namiageha', name: 'ナミアゲハ', emoji: '🦋', rarity: 'rare', price: 40, minMm: 75, maxMm: 100, color: 0xfacc15, kind: 'fly', alertDist: 4.0, spookRate: 0.74, area: 'any', bestTime: 'morning', trivia: 'みかんや サンショウの葉で 育つよ。ひらひら美しく舞う 大きなアゲハチョウ！' },
      { id: 'kabutomushi', name: 'カブトムシ', emoji: '🪲', rarity: 'rare', price: 48, minMm: 55, maxMm: 82, color: 0x5c2c16, kind: 'tree', alertDist: 3.8, spookRate: 0.74, area: 'any', bestTime: 'night', trivia: '自分の体重の 20倍もの重さを もち上げられる、森の力もちチャンピオン！' },
      { id: 'tamamushi', name: 'ヤマトタマムシ', emoji: '🪲', rarity: 'rare', price: 52, minMm: 30, maxMm: 41, color: 0x10b981, kind: 'tree', alertDist: 4.1, spookRate: 0.80, area: 'any', bestTime: 'noon', trivia: '光のあたり方で 緑や赤にキラッと色が変わる、宝石のようにきれいな虫だよ！' },
      { id: 'nokogiri', name: 'ノコギリクワガタ', emoji: '🪲', rarity: 'rare', price: 50, minMm: 45, maxMm: 74, color: 0x7f1d1d, kind: 'tree', alertDist: 3.9, spookRate: 0.78, area: 'any', bestTime: 'night', trivia: '大きくなると アゴが水牛のように ぐーっと曲がる、かっこいいクワガタだよ！' },

      { id: 'morpho', name: 'モルフォチョウ', emoji: '🦋', rarity: 'super_rare', price: 110, minMm: 115, maxMm: 150, color: 0x2563eb, kind: 'fly', alertDist: 4.9, spookRate: 1.02, area: 'grove', bestTime: 'morning', trivia: '南アメリカにすむ「生きた宝石」。羽のうろこが光を反射して 青くかがやくよ！' },
      { id: 'ookuwagata', name: 'オオクワガタ', emoji: '🪲', rarity: 'super_rare', price: 125, minMm: 62, maxMm: 88, color: 0x1e293b, kind: 'tree', alertDist: 4.8, spookRate: 1.04, area: 'grove', bestTime: 'night', trivia: '「黒いダイヤ」とよばれるほど めずらしく、とても用心深いクワガタだよ！' },
      { id: 'hercules', name: 'ヘラクレスオオカブト', emoji: '🪲', rarity: 'super_rare', price: 145, minMm: 125, maxMm: 170, color: 0xd97706, kind: 'tree', alertDist: 5.0, spookRate: 1.08, area: 'grove', bestTime: 'night', trivia: 'せかい最大のカブトムシ！長いツノは 体の半分ちかくも あるんだよ！' }
    ],

    // 得意なところ（強み）＆ちょっと苦手なところ（伸びしろ）
    STRENGTHS: [
      {
        id: 'perseverance',
        emoji: '🔥',
        titleEasy: 'なんかいも がんばれる ちから',
        title: 'あきらめない粘り強さ',
        summaryEasy: 'にげられても「もういっかい！」と チャレンジできるのが とくいだよ。',
        summary: 'すぐうまくいかなくても、コツをつかむまで諦めずにやり続けられる力。',
        weakEasy: 'うまくいかないとき、すこし あせって ひっぱりすぎることが あるかも。ひとやすみすると もっと じょうずになるよ！',
        weak: '熱中しすぎて力を入れすぎることがあるかも。ときどき一呼吸おいてやり方を見直すとさらに強くなるよ。',
        missionEasy: 'ちょっと むずかしいことに「あと 1かいだけ」やってみよう！',
        nextMission: '現実でも、ちょっとむずかしいことに「あと1回だけ」工夫して挑戦してみよう。'
      },
      {
        id: 'careful_observe',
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
        emoji: '🧭',
        titleEasy: 'コツコツ ためて すすめられる ちから',
        title: 'コツコツ積み上げる計画力',
        summaryEasy: 'ほしい どうぐや はしのために、コインや エサを かんがえて つかえるのが とくいだよ。',
        summary: '次の目標に向かって、計画的にコインやアイテム・時間帯を工夫できる力。',
        weakEasy: 'きまった やりかたが くずれると、すこし びっくりしちゃうことが あるかも。',
        weak: '予定通りにいかないと少し焦ることがあるかも。「遠回りも発見のうち」と楽しむ余裕があるとさらに伸びるよ。',
        missionEasy: 'きょう やりたいことを ひとつ きめて やってみよう！',
        nextMission: '現実でも、やりたいことのために小さなステップを1つ決めて動いてみよう。'
      },
      {
        id: 'kindness',
        emoji: '🌷',
        titleEasy: 'みんなに やさしく できる ちから',
        title: 'みんなで分かち合う優しさ',
        summaryEasy: 'つかまえた いきものを わけたり もりに かえしたり、やさしく できるのが とくいだよ。',
        summary: '自分の成果を仲間と分け合ったり、小さな命や相手を大切にできる力。',
        weakEasy: 'じぶんの ほしいものを すこし がまんしすぎちゃうことが あるかも。「これが したい！」も だいじだよ。',
        weak: '相手を優先して自分の希望を後回しにしやすい面があるかも。自分のやりたい気持ちも大切にしてね。',
        missionEasy: 'かぞくや ともだちに「ありがとう」を 1かい いってみよう！',
        nextMission: '現実でも、身近な人に「ありがとう」や自分の思いを1回言葉にしてみよう。'
      },
      {
        id: 'courage',
        emoji: '🌟',
        titleEasy: 'あたらしいことに チャレンジする ちから',
        title: 'わくわく飛びこむ挑戦心',
        summaryEasy: 'レアないきものや あたらしい ばしょ・よるの たんけんに どんどん ちょうせんできるのが とくいだよ。',
        summary: '見たことのないエリアや難しいレア目標にも臆せず挑んでいける力。',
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
        tagline: '新しい場所や大物にワクワクしながら飛びこみ、みんなと楽しさを分かち合える一面があるみたい！',
        missionEasy: 'だれかを さそって あたらしい あそびを やってみよう！',
        mission: '今週、誰かと一緒に「ちょっと新しいこと」にチャレンジしてみよう。'
      },
      'challenge-together-explore': {
        nameEasy: 'みんなと たんけん リーダータイプ',
        name: 'そよ風のなかま探検リーダー',
        badge: '🧭🤝',
        taglineEasy: 'なかまを だいじにしながら、いろんな いきものを みつけるのが とくいみたい！',
        tagline: '仲間とのつながりを大切にしながら、どんどん新しい発見を広げられる一面があるみたい！',
        missionEasy: 'みつけた おもしろいことを かぞくや ともだちに 1つ はなしてみよう！',
        mission: '今週、見つけた面白いことを身近な人に1つ話してみよう。'
      },
      'challenge-solo-create': {
        nameEasy: 'どんどん ためす ひらめきタイプ',
        name: 'きらめくひらめき開拓者',
        badge: '✨🏝️',
        taglineEasy: 'じぶんの ペースで どんどん ためして、しまを そだてるのが とくいみたい！',
        tagline: '自分のペースでどんどん試し、失敗してもすぐ次に活かせる一面があるみたい！',
        missionEasy: 'おもいついたことを まず 1かい やってみよう！',
        mission: '今週、思いついたアイデアをまず5分だけ試してみよう。'
      },
      'challenge-solo-explore': {
        nameEasy: 'レアを めざす チャレンジャータイプ',
        name: 'ほしぞらのレアハンター',
        badge: '🔭🔥',
        taglineEasy: 'むずかしい ターゲットにも あきらめずに チャレンジするのが とくいみたい！',
        tagline: '難しいターゲットにも粘り強く挑み、自分でコツを見つけ出せる一面があるみたい！',
        missionEasy: 'ちょっと むずかしいことに「あと1かい」がんばってみよう！',
        mission: '今週、ちょっと難しそうなことに「あと1回だけ」粘ってみよう。'
      },
      'careful-together-create': {
        nameEasy: 'やさしく みんなと つくるタイプ',
        name: 'あたたかい島のハーモニーづくり',
        badge: '🌷🏝️',
        taglineEasy: 'おちついて まわりを みながら、みんなが にこにこに なる えらびかたが とくいみたい！',
        tagline: '落ち着いてまわりを見ながら、みんなが笑顔になる選択ができる一面があるみたい！',
        missionEasy: 'まわりの ひとが うれしくなる ひとことを 1かい いってみよう！',
        mission: '今週、まわりの人がほっとする一言を1回かけてみよう。'
      },
      'careful-together-explore': {
        nameEasy: 'よくみて やさしく みまもるタイプ',
        name: 'やさしい見守りナビゲーター',
        badge: '🦉🌿',
        taglineEasy: 'じっくり みる ちからと、やさしい きもちの りょうほうを もっているみたい！',
        tagline: 'じっくり観察する力と、相手を思いやるあたたかさの両方を持っている一面があるみたい！',
        missionEasy: 'ともだちや かぞくの おはなしを さいごまで ニコニコ きいてみよう！',
        mission: '今週、相手の話を最後までじっくり聴く時間をつくってみよう。'
      },
      'careful-solo-create': {
        nameEasy: 'ていねいに コツコツ つくるタイプ',
        name: 'しずかな森のていねい職人',
        badge: '🪵✨',
        taglineEasy: 'あせらず じぶんの ペースで、コツコツ ていねいに すすめるのが とくいみたい！',
        tagline: 'あせらず自分のリズムを大切にして、ひとつひとつ確実にやり切れる一面があるみたい！',
        missionEasy: 'ひとつの ことを ていねいに やりきって、じぶんを ほめてあげよう！',
        mission: '今週、ひとつのことを急がず丁寧にやりきって自分をほめよう。'
      },
      'careful-solo-explore': {
        nameEasy: 'そーっと じっくり みつけるタイプ',
        name: 'みずうみのじっくり観察マスター',
        badge: '🔍💧',
        taglineEasy: 'ちいさな へんかにも きづいて、そーっと タイミングを まつのが とくいみたい！',
        tagline: '小さなサインを見逃さず、そーっと確実にチャンスをつかめる一面があるみたい！',
        missionEasy: 'いつもの ばしょで「ちいさな はっけん」を 1つ みつけてみよう！',
        mission: '今週、いつもの帰り道や部屋の中で「小さな発見」を1つ見つけてみよう。'
      }
    }
  };
})(window);
