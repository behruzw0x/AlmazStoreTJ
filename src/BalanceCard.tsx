import { useRef, useState } from 'react';
import type { CSSProperties, PointerEvent } from 'react';
import { ArrowLeftRight, Check, Copy, Plus } from 'lucide-react';
import { assetUrl } from './assets';
import type { Language } from './catalog';
import { readUser, fullName } from './telegramUser';
import { WALLET_TEXT } from './wallet';
import { showPrice } from './catalog';
import './wallet.css';

// Искраҳо: [ҷой (%), таъхир (с), давомнокӣ (с), майл ба паҳлу (px)]
const SPARKS = [[6, 0, 2.6, 10], [13, 1.4, 3.1, -8], [21, .7, 2.3, 6], [29, 2.1, 2.8, -12], [37, .3, 3.3, 9], [45, 1.7, 2.5, -6], [53, .9, 3, 12], [61, 2.4, 2.4, -9], [69, .5, 2.9, 7], [77, 1.9, 2.2, -11], [85, 1.1, 3.2, 8], [93, .2, 2.7, -7]];
const MAX_TILT = 12; // дараҷа — рӯйи дигари корт ҳеҷ гоҳ намебарояд

export default function BalanceCard({ language, balance, hidden, onTopup, onTransfer }: { language: Language; balance: number | null; hidden: boolean; onTopup: () => void; onTransfer: () => void }) {
  const text = WALLET_TEXT[language];
  const [user] = useState(readUser);
  const [tilt, setTilt] = useState(0);
  const [copied, setCopied] = useState(false);
  // Баланс бо асъори интихобшуда дар танзимот
  const [amount, currency] = showPrice(balance ?? 0).split(' ');
  const copy = () => {
    void navigator.clipboard?.writeText(String(user?.id)).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); }).catch(() => undefined);
  };
  const start = useRef<number | null>(null);
  const number = user?.id ? String(user.id).replace(/(\d{4})(?=\d)/g, '$1 ') : '••••';

  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (start.current === null) return;
    const width = event.currentTarget.offsetWidth || 1;
    setTilt(Math.max(-MAX_TILT, Math.min(MAX_TILT, ((event.clientX - start.current) / width) * 36)));
  };
  const release = () => { start.current = null; setTilt(0); };

  return (
    <div className="card-host balance-3d" onPointerDown={(event) => { start.current = event.clientX; }} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onPointerLeave={release}>
      <div className={`ny-banner balance-card${tilt ? ' is-tilting' : ''}`} style={{ '--tilt': `${tilt}deg`, '--glare': `${50 - tilt * 4}%` } as CSSProperties}>
        <span className="ny-sparks" aria-hidden="true">{SPARKS.map(([x, delay, time, drift], i) => <b key={i} style={{ left: `${x}%`, animationDelay: `${delay}s`, animationDuration: `${time}s`, '--drift': `${drift}px` } as CSSProperties} />)}</span>
        <img className="ny-photo" src={assetUrl('banner-bg.webp')} alt="" draggable={false} />
        <i className="balance-glare" aria-hidden="true" />
        <div className="balance-body">
          <div className="balance-top">
            <b>AlmazStoreTJ</b>
            <svg width="30" height="25" viewBox="0 0 48 40" fill="rgba(47,140,255,.3)" stroke="#7cc4ff" strokeWidth="2.6" strokeLinejoin="round" aria-hidden="true"><path d="M12 3H36L46 15L24 37L2 15Z" /><path fill="none" d="M2 15H46M12 3L17 15L24 37L31 15L36 3" /></svg>
          </div>
          <div className="balance-amount">
            <span>{text.yourBalance}</span>
            <strong>{hidden ? '••••' : balance === null ? '—' : amount} <i>{currency}</i></strong>
          </div>
          <div className="balance-id">
            <div className="balance-number-row">
              <span className="balance-number">{number}</span>
              {user?.id && <button className="balance-copy" type="button" onClick={copy} aria-label="Copy ID">{copied ? <Check size={13} /> : <Copy size={13} />}</button>}
            </div>
            <small>{fullName(user)}</small>
          </div>
          <div className="balance-actions">
            <button className="balance-transfer" type="button" onClick={onTransfer}><ArrowLeftRight size={16} strokeWidth={3} />{text.send}</button>
            <button type="button" onClick={onTopup}><Plus size={16} strokeWidth={3} />{text.topup}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
