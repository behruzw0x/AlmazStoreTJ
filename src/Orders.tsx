import { useEffect, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock3, Copy, Download, Package, RefreshCw, WifiOff, X } from 'lucide-react';
import { formatDateTime } from './time';
import './orders.css';

type Lang = 'tj' | 'ru' | 'en';
export type OrderView = { id: string; uid: string; pkgName: string; price: string; status: string; date: string; store?: string; nickname?: string; payment?: string };

const TEXT = {
  tj: { orders: 'Фармоишҳо', empty: 'Фармоишҳои шумо дар ин ҷо пайдо мешаванд', receipt: 'Чеки фармоиш', nick: 'Ник дар FF', uid: 'UID', recipient: 'Қабулкунанда', pack: 'Баста', time: 'Вақт', pay: 'Пардохт', total: 'Ҳамагӣ', other: 'Бонки дигар',
    title: { pending: 'Фармоиш фиристода шуд', processing: 'Фармоиш иҷро мешавад', completed: 'Фармоиш иҷро шуд', rejected: 'Фармоиш рад шуд' },
    hint: { pending: 'Пардохт санҷида мешавад, одатан 1-5 дақиқа', processing: 'Каме сабр кунед', completed: 'Бомуваффақият иҷро шуд', rejected: 'Барои сабабаш ба пуштибонӣ нависед' },
    status: { pending: 'Дар интизорӣ', processing: 'Дар ҳоли иҷро', completed: 'Иҷро шуд', rejected: 'Рад шуд' },
    steps: ['Фиристода шуд', 'Санҷиши пардохт', 'Иҷро'], stamp: 'ИҶРО ШУД', again: 'Фармоиши нав', save: 'Захираи чек', problem: 'Мушкил дорам', saved: 'Чек ба чати бот фиристода шуд', fail: 'Фиристода нашуд', copied: 'Нусха шуд', more: 'Муфассал', updating: 'Навсозӣ…', unknown: 'Номаълум', offline: 'Пайвастшавӣ нест. Аз нав кӯшиш мешавад…' },
  ru: { orders: 'Заказы', empty: 'Здесь появятся ваши заказы', receipt: 'Чек заказа', nick: 'Ник в FF', uid: 'UID', recipient: 'Получатель', pack: 'Пакет', time: 'Время', pay: 'Оплата', total: 'Итого', other: 'Другой банк',
    title: { pending: 'Заказ отправлен', processing: 'Заказ выполняется', completed: 'Заказ выполнен', rejected: 'Заказ отклонён' },
    hint: { pending: 'Проверяем оплату, обычно 1-5 минут', processing: 'Немного подождите', completed: 'Успешно выполнен', rejected: 'Напишите в поддержку, чтобы узнать причину' },
    status: { pending: 'Ожидает', processing: 'Выполняется', completed: 'Выполнен', rejected: 'Отклонён' },
    steps: ['Отправлен', 'Проверка оплаты', 'Выполнение'], stamp: 'ВЫПОЛНЕН', again: 'Новый заказ', save: 'Сохранить чек', problem: 'Есть проблема', saved: 'Чек отправлен в чат бота', fail: 'Не отправлено', copied: 'Скопировано', more: 'Подробнее', updating: 'Обновление…', unknown: 'Неизвестно', offline: 'Нет соединения. Пробуем снова…' },
  en: { orders: 'Orders', empty: 'Your orders will appear here', receipt: 'Order receipt', nick: 'FF nickname', uid: 'UID', recipient: 'Recipient', pack: 'Package', time: 'Time', pay: 'Payment', total: 'Total', other: 'Other bank',
    title: { pending: 'Order submitted', processing: 'Order in progress', completed: 'Order completed', rejected: 'Order rejected' },
    hint: { pending: 'Checking your payment, usually 1-5 minutes', processing: 'Please wait a moment', completed: 'Successfully completed', rejected: 'Contact support to learn why' },
    status: { pending: 'Pending', processing: 'Processing', completed: 'Completed', rejected: 'Rejected' },
    steps: ['Submitted', 'Payment check', 'Delivery'], stamp: 'COMPLETED', again: 'New order', save: 'Save receipt', problem: 'I have a problem', saved: 'Receipt sent to the bot chat', fail: 'Not sent', copied: 'Copied', more: 'Details', updating: 'Updating…', unknown: 'Unknown', offline: 'No connection. Retrying…' },
};
type Tx = (typeof TEXT)['tj'];
type Status = keyof Tx['title'];
const statusOf = (value: string): Status => (value === 'completed' || value === 'rejected' || value === 'processing' ? value : 'pending');

function rowsOf(order: OrderView, tx: Tx): [string, string][] {
  const telegram = order.store === 'telegram';
  const rows: [string, string][] = [];
  if (!telegram && order.nickname) rows.push([tx.nick, order.nickname]);
  rows.push([telegram ? tx.recipient : tx.uid, order.uid], [tx.pack, order.pkgName], [tx.time, formatDateTime(order.date)]);
  if (order.payment) rows.push([tx.pay, order.payment === 'alif' ? 'Alif Mobi' : order.payment === 'dc' ? 'Dushanbe City' : tx.other]);
  return rows;
}

// Фармоишҳое, ки ҳолаташонро дар ин кушодани апп сервер тасдиқ кардааст
const confirmed = new Set<string>();
const isOpen = (value: string) => ['pending', 'processing'].includes(statusOf(value));

// Чекро ҳамчун расм мекашем, то бот онро ба чати муштарӣ фиристад
function drawReceipt(order: OrderView, tx: Tx): string {
  const rows = rowsOf(order, tx);
  const status = statusOf(order.status);
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 470 + rows.length * 74;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  const text = (value: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', max = 780) => {
    ctx.font = `700 ${size}px sans-serif`; ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(value, x, y, max);
  };
  ctx.fillStyle = '#0b1630'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  text('AlmazStoreTJ', 450, 85, 46, '#ffffff', 'center');
  text(tx.receipt.toUpperCase(), 450, 135, 26, '#63c8ff', 'center');
  text(order.id, 450, 195, 40, '#eaf5ff', 'center');
  text(tx.status[status], 450, 245, 30, status === 'completed' ? '#3fdb9b' : status === 'rejected' ? '#ff7b7b' : '#ffc45c', 'center');
  const line = (y: number) => { ctx.strokeStyle = '#2b4570'; ctx.setLineDash([14, 10]); ctx.beginPath(); ctx.moveTo(50, y); ctx.lineTo(850, y); ctx.stroke(); };
  line(285);
  rows.forEach(([label, value], i) => { text(label, 60, 350 + i * 74, 28, '#8197bb', 'left', 300); text(value, 840, 350 + i * 74, 30, '#eaf5ff', 'right', 500); });
  const end = 330 + rows.length * 74;
  line(end);
  text(tx.total, 60, end + 80, 32, '#8197bb');
  text(order.price, 840, end + 82, 56, '#72e8b8', 'right', 500);
  return canvas.toDataURL('image/png');
}

type Props = { api: string; initData: string; language: Lang; orders: OrderView[]; focusId: string | null; onClose: () => void; onNewOrder: () => void; onProblem: (orderId: string) => void; onSync: (orders: OrderView[]) => void };

export default function OrdersPanel({ api, initData, language, orders, focusId, onClose, onNewOrder, onProblem, onSync }: Props) {
  const tx = TEXT[language] ?? TEXT.tj;
  const [sync, setSync] = useState<'loading' | 'ok' | 'offline'>(initData ? 'loading' : 'ok');
  const syncRef = useRef(onSync);
  syncRef.current = onSync;
  const [selectedId, setSelectedId] = useState<string | null>(focusId);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => setSelectedId(focusId), [focusId]);

  const list = orders;
  const selected = list.find((o) => o.id === selectedId);
  // Ҳолати нотамоме, ки сервер ҳанӯз тасдиқ накардааст, ҳамчун ҳақиқат нишон дода намешавад
  const stale = (order: OrderView) => Boolean(initData) && sync !== 'ok' && isOpen(order.status) && !confirmed.has(order.id);
  const retry = sync === 'offline' || list.some((o) => isOpen(o.status));
  const delay = sync === 'offline' || (selected && isOpen(selected.status)) ? 5000 : 15000;
  const busy = useRef(false);

  const load = useRef<() => Promise<void>>(async () => undefined);
  load.current = async () => {
    if (!initData || busy.current) return;
    busy.current = true;
    const abort = new AbortController();
    const limit = window.setTimeout(() => abort.abort(), 20000);
    try {
      const res = await fetch(`${api}/my-orders`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData }), signal: abort.signal });
      const data = await res.json();
      if (!data?.success || !Array.isArray(data.orders)) throw new Error('bad-response');
      const fresh: OrderView[] = data.orders.map((o: Record<string, unknown>) => ({
        id: String(o.order_id || ''), uid: String(o.uid || ''), pkgName: String(o.package_name || ''), price: `${o.price} TJS`,
        status: String(o.status || 'pending'), date: String(o.created_at || ''), store: o.service_type === 'telegram' ? 'telegram' : 'freefire',
        nickname: String(o.nickname || ''), payment: String(o.payment || ''),
      }));
      fresh.forEach((o) => confirmed.add(o.id));
      syncRef.current(fresh);
      setSync('ok');
    } catch {
      setSync('offline');
    } finally {
      window.clearTimeout(limit);
      busy.current = false;
    }
  };

  useEffect(() => {
    const now = () => void load.current();
    now();
    window.addEventListener('online', now);
    return () => window.removeEventListener('online', now);
  }, [api, initData]);

  useEffect(() => {
    if (!retry) return;
    const timer = window.setInterval(() => void load.current(), delay);
    return () => window.clearInterval(timer);
  }, [retry, delay]);

  const flash = (message: string) => { setNote(message); window.setTimeout(() => setNote(''), 2500); };
  const copy = (id: string) => { void navigator.clipboard?.writeText(id).then(() => flash(tx.copied)).catch(() => undefined); };

  const save = async (order: OrderView) => {
    if (saving) return;
    setSaving(true);
    try {
      const res = await fetch(`${api}/receipt/send`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData, orderId: order.id, image: drawReceipt(order, tx) }) });
      const data = await res.json();
      flash(data?.success ? tx.saved : tx.fail);
    } catch {
      flash(tx.fail);
    } finally {
      setSaving(false);
    }
  };

  const status = selected ? statusOf(selected.status) : 'pending';
  const stage = status === 'completed' ? 3 : status === 'processing' ? 2 : 1;

  return (
    <div className="overlay">
      <button className="overlay-backdrop" type="button" onClick={onClose} aria-label={tx.orders} />
      <aside className="side-panel orders-panel">
        <div className="panel-header">
          {selected
            ? <button className="receipt-back" type="button" onClick={() => setSelectedId(null)}><ChevronLeft size={20} /> {tx.orders}</button>
            : <div><p className="eyebrow"><Package size={14} /> {tx.orders}</p><h2>{tx.orders}</h2></div>}
          <button className="icon-button" type="button" onClick={onClose} aria-label={tx.orders}><X size={18} /></button>
        </div>

        {sync === 'offline' && <p className="sync-line"><WifiOff size={13} /> {tx.offline}</p>}

        {!selected ? (
          list.length === 0 ? <div className="empty-state"><Package size={34} /><p>{tx.empty}</p></div> : (
            <div className="orders-list">
              {list.map((order) => (
                <button className="order-history-card receipt-item" type="button" key={order.id} onClick={() => setSelectedId(order.id)}>
                  <span>
                    <strong>{order.id}</strong>
                    {stale(order) ? (
                      <em className="item-status unknown">
                        {sync === 'loading' ? <RefreshCw className="spin" size={12} /> : <WifiOff size={12} />}
                        {sync === 'loading' ? tx.updating : tx.unknown}
                      </em>
                    ) : (
                      <em className={`item-status ${statusOf(order.status)}`}>
                        {statusOf(order.status) === 'completed' ? <Check size={13} /> : statusOf(order.status) === 'rejected' ? <X size={13} /> : <Clock3 size={13} />}
                        {tx.status[statusOf(order.status)]}
                      </em>
                    )}
                  </span>
                  <span className="item-product"><p>{order.pkgName}</p><b>{order.price}</b></span>
                  <span><small>{formatDateTime(order.date)}</small><span className="item-more">{tx.more}<ChevronRight size={15} /></span></span>
                </button>
              ))}
            </div>
          )
        ) : (
          <div className={`receipt ${status}`}>
            <div className="receipt-badge" key={status}>{status === 'completed' ? <Check size={32} /> : status === 'rejected' ? <X size={32} /> : <Clock3 size={32} />}</div>
            <h3>{tx.title[status]}</h3>
            <p className="receipt-hint">{stale(selected) ? (sync === 'loading' ? tx.updating : tx.offline) : tx.hint[status]}</p>
            {status !== 'rejected' && <ol>{tx.steps.map((step, i) => <li key={step} className={i < stage ? 'done' : i === stage ? 'now' : ''}>{step}</li>)}</ol>}
            <div className="ticket">
              <div className="ticket-head">
                <span className="ticket-logo">AS</span>
                <div><small>{tx.receipt}</small><strong>{selected.id}</strong></div>
                <button type="button" onClick={() => copy(selected.id)} aria-label={tx.copied}><Copy size={17} /></button>
              </div>
              <div className="ticket-cut" />
              {rowsOf(selected, tx).map(([label, value]) => <div className="ticket-row" key={label}><span>{label}</span><b>{value}</b></div>)}
              <div className="ticket-cut" />
              <div className="ticket-total"><span>{tx.total}</span><b>{selected.price}</b></div>
              {status === 'completed' && <div className="ticket-stamp">{tx.stamp}<small>AlmazStoreTJ</small></div>}
            </div>
            {note && <p className="receipt-note">{note}</p>}
            <button className="receipt-main" type="button" onClick={onNewOrder}>{tx.again}</button>
            <div className="receipt-actions">
              <button type="button" onClick={() => void save(selected)} disabled={saving || !initData}><Download size={15} /> {tx.save}</button>
              <button type="button" onClick={() => onProblem(selected.id)}>{tx.problem}</button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
