(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 自然な声の読み上げモジュール
   * 1) Gemini APIキーがあるとき：Gemini TTS（AI音声）で人間のように自然にしゃべる！
   * 2) APIキーがない／エラーのとき：ブラウザ内の自然な日本語音声を優先し、文ごとに間をとって再生
   * 3) 年齢ルール：年中・年長さん＆小学生まではデフォルトON、中学生・高校生はデフォルトOFF（手動切替可）
   */
  let enabled = true;
  let cachedJaVoice = null;
  let currentAudio = null;
  let currentAudioUrl = null;
  let sharedAudioEl = null;
  let audioUnlocked = false;
  let speakSeq = 0;

  // 極小の無音WAV（iOS/Androidブラウザで非同期再生前にAudio要素をアンロックするため）
  const SILENT_WAV_DATA_URI = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

  function getSharedAudio() {
    if (!sharedAudioEl && typeof global.Audio !== 'undefined') {
      sharedAudioEl = new global.Audio();
      sharedAudioEl.setAttribute('playsinline', '');
      sharedAudioEl.preload = 'auto';
    }
    return sharedAudioEl;
  }

  function pickNaturalJapaneseVoice() {
    if (!global.speechSynthesis) return null;
    const voices = global.speechSynthesis.getVoices() || [];
    if (voices.length === 0) return cachedJaVoice;
    const jaVoices = voices.filter((v) => (v.lang || '').toLowerCase().startsWith('ja'));
    if (jaVoices.length === 0) return null;

    // できるだけ自然でロボット感の少ない日本語音声を優先順位つきで選択
    const priority = [
      /enhanced|premium|neural|natural/i,
      /google 日本語|google japanese/i,
      /o-ren|nanami|haruka|ayumi/i,
      /kyoko/i
    ];
    for (const re of priority) {
      const found = jaVoices.find((v) => re.test(v.name));
      if (found) {
        cachedJaVoice = found;
        return found;
      }
    }
    cachedJaVoice = jaVoices[0];
    return cachedJaVoice;
  }

  if (global.speechSynthesis && typeof global.speechSynthesis.onvoiceschanged !== 'undefined') {
    global.speechSynthesis.onvoiceschanged = () => pickNaturalJapaneseVoice();
  }

  function cleanTextForSpeech(raw) {
    return String(raw || '')
      .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
      .replace(/【[^】]*】/g, ' ')
      .replace(/[「」『』①②③④⑤✨🌟🔥🌊🐟🦋🪲🎉💡⚠️❗※]/g, ' ')
      .replace(/（[^）]{1,18}）/g, ' ')
      .replace(/・/g, '、')
      .replace(/\n+/g, '。')
      .replace(/。{2,}/g, '。')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // Gemini TTS が返す Base64 PCM (Linear16, 24kHz, mono) をブラウザ再生用の WAV Blob に変換
  function pcmBase64ToWavBlob(base64Str, sampleRate) {
    const bin = atob(base64Str);
    const pcmLen = bin.length;
    const buf = new ArrayBuffer(44 + pcmLen);
    const view = new DataView(buf);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
    };

    writeStr(0, 'RIFF');
    view.setUint32(4, 36 + pcmLen, true);
    writeStr(8, 'WAVE');
    writeStr(12, 'fmt ');
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, 1, true); // mono
    view.setUint32(24, sampleRate || 24000, true);
    view.setUint32(28, (sampleRate || 24000) * 2, true);
    view.setUint16(32, 2, true);
    view.setUint16(34, 16, true);
    writeStr(36, 'data');
    view.setUint32(40, pcmLen, true);

    const out = new Uint8Array(buf, 44);
    for (let i = 0; i < pcmLen; i++) {
      out[i] = bin.charCodeAt(i);
    }
    return new Blob([buf], { type: 'audio/wav' });
  }

  async function fetchGeminiTtsAudio(apiKey, text, ageGroup, speakerId) {
    const model = MMI.CONFIG.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts';
    const url = `${MMI.CONFIG.GEMINI_ENDPOINT_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const voiceMap = MMI.CONFIG.GEMINI_VOICES || {};
    const voiceName = voiceMap[speakerId] || voiceMap.owl || 'Aoede';

    const styleNote = ageGroup === 'preschool'
      ? '小さな子どもにやさしく語りかけるように、あたたかく自然な日本語で、少しゆっくり読んでください：'
      : '小学生に親しみやすく話しかけるように、自然でやさしい日本語の会話トーンで読んでください：';

    const payload = {
      contents: [
        {
          parts: [{ text: `${styleNote}\n${text}` }]
        }
      ],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName }
          }
        }
      }
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      throw new Error(`TTS HTTP ${res.status}`);
    }
    const data = await res.json();
    const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
    const inline = parts && parts.find((p) => p.inlineData && p.inlineData.data);
    if (!inline) throw new Error('No audio data in TTS response');

    const mime = inline.inlineData.mimeType || '';
    if (mime.includes('wav') || mime.includes('mpeg') || mime.includes('mp3') || mime.includes('ogg')) {
      const bin = atob(inline.inlineData.data);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: mime });
    }
    return pcmBase64ToWavBlob(inline.inlineData.data, 24000);
  }

  function speakWithBrowserFallback(cleaned, ageGroup, opts, seqId) {
    if (!global.speechSynthesis || !global.SpeechSynthesisUtterance) return;
    const voice = pickNaturalJapaneseVoice();

    // 句点などで短く区切って読むことで、棒読みロボット感を減らして自然な間をつくる
    const chunks = cleaned
      .split(/(?<=[。！？!?])/)
      .map((s) => s.trim())
      .filter(Boolean);
    const list = chunks.length > 0 ? chunks : [cleaned];

    const baseRate = ageGroup === 'preschool' ? 0.92 : 0.98;
    const basePitch = ageGroup === 'preschool' ? 1.06 : 1.02;
    const rate = opts && typeof opts.rate === 'number' ? Math.max(0.88, Math.min(1.08, opts.rate)) : baseRate;
    const pitch = opts && typeof opts.pitch === 'number' ? Math.max(0.92, Math.min(1.12, opts.pitch)) : basePitch;

    let idx = 0;
    const next = () => {
      if (seqId !== speakSeq || idx >= list.length) return;
      const u = new global.SpeechSynthesisUtterance(list[idx]);
      u.lang = 'ja-JP';
      if (voice) u.voice = voice;
      u.rate = rate;
      u.pitch = pitch;
      u.volume = 0.95;
      u.onend = () => {
        idx += 1;
        if (idx < list.length && seqId === speakSeq) {
          setTimeout(next, 140);
        }
      };
      global.speechSynthesis.speak(u);
    };
    next();
  }

  MMI.Voice = {
    // 初回タップ時にiOS/Androidの音声制限を解除しておく
    unlockAudio() {
      if (audioUnlocked) return;
      audioUnlocked = true;
      const el = getSharedAudio();
      if (el) {
        try {
          el.src = SILENT_WAV_DATA_URI;
          el.volume = 0.01;
          const p = el.play();
          if (p && typeof p.then === 'function') {
            p.then(() => {
              el.pause();
              el.currentTime = 0;
              el.volume = 1;
            }).catch(() => {
              el.volume = 1;
            });
          }
        } catch (_) {
          // ignore
        }
      }
      if (global.speechSynthesis) {
        try {
          pickNaturalJapaneseVoice();
        } catch (_) {
          // ignore
        }
      }
    },

    // 小学生までは自動で声ON、中学生・高校生はデフォルトOFF
    isDefaultEnabledForAge(ageGroup) {
      return ageGroup === 'preschool' || ageGroup === 'elementary';
    },

    // 小学生まで限定：PCではホバー読み上げ、タッチ端末では「🔊」ミニボタンで選択前に読み上げ可能！
    attachHoverSpeech(element, text, ageGroup, opts) {
      if (!element || !text) return;
      if (!this.isDefaultEnabledForAge(ageGroup)) return;
      let hoverTimer = null;
      const trigger = () => {
        if (!enabled) return;
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(() => {
          // ホバー読み上げは応答速度を重視して軽快に再生
          this.stop();
          const mySeq = speakSeq;
          speakWithBrowserFallback(cleanTextForSpeech(text), ageGroup, opts || {}, mySeq);
        }, 130);
      };
      const cancel = () => {
        clearTimeout(hoverTimer);
      };
      element.addEventListener('mouseenter', trigger);
      element.addEventListener('focus', trigger);
      element.addEventListener('mouseleave', cancel);

      // タッチ端末（ファブレット・タブレット）でも選択前に音声を聴けるミニボタンを付与
      const isTouch = Boolean(
        (global.matchMedia && global.matchMedia('(pointer: coarse)').matches) ||
        ('ontouchstart' in global) ||
        (global.navigator && global.navigator.maxTouchPoints > 0)
      );
      if (isTouch && !element.querySelector('.choice-speak-badge')) {
        element.classList.add('has-touch-speak');
        const speakTag = document.createElement('span');
        speakTag.className = 'choice-speak-badge';
        speakTag.setAttribute('role', 'button');
        speakTag.setAttribute('tabindex', '0');
        speakTag.setAttribute('aria-label', 'こえで きく');
        speakTag.textContent = '🔊 きく';
        const onTouchSpeak = (ev) => {
          ev.preventDefault();
          ev.stopPropagation();
          this.stop();
          const mySeq = speakSeq;
          speakWithBrowserFallback(cleanTextForSpeech(text), ageGroup, opts || {}, mySeq);
        };
        speakTag.addEventListener('click', onTouchSpeak);
        element.appendChild(speakTag);
      }
    },

    isSupported() {
      return Boolean((global.speechSynthesis && global.SpeechSynthesisUtterance) || global.Audio);
    },

    setEnabled(flag) {
      enabled = Boolean(flag);
      if (!enabled) this.stop();
    },

    isEnabled() {
      return enabled;
    },

    stop() {
      speakSeq += 1;
      if (currentAudio) {
        try {
          currentAudio.pause();
          currentAudio.currentTime = 0;
        } catch (_) {
          // ignore
        }
        currentAudio = null;
      }
      if (currentAudioUrl) {
        try {
          URL.revokeObjectURL(currentAudioUrl);
        } catch (_) {
          // ignore
        }
        currentAudioUrl = null;
      }
      if (global.speechSynthesis) {
        try {
          global.speechSynthesis.cancel();
        } catch (_) {
          // ignore
        }
      }
    },

    async speak(text, ageGroup, force, opts) {
      if (!enabled && !force) return;
      const cleaned = cleanTextForSpeech(text);
      if (!cleaned) return;

      this.stop();
      const mySeq = speakSeq;
      const speakerId = (opts && opts.speakerId) || 'owl';
      const apiKey = MMI.Storage && MMI.Storage.getApiKey ? MMI.Storage.getApiKey() : '';

      // 1. Gemini APIキーがありオンラインのときは、人間らしく自然な Gemini AI音声（TTS）で話す！
      const isOnline = !global.navigator || global.navigator.onLine !== false;
      if (apiKey && isOnline && typeof fetch === 'function' && typeof global.Audio !== 'undefined') {
        try {
          const wavBlob = await fetchGeminiTtsAudio(apiKey, cleaned.slice(0, 320), ageGroup, speakerId);
          if (mySeq !== speakSeq) return;
          currentAudioUrl = URL.createObjectURL(wavBlob);
          const audioEl = getSharedAudio() || new global.Audio();
          audioEl.pause();
          audioEl.src = currentAudioUrl;
          audioEl.currentTime = 0;
          audioEl.volume = 1;
          currentAudio = audioEl;
          currentAudio.play().catch(() => {
            if (mySeq === speakSeq) speakWithBrowserFallback(cleaned, ageGroup, opts, mySeq);
          });
          return;
        } catch (_) {
          // TTS失敗時はブラウザ音声へ自動フォールバック
          if (mySeq !== speakSeq) return;
        }
      }

      // 2. お試しモード／フォールバック時は、自然な間をとった日本語音声で読み上げ
      speakWithBrowserFallback(cleaned, ageGroup, opts, mySeq);
    }
  };
})(window);
