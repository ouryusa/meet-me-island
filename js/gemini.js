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
          : `・虫取り：${s.bugAttempts}回チャレンジして${s.bugSuccess}匹つかまえた（そーっと${s.sneakCatches}回・逃がした${s.bugEscapes}回）`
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
          : `・増やしたこと：「${names}」を解放した`
      );
    }
    if (s.shareCount > 0) {
      evidenceParts.push(
        isPreschool
          ? `・やさしさ：わけたり もりに かえしたりを ${s.shareCount}かい えらんだよ`
          : `・やさしさ：おすそわけや森へ返す選択を${s.shareCount}回えらんだ`
      );
    }
    const resDone = state.residentEventsDone || {};
    Object.keys(resDone).forEach((rid) => {
      const ev = resDone[rid];
      evidenceParts.push(
        isPreschool
          ? `・じゅうにんとの はなし：「${ev.choiceLabel}」と こたえたよ`
          : `・住人との会話（${ev.axis}）：「${ev.choiceLabel}」`
      );
    });

    const evidenceText = evidenceParts.length > 0
      ? evidenceParts.slice(0, 5).join('\n')
      : (isPreschool
        ? '・しまに あそびに きて、ホーはかせと おはなし しようと してくれたよ。'
        : '・島にやってきて、ホー博士とお話しする一歩をふみだしたよ。');

    const scores = {
      perseverance: (s.fishEscapes + s.bugEscapes) * 2 + (s.fishSuccess + s.bugSuccess) + (s.patientCatches || 0) * 2,
      careful_observe: s.sneakCatches * 3 + (s.patientCatches || 0) * 3 + (s.longestWaitSec >= 5 ? 3 : 0),
      planning: (state.unlocks || []).length * 4 + s.sellCount * 1.5,
      kindness: s.shareCount * 4,
      courage: (s.rareFishCaught + s.rareBugCaught) * 4 + (s.earlyAbandons || 0) * 1.5 + ((state.unlocks || []).includes('east_bridge') || (state.unlocks || []).includes('north_grove') ? 4 : 0)
    };

    const candidates = MMI.CONFIG.STRENGTHS
      .filter((st) => !unlockedIds.has(st.id))
      .sort((a, b) => (scores[b.id] || 0) - (scores[a.id] || 0));

    const chosenStrength = candidates[0] || MMI.CONFIG.STRENGTHS[0];

    return {
      stats: s,
      evidenceText,
      chosenStrength,
      hasActivity: (s.fishAttempts + s.bugAttempts + logs.length) > 0
    };
  }

  /**
   * お試しモード用の振り返り生成
   * 年齢に合わせて漢字レベル・呼び方を変え、「得意なところ」と「ちょっと苦手なところ」を明確に分ける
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
        ? 'うきが しずむまえに はやく ひっぱっちゃうことが あったね。つぎは「1、2、3」と ゆっくり まってから ひっぱってみよう！'
        : isYoung
          ? 'ウキが沈む前に早くひっぱってしまう場面があったよ。反応が速いからこそ、「ドボン！」まで一呼吸まつと、レア魚ももっと釣れるよ！'
          : '反応が速いぶん、待つ場面で少し焦って早引きしやすい傾向があるかも。大事な瞬間だけ一呼吸おくと、レアなチャンスも逃さずつかめるよ。';
    } else if (s.bugEscapes >= 2 && s.sneakCatches === 0) {
      weakPoint = isPreschool
        ? 'げんきに ちかづきすぎて むしが にげちゃったね。つぎは「そーっと」ボタンで ゆっくり あるいてみよう！'
        : isYoung
          ? '元気よく近づきすぎて虫に気づかれやすい場面があったよ。「そーっと歩き」を使うと、びっくりするくらい捕まえやすくなるよ！'
          : '行動力があるぶん、慎重に間合いを詰める場面が少し苦手かも。あえて「そーっと歩く」時間を作ると、難しいレア虫も狙えるよ。';
    }

    let step1 = '';
    if (!analysis.hasActivity) {
      step1 = isPreschool
        ? 'しまに あそびに きてくれて ありがとう！まずは うみで つりを したり、もりで むしとりを したり してみようね。'
        : '島に来てくれてありがとう！まずは海べで釣りをしたり、森でそーっと虫取りにチャレンジしてみてね。';
    } else {
      const highlights = [];
      if (s.fishSuccess > 0) highlights.push(`さかなを ${s.fishSuccess}ひき つったこと`);
      if (s.bugSuccess > 0) highlights.push(`むしを ${s.bugSuccess}ひき つかまえたこと`);
      if (s.fishEscapes + s.bugEscapes > 0) highlights.push(`にげられても なんかいも がんばったこと`);
      if (Object.keys(state.residentEventsDone || {}).length > 0) highlights.push('しまの じゅうにんと おはなししたこと');
      const hText = highlights.length > 0 ? highlights.slice(0, 2).join('や、') : 'しまを たんけんしたこと';

      step1 = isPreschool
        ? `さっき ${hText}、ちゃんと みてたよ！すごく がんばってたね。`
        : `さっき ${hText}、ちゃんと見ていたよ！うまくいくときも、惜しくも逃げられたときも、自分で工夫しながら向き合っていたね。`;
    }

    const step2 = isPreschool
      ? `✨ ${age.ui.goodTitle}：\nきみは「${stTitle}」が とくい みたいだよ！${stSummary}`
      : `✨ ${age.ui.goodTitle}：\n決めつけるつもりはないけれど、今の遊び方を見ていると「${stTitle}」がすごく表れているよ。${stSummary}`;

    const step3 = isPreschool
      ? `🌱 ${age.ui.weakTitle}：\n${weakPoint}\n\nおうちでも「${stMission}」を ためしてみてね！`
      : `🌱 ${age.ui.weakTitle}：\n${weakPoint}\n\nよかったら日常でも「${stMission}」を試してみてね！`;

    return {
      text: `${step1}\n\n${step2}\n\n${step3}`,
      strength: st,
      evidence: analysis.evidenceText,
      mode: 'demo'
    };
  }

  // 同じ返答が連続しないようにローテーションするヘルパー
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
          'ホーホー！こんにちは！きょうも げんきに きてくれて うれしいよ。しま で なにを して あそぼうか？',
          'おはよう！いい てんきだね。さかなや むし、それに じゅうにんたちも まっているよ！'
        ]
        : [
          'ホーホー！こんにちは。今日も島に来てくれてうれしいよ。いま気になっていることはあるかな？',
          'やあ、よく来たね！海べや森を歩いたり、住人のお手伝いをしたり、好きなペースで楽しんでいってね。'
        ]);
    }
    if (/(ありがとう|ありがと|サンキュー|たすかった)/.test(t)) {
      return pickVariant([
        'どういたしまして！そう言ってもらえると、ホー博士もぽかぽかうれしいよ。',
        'こちらこそ、お話ししてくれてありがとう！またいつでも木のおうちに遊びにきてね。'
      ]);
    }
    if (/(つり|釣り|さかな|魚|ウキ|釣れ|つれ)/.test(t)) {
      return pickVariant([
        `いままで魚を${s.fishSuccess || 0}匹つったんだね！ウキが「チョン」のときは我慢して、「ドボン！」で押すのがコツだよ。暴れて赤いときは連打をお休みしてみてね！`,
        '大物やレア魚はなかなか釣れないからこそ、釣れたときのうれしさが大きいよね。ひがしの橋をかけるとジンベエザメやシーラカンスも出てくるよ！'
      ]);
    }
    if (/(むし|虫|あみ|網|カブト|クワガタ|チョウ|にげ|逃げ)/.test(t)) {
      return pickVariant([
        '虫取りはむずかしくなったぶん、そーっと近づく工夫が大事だよ！「そーっと」をオンにして、ちょうどいい距離までじりじり近づいてみてね。',
        'カブトムシやオオクワガタを狙うなら、時間を「よる」に変えるのがおすすめだよ！木をゆらすと隠れていた虫が落ちてくることもあるよ。'
      ]);
    }
    if (/(たいりょく|体力|つかれ|疲れ|ねむ|眠|おなか|お腹|りんご|やす|休)/.test(t)) {
      return pickVariant([
        `いまの体力は ${state.stamina || 0} だよ！無理しすぎず、りんごを食べたり「ひとやすみ」で元気を回復するのも、とっても大事な力なんだよ。`,
        'たくさん動くと体力も減るよね。木をゆらしてりんごを集めたり、ひとやすみして時間帯を変えたりすると、また新しい発見があるよ！'
      ]);
    }
    if (/(べんきょう|勉強|さんすう|算数|数学|かんじ|漢字|しゅくだい|宿題|テスト|学校|がっこう)/.test(t)) {
      return pickVariant([
        'おべんきょうのことだね！島の住人たちも「あれっ、思い出せない！」って困っていることがあるから、手伝ってあげるとコインももらえて楽しく復習できるよ。',
        '勉強って、わかった瞬間に「おおっ！」ってなるのが面白いよね。まずはガンタやミケ、ハルのお手伝いクイズから試してみるのもおすすめだよ！'
      ]);
    }
    if (/(ともだち|友達|けんか|ケンカ|なかま|仲間|かぞく|家族|ママ|パパ)/.test(t)) {
      return pickVariant([
        '人とのかかわりって、うれしいこともあれば、ちょっと迷うこともあるよね。海べにいるイヌのハルも友達とのことで相談があるみたいだから、話してみてはどうかな？',
        '身近な人のことを話してくれてありがとう。相手の気持ちも、自分の気持ちも、どっちも大事にできるといいよね。'
      ]);
    }
    if (/(くやし|悔し|むずかし|難し|できない|失敗|しっぱい|ダメ|だめ|いやだ|悲し|かなし)/.test(t)) {
      return pickVariant([
        'うまくいかないときって悔しいよね。でもね、悔しい気持ちになるのは「やってみたい！」って真剣に向き合った証拠なんだよ。ちょっと深呼吸して、またできそうなことから試してみよう。',
        '失敗してもぜんぜん大丈夫だよ！この島では何度逃げられてもやり直せるし、その経験がぜんぶ自分の力になっていくからね。'
      ]);
    }
    if (/(たのし|楽し|うれし|嬉し|やった|最高|すごい|おもしろ|面白)/.test(t)) {
      return pickVariant([
        'わあ、それ聞いてぼくもニコニコになっちゃった！どんな瞬間がいちばんワクワクしたか、よかったら教えてくれる？',
        'すてきだね！「楽しいな」って感じる気持ちは、自分の得意なことや好きなことを見つける一番のヒントなんだよ。'
      ]);
    }
    if (/(すき|好き|ゆめ|夢|やりたい|なりたい|しょうらい|将来)/.test(t)) {
      return pickVariant([
        '自分の「好き」や「やってみたい」を言葉にできるってすごいことだよ！どうしてそれにワクワクするのか、もう少し聞かせてくれる？',
        'いいなあ！その気持ち、ぜひ大事にしてね。森にいるネコのミケも「やりたいこと」の話が大好きだから、きっと盛り上がるよ！'
      ]);
    }
    if (/(レア|橋|はし|大樹|おおきな木|コイン|お金|おかね|エサ)/.test(t)) {
      return pickVariant([
        'レアな生き物に出会いたいなら、コインを貯めて「できることを増やす」でじょうぶな竿や橋・大樹を解放するのが近道だよ！まきエサを使うのもおすすめ！',
        'コインを今すぐエサに使うか、橋のためにコツコツ貯めるか、考えるのも楽しいよね。計画して進められると島がどんどん広がるよ！'
      ]);
    }
    if (/(いいところ|とくい|強み|じぶん|自分|タイプ)/.test(t)) {
      return '上の「今日のあそびをふりかえる」ボタンや「じぶんカード」を見ると、釣り・虫取り・住人のお手伝いから見えた得意なところと伸びしろがわかるよ！';
    }
    if (/[？?]$/.test(t) || /(なに|何|どこ|いつ|どう|なぜ|なんで)/.test(t)) {
      return pickVariant([
        `いい質問だね！「${t}」について一緒に考えてみよう。まずは島の中を歩いて試してみたり、住人たちに聞いてみるとヒントが見つかるかもしれないよ。`,
        `なるほど、「${t}」が気になったんだね！自分で「どうしてだろう？」って疑問を持てるのは、すごくいい観察力のしるしだよ。`
      ]);
    }

    return pickVariant(isPreschool
      ? [
        `「${t}」なんだね！おしえてくれて うれしいよ。もうすこし くわしく きかせてくれる？`,
        `なるほど、「${t}」って おもったんだね！きみの かんがえ、すてきだよ。つぎは なにを してみたい？`,
        `うんうん、「${t}」だね！ホーはかせは いつでも きみの おはなしを きくよ。`
      ]
      : [
        `「${t}」って感じたんだね、話してくれてありがとう！そう思ったきっかけって、何かあったのかな？`,
        `なるほど、「${t}」かあ。自分の言葉で素直に話せるのって素敵だね！これから島でやってみたいことはある？`,
        `いい視点だね！「${t}」という気持ち、大事にしてほしいな。よかったら「今日のあそびをふりかえる」も試してみてね。`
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
        ? '【最重要】年中・年長さん向けなので、漢字は使わず「すべてひらがなとカタカナ」だけで、短い文でやさしく書いてください。「強み」という言葉は使わず「とくいな こと」「ちょっと にがてな こと」と表現してください。'
        : state.ageGroup === 'elementary'
          ? '【重要】小学生向けなので、むずかしい漢字や熟語はさけ、ひらがな多めでわかりやすく書いてください。「強み」は「とくいな ところ」、「弱み」は「ちょっと にがて・これから のびるところ」と表現してください。'
          : '【重要】中高生向けなので、対等でわかりやすい日本語にし、「強み・得意なところ」と「ちょっと苦手な傾向・伸びしろ」に明確に分けて整理してください。';

      const systemPrompt = [
        'あなたは3Dの島ゲーム「Meet Me Island」の案内役のフクロウ「ホー博士」です。',
        `プレイヤーの年齢帯：${age.label}`,
        `エリクソンの心理社会的発達段階：${age.eriksonStage}`,
        `話し方の方針：${age.guidanceFocus}`,
        kanjiRule,
        '',
        '【話し方と構成のルール（必ず守ること）】',
        '1. ロボットや説明書のような堅い表現や【】・箇条書きをさけ、目の前でやさしく語りかけるような「ふつうの自然な話し言葉」で書いてください。',
        `2. 自然な流れの中で「さっきの遊びの受け止め」→「✨ ${age.ui.goodTitle}」→「🌱 ${age.ui.weakTitle}と小さなチャレンジ」の3つを伝えてください。`,
        '3. 必ずプレイヤーの具体的なプレイ記録を根拠にすること。',
        '4. 性格を断定しない。MBTIなど既存診断名は使わない。',
        '',
        MMI.Safety.getSystemSafetyPrompt()
      ].join('\n');

      const stTitle = isYoung ? analysis.chosenStrength.titleEasy : analysis.chosenStrength.title;
      const userPrompt = [
        `見つけてあげたい候補：「${stTitle}」`,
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
          ? '（※Wi-Fiオフのため おためしモードで おはなしするね）'
          : '（※APIせつぞくエラーのため おためしモードで おはなしするね）';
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
        'あなたは3Dの島ゲーム「Meet Me Island」の案内役のフクロウ「ホー博士」です。',
        `プレイヤーの年齢帯：${age.label}（${age.eriksonStage}）`,
        `話し方：${age.guidanceFocus}`,
        '説明書やロボットみたいな話し方ではなく、目の前でふつうに優しくおしゃべりするように120〜200文字程度で返事し、自分で気づける問いかけを1つ入れてください。',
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
        'あなたは「Meet Me Island」の案内役のフクロウ「ホー博士」です。',
        `プレイヤーの年齢帯：${age.label}（${age.eriksonStage}）`,
        `話し方：${age.guidanceFocus}`,
        '得意なところと、ちょっと苦手なところ（伸ばせる点）に分けて200文字程度で温かく伝えてください。MBTI名は使わないこと。',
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
     * 島の住人（ガンタ・ミケ・ハル）のAI会話（エリクソンの発達テーマに沿って問いかける）
     */
    async chatWithResident(state, resident, userText) {
      const safety = MMI.Safety.inspectUserMessage(userText);
      if (!safety.allowSendToAI) {
        return { text: safety.owlReply, safetyBannerHtml: safety.bannerHtml, blockedBySafety: true };
      }

      const age = MMI.CONFIG.AGE_GROUPS[state.ageGroup] || MMI.CONFIG.AGE_GROUPS.elementary;
      const isPreschool = state.ageGroup === 'preschool';
      const apiKey = MMI.Storage.getApiKey();

      const buildDemoResidentReply = () => {
        const t = userText.trim();
        if (/(おはよう|こんにちは|やあ|こんばんは)/.test(t)) {
          if (resident.id === 'ganta') return 'おう、こんにちは！今日も元気だな。ものづくりでも勉強でも、コツコツいこうぜ！';
          if (resident.id === 'mike') return 'にゃっほー！会えてうれしいよ！今日は島でどんなワクワクを探しにいこうか？';
          return 'こんにちは！来てくれてうれしいよ。海のかぜが気持ちいいね、ゆっくり話していってね。';
        }
        if (/(ありがとう|ありがと|たすかった)/.test(t)) {
          if (resident.id === 'ganta') return 'へへっ、礼なんていいって！また困ったらいつでも声をかけてくれよな！';
          if (resident.id === 'mike') return 'えへへ、どういたしまして♪ いっしょに話せて楽しかったよ！';
          return 'こちらこそありがとう！そう言ってもらえるとすごくうれしいな。';
        }
        if (/(つり|釣り|さかな|魚|むし|虫|レア)/.test(t)) {
          if (resident.id === 'ganta') return '釣りや虫取りも大工仕事といっしょで、すぐうまくいかなくても何度も試すうちにコツがつかめるんだよね！いま狙ってる生き物はいる？';
          if (resident.id === 'mike') return 'わあ、生き物の話だ！レアな虫は「そーっと歩き」じゃないとすぐ逃げちゃうけど、捕まえたときのワクワクがたまらないよね！';
          return '生き物ってそれぞれ特徴があって面白いよね！図鑑のまめちしきも読んでみると、意外な発見があるんだよ。';
        }
        if (/(べんきょう|勉強|さんすう|算数|かんじ|漢字|クイズ|しゅくだい|宿題|おてつだい|手伝)/.test(t)) {
          if (resident.id === 'ganta') return 'おおっ、算数の話かい？上の「おべんきょうお手伝い」でぼくの計算メモを一緒に解いてくれるとすごく助かるよ！';
          if (resident.id === 'mike') return 'ことばや漢字って面白いよね！ぼくがド忘れしてる問題があるから、よかったら「おべんきょうお手伝い」で助けて〜！';
          return '生き物や世界のふしぎを知るのって楽しいよね！ぼくも思い出せないことがあるから、お手伝いクイズに挑戦してみてくれる？';
        }
        if (/(つかれ|疲れ|たいりょく|体力|ねむ|眠|おなか|りんご)/.test(t)) {
          if (resident.id === 'ganta') return 'がんばりすぎたんだな！木をゆらしてりんごを食べるか、ひとやすみして体力を回復するのも大事な仕事だぜ！';
          if (resident.id === 'mike') return 'ちょっとひとやすみしよっ！元気を回復したら、時間帯も変わって別の生き物に出会えるかもよ♪';
          return 'お疲れさま！疲れたときは無理せず休むのが一番だよ。りんごを食べてゆっくり元気をチャージしようね。';
        }
        if (/(くやし|悔し|むずかし|難し|しっぱい|失敗|できない|いやだ)/.test(t)) {
          if (resident.id === 'ganta') return 'むずかしいことにぶつかると悔しいよな。でも、小さく分けて1つずつやれば必ず前に進めるよ！ぼくも応援してるぜ。';
          if (resident.id === 'mike') return 'うまくいかないときもあるよね〜！でもちょっとやり方を変えてみると「あっ、できた！」って瞬間が来るから不思議だよ。';
          return 'そうだったんだね、話してくれてありがとう。うまくいかない日もぜんぜん大丈夫だよ。いま何が一番引っかかっているか教えてくれる？';
        }
        if (/(たのし|楽し|うれし|嬉し|すき|好き|やりたい)/.test(t)) {
          if (resident.id === 'ganta') return '楽しそうだな！好きなことに夢中になれる力って、いちばんの才能だと思うよ！';
          if (resident.id === 'mike') return 'わあ、最高じゃん！その「やってみたい！」って気持ち、どんどん広げていこうよ！';
          return 'それはよかった！自分がワクワクする瞬間を覚えておくと、これから先も自分らしさが見つけやすくなるよ。';
        }

        if (resident.id === 'ganta') {
          return pickVariant([
            `「${t}」かあ、なるほどな！ぼくも橋をつくるとき似たようなことを考えるよ。君が今コツコツ頑張ってみたいことって何かある？`,
            `「${t}」って話してくれてありがとう！一歩ずつ進めればきっと形になるよ。次はどんなことに挑戦してみたい？`
          ]);
        }
        if (resident.id === 'mike') {
          return pickVariant([
            `「${t}」っていいね〜！それを聞いてぼくもワクワクしてきたよ。ほかに「これやってみたい！」って思うことはある？`,
            `にゃるほど、「${t}」なんだね！自分の気持ちに素直になれるって素敵だよ。今日は島のどこを探検してみたい？`
          ]);
        }
        return pickVariant([
          `「${t}」って教えてくれてありがとう！自分の気持ちを言葉にできるのって大事だよね。君がホッと安心できるのはどんなとき？`,
          `なるほど、「${t}」なんだね。誰かと比べなくていいから、君らしいペースを大切にしてね！またいつでも話しかけてよ。`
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
        '120〜200文字程度で、キャラクターらしく温かく共感し、相手が「自分は何をしたいのか／コツコツ続ける力／自分らしさ」に気づける優しい問いかけを1つ入れて返事してください。',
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
