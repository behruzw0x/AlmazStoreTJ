import { showPrice } from './catalog';
import SnowCap from './SnowCap';
import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, Headset, ImagePlus, MessageCircle, Send, Sparkles, X } from 'lucide-react';
import AgentChat, { AgentCard, EMPTY_AGENT, agentPost, readHistory, toAgentState, type AgentState } from './AgentChat';
import { agentText } from './translations.extra';
import { formatClock } from './time';
import './support.css';

type Lang = 'tj' | 'ru' | 'en';
type Order = { order_id: string; package_name: string; price: number; status: string; service_type?: string };
type Message = { id: number; sender: 'user' | 'admin'; text: string; order_id: string | null; has_photo: number; created_at: string };

const SEEN_KEY = 'astj-support-seen';

const TEXT = {
  tj: {
    title: 'Пуштибонӣ', eyebrow: 'Маркази пуштибонӣ', hello: 'Чӣ тавр кӯмак кунем?', recent: 'Фармоишҳои охирин', noOrders: 'Ҳоло фармоиш надоред',
    problem: 'Мушкил дорам', faq: 'Муҳим', openChat: 'Чати пуштибонӣ', write: 'Паём нависед…', toOperator: 'Навиштан ба оператор',
    photo: 'Скриншот', empty: 'Саволатонро нависед. Ҷавоб ҳамин ҷо меояд.', offline: 'Барои чат аппро аз дохили Telegram кушоед.', fail: 'Фиристода нашуд. Боз кӯшиш кунед.',
    steps: ['Фармоиш сабт шуд', 'Санҷиши пардохт', 'Иҷрои фармоиш'], done: 'Иҷро шуд', pending: 'Дар интизорӣ', processing: 'Дар ҳоли иҷро', rejected: 'Рад шуд',
    faqs: [
      ['UID ё номро хато навиштам. Чӣ шавад?', 'Агар ID ё номи қабулкунанда хато навишта шуда бошад, фармоиш баргардонида намешавад. Пеш аз пардохт онро бодиққат санҷед.'],
      ['Пул гузаронидам, фармоиш наомад', 'Одатан 1-5 дақиқа лозим аст. Агар наомад, дар боло фармоишро интихоб карда, скриншоти чекро фиристед.'],
      ['Чӣ қадар пул гузаронам?', 'Айнан ҳамон маблағеро, ки апп нишон медиҳад, бо дирамҳояш. Агар маблағи дигар гузаронида бошед, чекро ба мо фиристед.'],
    ],
  },
  ru: {
    title: 'Поддержка', eyebrow: 'Центр поддержки', hello: 'Чем помочь?', recent: 'Последние заказы', noOrders: 'Заказов пока нет',
    problem: 'Есть проблема', faq: 'Важное', openChat: 'Чат поддержки', write: 'Напишите сообщение…', toOperator: 'Написать оператору',
    photo: 'Скриншот', empty: 'Напишите вопрос. Ответ придёт сюда.', offline: 'Для чата откройте приложение из Telegram.', fail: 'Не отправлено. Попробуйте ещё раз.',
    steps: ['Заказ создан', 'Проверка оплаты', 'Выполнение заказа'], done: 'Выполнен', pending: 'Ожидает', processing: 'Выполняется', rejected: 'Отклонён',
    faqs: [
      ['Ошибся в UID или имени. Что делать?', 'Если ID или имя получателя указаны неверно, заказ не возвращается. Внимательно проверьте их до оплаты.'],
      ['Оплатил, а заказ не пришёл', 'Обычно это занимает 1-5 минут. Если не пришёл, выберите заказ выше и отправьте скриншот чека.'],
      ['Какую сумму переводить?', 'Ровно ту, что показывает приложение, вместе с дирамами. Если перевели другую сумму, пришлите нам чек.'],
    ],
  },
  en: {
    title: 'Support', eyebrow: 'Support center', hello: 'How can we help?', recent: 'Recent orders', noOrders: 'No orders yet',
    problem: 'I have a problem', faq: 'Important', openChat: 'Support chat', write: 'Write a message…', toOperator: 'Message an operator',
    photo: 'Screenshot', empty: 'Ask your question. The reply arrives here.', offline: 'Open the app from Telegram to chat.', fail: 'Not sent. Please try again.',
    steps: ['Order created', 'Payment check', 'Order delivery'], done: 'Completed', pending: 'Pending', processing: 'Processing', rejected: 'Rejected',
    faqs: [
      ['I typed the wrong UID or name', 'If the recipient ID or name is wrong, the order cannot be returned. Check it carefully before paying.'],
      ['I paid but nothing arrived', 'It usually takes 1-5 minutes. If not, pick the order above and send a screenshot of the receipt.'],
      ['How much should I transfer?', 'Exactly the amount the app shows, including dirams. If you sent a different amount, send us the receipt.'],
    ],
  },
};

async function post(api: string, path: string, body: object) {
  const res = await fetch(`${api}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await res.json();
  if (!data?.success) throw new Error(data?.error || 'error');
  return data;
}

const lastAdminId = (list: Message[]) => list.reduce((max, m) => (m.sender === 'admin' ? Math.max(max, m.id) : max), 0);
const readSeen = () => { try { return Number(localStorage.getItem(SEEN_KEY) || 0); } catch { return 0; } };
const saveSeen = (id: number) => { try { localStorage.setItem(SEEN_KEY, String(id)); } catch { /* ignore */ } };

// Нуқтаи "паёми нав" дар панели поён
export function useUnreadSupport(api: string, initData: string, open: boolean): boolean {
  const [unread, setUnread] = useState(false);
  useEffect(() => {
    if (open) { setUnread(false); return; }
    if (!initData) return;
    const check = () => post(api, '/support/messages', { initData })
      .then((data) => setUnread(lastAdminId(data.messages) > readSeen()))
      .catch(() => undefined);
    check();
    const timer = window.setInterval(check, 60000);
    return () => window.clearInterval(timer);
  }, [api, initData, open]);
  return unread;
}

// Расмро пеш аз фиристодан хурд мекунем
function shrink(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(image.width, image.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(image.width * scale);
      canvas.height = Math.round(image.height * scale);
      canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    image.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    image.src = url;
  });
}

type Props = { api: string; initData: string; language: Lang; orderId?: string | null; snow: boolean; initialView?: 'home' | 'agent'; onClose: () => void };

export default function SupportPanel({ snow, api, initData, language, orderId, initialView = 'home', onClose }: Props) {
  const tx = TEXT[language] ?? TEXT.tj;
  const ax = agentText[language] ?? agentText.tj;
  const [view, setView] = useState<'home' | 'chat' | 'agent'>(initialView);
  const [agent, setAgent] = useState<AgentState>(() => ({ ...EMPTY_AGENT, messages: readHistory() }));
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [selected, setSelected] = useState<Order | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const load = useCallback(() => {
    if (!initData) return;
    post(api, '/support/messages', { initData }).then((data) => setMessages(data.messages)).catch(() => undefined);
  }, [api, initData]);

  useEffect(() => {
    if (!initData) return;
    post(api, '/my-orders', { initData }).then((data) => {
      setOrders(data.orders.slice(0, 3));
      // Аз чек омада бошад, чатро бо ҳамон фармоиш мекушоем
      const target = (data.orders as Order[]).find((o) => o.order_id === orderId);
      if (target) { setSelected(target); setView('chat'); }
    }).catch(() => undefined);
    load();
  }, [api, initData, load, orderId]);

  useEffect(() => {
    if (!initData) return;
    agentPost(api, 'state', { initData }).then((data) => { if (data.success) { setAgent(toAgentState(data)); if (initialView === 'agent' && data.mode === 'operator') setView('chat'); } }).catch(() => undefined);
  }, [api, initData, initialView]);

  useEffect(() => {
    if (view !== 'chat') return;
    const timer = window.setInterval(load, 5000);
    return () => window.clearInterval(timer);
  }, [view, load]);

  useEffect(() => {
    if (view !== 'chat') return;
    saveSeen(Math.max(readSeen(), lastAdminId(messages)));
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [view, messages.length, agent.operator_since]);

  const statusName = (status: string) => status === 'completed' ? tx.done : status === 'rejected' ? tx.rejected : status === 'processing' ? tx.processing : tx.pending;
  const openChat = (order: Order | null) => { setSelected(order); setView('chat'); setError(''); };

  // Реҷаи чат: Оператор ё ASTJ Agent (дар сервер нигоҳ дошта мешавад)
  const switchMode = async (mode: 'agent' | 'operator') => {
    setView(mode === 'operator' ? 'chat' : 'agent');
    setError('');
    if (mode === 'agent') setSelected(null);
    if (!initData) return;
    try {
      const data = await agentPost(api, 'mode', { initData, mode });
      if (data.success) setAgent(toAgentState(data));
    } catch { setError(tx.fail); }
  };
  const openAgent = () => (agent.mode === 'operator' ? openChat(null) : setView('agent'));

  // Паёми «ба оператор пайваст шудед» дар ҳамон ҷойи таърихи чат меистад
  const since = agent.operator_since;
  const noteAt = since ? messages.filter((m) => m.created_at < since).length : -1;
  const note = <p className="operator-note">{ax.connected}</p>;

  const pick = async (file?: File) => {
    if (!file) return;
    try { setPhoto(await shrink(file)); setError(''); } catch { setError(tx.fail); }
  };

  const send = async () => {
    if (sending || (!text.trim() && !photo)) return;
    setSending(true);
    setError('');
    try {
      const data = await post(api, '/support/send', { initData, text, photo, orderId: selected?.order_id });
      setMessages(data.messages);
      setText('');
      setPhoto('');
    } catch (e) {
      setError(e instanceof Error && e.message !== 'error' ? e.message : tx.fail);
    } finally {
      setSending(false);
    }
  };

  // Марҳилаи фармоиш аз рӯи ҳолати он
  const stage = selected?.status === 'completed' ? 3 : selected?.status === 'processing' ? 2 : 1;

  return (
    <div className="overlay">
      <button className="overlay-backdrop" type="button" onClick={onClose} aria-label={tx.title} />
      <aside className="side-panel support-panel">
        {view === 'agent' ? (
          <AgentChat api={api} initData={initData} language={language} tx={ax} offline={tx.offline} state={agent} onState={setAgent}
            onBack={() => setView('home')} onClose={onClose} onOperator={() => void switchMode('operator')} />
        ) : (<>
        <div className="panel-header">
          {view === 'chat'
            ? <button className="support-back" type="button" onClick={() => setView('home')}><ChevronLeft size={20} /> {tx.openChat}</button>
            : <div><p className="eyebrow"><MessageCircle size={14} /> {tx.eyebrow}</p><h2>{tx.hello}</h2></div>}
          <button className="icon-button" type="button" onClick={onClose} aria-label={tx.title}><X size={18} /></button>
        </div>

        {view === 'home' ? (
          <div className="support-home">
            <div className="snow-host"><AgentCard tx={ax} onClick={openAgent} />{snow && <SnowCap depth={12} radius={18} />}</div>
            {(messages.length > 0 || agent.mode === 'operator') && (
              <button className="agent-operator-link" type="button" onClick={() => openChat(null)}><Headset size={15} /> {ax.operatorChat}</button>
            )}
            <h3>{tx.recent}</h3>
            {orders.length === 0 && <p className="support-muted">{initData ? tx.noOrders : tx.offline}</p>}
            {orders.map((order, index) => (
              <article className="support-order" key={order.order_id} style={{ animationDelay: `${index * 70}ms` }}>
                <div><strong>{order.order_id}</strong><span className={`support-status ${order.status}`}>{statusName(order.status)}</span></div>
                <p>{order.package_name} · {showPrice(Number(order.price) || 0)}</p>
                <button type="button" onClick={() => openChat(order)}>{tx.problem}</button>
              </article>
            ))}
            <h3>{tx.faq}</h3>
            {tx.faqs.map(([question, answer], index) => (
              <div className={`support-faq${openFaq === index ? ' open' : ''}`} key={question}>
                <button type="button" onClick={() => setOpenFaq(openFaq === index ? null : index)}><span>{question}</span><ChevronDown size={17} /></button>
                {openFaq === index && <p>{answer}</p>}
              </div>
            ))}
          </div>
        ) : (
          <div className="support-chat">
            <div className="operator-banner">
              <Headset size={20} />
              <div><strong>{ax.operatorBanner}</strong><small>{ax.operatorSub}</small></div>
              <button type="button" onClick={() => void switchMode('agent')}><Sparkles size={13} /> {ax.backToAgent}</button>
            </div>
            {selected && (
              <div className="support-pin">
                <strong>{selected.order_id} · {selected.package_name}</strong>
                {selected.status === 'rejected'
                  ? <span className="support-status rejected">{tx.rejected}</span>
                  : <ol>{tx.steps.map((step, i) => <li key={step} className={i < stage ? 'done' : i === stage ? 'now' : ''}>{step}</li>)}</ol>}
              </div>
            )}
            <div className="support-messages">
              {messages.length === 0 && <p className="support-muted">{initData ? tx.empty : tx.offline}</p>}
              {noteAt === 0 && note}
              {messages.map((m, index) => (
                <Fragment key={m.id}>
                <div className={`support-msg ${m.sender}`}>
                  {m.order_id && m.sender === 'user' && <em>{m.order_id}</em>}
                  {m.has_photo ? <em>📎 {tx.photo}</em> : null}
                  {m.text && <span>{m.text}</span>}
                  <small>{formatClock(m.created_at)}</small>
                </div>
                {noteAt === index + 1 && note}
                </Fragment>
              ))}
              <div ref={endRef} />
            </div>
            <div className="support-compose">
              {error && <p className="support-error">{error}</p>}
              {photo && <div className="support-preview"><img src={photo} alt="" /><button type="button" onClick={() => setPhoto('')}><X size={14} /></button></div>}
              <div className="support-input">
                <label><ImagePlus size={19} /><input type="file" accept="image/*" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></label>
                <textarea rows={1} value={text} maxLength={1500} placeholder={tx.write} onChange={(e) => setText(e.target.value)} />
                <button type="button" onClick={() => void send()} disabled={!initData || sending || (!text.trim() && !photo)}><Send size={18} /></button>
              </div>
            </div>
          </div>
        )}
        </>)}
      </aside>
    </div>
  );
}
