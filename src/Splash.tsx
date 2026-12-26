import { useEffect, useState } from 'react';
import '@fontsource/unbounded/latin-800.css';
import './splash.css';

const LOGO = `${import.meta.env.BASE_URL}splash-logo.webp`;
const DURATION = 3000;

// Порчаҳои ях, ки аз чор тараф ба марказ ҷамъ мешаванд.
const SHARDS = Array.from({ length: 12 }, (_, i) => ({
  angle: i * 30 + (i % 2) * 10,
  distance: 170 + (i % 4) * 38,
  size: 7 + (i % 3) * 5,
  delay: (i % 5) * 60,
}));

export default function Splash() {
  const [ready, setReady] = useState(false);
  const [done, setDone] = useState(false);

  // Агар расм дер бор шавад, муштариро интизор намемонем.
  useEffect(() => {
    const fallback = window.setTimeout(() => setReady(true), 1200);
    return () => window.clearTimeout(fallback);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(() => setDone(true), DURATION);
    // Экран аз 2.7s нопадид мешавад: ҳамон вақт аниматсияи экрани асосӣ оғоз меёбад
    const reveal = window.setTimeout(() => document.body.classList.add('app-revealed'), 2700);
    return () => { window.clearTimeout(timer); window.clearTimeout(reveal); };
  }, [ready]);

  // Интизор мешавем, ки расм омода шавад ва экран як бор кашида шавад, баъд оғоз мекунем.
  const start = (event: React.SyntheticEvent<HTMLImageElement>) => {
    const play = () => requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    event.currentTarget.decode().then(play, play);
  };

  if (done) return null;

  return (
    <div className={`splash${ready ? ' splash-play' : ''}`} role="img" aria-label="AS AlmazStoreTJ">
      <div className="splash-stage">
        <div className="splash-glow" />
        <div className="splash-ring" />
        <div className="splash-ring splash-ring-two" />
        {SHARDS.map((s, i) => (
          <i key={i} className="splash-shard" style={{ '--angle': `${s.angle}deg`, '--distance': `${s.distance}px`, width: s.size, height: s.size * 1.8, animationDelay: `${s.delay}ms` } as React.CSSProperties} />
        ))}
        <div className="splash-logo">
          <img src={LOGO} alt="" onLoad={start} />
          <span className="splash-shine" style={{ WebkitMaskImage: `url(${LOGO})`, maskImage: `url(${LOGO})` }} />
        </div>
      </div>
      <div className="splash-name">
        {Array.from('AlmazStoreTJ').map((letter, i) => (
          <span key={i} className={i >= 10 ? 'splash-tj' : i >= 5 ? 'splash-store' : ''} style={{ animationDelay: `${1150 + i * 60}ms` }}>{letter}</span>
        ))}
      </div>
      <div className="splash-line" />
    </div>
  );
}
