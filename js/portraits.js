(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 絵本・パステル調の万人受けするキャラクターSVGポートレート生成モジュール
   * 絵文字だけの仮UIを卒業し、どの年齢層にも親しまれる温かみのあるイラストを表示します。
   */
  const BG_PALETTES = {
    owl: ['#e8f4ec', '#cde6d6'],
    ganta: ['#fef0dc', '#f7d8b4'],
    mike: ['#fff1e3', '#fbd9c0'],
    haru: ['#e6f3ff', '#c9e3fc'],
    koharu: ['#fdebf3', '#f8d2e4'],
    ren: ['#edeafd', '#d7d0fa'],
    player: ['#e7f7f2', '#c8ecdf']
  };

  function wrapSvg(id, size, inner) {
    const [c1, c2] = BG_PALETTES[id] || ['#eef6f2', '#d7eae1'];
    const uid = `pg_${id}_${Math.floor(Math.random() * 100000)}`;
    const px = size || 72;
    return `
      <svg class="char-portrait-svg" width="${px}" height="${px}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${c1}" />
            <stop offset="100%" stop-color="${c2}" />
          </linearGradient>
          <clipPath id="${uid}_clip">
            <circle cx="60" cy="60" r="55" />
          </clipPath>
        </defs>
        <circle cx="60" cy="60" r="56" fill="url(#${uid})" stroke="#ffffff" stroke-width="4" />
        <g clip-path="url(#${uid}_clip)">
          ${inner}
        </g>
      </svg>
    `;
  }

  function renderOwl(mood) {
    const smile = mood === 'think'
      ? '<path d="M55 72 Q60 70 65 72" stroke="#b46b24" stroke-width="2.4" fill="none" stroke-linecap="round" />'
      : '<path d="M54 71 Q60 76 66 71" stroke="#b46b24" stroke-width="2.4" fill="none" stroke-linecap="round" />';
    return `
      <!-- 体・翼 -->
      <ellipse cx="60" cy="108" rx="34" ry="26" fill="#7c563b" />
      <ellipse cx="60" cy="106" rx="22" ry="18" fill="#f5e6cc" />
      <path d="M36 96 Q24 106 32 120" fill="#68462e" />
      <path d="M84 96 Q96 106 88 120" fill="#68462e" />
      <!-- 蝶ネクタイ -->
      <polygon points="52,92 60,96 52,100" fill="#3b9c79" />
      <polygon points="68,92 60,96 68,100" fill="#3b9c79" />
      <circle cx="60" cy="96" r="3.5" fill="#2b7a5e" />
      <!-- 頭・羽角 -->
      <path d="M32 45 L25 27 L45 37 Z" fill="#6b4830" />
      <path d="M88 45 L95 27 L75 37 Z" fill="#6b4830" />
      <ellipse cx="60" cy="62" rx="31" ry="28" fill="#8b6246" />
      <!-- ハート型フェイスディスク -->
      <circle cx="48" cy="61" r="15" fill="#f9eedb" />
      <circle cx="72" cy="61" r="15" fill="#f9eedb" />
      <ellipse cx="60" cy="70" rx="18" ry="14" fill="#f9eedb" />
      <!-- 目と丸メガネ -->
      <circle cx="48" cy="60" r="6.5" fill="#2d2a2e" />
      <circle cx="72" cy="60" r="6.5" fill="#2d2a2e" />
      <circle cx="46" cy="58" r="2.2" fill="#ffffff" />
      <circle cx="70" cy="58" r="2.2" fill="#ffffff" />
      <circle cx="48" cy="60" r="10.5" fill="none" stroke="#c8923a" stroke-width="2.4" />
      <circle cx="72" cy="60" r="10.5" fill="none" stroke="#c8923a" stroke-width="2.4" />
      <line x1="58.5" y1="60" x2="61.5" y2="60" stroke="#c8923a" stroke-width="2.4" />
      <!-- ほっぺ・くちばし -->
      <ellipse cx="36" cy="69" rx="5" ry="3.2" fill="#f6a89e" opacity="0.6" />
      <ellipse cx="84" cy="69" rx="5" ry="3.2" fill="#f6a89e" opacity="0.6" />
      <polygon points="56,65 64,65 60,72" fill="#e89a2d" />
      ${smile}
      <!-- 博士帽 -->
      <rect x="43" y="33" width="34" height="8" rx="3" fill="#2f4362" />
      <polygon points="60,20 92,31 60,40 28,31" fill="#3a5278" />
      <line x1="86" y1="32" x2="89" y2="48" stroke="#f0b93b" stroke-width="2.4" stroke-linecap="round" />
      <circle cx="89" cy="49" r="3.2" fill="#f0b93b" />
    `;
  }

  function renderGanta(mood) {
    const mouth = mood === 'think'
      ? '<path d="M55 75 Q60 73 65 75" stroke="#5b3a24" stroke-width="2.5" fill="none" stroke-linecap="round" />'
      : '<path d="M53 73 Q60 80 67 73" stroke="#5b3a24" stroke-width="2.6" fill="none" stroke-linecap="round" />';
    return `
      <!-- 服（オーバーオール） -->
      <ellipse cx="60" cy="110" rx="34" ry="24" fill="#d97736" />
      <rect x="44" y="92" width="32" height="28" rx="6" fill="#466b91" />
      <rect x="46" y="88" width="7" height="14" rx="2" fill="#3b5b7d" />
      <rect x="67" y="88" width="7" height="14" rx="2" fill="#3b5b7d" />
      <circle cx="49.5" cy="99" r="2.3" fill="#f6d167" />
      <circle cx="70.5" cy="99" r="2.3" fill="#f6d167" />
      <!-- バンダナ -->
      <polygon points="44,88 76,88 60,99" fill="#d94f4f" />
      <!-- クマの耳 -->
      <circle cx="34" cy="39" r="12" fill="#8b5a34" />
      <circle cx="34" cy="39" r="6.5" fill="#d4a074" />
      <circle cx="86" cy="39" r="12" fill="#8b5a34" />
      <circle cx="86" cy="39" r="6.5" fill="#d4a074" />
      <!-- 顔 -->
      <ellipse cx="60" cy="62" rx="30" ry="27" fill="#9a663d" />
      <ellipse cx="60" cy="70" rx="16" ry="13" fill="#f4dcc0" />
      <!-- まゆげ・目 -->
      <path d="M41 51 Q47 48 52 51" stroke="#5a3820" stroke-width="2.8" fill="none" stroke-linecap="round" />
      <path d="M68 51 Q73 48 79 51" stroke="#5a3820" stroke-width="2.8" fill="none" stroke-linecap="round" />
      <circle cx="47" cy="59" r="4.6" fill="#262124" />
      <circle cx="73" cy="59" r="4.6" fill="#262124" />
      <circle cx="45.5" cy="57.4" r="1.7" fill="#ffffff" />
      <circle cx="71.5" cy="57.4" r="1.7" fill="#ffffff" />
      <!-- 鼻・口・ほっぺ -->
      <ellipse cx="37" cy="67" rx="5.2" ry="3.2" fill="#f29a8c" opacity="0.55" />
      <ellipse cx="83" cy="67" rx="5.2" ry="3.2" fill="#f29a8c" opacity="0.55" />
      <ellipse cx="60" cy="66" rx="5.5" ry="4" fill="#462b1a" />
      ${mouth}
    `;
  }

  function renderMike(mood) {
    const mouth = mood === 'think'
      ? '<circle cx="60" cy="74" r="2.6" fill="#704932" />'
      : '<path d="M52 72 Q56 76 60 72 Q64 76 68 72" stroke="#704932" stroke-width="2.3" fill="none" stroke-linecap="round" />';
    return `
      <!-- 服＆探検スカーフ -->
      <ellipse cx="60" cy="110" rx="32" ry="24" fill="#e86f8c" />
      <path d="M40 88 Q60 100 80 88 L76 99 Q60 108 44 99 Z" fill="#43a688" />
      <circle cx="60" cy="98" r="4.2" fill="#f6d167" />
      <!-- ネコの耳 -->
      <polygon points="31,52 34,24 52,39" fill="#f4c583" />
      <polygon points="35,47 37,30 48,40" fill="#f7a8b8" />
      <polygon points="89,52 86,24 68,39" fill="#d98a3c" />
      <polygon points="85,47 83,30 72,40" fill="#f7a8b8" />
      <!-- 顔（三毛ブチ模様） -->
      <ellipse cx="60" cy="62" rx="29" ry="26" fill="#fff3df" />
      <path d="M35 47 Q48 36 58 46 Q46 56 34 55 Z" fill="#f1b45c" />
      <path d="M65 39 Q82 40 87 56 Q73 56 68 47 Z" fill="#6b4a35" />
      <!-- 目・キラキラ -->
      <circle cx="47" cy="61" r="5.2" fill="#2b262c" />
      <circle cx="73" cy="61" r="5.2" fill="#2b262c" />
      <circle cx="45.2" cy="59" r="2.0" fill="#ffffff" />
      <circle cx="71.2" cy="59" r="2.0" fill="#ffffff" />
      <circle cx="49" cy="63" r="1.0" fill="#ffffff" />
      <circle cx="75" cy="63" r="1.0" fill="#ffffff" />
      <!-- ひげ・鼻・口・ほっぺ -->
      <ellipse cx="37" cy="68" rx="5" ry="3" fill="#ff9eb5" opacity="0.6" />
      <ellipse cx="83" cy="68" rx="5" ry="3" fill="#ff9eb5" opacity="0.6" />
      <line x1="25" y1="63" x2="36" y2="65" stroke="#99775e" stroke-width="1.6" stroke-linecap="round" />
      <line x1="26" y1="69" x2="36" y2="69" stroke="#99775e" stroke-width="1.6" stroke-linecap="round" />
      <line x1="95" y1="63" x2="84" y2="65" stroke="#99775e" stroke-width="1.6" stroke-linecap="round" />
      <line x1="94" y1="69" x2="84" y2="69" stroke="#99775e" stroke-width="1.6" stroke-linecap="round" />
      <polygon points="57,66 63,66 60,70" fill="#e87b8d" />
      ${mouth}
    `;
  }

  function renderHaru(mood) {
    const mouth = mood === 'think'
      ? '<path d="M55 75 Q60 73 65 75" stroke="#61422c" stroke-width="2.3" fill="none" stroke-linecap="round" />'
      : '<path d="M53 73 Q60 79 67 73" stroke="#61422c" stroke-width="2.4" fill="none" stroke-linecap="round" />';
    return `
      <!-- 服（マリンボーダー） -->
      <ellipse cx="60" cy="110" rx="33" ry="24" fill="#4f8ec9" />
      <rect x="34" y="96" width="52" height="5" fill="#ffffff" opacity="0.85" />
      <rect x="34" y="106" width="52" height="5" fill="#ffffff" opacity="0.85" />
      <path d="M47 88 Q60 96 73 88" fill="#ffffff" />
      <!-- 垂れ耳 -->
      <ellipse cx="29" cy="64" rx="10" ry="20" transform="rotate(14 29 64)" fill="#a87444" />
      <ellipse cx="91" cy="64" rx="10" ry="20" transform="rotate(-14 91 64)" fill="#a87444" />
      <!-- 顔 -->
      <ellipse cx="60" cy="62" rx="28" ry="26" fill="#e4b782" />
      <ellipse cx="60" cy="70" rx="15" ry="12" fill="#fff5e6" />
      <!-- やさしい目・まゆ -->
      <path d="M42 52 Q47 49 52 52" stroke="#855a34" stroke-width="2.2" fill="none" stroke-linecap="round" />
      <path d="M68 52 Q73 49 78 52" stroke="#855a34" stroke-width="2.2" fill="none" stroke-linecap="round" />
      <circle cx="48" cy="60" r="4.6" fill="#2a2426" />
      <circle cx="72" cy="60" r="4.6" fill="#2a2426" />
      <circle cx="46.4" cy="58.3" r="1.7" fill="#ffffff" />
      <circle cx="70.4" cy="58.3" r="1.7" fill="#ffffff" />
      <!-- ほっぺ・鼻・口 -->
      <ellipse cx="38" cy="68" rx="4.8" ry="3" fill="#f7a096" opacity="0.55" />
      <ellipse cx="82" cy="68" rx="4.8" ry="3" fill="#f7a096" opacity="0.55" />
      <ellipse cx="60" cy="66" rx="5" ry="3.7" fill="#4c3120" />
      ${mouth}
    `;
  }

  function renderKoharu(mood) {
    const mouth = mood === 'think'
      ? '<path d="M56 75 Q60 73 64 75" stroke="#8a5a68" stroke-width="2.2" fill="none" stroke-linecap="round" />'
      : '<path d="M54 73 Q60 78 66 73" stroke="#8a5a68" stroke-width="2.3" fill="none" stroke-linecap="round" />';
    return `
      <!-- 服（花屋のエプロンワンピ） -->
      <ellipse cx="60" cy="110" rx="32" ry="24" fill="#63b58c" />
      <path d="M44 92 L76 92 L79 120 L41 120 Z" fill="#fffaf0" />
      <path d="M46 88 L46 95 M74 88 L74 95" stroke="#fffaf0" stroke-width="4" />
      <!-- ウサギの長い耳 -->
      <ellipse cx="45" cy="30" rx="9" ry="22" transform="rotate(-10 45 30)" fill="#fff7f0" stroke="#e9d8cc" stroke-width="1.5" />
      <ellipse cx="45" cy="32" rx="4.5" ry="14" transform="rotate(-10 45 32)" fill="#f8b8cc" />
      <ellipse cx="75" cy="30" rx="9" ry="22" transform="rotate(10 75 30)" fill="#fff7f0" stroke="#e9d8cc" stroke-width="1.5" />
      <ellipse cx="75" cy="32" rx="4.5" ry="14" transform="rotate(10 75 32)" fill="#f8b8cc" />
      <!-- 花飾り -->
      <circle cx="77" cy="43" r="5" fill="#ff8fb6" />
      <circle cx="83" cy="46" r="4.5" fill="#ffd966" />
      <circle cx="79" cy="46" r="2.8" fill="#ffffff" />
      <!-- 顔 -->
      <ellipse cx="60" cy="64" rx="27" ry="24" fill="#fff8f2" stroke="#ecdcd0" stroke-width="1.2" />
      <!-- 目・ほっぺ・鼻 -->
      <circle cx="48" cy="62" r="4.7" fill="#3a2a32" />
      <circle cx="72" cy="62" r="4.7" fill="#3a2a32" />
      <circle cx="46.4" cy="60.3" r="1.8" fill="#ffffff" />
      <circle cx="70.4" cy="60.3" r="1.8" fill="#ffffff" />
      <ellipse cx="38" cy="69" rx="5.2" ry="3.2" fill="#ff9eb8" opacity="0.65" />
      <ellipse cx="82" cy="69" rx="5.2" ry="3.2" fill="#ff9eb8" opacity="0.65" />
      <ellipse cx="60" cy="67.5" rx="3.4" ry="2.4" fill="#ee8da4" />
      ${mouth}
    `;
  }

  function renderRen(mood) {
    const mouth = mood === 'think'
      ? '<path d="M55 75 Q60 73 65 75" stroke="#5b3b24" stroke-width="2.2" fill="none" stroke-linecap="round" />'
      : '<path d="M53 73 Q60 78 67 73" stroke="#5b3b24" stroke-width="2.3" fill="none" stroke-linecap="round" />';
    return `
      <!-- 服（ニットベスト＋スカーフ） -->
      <ellipse cx="60" cy="110" rx="32" ry="24" fill="#5b6ea8" />
      <polygon points="48,90 60,104 72,90" fill="#fff8ee" />
      <path d="M43 88 Q60 97 77 88 L74 96 Q60 103 46 96 Z" fill="#e59a4b" />
      <!-- キツネの大きな三角耳 -->
      <polygon points="30,54 32,22 52,40" fill="#dd7f3e" />
      <polygon points="35,48 36,29 48,40" fill="#fff2df" />
      <polygon points="90,54 88,22 68,40" fill="#dd7f3e" />
      <polygon points="85,48 84,29 72,40" fill="#fff2df" />
      <!-- 顔 -->
      <ellipse cx="60" cy="62" rx="28" ry="25" fill="#e48a47" />
      <path d="M33 65 Q46 58 60 66 Q74 58 87 65 Q82 86 60 88 Q38 86 33 65 Z" fill="#fff6ea" />
      <!-- 知的な目 -->
      <circle cx="48" cy="59" r="4.4" fill="#26242b" />
      <circle cx="72" cy="59" r="4.4" fill="#26242b" />
      <circle cx="46.6" cy="57.4" r="1.6" fill="#ffffff" />
      <circle cx="70.6" cy="57.4" r="1.6" fill="#ffffff" />
      <ellipse cx="38" cy="68" rx="4.5" ry="2.8" fill="#f79f8e" opacity="0.55" />
      <ellipse cx="82" cy="68" rx="4.5" ry="2.8" fill="#f79f8e" opacity="0.55" />
      <ellipse cx="60" cy="67" rx="4.3" ry="3.2" fill="#3a271c" />
      ${mouth}
    `;
  }

  function renderPlayer(avatar) {
    const av = avatar || {};
    const hairColor = av.hairHex || '#4e382b';
    const shirtColor = av.shirtHex || '#3b9c79';
    const hatColor = av.hatHex || '#f27f5c';
    const hatStyle = av.hatStyle || 'cap';

    let hatSvg = '';
    if (hatStyle === 'cap') {
      hatSvg = `
        <path d="M32 48 Q35 24 60 24 Q85 24 88 48 Z" fill="${hatColor}" />
        <ellipse cx="64" cy="47" rx="30" ry="6" fill="${hatColor}" opacity="0.9" />
      `;
    } else if (hatStyle === 'straw') {
      hatSvg = `
        <ellipse cx="60" cy="45" rx="36" ry="7.5" fill="#f4d484" stroke="#d7b259" stroke-width="1.5" />
        <path d="M38 44 Q41 25 60 25 Q79 25 82 44 Z" fill="#f4d484" />
        <rect x="39" y="38" width="42" height="5" rx="2" fill="${hatColor}" />
      `;
    } else if (hatStyle === 'ribbon') {
      hatSvg = `
        <ellipse cx="77" cy="36" rx="10" ry="6" transform="rotate(20 77 36)" fill="${hatColor}" />
        <ellipse cx="88" cy="41" rx="9" ry="5.5" transform="rotate(-18 88 41)" fill="${hatColor}" />
        <circle cx="82" cy="38" r="4" fill="#ffffff" opacity="0.85" />
      `;
    } else if (hatStyle === 'beret') {
      hatSvg = `
        <ellipse cx="62" cy="34" rx="28" ry="13" transform="rotate(-8 62 34)" fill="${hatColor}" />
        <circle cx="64" cy="22" r="3" fill="${hatColor}" />
      `;
    }

    return `
      <!-- 後ろ髪 -->
      <ellipse cx="60" cy="60" rx="31" ry="30" fill="${hairColor}" />
      <!-- 服（えりつきパーカー） -->
      <ellipse cx="60" cy="112" rx="32" ry="24" fill="${shirtColor}" />
      <polygon points="48,90 60,99 72,90" fill="#ffffff" />
      <circle cx="60" cy="105" r="2.6" fill="#ffffff" opacity="0.85" />
      <!-- 顔 -->
      <ellipse cx="60" cy="64" rx="24" ry="23" fill="#ffe1c4" />
      <!-- 前髪 -->
      <path d="M36 58 Q40 38 60 38 Q80 38 84 58 Q74 47 64 52 Q56 46 47 52 Q40 48 36 58 Z" fill="${hairColor}" />
      <!-- 目・ほっぺ・笑顔 -->
      <circle cx="49" cy="64" r="4.3" fill="#282d38" />
      <circle cx="71" cy="64" r="4.3" fill="#282d38" />
      <circle cx="47.6" cy="62.4" r="1.6" fill="#ffffff" />
      <circle cx="69.6" cy="62.4" r="1.6" fill="#ffffff" />
      <ellipse cx="40" cy="70" rx="4.6" ry="2.8" fill="#ff9eb2" opacity="0.65" />
      <ellipse cx="80" cy="70" rx="4.6" ry="2.8" fill="#ff9eb2" opacity="0.65" />
      <path d="M54 74 Q60 79 66 74" stroke="#8a5440" stroke-width="2.2" fill="none" stroke-linecap="round" />
      ${hatSvg}
    `;
  }

  MMI.Portraits = {
    render(characterId, opts) {
      const o = opts || {};
      const size = o.size || 68;
      const mood = o.mood || 'happy';
      let inner = '';
      if (characterId === 'owl') inner = renderOwl(mood);
      else if (characterId === 'ganta') inner = renderGanta(mood);
      else if (characterId === 'mike') inner = renderMike(mood);
      else if (characterId === 'haru') inner = renderHaru(mood);
      else if (characterId === 'koharu') inner = renderKoharu(mood);
      else if (characterId === 'ren') inner = renderRen(mood);
      else inner = renderPlayer(o.avatar);
      return wrapSvg(characterId, size, inner);
    }
  };
})(window);
