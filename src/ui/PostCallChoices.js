export class PostCallChoices {
  constructor(onChoice) {
    if (typeof onChoice !== "function") {
      throw new TypeError("PostCallChoices requires an onChoice callback.");
    }

    this.onChoice = onChoice;
    this.isVisible = false;
    this.objectiveTimeoutId = null;
    this.createUI();
    this.handleKeyDown = this.handleKeyDown.bind(this);
    window.addEventListener("keydown", this.handleKeyDown);
  }

  createUI() {
    const style = document.createElement("style");
    style.textContent = `
      .post-call-choices {
        position: fixed;
        left: 50%;
        bottom: 3rem;
        z-index: 35;
        display: flex;
        gap: 0.75rem;
        transform: translateX(-50%);
        padding: 0.75rem;
        border: 1px solid rgb(243 247 244 / 24%);
        border-radius: 0.5rem;
        background: rgb(16 21 18 / 92%);
      }
      .post-call-choices[hidden],
      .post-call-objective[hidden] { display: none; }
      .post-call-choices button {
        min-width: 9rem;
        padding: 0.65rem 0.9rem;
        border: 0;
        border-radius: 0.35rem;
        color: #101512;
        background: #f3f7f4;
        font: inherit;
        cursor: pointer;
      }
      .post-call-choices button:focus-visible {
        outline: 3px solid #a6d7b1;
        outline-offset: 3px;
      }
      .post-call-objective {
        position: fixed;
        left: 50%;
        bottom: 2rem;
        z-index: 31;
        transform: translateX(-50%);
        padding: 0.75rem 1rem;
        border: 1px solid rgb(243 247 244 / 24%);
        border-radius: 0.35rem;
        background: rgb(7 11 16 / 92%);
        color: #f3f7f4;
        font-family: var(--font-interface);
        font-weight: 700;
        font-size: clamp(1.1rem, 2.5vw, 1.5rem);
        letter-spacing: 0.025em;
        text-align: center;
        text-shadow:
          0 1px 0 rgb(243 247 244 / 35%),
          0 2px 8px rgb(0 0 0 / 90%);
      }
    `;
    document.head.appendChild(style);

    this.ui = document.createElement("div");
    this.ui.className = "post-call-choices";
    this.ui.hidden = true;
    this.ui.setAttribute("role", "group");
    this.ui.setAttribute("aria-label", "Kies wat je gaat doen");

    const goButton = document.createElement("button");
    goButton.type = "button";
    goButton.textContent = "Naar boven gaan (E)";
    goButton.addEventListener("click", () => this.choose("go"));

    const ignoreButton = document.createElement("button");
    ignoreButton.type = "button";
    ignoreButton.textContent = "Negeren (C)";
    ignoreButton.addEventListener("click", () => this.choose("ignore"));

    this.ui.append(goButton, ignoreButton);

    this.objective = document.createElement("div");
    this.objective.className = "post-call-objective";
    this.objective.hidden = true;
    this.objective.setAttribute("role", "status");
    this.objective.setAttribute("aria-live", "polite");

    document.body.append(this.ui, this.objective);
  }

  show() {
    this.isVisible = true;
    this.ui.hidden = false;
  }

  hide() {
    this.isVisible = false;
    this.ui.hidden = true;
  }

  showObjective(message, durationSeconds) {
    if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) {
      throw new RangeError("Objective duration must be a positive number.");
    }

    this.clearObjectiveTimeout();
    this.objective.textContent = message;
    this.objective.hidden = false;
    this.objectiveTimeoutId = window.setTimeout(() => {
      this.objectiveTimeoutId = null;
      this.objective.hidden = true;
      this.objective.textContent = "";
    }, durationSeconds * 1000);
  }

  choose(choice) {
    if (!this.isVisible) {
      return;
    }

    this.hide();
    this.onChoice(choice);
  }

  handleKeyDown(event) {
    if (!this.isVisible || event.repeat) {
      return;
    }

    const key = event.key.toLowerCase();
    if (key === "e") {
      event.preventDefault();
      this.choose("go");
    } else if (key === "c") {
      event.preventDefault();
      this.choose("ignore");
    }
  }

  clearObjectiveTimeout() {
    if (this.objectiveTimeoutId !== null) {
      window.clearTimeout(this.objectiveTimeoutId);
      this.objectiveTimeoutId = null;
    }
  }

  reset() {
    this.hide();
    this.clearObjectiveTimeout();
    this.objective.hidden = true;
    this.objective.textContent = "";
  }
}
