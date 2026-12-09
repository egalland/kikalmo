'use client';
import {useEffect, useRef, useState} from 'react';
import {ArrowLeft, ArrowRight, RotateCcw, Clock3, Scissors, Sparkles} from 'lucide-react';
import {
  catalogue, ULTIMATE_IDS, COSMETIC_DETAILS, CURRENCY_LABELS, HALLOWEEN, SEASONAL_IDS,
  CHRISTMAS_IDS, ANONYMOUS, ANONYMOUS_MASK_ID, itemSeason, isSeasonal,
  availableItem, christmasActive, eventRemaining, type Currency, type Wallet,
} from '../../lib/cosmetics';
import {previewItem, shopCategory, type Avatar as AvatarData, type ShopSlot} from '../../lib/profile';
import Avatar from './Avatar';
import GiftCodeModal from './GiftCodeModal';
import {CurrencyIcon, CurrencyAmount} from './Currency';

type Rayon = ShopSlot | 'accessories' | 'ultimate' | 'seasonal' | 'christmas' | 'all';
type Article = ReturnType<typeof catalogue>[number];
type Props = {
  visible?: boolean;
  avatar: AvatarData;
  wallet: Wallet | null;
  onWallet: (w: Wallet) => void;
  onCharacter: () => void;
  onTryOn?: (id: number) => void;
  focusId?: number;
};

const categories: {key: Rayon; label: string}[] = [
  {key: 'all', label: 'Tout voir'},
  {key: 'christmas', label: 'Noël · éphémère'},
  {key: 'seasonal', label: 'Halloween · éphémère'},
  {key: 'ultimate', label: 'Skins ultimes'},
  {key: 'costume', label: 'Costumes prestige'},
  {key: 'premiumFace', label: 'Formes de visage'},
  {key: 'headwear', label: 'Chapeaux & casques'},
  {key: 'accessories', label: 'Accessoires'},
  {key: 'premiumHair', label: 'Coiffures'},
  {key: 'premiumEyes', label: 'Regards'},
  {key: 'fabric', label: 'Motifs'},
];
const allCurrencies: Currency[] = ['room', 'daily'];
const normalize = (value: string) => value.toLocaleLowerCase('fr').normalize('NFD').replace(/\p{M}/gu, '').replace(/’/g, "'").trim();

function collection(id: number) {
  if (ULTIMATE_IDS.includes(id)) return 'ultimate';
  if (CHRISTMAS_IDS.includes(id)) return 'christmas';
  if (itemSeason(id) === HALLOWEEN) return 'seasonal';
}

export default function CosmeticShop({avatar, wallet, onWallet, onCharacter, onTryOn, focusId, visible = true}: Props) {
  const [category, setCategory] = useState<Rayon>();
  const [currencies, setCurrencies] = useState(allCurrencies);
  const [query, setQuery] = useState('');
  const [now, setNow] = useState(wallet?.serverNow ?? 0);
  const [preview, setPreview] = useState<number>();
  const [examining, setExamining] = useState(false);
  const [previousFocus, setPreviousFocus] = useState<number>();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [replay, setReplay] = useState(0);
  const [giftOpen, setGiftOpen] = useState(false);
  const lock = useRef(false);
  const featureRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const titleId = onTryOn ? 'shop-title' : 'atelier-shop-title';

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const offset = (wallet?.serverNow ?? Date.now()) - Date.now();
    const update = () => setNow(Date.now() + offset);
    update();
    const timer = window.setInterval(update, 30000);
    return () => window.clearInterval(timer);
  }, [wallet?.serverNow]);
  function focusFeature() {
    featureRef.current?.focus({preventScroll: true});
    featureRef.current?.scrollIntoView({block: 'nearest'});
  }
  useEffect(() => {
    if (examining) focusFeature();
  }, [examining]);
  // Opening a locked article resets the filters. An ordinary tab change keeps them.
  const focus = visible && focusId && availableItem(focusId, now) ? focusId : undefined;
  if (focus !== previousFocus) {
    setPreviousFocus(focus);
    if (focus) browse(collection(focus) || shopCategory(focus) || 'all', focus);
  }
  if (!visible) return null;

  const stock = catalogue(wallet);
  const anonymous = availableItem(ANONYMOUS_MASK_ID, now) && stock.find(item => item.id === ANONYMOUS_MASK_ID);
  const christmas = christmasActive(now);
  const halloween = availableItem(SEASONAL_IDS[0], now);
  const shelves = categories.filter(c => (c.key !== 'seasonal' || halloween) && (c.key !== 'christmas' || christmas));
  const params = !category && onTryOn && christmas && typeof window !== 'undefined'
    ? new URLSearchParams(window.location?.search) : null;
  const current = category ?? (params?.get('collection') === 'christmas' || params?.get('saison') === 'noel' ? 'christmas' : 'all');
  const shelf = shelves.find(c => c.key === current) || shelves[0];
  const search = normalize(query);
  const items = stock.filter(item =>
    (shelf.key === 'all' || collection(item.id) === shelf.key || shopCategory(item.id) === shelf.key) &&
    currencies.includes(item.currency) && (item.mode === 'coupon' || availableItem(item.id, now)) &&
    (!search || normalize(item.name).includes(search))
  );
  const initialId = anonymous ? anonymous.id : halloween ? SEASONAL_IDS[0] : christmas ? CHRISTMAS_IDS[0] : 25;
  const featured = items.find(item => item.id === (preview ?? initialId)) || items[0];
  const owned = featured && wallet?.owned.includes(featured.id);
  const ultimate = featured && ULTIMATE_IDS.includes(featured.id);
  const details = featured && COSMETIC_DETAILS[featured.id];
  const season = featured && itemSeason(featured.id);
  const missing = featured && wallet ? featured.price - wallet[featured.currency] : 0;

  function browse(key: Rayon, id?: number) {
    setCategory(key);
    setExamining(false);
    setPreview(id ?? -1);
    setNotice('');
    setError('');
    if (id !== undefined) {
      setCurrencies(allCurrencies);
      setQuery('');
    }
  }

  function toggleCurrency(currency: Currency) {
    setExamining(false);
    setCurrencies(previous => previous.includes(currency)
      ? previous.filter(c => c !== currency) : [...previous, currency]);
  }

  function examine(id: number) {
    setPreview(id);
    setNotice('');
    setError('');
    if (ULTIMATE_IDS.includes(id)) setReplay(n => n + 1);
    if (examining) focusFeature();
    else setExamining(true);
  }

  function step(direction: number) {
    const index = items.indexOf(featured);
    setPreview(items[(index + direction + items.length) % items.length].id);
    setNotice('');
    setError('');
  }

  function backToGrid() {
    setExamining(false);
    const selected = gridRef.current?.querySelector<HTMLButtonElement>('.shop-preview[aria-pressed=true]');
    selected?.focus({preventScroll: true});
    requestAnimationFrame(() => selected?.scrollIntoView({block: 'center'}));
  }

  function canBuy(item: Article) {
    return !!wallet && busy === null && item.mode !== 'coupon' && !wallet.owned.includes(item.id)
      && availableItem(item.id, now) && wallet[item.currency] >= item.price;
  }

  async function buy(item: Article) {
    if (lock.current || !canBuy(item)) return;
    lock.current = true;
    setBusy(item.id);
    setError('');
    setNotice('');
    try {
      const r = await fetch('/api/economy', {
        method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({item: item.id}),
      });
      const d = await r.json() as Wallet & {error?: string};
      if (Array.isArray(d.owned)) onWallet(d);
      if (!r.ok) throw Error(d.error || 'Achat impossible.');
      window.dispatchEvent(new Event('kikalmo-wallet-updated'));
      setNotice(item.name + ' a rejoint votre collection.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Achat impossible.');
    } finally {
      lock.current = false;
      setBusy(null);
    }
  }

  return <section className="cosmetic-shop store-panel" aria-labelledby={titleId}>
    <div className="shop-heading">
      <div className="shop-title-row">
        {onTryOn ? <h1 id={titleId}>Boutique</h1> : <h3 id={titleId}>Boutique</h3>}
        <button type="button" className="gift-shop-button" onClick={() => setGiftOpen(true)}>Code cadeau</button>
      </div>
      <div className="shop-balances" aria-live="polite">
        {allCurrencies.map(currency => <span key={currency}>
          <b><CurrencyAmount currency={currency} amount={wallet?.[currency] ?? '…'}/></b>
          <small>{CURRENCY_LABELS[currency]}</small>
        </span>)}
      </div>
    </div>
    <details className="mercerie-how">
      <summary>Comment gagner des pièces et des étoiles ?</summary>
      <p><strong>Pièces de laine</strong> · Terminez une partie avec une proposition dans au moins 5 manches pour gagner 3 pièces.
        À plusieurs, chaque mot trouvé en premier rapporte 1 pièce de plus. En solo, gagnez 1 pièce tous les 3 mots trouvés, jusqu’à 3 par partie.</p>
      <p><strong>Étoiles de laine</strong> · Le podium du défi quotidien rapporte 5, 3 et 2 étoiles.
        Les autres participants ayant proposé une réponse gagnent 1 étoile. Attribution après minuit à Paris.</p>
    </details>
    {giftOpen && <GiftCodeModal onClose={() => setGiftOpen(false)}/>}
    {anonymous && <div className="seasonal-banner anonymous-seasonal-banner">
      <div>
        <div className="eyebrow"><Sparkles size={13}/> Édition du 5 novembre</div>
        <h4>Un sourire de laine</h4>
        <p>Le masque Anonymous, cousu pour aujourd’hui.</p>
        <div className="season-deadline"><Clock3 size={16}/><CurrencyAmount amount={anonymous.price} currency={anonymous.currency}/></div>
        <small>{ANONYMOUS.endLabel}. Le masque reste ensuite dans votre collection.</small>
        <button type="button" className="season-link" onClick={() => {
          browse('accessories', ANONYMOUS_MASK_ID);
          setExamining(true);
        }}>Découvrir le masque <ArrowRight size={15}/></button>
      </div>
      <div className="seasonal-dolls" aria-hidden="true"><Avatar value={previewItem(avatar, ANONYMOUS_MASK_ID)} animated={false}/></div>
    </div>}
    {christmas && <div className="seasonal-banner christmas-seasonal-banner">
      <div className="christmas-village-window" aria-hidden="true"/>
      <div className="christmas-collection-copy">
        <div className="eyebrow"><Sparkles size={13}/> Collection éphémère</div>
        <h4>Noël</h4>
        <small>Jusqu’au 6 janvier inclus</small>
      </div>
      <button type="button" className="season-link" onClick={() => browse('christmas', CHRISTMAS_IDS[0])}>Voir les {CHRISTMAS_IDS.length} articles <ArrowRight size={15}/></button>
    </div>}
    {halloween && <div className="seasonal-banner">
      <div>
        <div className="eyebrow"><Sparkles size={13}/> Collection éphémère</div>
        <h4>Halloween</h4>
        <div className="season-deadline"><Clock3 size={16}/><strong>Encore {eventRemaining(now)} jour{eventRemaining(now) > 1 ? 's' : ''} pour en profiter</strong></div>
        <small>Jusqu’au {HALLOWEEN.endLabel}. Vos achats restent à vous.</small>
        <button type="button" className="season-link" onClick={() => browse('seasonal', SEASONAL_IDS[0])}>Voir les {SEASONAL_IDS.length} articles <ArrowRight size={15}/></button>
      </div>
      <div className="seasonal-dolls" aria-hidden="true">{[40, 39, 41].map(id => <Avatar key={id} value={previewItem(avatar, id)} animated={false}/>)}</div>
    </div>}

    <div className="shop-collections" role="group" aria-label="Catégories de la boutique">
      {shelves.map(c => <button type="button" key={c.key} aria-pressed={shelf.key === c.key} onClick={() => browse(c.key)}>{c.label}</button>)}
    </div>
    <div className="shop-tools">
      <label className="shop-rayon-select">
        <span className="shop-sr">Catégorie</span>
        <select value={shelf.key} onChange={e => browse(e.target.value as Rayon)}>
          {shelves.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
        </select>
      </label>
      <input type="search" aria-label="Rechercher un article" placeholder="Rechercher…" value={query}
        onChange={e => {setQuery(e.target.value); setExamining(false);}} onKeyDown={e => {if (e.key === 'Enter') e.preventDefault();}}/>
      <fieldset className="shop-currency-filters">
        <legend className="shop-sr">Monnaies affichées</legend>
        {allCurrencies.map(c => <label key={c} className="shop-currency-choice">
          <input type="checkbox" checked={currencies.includes(c)} onChange={() => toggleCurrency(c)}/>
          <CurrencyIcon currency={c}/><span>{c === 'room' ? 'Pièces' : 'Étoiles'}</span>
        </label>)}
      </fieldset>
      <p className="shop-result-count" role="status">{items.length} article{items.length > 1 ? 's' : ''}</p>
    </div>
    {shelf.key === 'ultimate' && <p className="ultimate-intro">Chaque tenue possède une signature animée visible aussi dans les salons. Les effets respectent vos réglages d’animations réduites.</p>}
    {!items.length && <div className="empty-shelf">
      <p>{!currencies.length ? 'Cochez au moins une monnaie pour afficher les articles.' : 'Aucun article ne correspond à ces filtres.'}</p>
      <button type="button" onClick={() => browse('all', -1)}>Réinitialiser les filtres</button>
    </div>}
    {error && <p className="notice error" role="alert">{error}</p>}
    {notice && <p className="notice" role="status">{notice}</p>}
    {featured && <div className="shop-layout" data-preview={examining || !onTryOn}>
      <div ref={featureRef} tabIndex={-1} role="region" aria-label="Fiche de l’article"
        className={'store-feature' + (ultimate ? ' ultimate-feature' : season ? ' seasonal-feature' : '')}>
        <div className="store-feature-art">
          <Avatar key={featured.id + '-' + replay} previewAnimation={ultimate} value={previewItem(avatar, featured.id)}
            animated={ultimate} label={'Aperçu de ' + featured.name}/>
          <div className="feature-arrows">
            {items.length > 1 && <button type="button" onClick={() => step(-1)} aria-label="Article précédent"><ArrowLeft size={18}/></button>}
            {ultimate && <button type="button" className="ultimate-replay" aria-label="Rejouer l’animation" title="Rejouer l’animation" onClick={() => setReplay(n => n + 1)}><RotateCcw size={18}/></button>}
            {items.length > 1 && <button type="button" onClick={() => step(1)} aria-label="Article suivant"><ArrowRight size={18}/></button>}
          </div>
        </div>
        <div className="store-feature-copy">
          <div className="eyebrow">{details?.title || season?.name || 'Aperçu'}</div>
          <h4 aria-live="polite">{featured.name}</h4>
          {owned ? <>
            <p className="store-owned">✓ Dans votre collection</p>
            {onTryOn && <button type="button" className="primary" onClick={() => onTryOn(featured.id)}>Essayer</button>}
          </> : featured.mode === 'coupon' ? <>
            <p>{featured.message || 'À débloquer avec un code cadeau.'}</p>
            {featured.id !== 93 && <button type="button" className="primary" onClick={() => setGiftOpen(true)}>Saisir un code</button>}
          </> : <>
            <strong className="store-price"><CurrencyAmount amount={featured.price} currency={featured.currency}/></strong>
            <button type="button" className="primary" disabled={!canBuy(featured)} onClick={() => void buy(featured)}>
              {busy === featured.id ? 'Achat…' : 'Acheter'}
            </button>
            {wallet && missing > 0 && <>
              <progress className="purchase-progress" aria-label={'Progression vers ' + featured.name} max={featured.price} value={wallet[featured.currency]}/>
              <small>Il manque {missing} {featured.currency === 'room' ? 'pièce' : 'étoile'}{missing > 1 ? 's' : ''}.</small>
            </>}
          </>}
        </div>
        <div className="shop-feature-footer">
          <details className="shop-more">
            <summary>Détails</summary>
            {details && <div className="cosmetic-details">
              <p>{details.description}</p>
              {details.effect && <p><Sparkles size={14}/> {details.effect}</p>}
            </div>}
            {!owned && featured.mode !== 'coupon' && (season || ultimate) && !details?.hideEffort && <small>
              {featured.currency === 'room' ? `Environ ${Math.ceil(featured.price / 3)} parties à 3 pièces, hors bonus.` : `${featured.price} défis quotidiens sans podium, moins avec un podium.`}
            </small>}
            {season && featured.mode !== 'coupon' && <small>{season === ANONYMOUS ? ANONYMOUS.endLabel : 'En vente jusqu’au ' + season.endLabel}. Vos achats restent à vous.</small>}
            {!owned && featured.mode !== 'coupon' && <small>L’achat ajoute cet article à votre collection sans l’équiper.</small>}
            {owned && <small>Enregistrez votre personnage pour garder sa nouvelle tenue.</small>}
            {onTryOn && <button type="button" className="text-button" onClick={onCharacter}><Scissors size={15}/>Mon personnage</button>}
          </details>
          {!onTryOn && <button type="button" className="text-button" onClick={onCharacter}>
            <Scissors size={15}/>Retour à Mon personnage
          </button>}
          <button type="button" className="back-to-grid" onClick={backToGrid}>Voir dans la grille <ArrowRight size={14}/></button>
        </div>
      </div>
      <div ref={gridRef} className="shop-catalog">
        {items.map(item => {
          const selected = featured.id === item.id;
          const acquired = wallet?.owned.includes(item.id);
          const coupon = item.mode === 'coupon';
          const animated = ULTIMATE_IDS.includes(item.id);
          return <div key={item.id} className={'shop-card' + (selected ? ' selected' : '')}>
            <button type="button" className="shop-preview" onClick={() => examine(item.id)}
              aria-label={'Examiner ' + item.name} aria-pressed={selected}>
              {animated && <span className="seasonal-tag ultimate-rarity">✦ Ultime</span>}
              {isSeasonal(item.id) && <span className="seasonal-tag">Éphémère</span>}
              <Avatar value={previewItem(avatar, item.id)} animated={animated}/>
              <strong>{item.name}</strong>
              {(acquired || coupon) && <small>{acquired ? '✓ Possédé' : item.id === 93 ? 'Exclusif' : 'Code cadeau'}</small>}
            </button>
            {!acquired && !coupon && <button type="button" className="shop-action" disabled={!canBuy(item)}
              onClick={() => {examine(item.id); void buy(item);}}>
              {busy === item.id ? 'Achat…' : <>{canBuy(item) && 'Acheter '}<CurrencyAmount amount={item.price} currency={item.currency}/></>}
            </button>}
          </div>;
        })}
      </div>
    </div>}
  </section>;
}
