import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Headset, Send, Sparkles, X } from 'lucide-react';
import type { AgentText } from './translations.extra';
import { formatClock } from './time';
import './agent.css';

export type AgentState = {
  used: number;
  limit: number;
  unlimited?: boolean;
  mode: 'agent' | 'operator';
  operator_since: string | null;
  messages: { id: number; role: 'user' | 'agent'; text: string; created_at: string }[];
};

export const EMPTY_AGENT: AgentState = { used: 0, limit: 5, mode: 'agent', operator_since: null, messages: [] };

// Хатои лимит ҳам ҳолати навро бармегардонад, бинобар ин ҷавобро пурра мехонем
export async function agentPost(api: string, action: 'state' | 'ask' | 'mode', body: object): Promise<AgentState & { success: boolean; code?: string; answer?: string }> {
  const res = await fetch(`${api}/support/agent/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return res.json();
}

// Таърихи чат танҳо дар дастгоҳи корбар (барои сарфаи база), 30 паёми охирин
const historyKey = () => {
  const app = window.Telegram?.WebApp as { initDataUnsafe?: { user?: { id?: number } } } | undefined;
  return `astj_agent_chat_${app?.initDataUnsafe?.user?.id ?? 'guest'}`;
};
export function readHistory(): AgentState['messages'] {
  try {
    const list: unknown = JSON.parse(window.localStorage.getItem(historyKey()) ?? '[]');
    return Array.isArray(list) ? (list as AgentState['messages']).filter((m) => typeof m?.text === 'string') : [];
  } catch {
    return [];
  }
}
function saveExchange(question: string, answer: string): AgentState['messages'] {
  const now = new Date().toISOString();
  const id = Date.now();
  const next: AgentState['messages'] = [...readHistory(), { id, role: 'user' as const, text: question, created_at: now }, { id: id + 1, role: 'agent' as const, text: answer, created_at: now }].slice(-30);
  try { window.localStorage.setItem(historyKey(), JSON.stringify(next)); } catch { /* storage unavailable */ }
  return next;
}
const dushanbeDay = (value: string) => new Date(new Date(value).getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10);

export const toAgentState = (d: AgentState, messages = readHistory()): AgentState => ({ used: d.used, limit: d.limit, unlimited: d.unlimited, mode: d.mode, operator_since: d.operator_since, messages });

export function AgentCard({ tx, onClick }: { tx: AgentText; onClick: () => void }) {
  return (
    <button className="agent-card" type="button" onClick={onClick}>
      <span className="agent-orb"><Sparkles size={22} /></span>
      <span className="agent-card-text">
        <strong>ASTJ Agent <i>AI</i></strong>
        <small>{tx.cardSub}</small>
        <em>{tx.cardCta} <ChevronRight size={14} /></em>
      </span>
    </button>
  );
}

type Props = {
  api: string; initData: string; language: 'tj' | 'ru' | 'en'; tx: AgentText; offline: string;
  state: AgentState; onState: (s: AgentState) => void;
  onBack: () => void; onClose: () => void; onOperator: () => void;
};

export default function AgentChat({ api, initData, language, tx, offline, state, onState, onBack, onClose, onOperator }: Props) {
  const [text, setText] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const limitReached = !state.unlimited && state.used >= state.limit;

  // Пас аз 00:00 ҳисобкунак бе аз нав кушодани апп нав мешавад
  useEffect(() => {
    if (!initData || pending) return;
    const timer = window.setInterval(() => {
      agentPost(api, 'state', { initData }).then((d) => { if (d.success) onState(toAgentState(d)); }).catch(() => undefined);
    }, 60000);
    return () => window.clearInterval(timer);
  }, [api, initData, pending, onState]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [state.messages.length, pending, limitReached]);

  const ask = async (value: string) => {
    const question = value.trim();
    if (!question || pending || limitReached || !initData) return;
    setPending(question);
    setText('');
    setError('');
    try {
      // Барои фаҳмидани савол танҳо паёмҳои имрӯза фиристода мешаванд
      const today = dushanbeDay(new Date().toISOString());
      const history = state.messages.filter((m) => dushanbeDay(m.created_at) === today).slice(-6).map(({ role, text }) => ({ role, text }));
      const data = await agentPost(api, 'ask', { initData, text: question, lang: language, history });
      if (typeof data.used === 'number') {
        onState(toAgentState(data, data.success && data.answer ? saveExchange(question, data.answer) : state.messages));
      }
      if (!data.success) {
        if (data.code !== 'limit' && data.code !== 'operator') {
          setError(data.code === 'unavailable' ? tx.unavailable : data.code === 'blocked' ? tx.blocked : tx.fail);
          setText(question);
        }
        if (data.code === 'operator') onOperator();
      }
    } catch {
      setError(tx.fail);
      setText(question);
    } finally {
      setPending('');
    }
  };

  const empty = state.messages.length === 0 && !pending;

  return (
    <>
      <div className="agent-head">
        <button className="agent-back" type="button" onClick={onBack} aria-label="Back"><ChevronLeft size={20} /></button>
        <span className="agent-orb small"><Sparkles size={16} /></span>
        <div className="agent-name"><strong>ASTJ Agent</strong><small>{tx.status}</small></div>
        <div className={`agent-limit${limitReached ? ' full' : ''}`} title={tx.counter} aria-label={`${tx.counter}: ${state.unlimited ? '∞' : `${state.used}/${state.limit}`}`}>
          <b>{state.unlimited ? '∞' : `${state.used}/${state.limit}`}</b>
          <span>{Array.from({ length: state.limit }, (_, i) => <i key={i} className={state.unlimited || i < state.used ? 'on' : ''} />)}</span>
        </div>
        <button className="icon-button" type="button" onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <button className="agent-operator-link" type="button" onClick={onOperator}><Headset size={15} /> {tx.connect}</button>

      <div className="support-chat">
        <div className="support-messages" aria-live="polite">
          {empty && (
            <div className="agent-hero">
              <span className="agent-orb big"><Sparkles size={34} /></span>
              <h3>ASTJ Agent</h3>
              <p>{tx.heroTitle}</p>
              <ul>{tx.features.map((f) => <li key={f}>{f}</li>)}</ul>
              {!initData && <p className="support-muted">{offline}</p>}
              <div className="agent-presets">
                {tx.presets.map((q) => (
                  <button key={q} type="button" disabled={!initData || limitReached} onClick={() => void ask(q)}><span>{q}</span><ChevronRight size={16} /></button>
                ))}
              </div>
            </div>
          )}
          {state.messages.map((m) => (
            <div key={m.id} className={`support-msg ${m.role === 'user' ? 'user' : 'agent'}`}>
              {m.role === 'agent' && <em className="agent-tag"><Sparkles size={11} /> ASTJ Agent</em>}
              <span>{m.text}</span>
              <small>{formatClock(m.created_at)}</small>
            </div>
          ))}
          {pending && (
            <>
              <div className="support-msg user"><span>{pending}</span></div>
              <div className="support-msg agent agent-typing" aria-label={tx.thinking}><i /><i /><i /></div>
            </>
          )}
          {limitReached && !pending && (
            <div className="agent-system">
              <p>{tx.limitReached}</p>
              <button className="support-cta" type="button" onClick={onOperator}><Headset size={17} /> {tx.connect}</button>
            </div>
          )}
          <div ref={endRef} />
        </div>
        <div className="support-compose">
          {error && <p className="support-error" role="alert">{error}</p>}
          <div className="support-input agent-input">
            <textarea rows={1} value={text} maxLength={500} disabled={limitReached} placeholder={limitReached ? `${state.used}/${state.limit} · 00:00` : tx.write} onChange={(e) => setText(e.target.value)} />
            <button type="button" aria-label="Send" onClick={() => void ask(text)} disabled={!initData || !!pending || limitReached || !text.trim()}><Send size={18} /></button>
          </div>
          <p className="agent-disclaimer">{tx.disclaimer}</p>
        </div>
      </div>
    </>
  );
}
