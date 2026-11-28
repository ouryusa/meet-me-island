(function (global) {
  'use strict';

  const MMI = (global.MMI = global.MMI || {});

  /**
   * 外部音声ファイル不要のWeb Audio API効果音モジュール
   * 釣り・虫取り・レア演出・アンロックの気持ちいい手応えを演出
   */
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freq, duration, type, volume, delaySec, slideTo) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime + (delaySec || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  MMI.Sfx = {
    unlockAudio() {
      if (muted) return;
      const c = ensureCtx();
      if (!c) return;
      try {
        if (c.state === 'suspended') c.resume().catch(() => {});
        const buf = c.createBuffer(1, 1, 22050);
        const src = c.createBufferSource();
        src.buffer = buf;
        src.connect(c.destination);
        src.start(0);
      } catch (_) {
        // ignore
      }
    },
    setMuted(flag) {
      muted = Boolean(flag);
    },
    isMuted() {
      return muted;
    },
    cast() {
      playTone(320, 0.14, 'sine', 0.1, 0, 620);
      playTone(220, 0.18, 'triangle', 0.1, 0.14, 130);
    },
    nibble() {
      playTone(540, 0.08, 'sine', 0.09, 0, 420);
    },
    bite() {
      playTone(680, 0.11, 'triangle', 0.16, 0, 980);
      playTone(980, 0.18, 'sine', 0.16, 0.07, 740);
    },
    reelTick() {
      playTone(480, 0.05, 'triangle', 0.07, 0, 560);
    },
    swingNet() {
      playTone(520, 0.12, 'triangle', 0.1, 0, 210);
    },
    escape() {
      playTone(360, 0.16, 'sawtooth', 0.08, 0, 220);
      playTone(220, 0.22, 'sawtooth', 0.07, 0.14, 140);
    },
    catchNormal() {
      playTone(523.25, 0.12, 'triangle', 0.13, 0);
      playTone(659.25, 0.12, 'triangle', 0.13, 0.1);
      playTone(783.99, 0.22, 'triangle', 0.14, 0.2);
    },
    catchRare() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        playTone(f, 0.16, 'triangle', 0.15, i * 0.08);
      });
      playTone(1318.5, 0.35, 'sine', 0.14, 0.34);
    },
    catchSuperRare() {
      const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98];
      notes.forEach((f, i) => {
        playTone(f, 0.2, 'triangle', 0.16, i * 0.07);
        playTone(f * 0.5, 0.2, 'sine', 0.08, i * 0.07);
      });
    },
    unlock() {
      [440, 554.37, 659.25, 880].forEach((f, i) => {
        playTone(f, 0.22, 'triangle', 0.15, i * 0.09);
      });
    },
    step() {
      playTone(190 + Math.random() * 40, 0.04, 'sine', 0.035, 0, 140);
    }
  };
})(window);
