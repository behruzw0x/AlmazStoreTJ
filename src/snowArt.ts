// Расмҳои барф, ки як бор сохта шуда, баъд такрор кашида мешаванд (барои телефон сабук).
export const random = (min: number, max: number): number => min + Math.random() * (max - min);

function canvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const element = document.createElement('canvas');
  element.width = element.height = size;
  return [element, element.getContext('2d') as CanvasRenderingContext2D];
}

function blob(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, alpha: number, color = '255,255,255'): void {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, `rgba(${color},${alpha})`);
  gradient.addColorStop(0.45, `rgba(${color},${alpha * 0.6})`);
  gradient.addColorStop(1, `rgba(${color},0)`);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

/** Донаи барфи воқеӣ: лӯндаи номунтазам аз пораҳои нарм, на доираи ҳамвор. */
export function makeFlake(): HTMLCanvasElement {
  const [element, ctx] = canvas(64);
  blob(ctx, 32, 32, 17, 0.5, '225,238,255');
  for (let i = 0; i < 9; i += 1) {
    const angle = random(0, Math.PI * 2);
    const distance = random(2, 15);
    blob(ctx, 32 + Math.cos(angle) * distance, 32 + Math.sin(angle) * distance, random(5, 12), random(0.45, 0.85));
  }
  for (let i = 0; i < 16; i += 1) blob(ctx, 32 + random(-18, 18), 32 + random(-18, 18), random(1.2, 3), random(0.5, 1));
  return element;
}

/** Донаи наздик: кристалли шашпаҳлуи хира, ки берун аз фокус аст. */
export function makeCrystal(): HTMLCanvasElement {
  const [element, ctx] = canvas(64);
  blob(ctx, 32, 32, 30, 0.2, '220,236,255');
  ctx.translate(32, 32);
  ctx.strokeStyle = 'rgba(240,248,255,.75)';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(220,238,255,.9)';
  ctx.shadowBlur = 4;
  for (let arm = 0; arm < 6; arm += 1) {
    ctx.rotate(Math.PI / 3);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -random(20, 25));
    ctx.stroke();
    ctx.lineWidth = 1.5;
    for (const at of [9, 16]) {
      ctx.beginPath();
      ctx.moveTo(-5, -at - 5);
      ctx.lineTo(0, -at);
      ctx.lineTo(5, -at - 5);
      ctx.stroke();
    }
  }
  ctx.shadowBlur = 0;
  blob(ctx, 0, 0, 9, 0.8);
  return element;
}

/** Донадонаи сатҳи барфи ҷамъшуда. */
export function makeGrain(): HTMLCanvasElement {
  const [element, ctx] = canvas(96);
  const colors = ['255,255,255', '255,255,255', '214,229,248', '160,186,220'];
  for (let i = 0; i < 900; i += 1) {
    ctx.fillStyle = `rgba(${colors[i % colors.length]},${random(0.25, 0.85)})`;
    ctx.beginPath();
    ctx.arc(random(0, 96), random(0, 96), random(0.35, 1.15), 0, Math.PI * 2);
    ctx.fill();
  }
  return element;
}
