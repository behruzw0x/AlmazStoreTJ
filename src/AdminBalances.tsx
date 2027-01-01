import { useCallback, useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import type { Language } from './catalog';
import { WALLET_TEXT, cleanAmount, currencyName, errorText, newRequestId, toDirams, walletApi } from './wallet';
import type { WalletUser } from './wallet';
import './wallet.css';

export default function AdminBalances({ initData, language }: { initData: string; language: Language }) {
  const text = WALLET_TEXT[language];
  const [query, setQuery] = useState('');
  const [users, setUsers] = useState<WalletUser[] | null>(null);
  const [openId, setOpenId] = useState('');
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const request = useRef({ key: '', id: '' });

  const load = useCallback(async (search: string) => {
    const result = await walletApi('admin/wallet-list', initData, { query: search });
    if (result.ok) setUsers(result.users ?? []);
    else setNotice({ ok: false, text: errorText(language, result.code) });
  }, [initData, language]);
  useEffect(() => { void load(''); }, [load]);

  const adjust = async (userId: string, sign: 1 | -1) => {
    const value = sign * toDirams(amount);
    const key = `${userId}|${value}`;
    if (request.current.key !== key) request.current = { key, id: newRequestId() };
    setBusy(true);
    setNotice(null);
    const result = await walletApi('admin/wallet-adjust', initData, { user_id: userId, amount: value / 100, request_id: request.current.id });
    setBusy(false);
    if (!result.ok) { setNotice({ ok: false, text: errorText(language, result.code) }); return; }
    request.current = { key: '', id: '' };
    setUsers((current) => current?.map((user) => (user.id === userId ? { ...user, balance: Number(result.balance) } : user)) ?? null);
    setAmount('');
    setNotice({ ok: true, text: text.saved });
  };

  return (
    <div className="admin-balances">
      <form className="transfer-field" onSubmit={(event) => { event.preventDefault(); setNotice(null); void load(query); }}>
        <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={text.search} />
        <button type="submit" aria-label={text.find}><Search size={16} /></button>
      </form>
      {notice && <p className={`transfer-check ${notice.ok ? 'ok' : 'bad'}`} role="status">{notice.text}</p>}
      {users?.length === 0 && <p className="transfer-check">{text.notFound}</p>}
      {users?.map((user) => (
        <article className="balance-user" key={user.id}>
          <button type="button" onClick={() => { setOpenId(openId === user.id ? '' : user.id); setAmount(''); setNotice(null); }}>
            <span><strong>{user.name}{user.username ? ` @${user.username}` : ''}</strong><small>ID {user.id}</small></span>
            <b>{user.balance.toFixed(2)} {currencyName(language)}</b>
          </button>
          {openId === user.id && <div className="transfer-field">
            <input inputMode="decimal" value={amount} placeholder={text.amount} onChange={(event) => setAmount(cleanAmount(event.target.value))} />
            <button type="button" disabled={busy || !toDirams(amount)} onClick={() => void adjust(user.id, 1)}>+ {text.add}</button>
            <button type="button" className="danger" disabled={busy || !toDirams(amount)} onClick={() => void adjust(user.id, -1)}>− {text.take}</button>
          </div>}
        </article>
      ))}
    </div>
  );
}
