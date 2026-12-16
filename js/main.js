// Landing page: the name changes weight and width as the pointer comes near.
const name = document.querySelector('[data-name]');
const hint = document.querySelector('[data-hint]');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

const WGHT = [200, 800];
const WDTH = [75, 100];
const REST = reduceMotion ? 0.8 : 0.3;
const REACH = 320; // pixels from the pointer where letters start to react
let sweeping = false;

// Split the name into letter spans. The heading keeps its full text for screen readers.
const text = name.textContent.trim();
name.setAttribute('aria-label', text);
name.textContent = '';

const letters = [];
text.split(' ').forEach((word, i) => {
  if (i > 0) name.append(' ');
  const wordEl = document.createElement('span');
  wordEl.className = 'word';
  wordEl.setAttribute('aria-hidden', 'true');
  for (const char of word) {
    const el = document.createElement('span');
    el.className = 'letter';
    el.textContent = char;
    wordEl.append(el);
    letters.push(el);
  }
  name.append(wordEl);
});

// t runs from 0 (light and narrow) to 1 (heavy and wide)
function setLetter(el, t) {
  const wght = Math.round(WGHT[0] + (WGHT[1] - WGHT[0]) * t);
  const wdth = Math.round(WDTH[0] + (WDTH[1] - WDTH[0]) * t);
  el.style.fontVariationSettings = `"wght" ${wght}, "wdth" ${wdth}`;
}

function rest() {
  letters.forEach((el) => setLetter(el, REST));
}

// One wave passes through the letters when the page loads
function sweep() {
  sweeping = true;
  const start = performance.now();
  const duration = 1400;

  function tick(now) {
    const progress = (now - start) / duration;
    letters.forEach((el, i) => {
      const x = progress * (letters.length + 4) - i;
      const bump = Math.sin(Math.PI * Math.min(Math.max(x / 4, 0), 1));
      setLetter(el, REST + (1 - REST) * bump);
    });
    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      sweeping = false;
      rest();
    }
  }
  requestAnimationFrame(tick);
}

rest();

if (reduceMotion) {
  hint.hidden = true;
} else {
  sweep();

  addEventListener('pointermove', (e) => {
    if (sweeping) return;
    letters.forEach((el) => {
      const box = el.getBoundingClientRect();
      const dx = e.clientX - (box.left + box.width / 2);
      const dy = e.clientY - (box.top + box.height / 2);
      const closeness = 1 - Math.min(Math.hypot(dx, dy) / REACH, 1);
      setLetter(el, REST + (1 - REST) * closeness);
    });
  });

  document.documentElement.addEventListener('pointerleave', () => {
    if (!sweeping) rest();
  });
}
