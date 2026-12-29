// Барфи ҷамъшуда дар болои панел: оҳиста баланд мешавад, баъд қабати он аз як паҳлӯ лағжида мерезад.
// Дар дохили элементи position: relative/fixed/absolute гузошта мешавад ва андозаашро аз он мегирад.
import { useEffect, useRef } from 'react';
import { makeFlake, makeGrain, random } from './snowArt';

const STEP = 3;           // паҳнои як сутуни барф (px)
const SIDE = 26;          // ҷой барои рехтан дар паҳлӯҳо
const BELOW = 90;         // то куҷо поён пораҳо намоён мемонанд

type Bit = { x: number; y: number; vx: number; vy: number; size: number; life: number; age: number; mist: boolean };
type Slide = { side: -1 | 1; edge: number; travelled: number; speed: number; length: number; slab: Float32Array };

type Props = { depth?: number; radius?: number };

export default function SnowCap({ depth = 14, radius = 22 }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const host = canvas?.parentElement;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !host || !ctx) return;

    const art = makeFlake();
    const grain = ctx.createPattern(makeGrain(), 'repeat');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const above = Math.ceil(depth * 1.7) + 6;
    let width = 0;
    let ratio = 1;
    let heights = new Float32Array(0);
    let ceiling = new Float32Array(0);
    let jitter = new Float32Array(0);
    let bits: Bit[] = [];
    let slide: Slide | null = null;
    let timer = random(3.6, 5.8);
    let side: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
    let frame = 0;
    let last = performance.now();
    let visible = true;

    const resize = (): void => {
      const nextWidth = host.offsetWidth;
      if (!nextWidth) return;
      ratio = Math.min(window.devicePixelRatio || 1, 2);
      const cssHeight = above + Math.min(host.offsetHeight, 200) + BELOW;
      canvas.style.top = `${-above}px`;
      canvas.style.left = `${-SIDE}px`;
      canvas.style.width = `${nextWidth + SIDE * 2}px`;
      canvas.style.height = `${cssHeight}px`;
      canvas.width = (nextWidth + SIDE * 2) * ratio;
      canvas.height = cssHeight * ratio;
      if (nextWidth === width) return;
      width = nextWidth;
      const count = Math.floor(width / STEP) + 1;
      // Шакли табиӣ: теппаву пастиҳо ва канорҳои тунук
      const a = random(0, 6);
      const b = random(0, 6);
      ceiling = Float32Array.from({ length: count }, (_, i) => {
        const x = i * STEP;
        const taper = Math.min(1, Math.sqrt(Math.min(x, width - x) / 26 + 0.06));
        const hills = 0.78 + 0.2 * Math.sin(x * 0.031 + a) + 0.13 * Math.sin(x * 0.083 + b) + random(-0.04, 0.04);
        return depth * taper * hills;
      });
      heights = ceiling.map((top) => top * (still ? 0.65 : 0.12));
      jitter = Float32Array.from({ length: count * 3 }, () => Math.random());
      slide = null;
      bits = [];
    };

    // Хати пояи барф ба кунҷҳои гирди панел мувофиқ хам мешавад
    const base = (x: number): number => {
      const edge = Math.min(x, width - x);
      if (edge >= radius) return above + 2;
      const d = radius - Math.max(edge, 0);
      return above + 2 + (radius - Math.sqrt(Math.max(0, radius * radius - d * d))) * 0.72;
    };

    const startSlide = (): void => {
      side = side === 1 ? -1 : 1;
      const length = width * random(0.45, 0.72);
      const slab = new Float32Array(heights.length);
      for (let i = 0; i < heights.length; i += 1) {
        const x = i * STEP;
        const fromEdge = side === 1 ? width - x : x;
        if (fromEdge > length) continue;
        // Ҷойи кафиш ноҳамвор аст
        const keep = fromEdge > length - 18 ? (fromEdge - (length - 18)) / 18 : 0;
        const taken = heights[i] * (1 - keep) * 0.92;
        slab[i] = taken;
        heights[i] -= taken;
      }
      slide = { side, edge: side === 1 ? width : 0, travelled: 0, speed: 18, length, slab };
    };

    const spill = (x: number, amount: number, speed: number, direction: number): void => {
      const count = Math.min(7, Math.ceil(amount / 2.2));
      for (let n = 0; n < count; n += 1) {
        bits.push({ x: x + random(-3, 3), y: base(x) - random(0, amount), vx: direction * Math.min(speed, 200) * random(0.04, 0.34), vy: random(-20, 40), size: n === 0 && Math.random() < 0.55 ? random(10, 17) : random(3, 8), life: random(0.8, 1.5), age: 0, mist: false });
      }
      if (Math.random() < 0.3) bits.push({ x, y: base(x), vx: direction * random(6, 34), vy: random(8, 40), size: random(16, 28), life: random(0.8, 1.4), age: 0, mist: true });
    };

    const update = (delta: number): void => {
      if (slide) {
        const before = slide.travelled;
        slide.speed += 300 * delta;
        slide.travelled += slide.speed * delta;
        for (let i = 0; i < slide.slab.length; i += 1) {
          if (slide.slab[i] < 0.6) continue;
          const x = i * STEP;
          const position = x + slide.side * before;
          const next = x + slide.side * slide.travelled;
          const crossed = slide.side === 1 ? position <= width && next > width : position >= 0 && next < 0;
          if (crossed) spill(slide.edge, slide.slab[i], slide.speed, slide.side);
        }
        if (slide.travelled > slide.length + 4) { slide = null; timer = random(5, 6); }
      } else {
        timer -= delta;
        for (let i = 0; i < heights.length; i += 1) heights[i] = Math.min(ceiling[i], heights[i] + (ceiling[i] / 4.6) * random(0.5, 1.5) * delta);
        // Чанд лӯндаи тоза меафтад
        if (Math.random() < delta * 9) {
          const at = Math.floor(random(2, heights.length - 2));
          const add = random(0.8, 2.2);
          for (let k = -2; k <= 2; k += 1) heights[at + k] = Math.min(ceiling[at + k] * 1.12, heights[at + k] + add * (1 - Math.abs(k) / 3));
        }
        if (timer <= 0) startSlide();
      }
      for (const bit of bits) {
        bit.age += delta;
        bit.vy += (bit.mist ? 60 : 430) * delta;
        bit.vx *= 1 - (bit.mist ? 2.2 : 0.9) * delta;
        bit.x += bit.vx * delta;
        bit.y += bit.vy * delta;
      }
      bits = bits.filter((bit) => bit.age < bit.life);
    };

    // Як қабати барф: сояи кабудтоб дар поён, сафедӣ дар боло, донадонаи сатҳ
    const layer = (values: Float32Array, shift: number): void => {
      let start = -1;
      for (let i = 0; i <= values.length; i += 1) {
        const inside = i < values.length && values[i] > 0.5 && (shift === 0 || (i * STEP + shift >= 0 && i * STEP + shift <= width));
        if (inside && start < 0) start = i;
        if (inside || start < 0) continue;
        const end = i - 1;
        ctx.beginPath();
        for (let k = start; k <= end; k += 1) {
          const x = k * STEP + shift;
          const y = base(x) - values[k];
          if (k === start) ctx.moveTo(x, base(x) + 1);
          ctx.lineTo(x, y);
        }
        for (let k = end; k >= start; k -= 1) {
          const x = k * STEP + shift;
          ctx.lineTo(x, base(x) + 1 + jitter[k * 3] * 2.4);
        }
        ctx.closePath();
        const gradient = ctx.createLinearGradient(0, above - depth, 0, above + 8);
        gradient.addColorStop(0, '#ffffff');
        gradient.addColorStop(0.5, '#e6eefa');
        gradient.addColorStop(1, '#9fb6d8');
        ctx.fillStyle = gradient;
        ctx.shadowColor = 'rgba(0,8,26,.55)';
        ctx.shadowBlur = 6 * ratio;
        ctx.shadowOffsetY = 3 * ratio;
        ctx.fill();
        ctx.shadowColor = 'transparent';
        if (grain) { ctx.fillStyle = grain; ctx.fill(); }
        // Канори болоӣ пахмоқ аст, на хати тез
        for (let k = start; k <= end; k += 1) {
          const x = k * STEP + shift;
          const top = base(x) - values[k];
          const size = 4 + jitter[k * 3 + 1] * 4.5;
          ctx.globalAlpha = 0.55 + jitter[k * 3 + 2] * 0.4;
          ctx.drawImage(art, x - size / 2 + (jitter[k * 3] - 0.5) * 3, top - size / 2 + jitter[k * 3 + 2] * 2, size, size);
          if (k % 5 === 0 && values[k] > 4) ctx.drawImage(art, x - 2, top + values[k] * jitter[k * 3 + 1], 4, 4);
        }
        ctx.globalAlpha = 1;
        start = -1;
      }
    };

    const paint = (): void => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(ratio, 0, 0, ratio, SIDE * ratio, 0);
      layer(heights, 0);
      if (slide) layer(slide.slab, slide.side * slide.travelled);
      for (const bit of bits) {
        const fade = 1 - bit.age / bit.life;
        const size = bit.mist ? bit.size * (1 + bit.age) : bit.size;
        ctx.globalAlpha = bit.mist ? fade * 0.28 : Math.min(1, fade * 1.6);
        ctx.drawImage(art, bit.x - size / 2, bit.y - size / 2, size, size * (bit.mist ? 1 : 0.85));
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number): void => {
      frame = requestAnimationFrame(loop);
      // То экрани боркунӣ нараваду панел ба ҷояш наомадааст, барф намеборад
      if (!visible || document.querySelector('.splash')) { last = now; return; }
      if (now - last < 30) return;
      const delta = Math.min((now - last) / 1000, 0.06);
      last = now;
      if (!still) update(delta);
      paint();
    };

    resize();
    const sizes = new ResizeObserver(resize);
    sizes.observe(host);
    const sight = new IntersectionObserver((entries) => { visible = entries[0]?.isIntersecting ?? true; });
    sight.observe(host);
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
    };
  }, [depth, radius]);

  return <canvas ref={ref} className="snow-cap" aria-hidden="true" />;
}
