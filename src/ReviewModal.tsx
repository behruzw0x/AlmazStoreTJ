import { useCallback, useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import './review.css';

type Pending = { order_id: string; package_name: string; price: number };
type Props = { api: string; initData: string; t: (key: string) => string; paused: boolean };

const KEY = 'astj-review-closed';
const readClosed = (): string[] => {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; }
};
// Агар «Гузар кардан» бе интернет пахш шуда бошад, дар хотир мемонад ва баъд фиристода мешавад
const remember = (id: string) => {
  try { localStorage.setItem(KEY, JSON.stringify([id, ...readClosed()].slice(0, 30))); } catch { /* ignore */ }
};

export default function ReviewModal({ api, initData, t, paused }: Props) {
  const [order, setOrder] = useState<Pending | null>(null);
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  const open = useRef(false);
  open.current = Boolean(order);

  const post = useCallback((action: string, extra: object = {}) => fetch(`${api}/review/${action}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData, ...extra }),
  }), [api, initData]);

  useEffect(() => {
    if (!initData) return;
    const check = async () => {
      if (open.current || document.visibilityState !== 'visible') return;
      try {
        const data = await (await post('pending')).json();
        const next: Pending | null = data?.order ?? null;
        if (!next || open.current) return;
        if (readClosed().includes(next.order_id)) { await post('skip', { orderId: next.order_id }); return; }
        setRating(0); setText(''); setFailed(false); setOrder(next);
      } catch { /* дафъаи дигар */ }
    };
    void check();
    const timer = window.setInterval(() => void check(), 20000);
    document.addEventListener('visibilitychange', check);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', check); };
  }, [initData, post]);

  if (!order || paused) return null;

  const close = () => { remember(order.order_id); setOrder(null); };
  const skip = () => { void post('skip', { orderId: order.order_id }).catch(() => undefined); close(); };
  const send = async () => {
    if (!rating || sending) return;
    setSending(true);
    setFailed(false);
    try {
      const res = await post('submit', { orderId: order.order_id, rating, text: text.trim() });
      if (res.ok || res.status === 409) close();
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="review-wrap">
      <div className="review-card" role="dialog" aria-modal="true" aria-labelledby="review-title">
        <p className="review-eyebrow">{t('reviewEyebrow')}</p>
        <h2 id="review-title">{t('reviewTitle')}</h2>
        <p className="review-order">{order.package_name}<br />{order.order_id}</p>
        <div className="review-stars" role="radiogroup" aria-label={t('reviewStars')}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n}`} className={n <= rating ? 'on' : ''} onClick={() => setRating(n)}>
              <Star size={34} />
            </button>
          ))}
        </div>
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={500} rows={4} aria-label={t('reviewLabel')} placeholder={t('reviewPlaceholder')} />
        {failed && <p className="review-error" role="alert">{t('reviewFail')}</p>}
        <button type="button" className="review-send" disabled={!rating || sending} onClick={() => void send()}>{t('reviewSend')}</button>
        <button type="button" className="review-skip" disabled={sending} onClick={skip}>{t('reviewSkip')}</button>
      </div>
    </div>
  );
}
