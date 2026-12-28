import { ArrowRight, BookOpen, Sparkles, X, ShieldCheck, CreditCard, Gamepad2 } from 'lucide-react';
import { useState } from 'react';
import { assetUrl } from './assets';
import { STORES, STORE_LABELS } from './catalog';
import type { StoreId } from './catalog';

type Props = { t: (key: string) => string; onSelect: (store: StoreId) => void; language: 'tj' | 'ru' | 'en'; onAgent: () => void };

const SUBTITLE: Record<StoreId, string> = { freefire: 'storeFreefireSub', pubg: 'storePubgSub', bloodstrike: 'storeBloodStrikeSub', telegram: 'storeTelegramSub' };

export default function StoreMenu({ t, onSelect, language, onAgent }: Props) {
  const [guideOpen, setGuideOpen] = useState(false);
  const guide = {
    tj: { title: 'Чӣ тавр фармоиш додан', steps: [['Мағоза ва бастаро интихоб кунед', 'Аввал яке аз чор мағозаро кушоед, баъд маҳсулот ё бастаи лозимаро интихоб намоед.'], ['Маълумоти қабулкунандаро ворид кунед', 'UID ё маълумоти қабулкунандаро бодиққат нависед. Мо ҳеҷ вақт логин ва пароли аккаунтатонро намепурсем.'], ['Усули пардохтро интихоб кунед', 'Яке аз усулҳои дастрасро интихоб кунед ва ба қадами пардохт гузаред.'], ['Пардохт кунед ва чекро фиристед', 'Маблағи дақиқро пардохт карда, акси чекро ба чати бот фиристед.'] ] },
    ru: { title: 'Как оформить заказ', steps: [['Выберите магазин и пакет', 'Откройте один из четырёх магазинов и выберите нужный товар или пакет.'], ['Введите данные получателя', 'Внимательно укажите UID или данные получателя. Мы никогда не просим логин и пароль от аккаунта.'], ['Выберите способ оплаты', 'Выберите один из доступных способов и перейдите к оплате.'], ['Оплатите и отправьте чек', 'Переведите точную сумму и отправьте фото чека в чат бота.'] ] },
    en: { title: 'How to place an order', steps: [['Choose a store and package', 'Open one of the four stores, then select the product or package you need.'], ['Enter recipient details', 'Carefully enter the UID or recipient details. We never ask for your account login or password.'], ['Choose a payment method', 'Select one of the available payment methods and continue to payment.'], ['Pay and send the receipt', 'Pay the exact amount and send a photo of the receipt to the bot chat.'] ] },
  }[language];
  const guideIcons = [<Gamepad2 size={20} />, <ShieldCheck size={20} />, <CreditCard size={20} />, <BookOpen size={20} />];
  return (
    <section className="store-menu" aria-label={t('chooseStore')}>
      <div className="store-news">
        <button className="store-news-card agent-news" type="button" onClick={onAgent}>
          <span className="store-news-icon"><Sparkles size={18} /></span>
          <span><strong>ASTJ Agent</strong><small>{language === 'ru' ? 'ИИ-помощник · открыть чат' : language === 'en' ? 'AI assistant · open chat' : 'Ёрдамчии зеҳнӣ · кушодани чат'}</small></span>
          <ArrowRight size={16} />
        </button>
        <button className="store-news-card guide-news" type="button" onClick={() => setGuideOpen(true)}>
          <span className="store-news-icon"><BookOpen size={18} /></span>
          <span><strong>{language === 'ru' ? 'Гайд' : language === 'en' ? 'Guide' : 'Гайд'}</strong><small>{language === 'ru' ? '4 шага до готового заказа' : language === 'en' ? '4 steps to complete an order' : '4 қадам барои фармоиш'}</small></span>
          <ArrowRight size={16} />
        </button>
      </div>
      <p className="eyebrow">{t('chooseStore')}</p>
      {STORES.map((store, index) => (
        <button key={store} type="button" className={`store-tile tile-${store}`}
          style={{ animationDelay: `${index * 90}ms` }} onClick={() => onSelect(store)}>
          <span className="store-tile-text">
            <strong>{STORE_LABELS[store]}</strong>
            <small>{t(SUBTITLE[store])}</small>
            <i><ArrowRight size={17} /></i>
          </span>
          <span className="store-tile-art"><img src={assetUrl(store === 'bloodstrike' ? 'products/bloodstrike/store-hero.png' : `stores/${store}.webp`)} alt="" /></span>
        </button>
      ))}
      {guideOpen && <div className="guide-overlay">
        <button className="guide-backdrop" type="button" onClick={() => setGuideOpen(false)} aria-label="Close guide" />
        <section className="guide-panel" role="dialog" aria-modal="true" aria-label={guide.title}>
          <header><div><small>ALMAZSTORETJ</small><h2>{guide.title}</h2></div><button type="button" onClick={() => setGuideOpen(false)} aria-label="Close"><X size={19} /></button></header>
          <div className="guide-steps">
            {guide.steps.map(([title, description], index) => <article className="guide-step" key={title}>
              <div className="guide-step-image"><img src={assetUrl(`guide/step-${index + 1}.webp`)} alt="" /><span>{guideIcons[index]}</span></div>
              <div className="guide-step-copy"><small>0{index + 1} / 04</small><h3>{title}</h3><p>{description}</p></div>
            </article>)}
          </div>
          <button className="primary-button full" type="button" onClick={() => setGuideOpen(false)}>{language === 'ru' ? 'Понятно' : language === 'en' ? 'Got it' : 'Фаҳмо'}</button>
        </section>
      </div>}
    </section>
  );
}
