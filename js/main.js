const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const fine = matchMedia("(pointer: fine)").matches;

let mx = innerWidth / 2;
let my = innerHeight / 2;

/* 0. Preloader: counts from 0 to 100 then slides away */
const loader = $(".loader");
const count = $("[data-count]");
const fill = $(".loader__fill");
const MIN_TIME = calm ? 600 : 1800; // shortest time the loader stays on screen
let pageReady = false;
let resolveLoader;
const loaderDone = new Promise((resolve) => {
  resolveLoader = resolve;
});

Promise.all([
  document.readyState === "complete"
    ? true
    : new Promise((r) => addEventListener("load", r, { once: true })),
  document.fonts.ready,
]).then(() => {
  pageReady = true;
});
setTimeout(() => {
  pageReady = true;
}, 6000); // never get stuck on a slow connection

const loadStart = performance.now();
(function countUp(now) {
  // Hold at 90% until the page and fonts have really finished loading
  const p = Math.min((now - loadStart) / MIN_TIME, pageReady ? 1 : 0.9);
  const pct = Math.round(p * 100);
  count.textContent = pct;
  fill.style.transform = `scaleX(${p})`;
  loader.setAttribute("aria-valuenow", pct);
  if (p < 1) {
    requestAnimationFrame(countUp);
    return;
  }
  loader.classList.add("is-done");
  document.documentElement.classList.remove("is-loading");
  setTimeout(resolveLoader, calm ? 0 : 500);
  setTimeout(() => loader.remove(), calm ? 0 : 1000);
})(loadStart);

/* 1. The name: letters get heavier and softer as the pointer comes near */
const hero = $(".hero");
const nameEl = $("[data-name]");
const hint = $("[data-hint]");
const REST = calm ? 0.8 : 0.35;
const REACH = 320;
let sweeping = false;

const text = nameEl.textContent.trim();
nameEl.setAttribute("aria-label", text);
nameEl.textContent = "";
const letters = [];
text.split(" ").forEach((word, i) => {
  if (i > 0) nameEl.append(" ");
  const wordEl = document.createElement("span");
  wordEl.className = "word";
  wordEl.setAttribute("aria-hidden", "true");
  for (const char of word) {
    const el = document.createElement("span");
    el.className = "letter";
    el.textContent = char;
    wordEl.append(el);
    letters.push(el);
  }
  nameEl.append(wordEl);
});

// t runs from 0 (light and sharp) to 1 (heavy and soft)
const setLetter = (el, t) => {
  el.style.fontVariationSettings = `"wght" ${Math.round(200 + 600 * t)}, "SOFT" ${Math.round(100 * t)}`;
};
const rest = () => letters.forEach((el) => setLetter(el, REST));

// One wave passes through the letters on load
function sweep() {
  sweeping = true;
  const start = performance.now();
  const tick = (now) => {
    const progress = (now - start) / 1400;
    letters.forEach((el, i) => {
      const x = progress * (letters.length + 4) - i;
      setLetter(
        el,
        REST + (1 - REST) * Math.sin(Math.PI * Math.min(Math.max(x / 4, 0), 1)),
      );
    });
    if (progress < 1) requestAnimationFrame(tick);
    else {
      sweeping = false;
      rest();
    }
  };
  requestAnimationFrame(tick);
}

rest();
if (calm) hint.hidden = true;
else loaderDone.then(sweep); // the wave starts once the loader has lifted

/* 2. One pointer listener drives the name, the hero glow, the cursor and the hover card */
const cursor = $(".cursor");
const peek = $(".peek");
let cx = mx;
let cy = my;

addEventListener("pointermove", (e) => {
  mx = e.clientX;
  my = e.clientY;

  const box = hero.getBoundingClientRect();
  hero.style.setProperty("--mx", `${mx - box.left}px`);
  hero.style.setProperty("--my", `${my - box.top}px`);

  if (!calm && !sweeping) {
    letters.forEach((el) => {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(
        mx - (r.left + r.width / 2),
        my - (r.top + r.height / 2),
      );
      setLetter(el, REST + (1 - REST) * (1 - Math.min(d / REACH, 1)));
    });
  }

  peek.style.translate = `${Math.min(mx + 18, innerWidth - 230)}px ${my + 18}px`;
});
document.documentElement.addEventListener("pointerleave", () => {
  if (!sweeping) rest();
});

/* 3. Cursor follower that grows over links and notes */
if (fine && !calm) {
  (function follow() {
    cx += (mx - cx) * 0.18;
    cy += (my - cy) * 0.18;
    cursor.style.transform = `translate(${cx}px, ${cy}px)`;
    requestAnimationFrame(follow);
  })();
  document.addEventListener("pointerover", (e) => {
    const target = e.target.closest("a, button, [data-peek], [data-cursor]");
    cursor.classList.toggle("is-big", !!target);
    cursor.firstElementChild.textContent = target
      ? target.dataset.cursor || ""
      : "";
  });
} else {
  cursor.remove();
}

/* 4. Hover card on the highlighted words */
$$("[data-peek]").forEach((el, i) => {
  el.addEventListener("pointerenter", () => {
    peek.lastElementChild.textContent = el.dataset.peek;
    $("i", peek).style.setProperty("--a", `${120 + i * 70}deg`);
    peek.classList.add("is-on");
  });
  el.addEventListener("pointerleave", () => peek.classList.remove("is-on"));
});

/* 5. Magnetic buttons */
if (fine && !calm) {
  $$(".magnetic").forEach((btn) => {
    btn.addEventListener("pointermove", (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    btn.addEventListener("pointerleave", () => {
      btn.style.transform = "";
    });
  });
}

/* 6. Tilting polaroid */
const polaroid = $("[data-tilt]");
if (fine && !calm) {
  polaroid.addEventListener("pointermove", (e) => {
    const r = polaroid.getBoundingClientRect();
    polaroid.style.setProperty(
      "--ry",
      `${((e.clientX - r.left) / r.width - 0.5) * 16}deg`,
    );
    polaroid.style.setProperty(
      "--rx",
      `${(0.5 - (e.clientY - r.top) / r.height) * 16}deg`,
    );
  });
  polaroid.addEventListener("pointerleave", () => {
    polaroid.style.setProperty("--rx", "0deg");
    polaroid.style.setProperty("--ry", "0deg");
  });
}

/* 7. Live clock */
const clock = $("[data-clock]");
const showTime = () => {
  clock.textContent = new Date().toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};
showTime();
setInterval(showTime, 20000);

/* 8. Copy email with a toast */
const toast = $(".toast");
let toastTimer;
$$("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    let copied = true;
    try {
      await navigator.clipboard.writeText(btn.dataset.copy);
    } catch {
      copied = false;
    }
    toast.textContent = `${copied ? "Email copied" : "My email"}: ${btn.dataset.copy}`;
    toast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-on"), 2400);
  });
});

/* 9. Scroll progress and the active nav link */
const bar = $(".progress");
addEventListener(
  "scroll",
  () => {
    bar.style.setProperty(
      "--p",
      scrollY / (document.documentElement.scrollHeight - innerHeight),
    );
  },
  { passive: true },
);

const navLinks = $$(".pill ul a");
const spy = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        navLinks.forEach((a) =>
          a.classList.toggle(
            "is-active",
            a.getAttribute("href") === `#${entry.target.id}`,
          ),
        );
      }
    });
  },
  { rootMargin: "-45% 0px -50% 0px" },
);
["top", "about", "process", "contact"].forEach((id) =>
  spy.observe(document.getElementById(id)),
);

/* 10. The process steps appear one after another */
if (!calm) {
  const reveal = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          reveal.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.3 },
  );
  $$(".step").forEach((step, i) => {
    step.classList.add("pre");
    step.style.setProperty("--d", `${i * 0.08}s`);
    reveal.observe(step);
  });
}

/* 11. Marquee: duplicate the track so the loop has no gap */
const track = $(".marquee__track");
const copy = track.cloneNode(true);
copy.setAttribute("aria-hidden", "true");
track.after(copy);

/* 12. Draggable sticky notes */
let topNote = 1;
$$(".note").forEach((note) => {
  let ox = 0;
  let oy = 0;
  note.addEventListener("pointerdown", (e) => {
    note.setPointerCapture(e.pointerId);
    ox = e.clientX - note.offsetLeft;
    oy = e.clientY - note.offsetTop;
    note.style.zIndex = ++topNote;
    note.classList.add("is-drag");
  });
  note.addEventListener("pointermove", (e) => {
    if (!note.hasPointerCapture(e.pointerId)) return;
    const board = note.parentElement;
    note.style.left = `${Math.max(0, Math.min(board.clientWidth - note.offsetWidth, e.clientX - ox))}px`;
    note.style.top = `${Math.max(0, Math.min(board.clientHeight - note.offsetHeight, e.clientY - oy))}px`;
  });
  ["pointerup", "pointercancel"].forEach((type) =>
    note.addEventListener(type, () => note.classList.remove("is-drag")),
  );
});
