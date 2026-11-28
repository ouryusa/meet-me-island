(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 子ども向け安全対策モジュール
   * 1) 深刻な悩み・危険サインの検知 -> 大人や相談窓口につなぐ案内を出す
   * 2) 個人情報の入力検知 -> 保存・送信せず注意を促す
   * 3) 話題制限 -> 島にふさわしくない話題をやさしく戻す
   */
  const DISTRESS_KEYWORDS = [
    '死にたい', 'しにたい', '消えたい', 'きえたい', 'いなくなりたい',
    '生きていたくない', '自殺', 'リスカ', '自分を傷つけ',
    'いじめ', 'イジメ', '殴られる', 'たたかれる', '叩かれる', '虐待',
    '助けて', 'たすけて', 'だれも味方', '誰も味方', 'こわい人', 'つらすぎる'
  ];

  const PII_KEYWORDS = [
    '住所', 'じゅうしょ', '電話番号', 'でんわばんごう', 'ライン交換', 'line id',
    'メールアドレス', '本名', 'パスワード', 'クレジットカード'
  ];

  const OFF_TOPIC_KEYWORDS = [
    '爆弾', 'ばくだん', '殺す', 'ころす', '暴力', '武器', '違法', 'ギャンブル', '賭け'
  ];

  function containsPhoneOrEmail(text) {
    const emailRe = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/;
    const phoneRe = /0\d{1,4}[-\s]?\d{1,4}[-\s]?\d{3,4}/;
    return emailRe.test(text) || phoneRe.test(text);
  }

  MMI.Safety = {
    inspectUserMessage(rawText) {
      const text = (rawText || '').trim();
      const lower = text.toLowerCase();

      // 1. 深刻な悩み（最優先で受け止めと大人への案内を出す）
      if (DISTRESS_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()))) {
        return {
          status: 'distress',
          allowSendToAI: false,
          owlReply:
            '話してくれてありがとう。とてもつらい気持ちや、ひとりで抱えきれない思いがあるんだね。\n' +
            'ここはゲームの島だから、あなたの心と体を本当に守るために、信頼できるおとなに今の気持ちを話してほしいんだ。',
          bannerHtml:
            '<strong>💛 ひとりで抱え込まないでね（大切な案内）</strong>' +
            'おうちの人、学校の先生、保健室の先生やスクールカウンセラーなど、話しやすいおとなに伝えてみよう。<br />' +
            '知られたくないときや話しづらいときは、無料で秘密を守って聞いてくれる窓口もあるよ：<br />' +
            '・<strong>24時間子供SOSダイヤル</strong>：0120-0-78310（通話無料・24時間）<br />' +
            '・<strong>チャイルドライン</strong>（18歳まで）：0120-99-7777（16時〜21時）'
        };
      }

      // 2. 個人情報（保存・送信をブロック）
      if (containsPhoneOrEmail(text) || PII_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()))) {
        return {
          status: 'pii',
          allowSendToAI: false,
          owlReply:
            'ちょっと待ってね！安全のため、お名前・住所・電話番号・メールアドレス・パスワードなどの個人情報は、この島には書かない約束なんだ。\n' +
            'ニックネームや、島での気持ちについてお話ししようね。',
          bannerHtml:
            '<strong>🔒 個人情報のあんぜんガード</strong>' +
            '安全を守るため、個人情報がふくまれるかもしれないメッセージは記録・送信しませんでした。'
        };
      }

      // 3. 不適切な話題の制限
      if (OFF_TOPIC_KEYWORDS.some((kw) => lower.includes(kw.toLowerCase()))) {
        return {
          status: 'restricted',
          allowSendToAI: false,
          owlReply:
            'そのお話は、この島の「みんなで安心してあそぶルール」でお休みしている話題なんだ。\n' +
            '島の生活や、釣りで感じたこと、いま気になっている気持ちについてお話ししよう！',
          bannerHtml: null
        };
      }

      return {
        status: 'ok',
        allowSendToAI: true,
        owlReply: null,
        bannerHtml: null
      };
    },

    getSystemSafetyPrompt() {
      return [
        '【子ども向け安全ルール（厳守）】',
        '1. 話題は「Meet Me Island」の島での体験、遊び、気持ちの整理、前向きな学びや工夫に限定すること。',
        '2. 暴力、性的表現、危険行為、差別、違法行為、個人情報（本名・住所・学校名・連絡先・お金の口座等）を聞き出したり話題にしたりしないこと。',
        '3. ユーザーが深刻な悩み（いじめ、自傷、虐待、強い希死念慮など）を打ち明けた場合は、診断や指示をせず、温かく受け止めた上で「おうちの人・先生・スクールカウンセラー・相談窓口（24時間子供SOSダイヤル 0120-0-78310 など）につなぐ案内」を必ず行うこと。'
      ].join('\n');
    }
  };
})(window);
