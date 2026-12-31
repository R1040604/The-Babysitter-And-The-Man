const ENDING_MESSAGES = {
  ignoredPhone: {
    title: "het gesprek kwam van binnen",
    messages: [
      "Je liet de telefoon rinkelen.",
      "Je vroeg je nooit af waar het gesprek vandaan kwam.",
      "Het kwam van binnen.",
    ],
  },
};

export class Ending {
  constructor(onRestart) {
    if (typeof onRestart !== "function") {
      throw new TypeError("Ending requires an onRestart callback.");
    }

    this.onRestart = onRestart;
    this.element = this.createElement();
    document.body.appendChild(this.element);
  }

  createElement() {
    const style = document.createElement("style");
    style.textContent = `
      .ending-screen {
        position: fixed;
        inset: 0;
        z-index: 1000;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 1rem;
        padding: 2rem;
        background: #000;
        color: #f3f7f4;
        text-align: center;
      }
      .ending-screen[hidden] { display: none; }
      .ending-screen h1 {
        margin: 0;
        font-family: var(--font-interface);
        font-size: clamp(2rem, 6vw, 4rem);
        letter-spacing: 0.02em;
        text-shadow: 0 2px 14px rgb(0 0 0 / 80%);
      }
      .ending-screen blockquote {
        max-width: 34rem;
        margin: 0;
        padding-left: 1rem;
        border-left: 2px solid rgb(243 247 244 / 40%);
        text-align: left;
      }
      .ending-screen blockquote p { margin: 0.75rem 0; line-height: 1.5; }
      .ending-screen button {
        padding: 0.75rem 1.25rem;
        border: 0;
        border-radius: 0.4rem;
        color: #101512;
        background: #f3f7f4;
        font: inherit;
        cursor: pointer;
      }
      .ending-screen button:focus-visible {
        outline: 3px solid #a6d7b1;
        outline-offset: 3px;
      }
    `;
    document.head.appendChild(style);

    const screen = document.createElement("section");
    screen.className = "ending-screen";
    screen.hidden = true;
    screen.setAttribute("role", "dialog");
    screen.setAttribute("aria-modal", "true");
    screen.setAttribute("aria-labelledby", "ending-title");

    this.title = document.createElement("h1");
    this.title.id = "ending-title";

    this.messages = document.createElement("blockquote");

    this.restartButton = document.createElement("button");
    this.restartButton.type = "button";
    this.restartButton.textContent = "Opnieuw beginnen";
    this.restartButton.addEventListener("click", () => {
      this.hide();
      this.onRestart();
    });

    screen.append(this.title, this.messages, this.restartButton);
    return screen;
  }

  showEnding(type) {
    const ending = ENDING_MESSAGES[type];
    if (!ending) {
      throw new RangeError(`Unknown ending type: ${type}`);
    }

    this.title.textContent = ending.title;
    this.messages.replaceChildren(
      ...ending.messages.map((message) => {
        const paragraph = document.createElement("p");
        paragraph.textContent = message;
        return paragraph;
      }),
    );
    this.element.hidden = false;
    this.restartButton.focus();
  }

  hide() {
    this.element.hidden = true;
  }
}
