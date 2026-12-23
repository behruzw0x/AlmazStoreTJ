import { useEffect, useState } from 'react';
import '@fontsource/unbounded/latin-800.css';
import './splash.css';

const LOGO = `${import.meta.env.BASE_URL}splash-logo.webp`;
const DURATION = 1500;

// Порчаҳои ях, ки аз чор тараф ба марказ ҷамъ мешаванд.
const SHARDS = Array.from({ length: 16 }, (_, i) => ({
  angle: i * 22.5 + (i % 2) * 9,
  distance: 170 + (i % 4) * 38,
  size: 7 + (i % 3) * 5,
  delay: (i % 5) * 28,
}));

export default function Splash() {
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);

  // Агар расм дер бор шавад, муштариро интизор намемонем.
  useEffect(() => {
    const fallback = window.setTimeout(() => setReady(true), 700);
    return () => window.clearTimeout(fallback);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => setDone(true), DURATION);
    return () => window.clearTimeout(timer);
  }, [ready]);

  if (done) return null;

  return (
    <div className={`splash${ready ? ' splash-play' : ''}`} aria-hidden="true">
      <div className="splash-stage">
        <div className="splash-glow" />
        <div className="splash-ring" />
        <div className="splash-ring splash-ring-two" />
        {SHARDS.map((s, i) => (
          <i key={i} className="splash-shard" style={{ '--angle': `${s.angle}deg`, '--distance': `${s.distance}px`, width: s.size, height: s.size * 1.8, animationDelay: `${s.delay}ms` } as React.CSSProperties} />
        ))}
        <div className="splash-logo">
          <img src={LOGO} alt="" onLoad={() => setReady(true)} />
          <span className="splash-shine" style={{ WebkitMaskImage: `url(${LOGO})`, maskImage: `url(${LOGO})` }} />
        </div>
      </div>
      <div className="splash-name">
        {Array.from('AlmazStoreTJ').map((letter, i) => (
          <span key={i} className={i >= 10 ? 'splash-tj' : i >= 5 ? 'splash-store' : ''} style={{ animationDelay: `${520 + i * 34}ms` }}>{letter}</span>
        ))}
      </div>
      <div className="splash-line" />
    </div>
  );
}
