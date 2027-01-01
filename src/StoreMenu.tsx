import { ArrowRight, BookOpen, Sparkles, X, ShieldCheck, CreditCard, Gamepad2 } from 'lucide-react';
import { useState } from 'react';
import type { CSSProperties } from 'react';
import { assetUrl } from './assets';
import SnowCap from './SnowCap';
import StoreFooter from './StoreFooter';
import { STORES, STORE_LABELS } from './catalog';
import type { StoreId } from './catalog';

type Props = { t: (key: string) => string; onSelect: (store: StoreId) => void; language: 'tj' | 'ru' | 'en'; onAgent: () => void; snow: boolean };

const SUBTITLE: Record<StoreId, string> = { freefire: 'storeFreefireSub', pubg: 'storePubgSub', bloodstrike: 'storeBloodStrikeSub', oxide: 'storeOxideSub', wuwa: 'storeWuwaSub', telegram: 'storeTelegramSub' };

// Баннери солинавӣ. Барои хомӯш кардан блоки "ny-banner"-ро дар поён нест кунед.
const NEW_YEAR = {
  tj: ['2027-ро бо хизматрасонии мо', 'дурахшонтар созед!'],
  ru: ['Сделайте 2027 год', 'ярче с нашим сервисом!'],
  en: ['Make 2027 shine', 'brighter with our service!'],
} as const;
// Искраҳо: [ҷой (%), таъхир (с), давомнокӣ (с), майл ба паҳлу (px)]
const SPARKS = [[6, 0, 2.6, 10], [13, 1.4, 3.1, -8], [21, .7, 2.3, 6], [29, 2.1, 2.8, -12], [37, .3, 3.3, 9], [45, 1.7, 2.5, -6], [53, .9, 3, 12], [61, 2.4, 2.4, -9], [69, .5, 2.9, 7], [77, 1.9, 2.2, -11], [85, 1.1, 3.2, 8], [93, .2, 2.7, -7]];

export default function StoreMenu({ t, onSelect, language, onAgent, snow }: Props) {
  const [guideOpen, setGuideOpen] = useState(false);
  const guide = {
    tj: { title: 'Чӣ тавр фармоиш додан', steps: [['Мағоза ва бастаро интихоб кунед', 'Аввал яке аз шаш мағозаро кушоед, баъд маҳсулот ё бастаи лозимаро интихоб намоед.'], ['Маълумоти қабулкунандаро ворид кунед', 'UID ё маълумоти қабулкунандаро бодиққат нависед. Мо ҳеҷ вақт логин ва пароли аккаунтатонро намепурсем.'], ['Усули пардохтро интихоб кунед', 'Яке аз усулҳои дастрасро интихоб кунед ва ба қадами пардохт гузаред.'], ['Пардохт кунед ва чекро фиристед', 'Маблағи дақиқро пардохт карда, акси чекро ба чати бот фиристед.'] ] },
    ru: { title: 'Как оформить заказ', steps: [['Выберите магазин и пакет', 'Откройте один из шести магазинов и выберите нужный товар или пакет.'], ['Введите данные получателя', 'Внимательно укажите UID или данные получателя. Мы никогда не просим логин и пароль от аккаунта.'], ['Выберите способ оплаты', 'Выберите один из доступных способов и перейдите к оплате.'], ['Оплатите и отправьте чек', 'Переведите точную сумму и отправьте фото чека в чат бота.'] ] },
    en: { title: 'How to place an order', steps: [['Choose a store and package', 'Open one of the six stores, then select the product or package you need.'], ['Enter recipient details', 'Carefully enter the UID or recipient details. We never ask for your account login or password.'], ['Choose a payment method', 'Select one of the available payment methods and continue to payment.'], ['Pay and send the receipt', 'Pay the exact amount and send a photo of the receipt to the bot chat.'] ] },
  }[language];
  const tips = {
    tj: [['Аз боло бахшро интихоб кунед.', 'Поён «Идома»-ро пахш кунед.'], ['ID-ро аз профили бозӣ нусха гиред.', 'Ник пайдо шавад, санҷед, ки аз они шумост.'], ['Маблағро як бори дигар санҷед.', 'Бот ба чат маблағи дақиқ мефиристад.'], ['То дирамаш баробар фиристед.', 'Дар давоми 1 соат пардохт кунед.']],
    ru: [['Сверху выберите раздел.', 'Внизу нажмите «Продолжить».'], ['Скопируйте ID из профиля в игре.', 'Если появился ник, проверьте, что он ваш.'], ['Ещё раз проверьте сумму.', 'Бот пришлёт в чат точную сумму.'], ['Переводите сумму до дирама.', 'Оплатите в течение 1 часа.']],
    en: [['Pick a section at the top.', 'Tap “Continue” at the bottom.'], ['Copy the ID from your game profile.', 'If a nickname appears, check it is yours.'], ['Check the total once more.', 'The bot sends the exact amount to the chat.'], ['Send the exact amount.', 'Pay within 1 hour.']],
  }[language];
  const guideIcons = [<Gamepad2 size={19} />, <ShieldCheck size={19} />, <CreditCard size={19} />, <BookOpen size={19} />];
  return (
    <section className="store-menu" aria-label={t('chooseStore')}>
      <div className="store-news">
        <div className="snow-host">
          <div className="ny-banner">
            <span className="ny-sparks" aria-hidden="true">{SPARKS.map(([x, delay, time, drift], i) => <b key={i} style={{ left: `${x}%`, animationDelay: `${delay}s`, animationDuration: `${time}s`, '--drift': `${drift}px` } as CSSProperties} />)}</span>
            <i className="ny-star ny-star-left" aria-hidden="true" /><i className="ny-star ny-star-left-small" aria-hidden="true" />
            <p>{NEW_YEAR[language][0]}<strong>{NEW_YEAR[language][1]}</strong></p>
            <i className="ny-star ny-star-right" aria-hidden="true" /><i className="ny-star ny-star-right-small" aria-hidden="true" />
          </div>
          {snow && <SnowCap depth={8} radius={18} />}</div>
        <div className="snow-host">
        <button className="store-news-card agent-news" type="button" onClick={onAgent}>
          <span className="store-news-icon"><Sparkles size={23} /></span>
          <span className="store-news-copy"><strong>{language === 'ru' ? 'Искусственный интеллект уже здесь!' : language === 'en' ? 'AI has arrived!' : 'Зеҳни сунъӣ омад!'} <em>{language === 'ru' ? 'НОВОЕ' : language === 'en' ? 'NEW' : 'НАВ'}</em></strong><small>ASTJ Agent {language === 'ru' ? 'отвечает на вопросы и помогает с заказами' : language === 'en' ? 'answers questions and helps with orders' : 'ба саволҳо ва омори фармоишҳо ҷавоб медиҳад'}</small></span>
          <ArrowRight className="store-news-arrow" size={23} />
        </button>
        {snow && <SnowCap depth={8} radius={18} />}</div>
        <div className="snow-host">
        <button className="store-news-card guide-news" type="button" onClick={() => setGuideOpen(true)}>
          <span className="store-news-icon"><BookOpen size={23} /></span>
          <span className="store-news-copy"><strong>{language === 'ru' ? 'Как оформить заказ?' : language === 'en' ? 'How to place an order?' : 'Чӣ тавр фармоиш диҳем?'} <em>{language === 'ru' ? 'ГАЙД' : language === 'en' ? 'GUIDE' : 'ДАСТУР'}</em></strong><small>{language === 'ru' ? '4 простых шага' : language === 'en' ? '4 simple steps' : '4 қадами оддӣ'}</small></span>
          <ArrowRight className="store-news-arrow" size={23} />
        </button>
        {snow && <SnowCap depth={8} radius={18} />}</div>
      </div>
      <p className="eyebrow">{t('chooseStore')}</p>
      {STORES.map((store, index) => (
        <div className="snow-host store-slot" key={store}>
        <button type="button" className={`store-tile tile-${store}`}
          style={{ animationDelay: `${index * 90}ms` }} onClick={() => onSelect(store)}>
          <span className="store-tile-text">
            <strong>{STORE_LABELS[store]}</strong>
            <small>{t(SUBTITLE[store])}</small>
            <i><ArrowRight size={17} /></i>
          </span>
          <span className="store-tile-art"><img src={assetUrl(store === 'bloodstrike' ? 'products/bloodstrike/store-hero.png' : `stores/${store}.webp`)} alt="" /></span>
        </button>
        </div>
      ))}
      <StoreFooter language={language} />
      {guideOpen && <div className="guide-overlay">
        <button className="guide-backdrop" type="button" onClick={() => setGuideOpen(false)} aria-label="Close guide" />
        <section className="guide-panel" role="dialog" aria-modal="true" aria-label={guide.title}>
          <header><div><small>ALMAZSTORETJ</small><h2>{guide.title}</h2></div><button type="button" onClick={() => setGuideOpen(false)} aria-label="Close"><X size={19} /></button></header>
          <div className="guide-steps">
            {guide.steps.map(([title, description], index) => <article className="guide-step" key={title}>
              <span className="guide-step-icon">{guideIcons[index]}</span>
              <div className="guide-step-copy"><small>0{index + 1} / 04</small><h3>{title}</h3><p>{description}</p></div>
              <img className="guide-step-shot" src={assetUrl(`guide/step${index + 1}.webp`)} alt={title} />
              <ul>{tips[index].map((tip) => <li key={tip}>{tip}</li>)}</ul>
            </article>)}
          </div>
          <button className="primary-button full" type="button" onClick={() => setGuideOpen(false)}>{language === 'ru' ? 'Понятно' : language === 'en' ? 'Got it' : 'Фаҳмо'}</button>
        </section>
      </div>}
    </section>
  );
}
