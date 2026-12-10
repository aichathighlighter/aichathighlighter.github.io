/* site.js: small animations for the website. Everything still reads fine without it. */
document.documentElement.classList.add("js");

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* ---------- Hero: select, pick a color, highlight. Loops. ---------- */
(function heroDemo() {
  const demo = document.getElementById("hero-demo");
  if (!demo) return;
  // Phones show a shorter answer; only animate the marks that are actually on screen.
  const allMarks = [...demo.querySelectorAll("mark[data-color]")];
  const shownMarks = () => allMarks.filter((m) => m.getClientRects().length > 0);
  const chips = demo.querySelector(".chips");
  const cursor = demo.querySelector(".cursor");
  const ext = demo.querySelector(".ext");

  if (reduceMotion) {
    allMarks.forEach((mark) => mark.classList.add("on"));
    ext?.classList.add("on");
    return;
  }

  // Position helpers, relative to the demo window.
  const box = (el) => {
    const d = demo.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return { x: r.left - d.left, y: r.top - d.top, w: r.width, h: r.height };
  };
  const moveCursor = (x, y, instant = false) => {
    cursor.classList.toggle("instant", instant);
    cursor.style.left = `${x}px`;
    cursor.style.top = `${y}px`;
  };

  let visible = true;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(demo);

  async function highlight(mark) {
    // Drag across the passage (light-blue selection), like a real mouse selection.
    // Start at the first line of the passage (it may wrap onto two lines).
    const m = box(mark);
    const startRect = mark.getClientRects()[0];
    if (!startRect) return; // hidden (e.g. the screen was resized past the phone breakpoint)
    const dd = demo.getBoundingClientRect();
    moveCursor(startRect.left - dd.left - 4, startRect.top - dd.top + startRect.height - 6);
    await wait(700);
    mark.classList.add("selecting");
    const end = mark.getClientRects();
    const last = end[end.length - 1];
    if (!last) { mark.classList.remove("selecting"); return; }
    const d = demo.getBoundingClientRect();
    moveCursor(last.right - d.left - 2, last.top - d.top + last.height - 6);
    await wait(700);

    // Color chips pop up just above the selection.
    const chipsW = chips.offsetWidth;
    const left = Math.max(8, Math.min(demo.clientWidth - chipsW - 8, m.x + m.w / 2 - chipsW / 2));
    chips.style.left = `${left}px`;
    chips.style.top = `${Math.max(6, startRect.top - dd.top - chips.offsetHeight - 8)}px`;
    chips.classList.add("show");
    await wait(450);

    // Click the matching color.
    const chip = chips.querySelector(`[data-chip="${mark.dataset.color}"]`);
    const c = box(chip);
    moveCursor(c.x + c.w / 2 - 3, c.y + c.h / 2 - 2);
    await wait(750);
    chip.classList.add("press");
    await wait(140);
    chip.classList.remove("press");
    mark.classList.remove("selecting");
    mark.classList.add("on");
    chips.classList.remove("show");
    await wait(500);
  }

  async function loop() {
    await wait(800); // start right after the headline has landed
    for (;;) {
      if (!visible) { await wait(500); continue; }
      allMarks.forEach((mark) => mark.classList.remove("on", "selecting"));
      ext?.classList.remove("on");
      moveCursor(demo.clientWidth * 0.55, demo.clientHeight - 10, true);
      await wait(50);
      cursor.classList.add("show");

      // Click the extension icon in the toolbar; it turns into our logo.
      if (ext) {
        const e = box(ext);
        moveCursor(e.x + e.w / 2 - 3, e.y + e.h / 2 - 2);
        await wait(900);
        ext.classList.add("press");
        await wait(160);
        ext.classList.remove("press");
        ext.classList.add("on");
        await wait(700);
      }

      for (const mark of shownMarks()) await highlight(mark);
      moveCursor(demo.clientWidth * 0.72, demo.clientHeight - 14);
      await wait(600);
      cursor.classList.remove("show");
      await wait(2600);
    }
  }
  loop();
})();

/* ---------- How it works: each card pops forward and shows its step. ---------- */
(function stepsDemo() {
  const list = document.getElementById("steps");
  if (!list || reduceMotion) return;
  const cards = [...list.querySelectorAll(".card")];

  // Each run has an id. Leaving the section bumps the id, which stops the old run
  // at its next pause, so coming back always starts again from card 1.
  let runId = 0;
  const STOP = Symbol("stop");
  const pause = async (ms) => {
    const id = runId;
    await wait(ms);
    if (id !== runId) throw STOP;
  };

  const place = (card, cursor, target, dx = 0, dy = 0) => {
    const c = card.getBoundingClientRect();
    const t = target.getBoundingClientRect();
    // While hidden, jump straight there; once visible, glide.
    const jump = !cursor.classList.contains("show");
    if (jump) cursor.style.transition = "opacity 200ms ease";
    cursor.style.left = `${t.left - c.left + dx}px`;
    cursor.style.top = `${t.top - c.top + dy}px`;
    if (jump) {
      void cursor.offsetWidth;
      cursor.style.transition = "";
    }
  };

  async function stepSelect(card) {
    const text = card.querySelector(".sel-text");
    const cursor = card.querySelector(".step-cursor");
    place(card, cursor, text, -4, text.offsetHeight - 8);
    cursor.classList.add("show");
    await pause(350);
    text.classList.add("selecting");
    place(card, cursor, text, text.offsetWidth - 2, text.offsetHeight - 8);
    await pause(1000);
    cursor.classList.remove("show");
    text.classList.remove("selecting");
  }

  async function stepPick(card) {
    const chips = [...card.querySelectorAll(".mini-chips i")];
    const picks = ["purple", "pink", "yellow"].map((name) => card.querySelector(`.mini-chips [data-chip="${name}"]`));
    const cursor = card.querySelector(".step-cursor");
    place(card, cursor, picks[0], 4, 6);
    cursor.classList.add("show");
    await pause(450);
    for (const chip of picks) {
      place(card, cursor, chip, 4, 6);
      await pause(260);
      chips.forEach((other) => other.classList.toggle("lit", other === chip));
      await pause(230);
    }
    await pause(300);
    chips.forEach((chip) => chip.classList.remove("lit"));
    cursor.classList.remove("show");
  }

  async function stepRefresh(card) {
    const icon = card.querySelector(".step-icon");
    const mark = card.querySelector("mark.back");
    const cursor = card.querySelector(".step-cursor");
    mark.classList.add("gone");
    place(card, cursor, icon, 8, 10);
    cursor.classList.add("show");
    await pause(650);
    icon.classList.remove("spin");
    icon.getBoundingClientRect(); // restart the spin (SVG icons have no offsetWidth)
    icon.classList.add("spin");
    await pause(950);
    mark.classList.remove("gone");
    await pause(500);
    cursor.classList.remove("show");
  }

  const steps = [stepSelect, stepPick, stepRefresh];

  // Put every card back to its starting look.
  function reset() {
    for (const card of cards) {
      card.classList.remove("active");
      card.querySelectorAll(".selecting, .lit, .spin, .gone").forEach((el) => el.classList.remove("selecting", "lit", "spin", "gone"));
      const cursor = card.querySelector(".step-cursor");
      if (cursor) cursor.classList.remove("show");
    }
  }

  // Loop through the three cards for as long as the section is on screen.
  async function play() {
    try {
      await pause(150);
      for (;;) {
        for (let i = 0; i < cards.length; i++) {
          cards[i].classList.add("active");
          await pause(i === 0 ? 150 : 300);
          await steps[i](cards[i]);
          await pause(200);
          cards[i].classList.remove("active");
          await pause(300);
        }
        await pause(1400); // short rest before the loop starts again
      }
    } catch (err) {
      if (err !== STOP) throw err;
    }
  }

  // Play only once the cards sit well inside the middle of the screen, not while
  // they are just peeking in from the bottom. On phones the stacked cards are taller
  // than that zone, so "fills most of the zone" also counts.
  let playing = false;
  new IntersectionObserver(([entry]) => {
    const zone = entry.rootBounds ? entry.rootBounds.height : window.innerHeight;
    const inFocus = entry.isIntersecting &&
      (entry.intersectionRatio >= 0.75 || entry.intersectionRect.height >= zone * 0.6);
    if (inFocus && !playing) {
      playing = true;
      runId++;
      reset();
      play();
    } else if (!inFocus && playing) {
      playing = false;
      runId++;
      reset();
    }
  }, { threshold: [0, 0.2, 0.4, 0.6, 0.75, 0.9, 1], rootMargin: "-12% 0px -18% 0px" }).observe(list);
})();

/* ---------- Privacy: the lock snaps shut when the section comes into view. ---------- */
(function lockDemo() {
  const lock = document.querySelector(".privacy-band .lock");
  if (!lock) return;
  if (reduceMotion) { lock.classList.add("locked"); return; }
  // Wait until the whole card is on screen and has scrolled up past the bottom third,
  // so people actually see the lock close. It resets only once the card is fully off screen.
  const band = lock.closest(".privacy-band");
  let timer = 0;
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && entry.intersectionRatio >= 0.99) {
      clearTimeout(timer);
      timer = setTimeout(() => lock.classList.add("locked"), 450);
    }
  }, { threshold: [0, 0.99], rootMargin: "0px 0px -30% 0px" }).observe(band);
  // Tall screens: the card may never rise that far, so also close it at the bottom of the page.
  window.addEventListener("scroll", () => {
    if (lock.classList.contains("locked")) return;
    const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
    const r = band.getBoundingClientRect();
    if (atBottom && r.top >= 0 && r.bottom <= window.innerHeight) {
      clearTimeout(timer);
      timer = setTimeout(() => lock.classList.add("locked"), 450);
    }
  }, { passive: true });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) {
      clearTimeout(timer);
      lock.classList.remove("locked");
    }
  }).observe(band);
})();

/* ---------- Pricing: highlight "$5 for lifetime" when the section is in view. ---------- */
(function priceHighlight() {
  const mark = document.querySelector(".hl-purple");
  if (!mark) return;
  if (reduceMotion) { mark.classList.add("on"); return; }
  new IntersectionObserver(([entry]) => {
    clearTimeout(mark._t);
    if (entry.isIntersecting) mark._t = setTimeout(() => mark.classList.add("on"), 500);
    else if (entry.boundingClientRect.top > 0) mark.classList.remove("on");
  }, { threshold: 1, rootMargin: "0px 0px -45% 0px" }).observe(mark);
})();

/* ---------- Hero: the laptop ends where the bullet list ends. ---------- */
// The laptop screen keeps a real 3:2 laptop shape (set in CSS). On wider screens the
// button and browser note drop down so the note's last line ends level with the
// bottom of the laptop screen.
(function alignHeroCta() {
  const screen = document.querySelector(".laptop-screen");
  const cta = document.querySelector(".hero-copy .cta-row");
  const note = document.querySelector(".hero-copy > .cta-note");
  const copy = document.querySelector(".hero-copy");
  const title = copy && copy.querySelector("h1");
  const ask = document.querySelector("#hero-demo .bubble.user");
  if (!screen || !cta || !note || !copy || !title || !ask) return;
  const wide = window.matchMedia("(min-width: 901px)");
  const fit = () => {
    cta.style.paddingTop = "";
    copy.style.paddingTop = "";
    if (!wide.matches) return;
    // 1. The title starts just above the top of the question bubble.
    //    (minus a small lift, so the big title sits slightly higher and feels level)
    const drop = ask.getBoundingClientRect().top - title.getBoundingClientRect().top - 10;
    if (drop > 0) copy.style.paddingTop = `${Math.round(drop)}px`;
    // 2. The button + note drop so the note ends level with the screen's bottom.
    // Padding, not margin: a margin here would merge with the title's bottom margin.
    const diff = screen.getBoundingClientRect().bottom - note.getBoundingClientRect().bottom;
    if (diff > 0) cta.style.paddingTop = `${Math.round(diff)}px`;
  };
  fit();
  window.addEventListener("resize", fit);
  document.fonts?.ready.then(fit);
  // Measure again once the entrance animation has settled (it moves things while running).
  setTimeout(fit, 1400);
})();

/* ---------- Entrance animations: hero lines, "matters" highlight, sections on scroll. ---------- */
(function entrance() {
  if (!document.documentElement.classList.contains("motion")) return;

  // Text lines follow each other quickly; the laptop starts right after the title
  // and moves a little slower, so both columns settle together.
  // The laptop is already showing; the headline, then button and note, come out of its direction.
  [...document.querySelectorAll(".hero-copy > *")].forEach((el, i) => {
    setTimeout(() => el.classList.add("in"), 60 + i * 70);
  });
  document.querySelector(".laptop")?.classList.add("in");

  // "matters" arrives already highlighted, with the rest of the headline.
  document.querySelector(".hero-copy h1 .hl")?.classList.add("in");

  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      io.unobserve(entry.target);
      entry.target.classList.add("in");
    }
  }, { threshold: 0.15 });
  // Sections already on screen when the page opens just appear with it (no second animation
  // competing with the hero). Sections further down fade up as you scroll to them.
  document.querySelectorAll("main > section").forEach((section) => {
    if (section.getBoundingClientRect().top < innerHeight) {
      section.style.transition = "none";
      section.classList.add("in");
      requestAnimationFrame(() => requestAnimationFrame(() => { section.style.transition = ""; }));
    } else {
      io.observe(section);
    }
  });
})();

/* ---------- "+ Any other site": a small page you can try. Nothing plays by itself except hints:
   the toolbar icon pulses (switching between the puzzle icon and our logo), and once the site is
   enabled the cursor keeps showing a selection until the visitor selects text themselves. ---------- */
(function anySiteDemo() {
  const demo = document.getElementById("site-demo");
  if (!demo) return;
  const wrap = demo.closest(".any-site");
  const chip = wrap.querySelector(".any-chip");
  const ext = demo.querySelector(".ext");
  const popup = demo.querySelector(".sd-popup");
  const enable = demo.querySelector(".sd-enable");
  const page = demo.querySelector(".sd-page p");
  const baseMark = page.querySelector("mark");
  const chips = demo.querySelector(".sd-chips");
  const cursor = wrap.querySelector(".cursor");

  let enabled = false;
  let active = null; // the mark being colored right now
  let hintRun = 0;

  // Each pulse swaps the icon: puzzle piece, our logo, puzzle piece…
  ext.addEventListener("animationiteration", () => {
    if (ext.classList.contains("pulse")) ext.classList.toggle("on");
  });

  const showPopup = () => {
    if (enabled) return;
    popup.classList.add("show");
    ext.classList.remove("pulse");
    ext.classList.add("on");
  };
  const hidePopup = () => {
    popup.classList.remove("show");
    if (!enabled) ext.classList.add("pulse");
  };

  // Color chips just under the end of the selection (only after the visitor selects).
  function showChips(mark) {
    active = mark;
    mark.classList.add("selecting");
    const d = demo.getBoundingClientRect();
    const rects = mark.getClientRects();
    const last = rects[rects.length - 1];
    chips.classList.add("show");
    const w = chips.offsetWidth;
    const left = Math.max(8, Math.min(last.right - d.left - w / 2, d.width - w - 8));
    chips.style.left = `${left}px`;
    chips.style.top = `${last.bottom - d.top + 8}px`;
  }
  function hideChips() {
    chips.classList.remove("show");
    if (active) {
      active.classList.remove("selecting");
      if (active !== baseMark && !active.classList.contains("on")) unwrap(active);
    }
    active = null;
  }
  function unwrap(mark) {
    const parent = mark.parentNode;
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark);
    mark.remove();
    parent.normalize();
  }

  // Hint, on repeat: drag over the words (blue), let go, clear, start again. No chips.
  function stopHint() {
    hintRun++;
    cursor.classList.remove("show");
    if (active !== baseMark) baseMark.classList.remove("selecting");
  }
  async function hint() {
    const id = ++hintRun;
    const move = (x, y, instant) => {
      cursor.classList.toggle("instant", !!instant);
      cursor.style.left = `${x}px`;
      cursor.style.top = `${y}px`;
    };
    const step = async (ms) => {
      await wait(ms);
      if (id !== hintRun) throw id;
    };
    try {
      for (;;) {
        const o = wrap.getBoundingClientRect();
        const rects = baseMark.getClientRects();
        const first = rects[0];
        const last = rects[rects.length - 1];
        move(first.left - o.left - 3, first.top - o.top + first.height - 6, true);
        await step(40);
        cursor.classList.add("show");
        await step(500);
        baseMark.classList.add("selecting");
        move(last.right - o.left - 2, last.top - o.top + last.height - 6);
        await step(1300);
        baseMark.classList.remove("selecting");
        await step(350);
        cursor.classList.remove("show");
        await step(900);
      }
    } catch (stopped) {
      if (stopped !== id) throw stopped;
    }
  }

  function turnOn() {
    if (enabled) return;
    enabled = true;
    popup.classList.add("done");
    setTimeout(() => {
      popup.classList.remove("show");
      demo.classList.add("enabled");
      if (!reduceMotion) hint();
    }, reduceMotion ? 300 : 900);
  }

  ext.addEventListener("click", (e) => {
    e.stopPropagation();
    popup.classList.contains("show") ? hidePopup() : showPopup();
  });
  chip.addEventListener("click", (e) => {
    e.stopPropagation();
    popup.classList.contains("show") ? hidePopup() : showPopup();
  });
  enable.addEventListener("click", (e) => {
    e.stopPropagation();
    turnOn();
  });
  popup.addEventListener("click", (e) => e.stopPropagation());

  // Pick a color (or the slashed chip to clear it).
  chips.addEventListener("mousedown", (e) => e.preventDefault());
  chips.addEventListener("click", (e) => {
    e.stopPropagation();
    const c = e.target.closest("i");
    if (!c || !active) return;
    const mark = active;
    active = null;
    chips.classList.remove("show");
    mark.classList.remove("selecting");
    if (c.classList.contains("none")) {
      mark.classList.remove("on");
      if (mark !== baseMark) unwrap(mark);
    } else {
      mark.style.setProperty("--c", `var(--${c.dataset.chip})`);
      mark.classList.add("on");
    }
  });

  // As soon as the visitor starts selecting, the hint stops for good.
  page.addEventListener("mousedown", () => { if (enabled) stopHint(); });

  // The visitor's own selection (computers): wrap it and offer the chips.
  page.addEventListener("mouseup", () => {
    if (!enabled) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) return;
    const range = sel.getRangeAt(0);
    if (!page.contains(range.commonAncestorContainer)) return;
    stopHint();
    hideChips();
    // Selected inside an existing highlight: recolor that highlight instead of stacking a new one.
    const start = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentNode;
    const inside = start.closest("mark");
    if (inside && inside.contains(range.endContainer)) {
      sel.removeAllRanges();
      showChips(inside);
      return;
    }
    // Across highlights: the selected part becomes one new highlight; old colors inside it are dropped.
    const frag = range.extractContents();
    frag.querySelectorAll("mark").forEach((m) => {
      while (m.firstChild) m.parentNode.insertBefore(m.firstChild, m);
      m.remove();
    });
    const mark = document.createElement("mark");
    mark.appendChild(frag);
    range.insertNode(mark);
    // Pieces of old highlights left empty by the cut go away.
    page.querySelectorAll("mark").forEach((m) => { if (!m.textContent) m.remove(); });
    page.normalize();
    sel.removeAllRanges();
    showChips(mark);
  });

  // Tap or click a phrase that's highlighted (or the hinted one) to color it. This is how phones select.
  page.addEventListener("click", (e) => {
    if (!enabled) return;
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed) return;
    const mark = e.target.closest("mark");
    if (!mark || mark === active) return;
    e.stopPropagation();
    stopHint();
    hideChips();
    showChips(mark);
  });

  // Clicking anywhere else closes the popup or the chips.
  document.addEventListener("click", (e) => {
    if (popup.classList.contains("show") && !enabled) hidePopup();
    if (active && !chips.contains(e.target) && !page.contains(e.target)) hideChips();
  });
})();

// Phone menu: the three section links drop down from a menu button.
(function phoneMenu() {
  const header = document.querySelector(".site-header");
  const btn = header && header.querySelector(".menu-btn");
  if (!btn) return;
  const setOpen = (open) => {
    header.classList.toggle("menu-open", open);
    btn.setAttribute("aria-expanded", String(open));
  };
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    setOpen(!header.classList.contains("menu-open"));
  });
  header.querySelectorAll(".nav a").forEach((a) => a.addEventListener("click", () => setOpen(false)));
  document.addEventListener("click", (e) => { if (!header.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setOpen(false); });
})();

// Touch screens have no hover: sweep the Add to Chrome shine by itself while the button is on screen.
// Also makes the tap "press" (:active) work in iOS Safari.
(function touchShine() {
  const btns = document.querySelectorAll("#chrome-link, .chrome-cta");
  if (!btns.length || !matchMedia("(hover: none)").matches) return;
  document.addEventListener("touchstart", () => {}, { passive: true });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  btns.forEach((btn) => {
    let visible = false, timer = null;
    const sweep = () => {
      btn.classList.add("shine");
      setTimeout(() => btn.classList.remove("shine"), 900);
    };
    const schedule = (delay) => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (visible) { sweep(); schedule(5000); } }, delay);
    };
    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) schedule(1400); else clearTimeout(timer);
    }).observe(btn);
  });
})();

// Privacy (desktop + iPad): line the lock up with the right edge of How it works card 1,
// and the text with the left edge of card 2. The text column is one card + one gap + the lock wide,
// so lock + text together stay centered on the page.
(function alignPrivacy() {
  const band = document.querySelector(".privacy-band");
  const steps = document.querySelector(".steps");
  if (!band || !steps) return;
  const lock = band.querySelector(".lock");
  const reset = () => { band.removeAttribute("style"); };
  function fit() {
    const cols = getComputedStyle(steps).gridTemplateColumns.split(" ").filter(Boolean);
    if (innerWidth < 601 || cols.length !== 3) return reset();
    const cardW = parseFloat(cols[0]);
    const gap = parseFloat(getComputedStyle(steps).columnGap) || 0;
    const lockW = lock.offsetWidth;
    const textW = cardW + gap + lockW;
    const stepsLeft = steps.getBoundingClientRect().left;
    const parentLeft = band.parentElement.getBoundingClientRect().left;
    band.style.maxWidth = "none";
    band.style.width = `${cardW + gap + textW}px`;
    band.style.margin = `0 0 0 ${stepsLeft - parentLeft}px`;
    band.style.gridTemplateColumns = `${cardW}px ${textW}px`;
    band.style.columnGap = `${gap}px`;
    band.style.justifyContent = "start";
  }
  fit();
  addEventListener("resize", fit);
  document.fonts?.ready.then(fit);
})();
