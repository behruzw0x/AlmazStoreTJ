import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';

const CHANNEL = 'https://t.me/AlmazStoreTJ';
const TEXT = {
  tj: { title: 'Аввал обуна шавед', body: 'Барои истифодаи мағоза ба канали расмии мо обуна шавед.', open: 'Гузаштан ба канал', check: 'Санҷиши обуна', wait: 'Санҷиш…', no: 'Обуна ҳоло дида намешавад.' },
  ru: { title: 'Сначала подпишитесь', body: 'Чтобы пользоваться магазином, подпишитесь на наш официальный канал.', open: 'Перейти в канал', check: 'Проверить подписку', wait: 'Проверка…', no: 'Подписка пока не найдена.' },
  en: { title: 'Subscribe first', body: 'Subscribe to our official channel to use the shop.', open: 'Open the channel', check: 'Check subscription', wait: 'Checking…', no: 'Subscription not found yet.' },
};

type Props = { language: keyof typeof TEXT; onCheck: () => Promise<boolean> };

export default function SubscribeGate({ language, onCheck }: Props) {
  const tx = TEXT[language];
  const [busy, setBusy] = useState(false);
  const [missing, setMissing] = useState(false);

  const check = async (manual: boolean) => {
    setBusy(true);
    const ok = await onCheck();
    setBusy(false);
    if (!ok && manual) setMissing(true);
  };

  // Аз канал баргашт — худаш аз нав месанҷад
  useEffect(() => {
    const back = () => { if (document.visibilityState === 'visible') void check(false); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, []);

  const open = () => {
    const app = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (url: string) => void } } }).Telegram?.WebApp;
    if (app?.openTelegramLink) app.openTelegramLink(CHANNEL);
    else window.open(CHANNEL, '_blank');
  };

  return (
    <div className="sub-gate" role="dialog" aria-modal="true" aria-label={tx.title}>
      <div>
        <Lock className="sub-gate-icon" size={34} />
        <h2>{tx.title}</h2>
        <p>{tx.body}</p>
        <button className="primary-button full" type="button" onClick={open}>{tx.open}</button>
        <button className="sub-gate-check" type="button" disabled={busy} onClick={() => void check(true)}>{busy ? tx.wait : tx.check}</button>
        {missing && <p className="sub-gate-note" role="status">{tx.no}</p>}
      </div>
    </div>
  );
}
