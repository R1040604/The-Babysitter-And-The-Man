import * as THREE from "three";

export const WIND_VOLUME = 0.12;

export class Wind {
  constructor(listener, options = {}) {
    this.listener = listener;
    this.volume = options.volume ?? WIND_VOLUME;
    this.fadeInSeconds = options.fadeInSeconds ?? 2.5;
    this.audio = new THREE.Audio(this.listener);
    this.filter = this.listener.context.createBiquadFilter();
    this.filter.type = "lowpass";
    this.filter.frequency.value = options.lowpassFrequency ?? 800;
    this.filter.Q.value = 0.7;
    this.audio.setFilter(this.filter);
    this.audio.setLoop(true);
    this.audio.setVolume(0);
    this.audio.setBuffer(this.createWindBuffer());

    this.isStarted = false;
    this.isFadingOut = false;
    this.fadeTimeout = null;
  }

  createWindBuffer() {
    const context = this.listener.context;
    const duration = 8;
    const buffer = context.createBuffer(
      1,
      Math.floor(context.sampleRate * duration),
      context.sampleRate,
    );
    const channel = buffer.getChannelData(0);
    let seed = 731992;
    let lowNoise = 0;

    for (let index = 0; index < channel.length; index += 1) {
      const time = index / context.sampleRate;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const random = seed / 4294967296;
      const whiteNoise = random * 2 - 1;
      lowNoise = lowNoise * 0.985 + whiteNoise * 0.015;

      const gust =
        0.55 +
        0.22 * Math.sin(2 * Math.PI * 0.125 * time) +
        0.13 * Math.sin(2 * Math.PI * 0.0375 * time + 1.2);
      const edge =
        time < 0.25
          ? time / 0.25
          : time > duration - 0.25
            ? (duration - time) / 0.25
            : 1;

      channel[index] =
        (lowNoise * 2.4 + whiteNoise * 0.018 + gust * 0.015) *
        Math.max(0, edge);
    }

    return buffer;
  }

  start() {
    if (this.audio.isPlaying) {
      if (this.fadeTimeout !== null) {
        window.clearTimeout(this.fadeTimeout);
        this.fadeTimeout = null;
      }
      this.isFadingOut = false;
      this.isStarted = true;
      const context = this.listener.context;
      const now = context.currentTime;
      this.audio.gain.gain.cancelScheduledValues(now);
      this.audio.gain.gain.setValueAtTime(this.audio.getVolume(), now);
      this.audio.gain.gain.linearRampToValueAtTime(
        this.volume,
        now + this.fadeInSeconds,
      );
      return;
    }

    if (this.fadeTimeout !== null) {
      window.clearTimeout(this.fadeTimeout);
      this.fadeTimeout = null;
    }

    this.isFadingOut = false;
    this.isStarted = true;
    const context = this.listener.context;
    const now = context.currentTime;

    if (context.state === "suspended") {
      context.resume();
    }

    this.audio.setVolume(0);
    this.audio.gain.gain.cancelScheduledValues(now);
    this.audio.gain.gain.setValueAtTime(0, now);
    this.audio.gain.gain.linearRampToValueAtTime(
      this.volume,
      now + this.fadeInSeconds,
    );
    this.audio.play();
  }

  fadeOut(seconds = 2.5) {
    if (!this.audio.isPlaying || this.isFadingOut) {
      return;
    }

    this.isFadingOut = true;
    const context = this.listener.context;
    const now = context.currentTime;
    this.audio.gain.gain.cancelScheduledValues(now);
    this.audio.gain.gain.setValueAtTime(this.audio.getVolume(), now);
    this.audio.gain.gain.linearRampToValueAtTime(0, now + seconds);

    this.fadeTimeout = window.setTimeout(() => {
      this.stop();
    }, seconds * 1000);
  }

  stop() {
    if (this.fadeTimeout !== null) {
      window.clearTimeout(this.fadeTimeout);
      this.fadeTimeout = null;
    }

    if (this.audio.isPlaying) {
      this.audio.stop();
    }
    this.audio.setVolume(0);
    this.isStarted = false;
    this.isFadingOut = false;
  }
}
