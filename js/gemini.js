(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  function isYoungAge(ageGroup) {
    return ageGroup === 'preschool' || ageGroup === 'elementary';
  }

  /**
   * 3Dの島での実際のプレイ統計と行動ログを分析し、根拠テキストと強み候補を抽出する
   */
  function analyzePlayData(state) {
    const s = state.stats || {};
    const logs = state.actionLogs || [];
    const isPreschool = state.ageGroup === 'preschool';
    const unlockedIds = new Set((state.zukanPages || []).map((p) => p.strengthId));

    const evidenceParts = [];
    if (s.fishAttempts > 0) {
      const waitNote = s.longestWaitSec > 0 ? `・最大${s.longestWaitSec}秒じっくり待った` : '';
      evidenceParts.push(
        isPreschool
          ? `・つり：${s.fishAttempts}かい やって ${s.fishSuccess}ひき つれたよ（いちばん ながく ${s.longestWaitSec || 0}びょう まてたよ）`
          : `・釣り：${s.fishAttempts}回チャレンジして${s.fishSuccess}匹つれた（逃がした${s.fishEscapes}回${waitNote}）`
      );
    }
    if (s.bugAttempts > 0) {
      evidenceParts.push(
        isPreschool
          ? `・むしとり：${s.bugAttempts}かい やって ${s.bugSuccess}ひき つかまえたよ（そーっと ${s.sneakCatches}かい）`
          : `・虫取り：${s.bugAttempts}回チャレンジして${s.bugSuccess}匹つかまえた（そーっと${s.sneakCatches}回）`
      );
    }
    if ((s.treasuresFound || 0) > 0) {
      evidenceParts.push(
        isPreschool
          ? `・たからさがし：しまの たからものを ${s.treasuresFound}こ みつけたよ`
          : `・たからさがし：島の宝ものを${s.treasuresFound}個発見した`
      );
    }
    if ((s.flowersGrown || 0) > 0) {
      evidenceParts.push(
        isPreschool
          ? `・おはなそだて：はなだんで おはなを ${s.flowersGrown}こ さかせたよ`
          : `・花づくり：花壇でコツコツ水やりして${s.flowersGrown}輪咲かせた`
      );
    }
    if ((state.savings || 0) > 0 || (s.shopActions || 0) > 0) {
      evidenceParts.push(
        isPreschool
          ? `・おみせと おかね：おかいものや ちょきんを ${s.shopActions || 1}かい ためしたよ`
          : `・お金のやりくり：おみせ・貯金体験を${s.shopActions || 1}回行った（現在の貯金 ${state.savings || 0}コイン）`
      );
    }
    if ((state.unlocks || []).length > 0) {
      const names = state.unlocks
        .map((id) => {
          const def = MMI.CONFIG.UNLOCKS.find((u) => u.id === id);
          return def ? def.name : id;
        })
        .join('・');
      evidenceParts.push(
        isPreschool
          ? `・ふやしたこと：「${names}」を つくったよ`
          : `・島づくり：「${names}」を解放した`
      );
    }
    if (s.shareCount > 0) {
      evidenceParts.push(
        isPreschool
          ? `・やさしさ：わけたり もりに かえしたりを ${s.shareCount}かい えらんだよ`
          : `・分かち合い：おすそわけや森へ返す選択を${s.shareCount}回えらんだ`
      );
    }
    const dramasDone = state.dramasDone || {};
    Object.keys(dramasDone).forEach((did) => {
      const d = dramasDone[did];
      evidenceParts.push(
        isPreschool
          ? `・しまの そうだん：「${d.choiceLabel}」を えらんだよ`
          : `・ライフスキル相談（${d.skill}）：「${d.choiceLabel}」`
      );
    });
    const resDone = state.residentEventsDone || {};
    Object.keys(resDone).forEach((rid) => {
      const ev = resDone[rid];
      evidenceParts.push(
        isPreschool
          ? `・じゅうにんとの はなし：「${ev.choiceLabel}」と こたえたよ`
          : `・住人との対話（${ev.axis}）：「${ev.choiceLabel}」`
      );
    });

    const evidenceText = evidenceParts.length > 0
      ? evidenceParts.slice(0, 6).join('\n')
      : (isPreschool
        ? '・しまに あそびに きて、ホーはかせと おはなし しようと してくれたよ。'
        : '・島にやってきて、ホー博士とお話しする一歩をふみだしたよ。');

    const dramaCount = Object.keys(dramasDone).length;
    const scores = {
      perseverance: (s.fishEscapes + s.bugEscapes) * 2 + (s.fishSuccess + s.bugSuccess) + (s.patientCatches || 0) * 2 + (s.flowersGrown || 0) * 3,
      careful_observe: s.sneakCatches * 3 + (s.patientCatches || 0) * 3 + (s.longestWaitSec >= 5 ? 3 : 0) + (s.treasuresFound || 0) * 2,
      planning: (state.unlocks || []).length * 4 + s.sellCount * 1.5 + (s.shopActions || 0) * 3 + ((state.savings || 0) > 0 ? 4 : 0),
      kindness: s.shareCount * 4 + dramaCount * 3 + Object.keys(resDone).length * 2,
      courage: (s.rareFishCaught + s.rareBugCaught) * 4 + (s.treasuresFound || 0) * 3 + ((state.unlocks || []).includes('east_bridge') || (state.unlocks || []).includes('north_grove') ? 4 : 0)
    };

    const candidates = MMI.CONFIG.STRENGTHS
      .filter((st) => !unlockedIds.has(st.id))
      .sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));

    const chosenStrength = candidates[0] || MMI.CONFIG.STRENGTHS[0];

    return {
      stats: s,
      evidenceText,
      chosenStrength,
      hasActivity: (s.fishAttempts + s.bugAttempts + (s.treasuresFound || 0) + (s.shopActions || 0) + (s.flowersGrown || 0) + logs.length) > 0
    };
  }

  /**
   * お試しモード用の振り返り生成（自然であたたかい三段構えリフレーミング）
   */
  function buildDemoReflection(state, analysis) {
    const age = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
    const st = analysis.chosenStrength;
    const s = analysis.stats;
    const isPreschool = state.ageGroup === 'preschool';
    const isYoung = isYoungAge(state.ageGroup);

    const stTitle = isYoung ? st.titleEasy : st.title;
    const stSummary = isYoung ? st.summaryEasy : st.summary;
    const stMission = isYoung ? st.missionEasy : st.nextMission;

    let weakPoint = isYoung ? st.weakEasy : st.weak;
    if (s.fishEarlyPulls >= 2) {
      weakPoint = isPreschool
        ? 'うきが しずむまえに はやく ひっぱっちゃうことが あったね。つぎは「1、2、3」と ゆっくり まってから ひっぱってみよう。'
        : isYoung
          ? 'ウキが沈む前に早くひっぱってしまう場面があったね。反応が速いからこそ、「ドボン」まで一呼吸まつとレア魚ももっと釣れるよ。'
          : '反応が速いぶん、待つ場面で少し焦って早引きしやすい傾向があるかも。大事な瞬間だけ一呼吸おくと、レアなチャンスも逃さずつかめるよ。';
    } else if (s.bugEscapes >= 2 && s.sneakCatches === 0) {
      weakPoint = isPreschool
        ? 'げんきに ちかづきすぎて むしが にげちゃったね。つぎは「そーっと」ボタンで ゆっくり あるいてみよう。'
        : isYoung
          ? '元気よく近づきすぎて虫に気づかれやすい場面があったよ。「そーっと歩き」を使うとぐんと捕まえやすくなるよ。'
          : '行動力があるぶん、慎重に間合いを詰める場面が少し苦手かも。あえて「そーっと歩く」時間を作ると難しいレア虫も狙えるよ。';
    }

    let step1 = '';
    if (!analysis.hasActivity) {
      step1 = isPreschool
        ? 'しまに あそびに きてくれて ありがとう。まずは つりや むしとり、たからさがしなど すきなことから ためしてみようね。'
        : '島に来てくれてありがとう。まずは海辺で釣りをしたり、たからさがしやおみせ、住人との相談など気になることから試してみてね。';
    } else {
      const highlights = [];
      if (s.fishSuccess > 0) highlights.push(isPreschool ? `さかなを ${s.fishSuccess}ひき つったこと` : `魚を${s.fishSuccess}匹釣ったこと`);
      if (s.bugSuccess > 0) highlights.push(isPreschool ? `むしを ${s.bugSuccess}ひき つかまえたこと` : `虫を${s.bugSuccess}匹つかまえたこと`);
      if ((s.treasuresFound || 0) > 0) highlights.push(isPreschool ? `たからものを ${s.treasuresFound}こ みつけたこと` : `島の宝ものを${s.treasuresFound}個見つけたこと`);
      if ((s.flowersGrown || 0) > 0) highlights.push(isPreschool ? `おはなを ${s.flowersGrown}こ さかせたこと` : `花壇で花を${s.flowersGrown}輪咲かせたこと`);
      if (Object.keys(state.dramasDone || {}).length > 0) highlights.push(isPreschool ? 'しまの そうだんに こたえたこと' : '島の相談イベントで自分の答えを選んだこと');
      if (Object.keys(state.residentEventsDone || {}).length > 0) highlights.push(isPreschool ? 'じゅうにんと おはなししたこと' : '住人たちと対話したこと');
      const hText = highlights.length > 0 ? highlights.slice(0, 2).join('や、') : (isPreschool ? 'しまを たんけんしたこと' : '島を探索したこと');

      step1 = isPreschool
        ? `さっき ${hText}、ちゃんと みていたよ。じぶんなりに くふうして すごく がんばっていたね。`
        : `さっき${hText}、ちゃんと見ていたよ。うまくいくときも迷う場面も、自分なりのペースで丁寧に向き合っていたね。`;
    }

    const landmark = (MMI.CONFIG.ISLAND_LANDMARKS || []).find((l) => l.strengthId === st.id);
    const landmarkNote = landmark
      ? (isPreschool
        ? `\n\n🏝️ この ちからが みつかって、しまに「${landmark.nameEasy}」が そだつよ！`
        : `\n\n🏝️ この強みが見つかることで、島に「${landmark.name}」が建ちます！`)
      : '';

    const step2 = isPreschool
      ? `✨ ${age.ui.goodTitle}：\nきみは「${stTitle}」が とくい みたいだよ。${stSummary}`
      : `✨ ${age.ui.goodTitle}：\n決めつけるつもりはないけれど、今の遊び方を見ていると「${stTitle}」がよく表れているね。${stSummary}`;

    const step3 = isPreschool
      ? `🌱 ${age.ui.weakTitle}：\n${weakPoint}\n\nおうちでも「${stMission}」を ためしてみてね。`
      : `🌱 ${age.ui.weakTitle}：\n${weakPoint}\n\nよかったら日常でも「${stMission}」を試してみてね。`;

    return {
      text: `${step1}\n\n${step2}\n\n${step3}${landmarkNote}`,
      strength: st,
      evidence: analysis.evidenceText,
      mode: 'demo'
    };
  }

  let replyCounter = 0;
  function pickVariant(list) {
    const idx = replyCounter % list.length;
    replyCounter += 1;
    return list[idx];
  }

  function buildDemoChatReply(state, userText) {
    const t = userText.trim();
    const isPreschool = state.ageGroup === 'preschool';
    const s = state.stats || {};

    if (/^(おはよう|こんにちは|こんばんは|やあ|ハロー|ただいま|はじめまして)/.test(t)) {
      return pickVariant(isPreschool
        ? [
          'こんにちは！きょうも きてくれて うれしいよ。しま で なにを して あそぼうか？',
          'おはよう！いい おてんきだね。うみべや おはなだん、じゅうにんたちも まっているよ。'
        ]
        : [
          'こんにちは。今日も島に来てくれてうれしいよ。いま気になっていることはあるかな？',
          'おかえりなさい。釣りや宝探し、お店や住人との会話など、好きなペースで楽しんでいってね。'
        ]);
    }
    if (/(ありがとう|ありがと|サンキュー|たすかった)/.test(t)) {
      return pickVariant([
        'どういたしまして。そう言ってもらえると、私もとてもあたたかい気持ちになるよ。',
        'こちらこそ話してくれてありがとう。またいつでも気軽に立ち寄ってね。'
      ]);
    }
    if (/(つり|釣り|さかな|魚|ウキ|釣れ|つれ)/.test(t)) {
      return pickVariant([
        `いままで魚を${s.fishSuccess || 0}匹釣ったんだね。ウキが小さく揺れるときは我慢して、大きく沈んだ瞬間に合わせるのがコツだよ。`,
        '大物やレア魚はなかなか出会えないからこそ、釣れたときの達成感が大きいよね。東の橋をかけると新しい海辺にも行けるよ。'
      ]);
    }
    if (/(むし|虫|あみ|網|カブト|クワガタ|チョウ|にげ|逃げ)/.test(t)) {
      return pickVariant([
        '虫取りは「そーっと歩き」でゆっくり間合いを詰めるのがポイントだよ。木を揺らすと隠れていた虫が出てくることもあるよ。',
        'カブトムシやクワガタを探すなら、時間帯を「よる」に切り替えるのがおすすめだよ。'
      ]);
    }
    if (/(たから|宝|たんけん|探検|マップ|地図)/.test(t)) {
      return pickVariant([
        '島のあちこちにキラキラ光る宝ものが隠れているんだ。歩いて近づいてアクションボタンを押すと掘り出せるよ。',
        'たからさがしは観察力と好奇心が光る遊びだね。見つけた宝ものは図鑑にも記録されるよ。'
      ]);
    }
    if (/(おかね|お金|おみせ|お店|ちょきん|貯金|コイン|とうし|投資)/.test(t)) {
      return pickVariant([
        '西側にあるコハルさんの「にじいろマーケット」では、年齢に合わせたお金の体験ができるよ。貯金やお買い物、お店のやりくりも試してみてね。',
        'コインを今すぐ使うか、目標のために貯めておくか考えるのも大切な体験だね。'
      ]);
    }
    if (/(はな|花|たね|種|みず|水やり|そだて)/.test(t)) {
      return pickVariant([
        '花壇に種をまいてコツコツ水やりをすると、きれいな花が咲くよ。咲いた花はコインにしたり、島の彩りとして楽しめるんだ。',
        '少しずつ育っていく様子を見るのって落ち着くよね。コハルさんのお店でいろいろな種も手に入るよ。'
      ]);
    }
    if (/(たいりょく|体力|つかれ|疲れ|ねむ|眠|おなか|お腹|りんご|やす|休)/.test(t)) {
      return pickVariant([
        `いまの体力は ${state.stamina || 0} だよ。無理しすぎず、りんごを食べたり夜にぐっすり休んだりするのも大切な力なんだ。`,
        'たくさん動くと体力も減るよね。自分のコンディションに気づいて休めるのはとても素敵なことだよ。'
      ]);
    }
    if (/(ともだち|友達|けんか|ケンカ|なかま|仲間|かぞく|家族)/.test(t)) {
      return pickVariant([
        '人との関わりって、うれしいこともあれば少し迷うこともあるよね。海辺のハルやレンも相談があるみたいだから、よかったら話してみて。',
        '身近な人のことを話してくれてありがとう。相手の気持ちも、自分の気持ちも、どちらも大切にできるといいね。'
      ]);
    }
    if (/(くやし|悔し|むずかし|難し|できない|失敗|しっぱい|ダメ|だめ|いやだ|悲し|かなし)/.test(t)) {
      return pickVariant([
        'うまくいかないときは悔しいよね。でも悔しくなるのは、それだけ真剣に向き合った証拠でもあるんだよ。少し深呼吸して、できそうな小さな一歩から試してみよう。',
        '失敗してもまったく大丈夫だよ。この島では何度でもやり直せるし、その経験がぜんぶ自分の力になっていくからね。'
      ]);
    }
    if (/(たのし|楽し|うれし|嬉し|やった|最高|すごい|おもしろ|面白)/.test(t)) {
      return pickVariant([
        'それを聞いて私も嬉しくなったよ。どんな瞬間がいちばん心に残ったか、よかったら教えてくれる？',
        '素敵だね。「楽しい」と感じる気持ちは、自分の得意なことや好きなことを見つける一番のヒントになるよ。'
      ]);
    }
    if (/(いいところ|とくい|強み|じぶん|自分|タイプ|しま|島)/.test(t)) {
      return '上の「今日のあそびをふりかえる」ボタンを押すと、これまでの遊びから見えた強みが図鑑に増えて、島にも灯台や花畑が建っていくよ。';
    }
    if (/[？?]$/.test(t) || /(なに|何|どこ|いつ|どう|なぜ|なんで)/.test(t)) {
      return pickVariant([
        `いい疑問だね。「${t}」について一緒に考えてみよう。島を歩いて試したり、住人に聞いてみると新しいヒントが見つかるかもしれないよ。`,
        `なるほど、「${t}」が気になったんだね。自分で疑問を持てるのは、とても良い観察力のしるしだよ。`
      ]);
    }

    return pickVariant(isPreschool
      ? [
        `「${t}」なんだね。おしえてくれて うれしいよ。もうすこし きかせてくれる？`,
        `なるほど、「${t}」って おもったんだね。きみの かんがえ、すてきだよ。つぎは なにを してみたい？`,
        `うんうん、「${t}」だね。いつでも きみの おはなしを きくからね。`
      ]
      : [
        `「${t}」って感じたんだね、話してくれてありがとう。そう思ったきっかけって、何かあったのかな？`,
        `なるほど、「${t}」かあ。自分の言葉で素直に表現できるのは素敵だね。これから島でやってみたいことはある？`,
        `いい視点だね。「${t}」という気持ち、大切にしてほしいな。よかったら振り返りも試してみてね。`
      ]);
  }

  async function callGeminiAPI(apiKey, systemInstruction, userPrompt) {
    if (global.navigator && global.navigator.onLine === false) {
      throw new Error('OFFLINE');
    }
    const model = MMI.CONFIG.GEMINI_MODEL;
    const url = `${MMI.CONFIG.GEMINI_ENDPOINT_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const payload = {
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.7, maxOutputTokens: 700 }
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      throw new Error(`Gemini API Error (${res.status}): ${errBody.slice(0, 120)}`);
    }

    const data = await res.json();
    const candidate = data && data.candidates && data.candidates[0];
    const parts = candidate && candidate.content && candidate.content.parts;
    const text = parts ? parts.map((p) => p.text || '').join('') : '';
    if (!text) throw new Error('Gemini API returned empty text');
    return text.trim();
  }

  MMI.Gemini = {
    async reflectOnLogs(state) {
      const apiKey = MMI.Storage.getApiKey();
      const analysis = analyzePlayData(state);
      const age = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
      const isYoung = isYoungAge(state.ageGroup);

      if (!apiKey) {
        return buildDemoReflection(state, analysis);
      }

      const kanjiRule = state.ageGroup === 'preschool'
        ? '【最重要】年中・年長さん向けなので、漢字は使わず「すべてひらがなとカタカナ」だけで、短い文でやさしく書いてください。「強み」は「とくいな こと」と表現してください。'
        : state.ageGroup === 'elementary'
          ? '【重要】小学生向けなので、むずかしい漢字や熟語はさけ、読みやすく親しみやすい日本語にしてください。'
          : '【重要】中高生向けなので、対等で落ち着いた自然な日本語にし、「強み・得意なところ」と「伸びしろ」をわかりやすく整理してください。';

      const systemPrompt = [
        'あなたは3Dの島ゲーム「Meet Me Island」の案内役のフクロウ「ホー博士」です。',
        `プレイヤーの年齢帯：${age.label}`,
        `エリクソンの心理社会的発達段階：${age.eriksonStage}`,
        `話し方の方針：${age.guidanceFocus}`,
        kanjiRule,
        '',
        '【話し方と構成のルール（必ず守ること）】',
        '1. 過度なキャラ語尾（「ホーホー！」の連発など）や堅い箇条書きは避け、万人受けする自然で温かい語りかけにしてください。',
        `2. 自然な流れの中で「さっきの行動の受け止め」→「✨ ${age.ui.goodTitle}」→「🌱 ${age.ui.weakTitle}と日常の小さな一歩」の三段構えで伝えてください。`,
        '3. 必ずプレイヤーの具体的なプレイ記録を根拠にすること。',
        '4. 性格を断定しない。MBTIなど既存診断名は使わない。',
        '',
        MMI.Safety.getSystemSafetyPrompt()
      ].join('\n');

      const stTitle = isYoung ? analysis.chosenStrength.titleEasy : analysis.chosenStrength.title;
      const userPrompt = [
        `見つけてあげたい強み候補：「${stTitle}」`,
        'プレイヤーの島でのプレイ記録：',
        analysis.evidenceText,
        '',
        '上記をもとに、ホー博士として温かく振り返りメッセージを作成してください。'
      ].join('\n');

      try {
        const aiText = await callGeminiAPI(apiKey, systemPrompt, userPrompt);
        return {
          text: aiText,
          strength: analysis.chosenStrength,
          evidence: analysis.evidenceText,
          mode: 'gemini'
        };
      } catch (err) {
        const fallback = buildDemoReflection(state, analysis);
        const note = (err && err.message === 'OFFLINE')
          ? '（※オフラインのため おためしモードでお話しします）'
          : '（※接続エラーのため おためしモードでお話しします）';
        fallback.text = `${note}\n\n` + fallback.text;
        fallback.mode = 'demo-fallback';
        return fallback;
      }
    },

    async chatWithOwl(state, userText) {
      const safety = MMI.Safety.inspectUserMessage(userText);
      if (!safety.allowSendToAI) {
        return { text: safety.owlReply, safetyBannerHtml: safety.bannerHtml, blockedBySafety: true };
      }

      const apiKey = MMI.Storage.getApiKey();
      if (!apiKey) {
        return { text: buildDemoChatReply(state, userText), safetyBannerHtml: null, blockedBySafety: false };
      }

      const age = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
      const analysis = analyzePlayData(state);

      const systemPrompt = [
        'あなたは3Dの島ゲーム「Meet Me Island」の案内役「ホー博士」です。',
        `プレイヤーの年齢帯：${age.label}（${age.eriksonStage}）`,
        `話し方：${age.guidanceFocus}`,
        '過度なキャラ語尾を避け、誰が読んでも心地よい自然であたたかい会話として120〜200文字程度で返事し、自分で気づける問いかけを1つ入れてください。',
        MMI.Safety.getSystemSafetyPrompt()
      ].join('\n');

      const userPrompt = [
        `最近の島でのプレイ記録：\n${analysis.evidenceText}`,
        `プレイヤーの言葉：「${userText}」`
      ].join('\n\n');

      try {
        const aiText = await callGeminiAPI(apiKey, systemPrompt, userPrompt);
        return { text: aiText, safetyBannerHtml: null, blockedBySafety: false };
      } catch (_) {
        return {
          text: buildDemoChatReply(state, userText),
          safetyBannerHtml: null,
          blockedBySafety: false
        };
      }
    },

    async generateTypeCardComment(state, profile) {
      const apiKey = MMI.Storage.getApiKey();
      const age = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
      if (!apiKey) return `${profile.goodText}\n${profile.weakText}`;

      const systemPrompt = [
        'あなたは「Meet Me Island」の案内役「ホー博士」です。',
        `プレイヤーの年齢帯：${age.label}（${age.eriksonStage}）`,
        `話し方：${age.guidanceFocus}`,
        '自然な語り口で、得意なところと伸ばせる視点に分けて200文字程度で温かく伝えてください。MBTI名は使わないこと。',
        MMI.Safety.getSystemSafetyPrompt()
      ].join('\n');

      const userPrompt = [
        `見えたタイプ：${profile.displayName}`,
        `根拠：\n${profile.evidenceItems.join('\n') || '島を探索中'}`
      ].join('\n');

      try {
        return await callGeminiAPI(apiKey, systemPrompt, userPrompt);
      } catch (_) {
        return `${profile.goodText}\n${profile.weakText}`;
      }
    },

    /**
     * 島の住人（5人）のAI会話（自然であたたかい万人受けの話し方）
     */
    async chatWithResident(state, resident, userText) {
      const safety = MMI.Safety.inspectUserMessage(userText);
      if (!safety.allowSendToAI) {
        return { text: safety.owlReply, safetyBannerHtml: safety.bannerHtml, blockedBySafety: true };
      }

      const age = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
      const apiKey = MMI.Storage.getApiKey();

      const buildDemoResidentReply = () => {
        const t = userText.trim();
        if (/(おはよう|こんにちは|やあ|こんばんは)/.test(t)) {
          if (resident.id === 'ganta') return 'こんにちは！今日もいい天気だね。ものづくりでも遊びでも、自分のペースでコツコツいこう。';
          if (resident.id === 'mike') return 'こんにちは！会えてうれしいよ。今日は島でどんな新しい発見を探しにいこうか？';
          if (resident.id === 'koharu') return 'こんにちは！お花もいい香りだよ。よかったらにじいろマーケットものぞいてみてね。';
          if (resident.id === 'ren') return 'こんにちは。島を歩いていると面白い手がかりが見つかるよね。今日は何から調べてみる？';
          return 'こんにちは！来てくれてうれしいよ。海の風が気持ちいいね、ゆっくり話していってね。';
        }
        if (/(ありがとう|ありがと|たすかった)/.test(t)) {
          return 'こちらこそありがとう！そう言ってもらえるとすごく嬉しいよ。またいつでも声をかけてね。';
        }
        if (/(おかね|お金|おみせ|お店|ちょきん|貯金|はな|花)/.test(t)) {
          if (resident.id === 'koharu') return 'お金のやりくりも花づくりも、少しずつ育てていくのが楽しいよね。目標を決めて貯めるのもおすすめだよ。';
          return 'にじいろマーケットでコハルさんがお店とお花壇を開いているよ。貯金や花づくりもぜひ試してみてね。';
        }
        if (/(たから|宝|ちず|地図|たんけん|探検)/.test(t)) {
          if (resident.id === 'ren') return '島のあちこちにキラキラ光る宝ものが隠れているんだ。歩いているときによく周りを見てみるといいよ。';
          return '宝探しのことならレンが詳しいよ！島で光っている場所を見つけたら近づいて調べてみてね。';
        }
        if (/(くやし|悔し|むずかし|難し|しっぱい|失敗|できない|いやだ)/.test(t)) {
          if (resident.id === 'ganta') return 'うまくいかないと悔しいよね。でも小さく分けて1つずつ取り組めば、きっと前に進めるよ。';
          if (resident.id === 'koharu') return 'お花もすぐには咲かないけれど、少しずつ水をあげればちゃんと育つよ。焦らなくて大丈夫。';
          return 'そうだったんだね、話してくれてありがとう。うまくいかない日もぜんぜん大丈夫だよ。いま何が一番気になっているか聞かせてくれる？';
        }
        if (/(たのし|楽し|うれし|嬉し|すき|好き|やりたい)/.test(t)) {
          return 'それはすごくいいね！自分が「楽しいな」「やってみたい」と感じる瞬間は、自分らしさを見つける大事なヒントになるよ。';
        }

        if (resident.id === 'ganta') {
          return pickVariant([
            `「${t}」かあ、なるほどね。橋をつくるときも似たようなことを考えるよ。今コツコツ続けてみたいことって何かある？`,
            `「${t}」って話してくれてありがとう。一歩ずつ進めればきっと形になるよ。次はどんなことに挑戦してみたい？`
          ]);
        }
        if (resident.id === 'mike') {
          return pickVariant([
            `「${t}」っていいね！聞いていて私もワクワクしてきたよ。ほかに「これやってみたい」と思うことはある？`,
            `なるほど、「${t}」なんだね。自分の気持ちに素直になれるって素敵だよ。今日は島のどこを歩いてみたい？`
          ]);
        }
        if (resident.id === 'koharu') {
          return pickVariant([
            `「${t}」なんだね、教えてくれてありがとう。これから育ててみたいことや、目標にしてみたいことはあるかな？`,
            `素敵な考え方だね。「${t}」を大切にしながら、島での暮らしもゆっくり楽しんでいこうね。`
          ]);
        }
        if (resident.id === 'ren') {
          return pickVariant([
            `「${t}」という視点、面白いね。どうしてそう感じたのか、もう少し話を聞かせてもらえるかな？`,
            `なるほど、「${t}」か。自分で考えて言葉にできるのは大事な力だよ。気になることがあればまた一緒に整理しよう。`
          ]);
        }
        return pickVariant([
          `「${t}」って教えてくれてありがとう。自分の気持ちを言葉にできるのって大事だよね。ホッと安心できるのはどんなとき？`,
          `なるほど、「${t}」なんだね。誰かと比べなくていいから、君らしいペースを大切にしてね。`
        ]);
      };

      if (!apiKey) {
        return { text: buildDemoResidentReply(), safetyBannerHtml: null, blockedBySafety: false };
      }

      const systemPrompt = [
        `あなたは3Dの島ゲーム「Meet Me Island」に暮らす住人「${resident.name}」（${resident.species}）です。`,
        `プレイヤーの年齢帯：${age.label}（${age.eriksonStage}）`,
        `あなたの会話テーマ（エリクソンの視点）：${resident.eriksonAxis}`,
        `話し方と言葉レベル：${age.guidanceFocus}`,
        '過度なキャラ語尾は避け、自然であたたかく共感しながら120〜180文字程度で返事し、相手が自分の強みや気持ちに気づける優しい問いかけを1つ入れてください。',
        MMI.Safety.getSystemSafetyPrompt()
      ].join('\n');

      const userPrompt = `プレイヤーの言葉：「${userText}」`;

      try {
        const aiText = await callGeminiAPI(apiKey, systemPrompt, userPrompt);
        return { text: aiText, safetyBannerHtml: null, blockedBySafety: false };
      } catch (_) {
        return { text: buildDemoResidentReply(), safetyBannerHtml: null, blockedBySafety: false };
      }
    }
  };
})(window);
