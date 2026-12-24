import * as THREE from "three";

export class PhoneRing {
  constructor(camera, phoneObject, options = {}) {
    this.phoneObject = phoneObject;
    this.delaySeconds = options.delaySeconds ?? 4;
    this.listener = new THREE.AudioListener();
    camera.add(this.listener);

    this.audio = new THREE.PositionalAudio(this.listener);
    this.phoneObject.add(this.audio);
    this.audio.setRefDistance(options.refDistance ?? 1);
    this.audio.setRolloffFactor(options.rolloffFactor ?? 1.5);
    this.audio.setVolume(options.volume ?? 1);

    this.timeoutId = null;
    this.isRinging = false;
    this.choice = null;
    this.onChoice = options.onChoice;
    this.onRing = options.onRing;

    this.ui = this.createUI();
    this.handleKeyDown = this.handleKeyDown.bind(this);
    window.addEventListener("keydown", this.handleKeyDown);
  }

  createUI() {
    const style = document.createElement("style");
    style.textContent = `
      .phone-choice-ui {
        position: fixed;
        left: 50%;
        bottom: 3rem;
        z-index: 20;
        display: flex;
        gap: 0.75rem;
        transform: translateX(-50%);
        padding: 0.75rem;
        border: 1px solid rgb(243 247 244 / 24%);
        border-radius: 0.5rem;
        background: rgb(16 21 18 / 88%);
      }
      .phone-choice-ui[hidden] { display: none; }
      .phone-choice-ui button {
        min-width: 7rem;
        padding: 0.65rem 0.9rem;
        border: 0;
        border-radius: 0.35rem;
        color: #101512;
        background: #f3f7f4;
        font: inherit;
        cursor: pointer;
      }
      .phone-choice-ui button:focus-visible {
        outline: 3px solid #a6d7b1;
        outline-offset: 3px;
      }
    `;
    document.head.appendChild(style);

    const ui = document.createElement("div");
    ui.className = "phone-choice-ui";
    ui.hidden = true;
    ui.setAttribute("role", "group");
    ui.setAttribute("aria-label", "Telefoon kiezen");

    const answerButton = document.createElement("button");
    answerButton.type = "button";
    answerButton.textContent = "Opnemen (E)";
    answerButton.addEventListener("click", () => this.choose("answer"));

    const ignoreButton = document.createElement("button");
    ignoreButton.type = "button";
    ignoreButton.textContent = "Negeren (C)";
    ignoreButton.addEventListener("click", () => this.choose("ignore"));

    ui.append(answerButton, ignoreButton);
    document.body.appendChild(ui);
    return ui;
  }

  start() {
    if (this.timeoutId !== null || this.isRinging || this.choice !== null) {
      return;
    }

    const context = this.listener.context;
    if (context.state === "suspended") {
      context.resume();
    }

    this.scheduleRing(this.delaySeconds);
  }

  scheduleRing(delaySeconds) {
    this.clearScheduledRing();
    this.choice = null;
    this.timeoutId = window.setTimeout(() => {
      this.timeoutId = null;
      this.beginRing();
    }, delaySeconds * 1000);
  }

  clearScheduledRing() {
    if (this.timeoutId !== null) {
      window.clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
  }

  async beginRing() {
    if (this.isRinging || this.choice !== null) {
      return;
    }

    if (typeof this.onRing === "function") {
      this.onRing();
    }

    this.audio.setBuffer(this.createPlaceholderRingBuffer());
    this.audio.setLoop(true);
    if (!this.audio.isPlaying) {
      this.audio.play();
    }
    this.isRinging = true;
    this.ui.hidden = false;
  }

  createPlaceholderRingBuffer() {
    const context = this.listener.context;
    const duration = 2;
    const buffer = context.createBuffer(
      1,
      context.sampleRate * duration,
      context.sampleRate,
    );
    const channel = buffer.getChannelData(0);

    for (let index = 0; index < channel.length; index += 1) {
      const time = index / context.sampleRate;
      const ringing = time % 1.6 < 0.8;
      if (ringing) {
        const envelope = Math.min(
          1,
          (time % 1.6) * 20,
          (0.8 - (time % 1.6)) * 20,
        );
        channel[index] =
          (Math.sin(2 * Math.PI * 440 * time) +
            Math.sin(2 * Math.PI * 480 * time)) *
          0.12 *
          envelope;
      }
    }

    return buffer;
  }

  handleKeyDown(event) {
    if (!this.isRinging || event.repeat) {
      return;
    }

    const key = event.key.toLowerCase();
    if (key === "e") {
      event.preventDefault();
      this.choose("answer");
    } else if (key === "c") {
      event.preventDefault();
      this.choose("ignore");
    }
  }

  choose(choice) {
    if (!this.isRinging || this.choice !== null) {
      return;
    }

    this.clearScheduledRing();
    this.choice = choice;
    this.isRinging = false;
    if (this.audio.isPlaying) {
      this.audio.stop();
    }
    this.ui.hidden = true;

    if (typeof this.onChoice === "function") {
      this.onChoice(choice);
    }
  }

  stop() {
    this.clearScheduledRing();
    if (this.audio.isPlaying) {
      this.audio.stop();
    }
    this.isRinging = false;
    this.ui.hidden = true;
  }

  reset() {
    this.stop();
    this.choice = null;
  }

  destroy() {
    this.stop();
    window.removeEventListener("keydown", this.handleKeyDown);
    this.ui.remove();
  }
}
