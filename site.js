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

/* ---------- "+ Any other site": click the chip, the card opens, enable the site, highlight. ---------- */
(function anySiteDemo() {
  const demo = document.getElementById("site-demo");
  if (!demo) return;
  const wrap = demo.closest(".any-site");
  const chip = wrap.querySelector(".any-chip");
  const ext = demo.querySelector(".ext");
  const popup = demo.querySelector(".sd-popup");
  const enable = demo.querySelector(".sd-enable");
  const mark = demo.querySelector("mark");
  const cursor = wrap.querySelector(".cursor");

  if (reduceMotion) {
    demo.classList.add("open");
    ext.classList.add("on");
    mark.classList.add("on");
    return;
  }

  // Leaving the section bumps the id, which stops the current run.
  let runId = 0;
  const STOP = Symbol("stop");
  const pause = async (ms) => {
    const id = runId;
    await wait(ms);
    if (id !== runId) throw STOP;
  };

  // Positions are relative to the wrapper, so the cursor can move from the chip into the card.
  const origin = () => wrap.getBoundingClientRect();
  const moveTo = (x, y, instant = false) => {
    cursor.classList.toggle("instant", instant);
    cursor.style.left = `${x}px`;
    cursor.style.top = `${y}px`;
  };
  const pointAt = (el, dx = 0, dy = 0) => {
    const o = origin();
    const r = el.getBoundingClientRect();
    moveTo(r.left - o.left + r.width / 2 - 3 + dx, r.top - o.top + r.height / 2 - 2 + dy);
  };
  const press = async (el, ms = 160) => {
    el.classList.add("press");
    await pause(ms);
    el.classList.remove("press");
  };

  // Inside-the-card state only; the card itself stays open between loops.
  function resetInside() {
    ext.classList.remove("on", "press");
    popup.classList.remove("show", "done");
    enable.classList.remove("press");
    mark.classList.remove("selecting", "on");
    chip.classList.remove("press");
    cursor.classList.remove("show");
  }

  // The card pops out of the chip only once per page visit; after that it stays open.
  let opened = false;

  async function play() {
    try {
      for (let firstRun = !opened; ; firstRun = false) {
        if (firstRun) {
          // First time: the cursor is already on the chip and clicks it right away.
          const o = origin();
          const c = chip.getBoundingClientRect();
          moveTo(c.left - o.left + c.width / 2 + 17, c.top - o.top + c.height / 2 - 2, true);
          await pause(40);
          cursor.classList.add("show");
          await pause(220);
          await press(chip);
          demo.classList.add("open");
          opened = true;
          await pause(700);
        } else {
          // Later loops: the card is already open; the cursor starts from the chip.
          const o = origin();
          const c = chip.getBoundingClientRect();
          moveTo(c.left - o.left + c.width / 2 + 17, c.top - o.top + c.height / 2 - 2, true);
          await pause(60);
          cursor.classList.add("show");
          await pause(500);
        }

        // 1. Click the extension icon in the toolbar; it becomes our logo.
        pointAt(ext);
        await pause(850);
        await press(ext);
        ext.classList.add("on");
        await pause(550);

        // 2. Click the logo to open the popup.
        await press(ext);
        popup.classList.add("show");
        await pause(700);

        // 3. Click "Enable highlighting on this site".
        pointAt(enable);
        await pause(850);
        await press(enable);
        popup.classList.add("done");
        await pause(1300);
        popup.classList.remove("show");
        await pause(350);

        // 4. Select the same words on the page and highlight them.
        const rects = mark.getClientRects();
        const w = origin();
        const first = rects[0];
        const last = rects[rects.length - 1];
        moveTo(first.left - w.left - 3, first.top - w.top + first.height - 6);
        await pause(750);
        mark.classList.add("selecting");
        moveTo(last.right - w.left - 2, last.top - w.top + last.height - 6);
        await pause(800);
        mark.classList.remove("selecting");
        mark.classList.add("on");
        await pause(600);

        // Rest, clear the card, and start over (the card stays open).
        cursor.classList.remove("show");
        await pause(2400);
        resetInside();
        await pause(600);
      }
    } catch (err) {
      if (err !== STOP) throw err;
    }
  }

  // Play only while the chip and card sit well inside the middle of the screen.
  // Scrolling on to How it works (or back up to the hero) stops and resets it.
  let playing = false;
  new IntersectionObserver(([entry]) => {
    const inFocus = entry.isIntersecting && entry.intersectionRatio >= 0.75;
    if (inFocus && !playing) {
      playing = true;
      runId++;
      resetInside();
      play();
    } else if (!inFocus && playing) {
      // Pause: stop the run and clear the card, but keep it open.
      playing = false;
      runId++;
      resetInside();
    }
  }, { threshold: [0, 0.75, 1], rootMargin: "-12% 0px -18% 0px" }).observe(wrap);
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
