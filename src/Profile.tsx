import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ArrowLeft, Banknote, Check, ChevronRight, Copy, History, Package, Plus, Share2, ShieldCheck } from 'lucide-react';
import { assetUrl } from './assets';
import { showPrice } from './catalog';
import type { Language } from './catalog';
import { readUser, fullName } from './telegramUser';
import { WALLET_TEXT, cleanAmount, currencyName, errorText, feeOf, fixed, maxSend, newRequestId, toDirams, walletApi } from './wallet';
import type { WalletEntry } from './wallet';
import './orders.css';
import './wallet.css';

export type ProfileView = 'main' | 'topup' | 'history' | 'transfer';
type Method = 'alif' | 'dc' | 'other';
type Props = {
  initData: string; language: Language; balance: number | null; hideBalance: boolean; initialView: ProfileView; isAdmin: boolean;
  onBalance: (value: number) => void; onRefresh: () => void; onAdmin: () => void; onOrders: () => void; onClose: () => void; onTopupSent: (price: number) => void; onShare: () => void;
};

export default function Profile({ initData, language, balance, hideBalance, initialView, isAdmin, onBalance, onRefresh, onAdmin, onOrders, onClose, onTopupSent, onShare }: Props) {
  const text = WALLET_TEXT[language];
  const [view, setView] = useState<ProfileView>(initialView);
  const [user] = useState(readUser);
  const [photoFailed, setPhotoFailed] = useState(false);
  const name = fullName(user);
  const [copied, setCopied] = useState(false);
  const copyId = () => {
    void navigator.clipboard?.writeText(String(user?.id)).then(() => { setCopied(true); window.setTimeout(() => setCopied(false), 1500); }).catch(() => undefined);
  };

  useEffect(() => { onRefresh(); }, [onRefresh]);

  const row = (icon: ReactNode, label: string, onClick: () => void) => (
    <button className="profile-row" type="button" onClick={onClick}>{icon}<strong>{label}</strong><ChevronRight size={17} /></button>
  );

  return (
    <div className={`overlay profile-overlay${initialView === 'main' ? ' is-tab' : ''}`}>
      <section className="profile-page" role="dialog" aria-modal="true" aria-label={name}>
        <button className="profile-back" type="button" onClick={() => (view === 'main' || view === initialView ? onClose() : setView('main'))}><ArrowLeft size={18} /> {text.back}</button>

        {view === 'main' && <>
          <div className="profile-head">
            <span className="profile-avatar">
              {user?.photo_url && !photoFailed ? <img src={user.photo_url} alt="" referrerPolicy="no-referrer" onError={() => setPhotoFailed(true)} /> : Array.from(name)[0]}
            </span>
            <h2>{name}</h2>
            {user?.id && <button className="profile-id" type="button" onClick={copyId}>ID: {user.id} {copied ? <Check size={13} /> : <Copy size={13} />}</button>}
          </div>
          {isAdmin && row(<ShieldCheck size={19} />, text.admin, onAdmin)}
          {row(<Plus size={19} />, text.topupRow, () => setView('topup'))}
          {row(<History size={19} />, text.history, () => setView('history'))}
          {row(<Package size={19} />, text.orders, onOrders)}
          {row(<Share2 size={19} />, text.share, onShare)}
        </>}

        {view === 'transfer' && <Transfer initData={initData} language={language} balance={balance} hideBalance={hideBalance} onBalance={onBalance} />}
        {view === 'topup' && <Topup initData={initData} language={language} onSent={onTopupSent} />}
        {view === 'history' && <HistoryList initData={initData} language={language} onBalance={onBalance} />}
      </section>
    </div>
  );
}

function Transfer({ initData, language, balance, hideBalance, onBalance }: { initData: string; language: Language; balance: number | null; hideBalance: boolean; onBalance: (value: number) => void }) {
  const text = WALLET_TEXT[language];
  const money = (value: number) => `${fixed(value)} ${currencyName()}`;
  const [to, setTo] = useState('');
  const [amount, setAmount] = useState('');
  const [comment, setComment] = useState('');
  const [check, setCheck] = useState<{ id: string; name?: string; error?: string } | null>(null);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');
  const [done, setDone] = useState<{ name: string; to: string; value: number; fee: number; comment: string; date: string } | null>(null);
  // Агар паём гум шавад ва корбар дубора пахш кунад, ҳамон ID меравад — пул ду бор намеравад
  const request = useRef({ key: '', id: '' });

  const have = toDirams(balance ?? 0);
  const value = toDirams(amount);
  const fee = value > 0 ? feeOf(value) : 0;
  const found = check && check.id === to ? check : null;

  useEffect(() => {
    if (!/^\d{5,15}$/.test(to)) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      const result = await walletApi('wallet/recipient', initData, { to });
      if (active) setCheck(result.ok ? { id: to, name: result.name } : { id: to, error: errorText(language, result.code) });
    }, 500);
    return () => { active = false; window.clearTimeout(timer); };
  }, [to, initData, language]);

  const send = async () => {
    const key = `${to}|${value}|${comment}`;
    if (request.current.key !== key) request.current = { key, id: newRequestId() };
    setSending(true);
    setNotice('');
    const result = await walletApi('wallet/transfer', initData, { to, amount: value / 100, comment, request_id: request.current.id });
    setSending(false);
    if (!result.ok) { setNotice(errorText(language, result.code)); return; }
    onBalance(Number(result.balance));
    request.current = { key: '', id: '' };
    setDone({ name: found?.name ?? '', to, value, fee, comment: comment.trim(), date: new Date().toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) });
    setTo(''); setAmount(''); setComment(''); setCheck(null);
  };

  const tooMuch = value > 0 && value + fee > have;
  if (done) {
    const rows = [[text.to, done.name], ['Chat ID', done.to], [text.amount, money(done.value)], [text.fee, money(done.fee)], ...(done.comment ? [[text.commentShort, done.comment]] : []), [text.time, done.date]];
    return (
      <div className="receipt completed transfer-done" role="status">
        <div className="receipt-badge"><Check size={32} /></div>
        <h3>{text.sent}</h3>
        <p className="receipt-hint">{money(done.value)}</p>
        <div className="ticket">
          <div className="ticket-head"><span className="ticket-logo">AS</span><div><small>{text.receipt}</small><strong>AlmazStoreTJ</strong></div></div>
          <div className="ticket-cut" />
          {rows.map(([label, value]) => <div className="ticket-row" key={label}><span>{label}</span><b>{value}</b></div>)}
          <div className="ticket-cut" />
          <div className="ticket-total"><span>{text.charged}</span><b>{money(done.value + done.fee)}</b></div>
          <div className="ticket-stamp">{text.stamp}</div>
        </div>
        <button className="receipt-main" type="button" onClick={() => setDone(null)}>{text.again}</button>
      </div>
    );
  }
  return (
    <div className="transfer-box">
      <div className="transfer-title"><h3>{text.transfer}</h3><span>{text.balance}: {hideBalance ? '••••' : balance === null ? '—' : showPrice(balance)}</span></div>
      <label htmlFor="transfer-to">{text.recipient}</label>
      <div className="transfer-field">
        <input id="transfer-to" inputMode="numeric" autoComplete="off" value={to} onChange={(event) => { setTo(event.target.value.replace(/\D/g, '').slice(0, 15)); setNotice(''); }} />
      </div>
      {/^\d{5,15}$/.test(to) && <p className={`transfer-check ${found?.name ? 'ok' : found?.error ? 'bad' : ''}`}>{found?.name ? <><Check size={13} /> {text.to}: {found.name}</> : found?.error ?? text.checking}</p>}
      <label htmlFor="transfer-amount">{text.amountMin}</label>
      <div className="transfer-field">
        <input id="transfer-amount" inputMode="decimal" autoComplete="off" value={amount} onChange={(event) => { setAmount(cleanAmount(event.target.value)); setNotice(''); }} />
        <button type="button" disabled={maxSend(have) < 100} onClick={() => setAmount(fixed(maxSend(have)))}>{text.all}</button>
      </div>
      <label htmlFor="transfer-comment">{text.comment}</label>
      <div className="transfer-field"><input id="transfer-comment" maxLength={100} value={comment} onChange={(event) => setComment(event.target.value)} /></div>
      <div className="transfer-lines">
        <p><span>{text.amount}</span><b>{money(value)}</b></p>
        <p><span>{text.fee}</span><b>{money(fee)}</b></p>
        <hr />
        <p><span>{text.total}</span><b>{money(value + fee)}</b></p>
      </div>
      {tooMuch && <p className="transfer-check bad">{text.errors.no_money}</p>}
      {notice && <p className="transfer-check bad" role="status">{notice}</p>}
      <button className="primary-button full" type="button" disabled={sending || !found?.name || value < 100 || tooMuch} onClick={() => void send()}>{text.pay} ({money(value + fee)})</button>
    </div>
  );
}

function Topup({ initData, language, onSent }: { initData: string; language: Language; onSent: (price: number) => void }) {
  const text = WALLET_TEXT[language];
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<Method>('alif');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const value = toDirams(amount);

  const submit = async () => {
    setBusy(true);
    setError('');
    const result = await walletApi('wallet/topup', initData, { amount: value / 100, payment: method });
    setBusy(false);
    if (result.ok) onSent(Number(result.price));
    else setError(errorText(language, result.code));
  };

  const methods: [Method, string, ReactNode][] = [
    ['alif', 'Alif Mobi', <img src={assetUrl('products/payment-alif.webp')} alt="" />],
    ['dc', 'Dushanbe City', <img src={assetUrl('products/payment-dc.webp')} alt="" />],
    ['other', text.other, <Banknote size={22} />],
  ];

  return (
    <div className="transfer-box">
      <div className="transfer-title"><h3>{text.topup}</h3></div>
      <label htmlFor="topup-amount">{text.topupAmount}</label>
      <div className="transfer-field"><input id="topup-amount" inputMode="decimal" autoComplete="off" value={amount} onChange={(event) => setAmount(cleanAmount(event.target.value))} /></div>
      <div className="topup-chips">{[10, 20, 50, 100].map((item) => <button type="button" key={item} className={value === item * 100 ? 'active' : ''} onClick={() => setAmount(String(item))}>{item}</button>)}</div>
      <label>{text.method}</label>
      {methods.map(([key, label, icon]) => <button type="button" key={key} className={`payment-option payment-${key} ${method === key ? 'selected' : ''}`} onClick={() => setMethod(key)}><span className="payment-icon">{icon}</span><span>{label}</span><span className="payment-check">{method === key ? <Check size={16} /> : <ChevronRight size={17} />}</span></button>)}
      {error && <p className="transfer-check bad" role="status">{error}</p>}
      <button className="primary-button full" type="button" disabled={busy || value < 200 || value > 500000} onClick={() => void submit()}>{text.next}</button>
    </div>
  );
}

function HistoryList({ initData, language, onBalance }: { initData: string; language: Language; onBalance: (value: number) => void }) {
  const text = WALLET_TEXT[language];
  const [items, setItems] = useState<WalletEntry[] | null>(null);
  const [error, setError] = useState('');
  const currency = currencyName();

  useEffect(() => {
    let active = true;
    void walletApi('wallet/history', initData).then((result) => {
      if (!active) return;
      if (!result.ok) { setError(errorText(language, result.code)); return; }
      setItems(result.history ?? []);
      onBalance(Number(result.balance));
    });
    return () => { active = false; };
  }, [initData, language, onBalance]);

  const types: Record<string, string> = text.types;
  return (
    <div className="transfer-box">
      <div className="transfer-title"><h3>{text.history}</h3></div>
      {error && <p className="transfer-check bad">{error}</p>}
      {!items && !error && <p className="transfer-check">{text.checking}</p>}
      {items?.length === 0 && <p className="transfer-check">{text.empty}</p>}
      {items?.map((item) => (
        <article className="history-item" key={item.id}>
          <div>
            <strong>{types[item.type] ?? item.type}{item.peer ? ` ${item.peer_name || item.peer}` : ''}</strong>
            <small>{new Date(item.date).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}{item.note ? ` · ${item.note}` : ''}{item.fee ? ` · ${text.fee}: ${item.fee.toFixed(2)}` : ''}</small>
          </div>
          <b className={item.amount > 0 ? 'plus' : 'minus'}>{item.amount > 0 ? '+' : ''}{item.amount.toFixed(2)} {currency}</b>
        </article>
      ))}
    </div>
  );
}
