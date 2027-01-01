import * as THREE from "three";

export const TV_STATIC_VOLUME = 0.18;

export class TvStatic {
  constructor(listener, tvObject, options = {}) {
    this.listener = listener;
    this.volume = options.volume ?? TV_STATIC_VOLUME;
    this.fadeSeconds = options.fadeSeconds ?? 0.8;
    this.audio = new THREE.PositionalAudio(this.listener);
    tvObject.add(this.audio);
    this.audio.setRefDistance(options.refDistance ?? 0.75);
    this.audio.setRolloffFactor(options.rolloffFactor ?? 1.5);
    this.audio.setMaxDistance(options.maxDistance ?? 4);
    this.audio.setLoop(true);
    this.audio.setVolume(0);
    this.audio.setBuffer(this.createStaticBuffer());
    this.fadeTimeout = null;
    this.isInLivingRoom = false;
  }

  createStaticBuffer() {
    const context = this.listener.context;
    const duration = 8;
    const buffer = context.createBuffer(
      1,
      Math.floor(context.sampleRate * duration),
      context.sampleRate,
    );
    const channel = buffer.getChannelData(0);
    let seed = 1837591;
    let lowNoise = 0;

    for (let index = 0; index < channel.length; index += 1) {
      const time = index / context.sampleRate;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const whiteNoise = seed / 4294967296 * 2 - 1;
      lowNoise = lowNoise * 0.92 + whiteNoise * 0.08;

      const oldTvPulse =
        0.72 +
        0.16 * Math.sin(2 * Math.PI * 17.3 * time) +
        0.08 * Math.sin(2 * Math.PI * 3.7 * time);
      const edge =
        time < 0.12
          ? time / 0.12
          : time > duration - 0.12
            ? (duration - time) / 0.12
            : 1;

      channel[index] =
        (whiteNoise * 0.18 + lowNoise * 0.82) *
        oldTvPulse *
        Math.max(0, edge) *
        0.48;
    }

    return buffer;
  }

  async start() {
    this.isInLivingRoom = true;
    if (this.fadeTimeout !== null) {
      window.clearTimeout(this.fadeTimeout);
      this.fadeTimeout = null;
    }

    const context = this.listener.context;
    if (context.state === "suspended") {
      try {
        await context.resume();
      } catch (error) {
        console.error("De TV-ruis kon de audiocontext niet starten.", error);
        return;
      }
    }

    if (!this.isInLivingRoom) {
      return;
    }

    if (!this.audio.isPlaying) {
      this.audio.setVolume(0);
      this.audio.play();
    }

    const now = context.currentTime;
    this.audio.gain.gain.cancelScheduledValues(now);
    this.audio.gain.gain.setValueAtTime(this.audio.getVolume(), now);
    this.audio.gain.gain.linearRampToValueAtTime(
      this.volume,
      now + this.fadeSeconds,
    );
  }

  stop() {
    this.isInLivingRoom = false;
    if (this.fadeTimeout !== null) {
      window.clearTimeout(this.fadeTimeout);
      this.fadeTimeout = null;
    }

    if (!this.audio.isPlaying) {
      this.audio.setVolume(0);
      return;
    }

    const context = this.listener.context;
    const now = context.currentTime;
    this.audio.gain.gain.cancelScheduledValues(now);
    this.audio.gain.gain.setValueAtTime(this.audio.getVolume(), now);
    this.audio.gain.gain.linearRampToValueAtTime(0, now + this.fadeSeconds);

    this.fadeTimeout = window.setTimeout(() => {
      if (this.audio.isPlaying) {
        this.audio.stop();
      }
      this.audio.setVolume(0);
      this.fadeTimeout = null;
    }, this.fadeSeconds * 1000);
  }

  setInLivingRoom(isInLivingRoom) {
    if (this.isInLivingRoom === isInLivingRoom) {
      return;
    }
    this.isInLivingRoom = isInLivingRoom;
    if (isInLivingRoom) {
      this.start();
    } else {
      this.stop();
    }
  }
}
