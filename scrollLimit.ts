import { useEffect } from 'react';

// Суръати скролли саҳифаи асосиро маҳдуд мекунад, то аниматсияҳо пурра иҷро шаванд.
// Панелҳо ва рӯйхатҳои дохилӣ скролли худи телефонро истифода мебаранд.
const MAX_SPEED = 1.8; // px дар 1 мс — барои тезтар/сусттар ҳамин рақамро иваз кунед
const OWN_SCROLL = '.overlay, .guide-overlay, [role="dialog"], input, textarea, select';

function hasOwnScroll(node: Element | null) {
  if (!node || node.closest(OWN_SCROLL)) return true;
  for (let el: Element | null = node; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
  }
  return false;
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

export function useScrollLimit(enabled: boolean) {
  useEffect(() => {
    if (!enabled) return;
    let tracking = false, dragging = false, startX = 0, startY = 0, lastY = 0, lastTime = 0;
    let velocity = 0, pending = 0, momentum = 0, frame = 0, frameTime = 0, position = 0;

    const stop = () => { cancelAnimationFrame(frame); frame = 0; pending = 0; momentum = 0; };
    const tick = (now: number) => {
      const dt = Math.min(now - frameTime, 34);
      frameTime = now;
      if (!dragging && momentum) {
        pending += momentum * dt;
        momentum *= Math.exp(-dt / 325);
        if (Math.abs(momentum) < .03) momentum = 0;
      }
      const step = clamp(pending, MAX_SPEED * dt);
      pending -= step;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      position = Math.max(0, Math.min(max, position + step));
      window.scrollTo({ top: position, behavior: 'instant' });
      if ((position <= 0 && step < 0) || (position >= max && step > 0)) { pending = 0; momentum = 0; }
      frame = dragging || momentum || Math.abs(pending) > .5 ? requestAnimationFrame(tick) : 0;
    };
    const run = () => {
      if (frame) return;
      position = window.scrollY;
      frameTime = performance.now();
      frame = requestAnimationFrame(tick);
    };

    const start = (event: TouchEvent) => {
      stop();
      dragging = false;
      tracking = event.touches.length === 1 && !hasOwnScroll(event.target as Element);
      if (!tracking) return;
      startX = event.touches[0].clientX;
      startY = lastY = event.touches[0].clientY;
      lastTime = event.timeStamp;
      velocity = 0;
    };
    const move = (event: TouchEvent) => {
      if (!tracking) return;
      const { clientX, clientY } = event.touches[0];
      if (!dragging) {
        const dx = Math.abs(clientX - startX), dy = Math.abs(clientY - startY);
        // Ҳаракати уфуқӣ ва кашидан аз болотарин ҷой (пӯшидани апп дар Telegram) дахл карда намешавад
        if (event.touches.length > 1 || !event.cancelable || dx > dy || (window.scrollY <= 0 && clientY > startY)) { tracking = false; return; }
        dragging = true;
      }
      event.preventDefault();
      const delta = lastY - clientY;
      velocity = velocity * .4 + (delta / Math.max(event.timeStamp - lastTime, 8)) * .6;
      lastY = clientY;
      lastTime = event.timeStamp;
      // Боқимондаи зиёд нигоҳ дошта намешавад, то саҳифа аз ангушт қафо намонад
      pending = clamp(pending + delta, 140);
      run();
    };
    const end = (event: TouchEvent) => {
      if (!tracking || !dragging) return;
      tracking = false;
      dragging = false;
      momentum = event.timeStamp - lastTime > 80 ? 0 : clamp(velocity, MAX_SPEED);
      run();
    };

    window.addEventListener('touchstart', start, { passive: true });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', end, { passive: true });
    window.addEventListener('touchcancel', end, { passive: true });
    return () => {
      stop();
      window.removeEventListener('touchstart', start);
      window.removeEventListener('touchmove', move);
      window.removeEventListener('touchend', end);
      window.removeEventListener('touchcancel', end);
    };
  }, [enabled]);
}
