export class PhoneVoice {
  constructor(options = {}) {
    this.text =
      options.text ?? "Moet je niet eens bij de kinderen gaan kijken?";
    this.onCallEnded = options.onCallEnded;
    this.hasStarted = false;
    this.hasFinished = false;
    this.utterance = null;
    this.subtitle = this.createSubtitle();
  }

  createSubtitle() {
    const subtitle = document.createElement("div");
    subtitle.className = "phone-subtitle";
    subtitle.hidden = true;
    subtitle.setAttribute("role", "status");
    subtitle.setAttribute("aria-live", "polite");
    document.body.appendChild(subtitle);
    return subtitle;
  }

  start() {
    if (this.hasStarted) {
      return;
    }

    this.hasStarted = true;

    if (
      !("speechSynthesis" in window) ||
      typeof window.SpeechSynthesisUtterance === "undefined"
    ) {
      this.finish();
      return;
    }

    const voice = this.getLowDutchVoice();
    this.utterance = new window.SpeechSynthesisUtterance(this.text);
    this.utterance.lang = "nl-NL";
    this.utterance.pitch = 0.08;
    this.utterance.rate = 0.68;
    this.utterance.volume = 1;
    this.utterance.voice = voice;
    this.utterance.onstart = () => {
      this.subtitle.textContent = this.text;
      this.subtitle.hidden = false;
    };
    this.utterance.onend = () => this.finish();
    this.utterance.onerror = () => this.finish();

    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(this.utterance);
  }

  getLowDutchVoice() {
    const voices = window.speechSynthesis.getVoices();
    const dutchVoices = voices.filter((voice) =>
      voice.lang?.toLowerCase().startsWith("nl"),
    );
    const maleVoicePattern = /male|masculine|\bman\b|coert|ruben|bram|martijn/i;
    return (
      dutchVoices.find((voice) => maleVoicePattern.test(voice.name ?? "")) ??
      dutchVoices[0] ??
      null
    );
  }

  finish() {
    if (this.hasFinished) {
      return;
    }

    this.hasFinished = true;
    this.subtitle.hidden = true;
    this.subtitle.textContent = "";
    if (typeof this.onCallEnded === "function") {
      this.onCallEnded();
    }
  }

  reset() {
    this.hasStarted = false;
    this.hasFinished = false;
    this.utterance = null;
    this.subtitle.hidden = true;
    this.subtitle.textContent = "";
  }

  destroy() {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    this.utterance = null;
    this.subtitle.remove();
  }
}

