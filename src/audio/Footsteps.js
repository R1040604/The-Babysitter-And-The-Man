import * as THREE from "three";

export class Footsteps {
  constructor(listener, options = {}) {
    this.listener = listener;
    this.volume = options.volume ?? 0.3;
    this.interval = options.interval ?? 0.5;
    this.timer = 0;
    this.stopTimeout = null;

    this.audio = new THREE.Audio(this.listener);
    this.audio.setLoop(false);
    this.audio.setVolume(this.volume);
    this.buffers = [
      this.createStepBuffer(0),
      this.createStepBuffer(1),
      this.createStepBuffer(2),
    ];
  }

  createStepBuffer(variation) {
    const context = this.listener.context;
    const duration = 0.28;
    const buffer = context.createBuffer(
      1,
      Math.floor(context.sampleRate * duration),
      context.sampleRate,
    );
    const channel = buffer.getChannelData(0);
    let seed = 731 + variation * 977;
    let noise = 0;

    for (let index = 0; index < channel.length; index += 1) {
      const time = index / context.sampleRate;
      seed = (seed * 1664525 + 1013904223) >>> 0;
      const random = seed / 4294967296;
      const whiteNoise = random * 2 - 1;
      noise = noise * 0.72 + whiteNoise * 0.28;

      const attack = Math.min(1, time / 0.012);
      const decay = Math.exp(-time * 10.5 - variation * 0.08);
      const click =
        (Math.sin(2 * Math.PI * (145 + variation * 9) * time) +
          0.38 * Math.sin(2 * Math.PI * (390 + variation * 17) * time)) *
        0.28;
      const porcelain = noise * 0.24 + click;

      channel[index] = porcelain * attack * decay * 0.5;
    }

    return buffer;
  }

  stop() {
    if (this.stopTimeout !== null) {
      window.clearTimeout(this.stopTimeout);
      this.stopTimeout = null;
    }

    if (this.audio.isPlaying) {
      const gain = this.audio.gain.gain;
      gain.cancelScheduledValues(this.listener.context.currentTime);
      gain.setValueAtTime(this.volume, this.listener.context.currentTime);
      gain.linearRampToValueAtTime(
        0,
        this.listener.context.currentTime + 0.012,
      );

      this.stopTimeout = window.setTimeout(() => {
        if (this.audio.isPlaying) {
          this.audio.stop();
        }
        this.audio.setVolume(this.volume);
        this.stopTimeout = null;
      }, 12);
    }
  }

  update(isMoving, delta) {
    if (!isMoving) {
      this.timer = 0;
      this.stop();
      return;
    }

    this.timer -= delta;
    if (this.timer <= 0) {
      const bufferIndex = Math.floor(Math.random() * this.buffers.length);
      this.audio.setBuffer(this.buffers[bufferIndex]);
      this.audio.setPlaybackRate(0.95 + Math.random() * 0.1);
      this.audio.setVolume(this.volume);

      if (this.stopTimeout !== null) {
        window.clearTimeout(this.stopTimeout);
        this.stopTimeout = null;
      }

      if (this.audio.isPlaying) {
        this.audio.stop();
      }
      this.audio.play();
      this.timer = this.interval;
    }
  }
}
