'use client';
import {useEffect, useRef, useState} from 'react';
import type {Art} from './AnswerReveal';
import {QuizOrder, QuizAssociations} from './QuizManipulation';
import GuessFeedback, {type Feedback} from './GuessFeedback';
import tunes from '../../lib/quiz-tunes.json';
import {QUIZ_FORMATS} from '../../lib/quiz-formats';

export type QuizPrompt = {
  poster?: boolean; posterCard?: string; posterPublisher?: string; revealImage?: string; imageCredit?: string;
  sources?: string[]; id: string; type: string; prompt: string; visual?: string;
  tune?: string; src?: string; image?: string; imageAlt?: string; audio?: string; audioLabel?: string; audioRole?: 'title' | 'ear';
  options?: string[]; items?: string[]; pairLabels?: string[]; pairOptions?: string[];
  unit?: string; tolerance?: number; explain?: string; solutionPairs?: string[][]; solutionOrder?: string[];
  revealVideo?: {id:string; start:number};
};
type CorrectionArt = {art?: Art | null; onImageError?: () => void};
type Props = CorrectionArt & {
  question: QuizPrompt; roundKey: string; disabled: boolean; sending: boolean; sound: boolean;
  context: () => AudioContext | null; onAnswer: (text: string) => Promise<void>;
  reveal?: boolean; answer?: string; feedback: Feedback | null;
};

function QuizAudio({q, sound, context}: {q: QuizPrompt; sound: boolean; context: Props['context']}) {
  const media = useRef<HTMLAudioElement>(null);
  const voices = useRef<OscillatorNode[]>([]);
  const generation = useRef(0);
  const [playing, setPlaying] = useState(false);
  const [heard, setHeard] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [error, setError] = useState('');
  function stop() {
    generation.current++;
    media.current?.pause();
    for (const voice of voices.current.splice(0)) {
      voice.onended = null;
      try { voice.stop(); } catch {}
      voice.disconnect();
    }
    setPlaying(false);
  }
  async function play(automatic: boolean) {
    stop();
    const sequence = generation.current;
    setError('');
    setNeedsTap(false);
    try {
      if (media.current) {
        media.current.currentTime = 0;
        await media.current.play();
      } else {
        const ac = context();
        if (!ac) throw new Error('Son indisponible');
        await ac.resume();
        if (generation.current !== sequence || ac.state !== 'running') return;
        const tune = (tunes as Record<string, {bpm: number; notes: (string | number)[][]}>)[q.tune || ''];
        if (!tune) throw new Error('Extrait indisponible');
        let at = ac.currentTime + .03;
        for (const [note, beats] of tune.notes) {
          const match = String(note).match(/^([A-G])([#b]?)(\d)$/)!;
          const semitone = ({C:0,D:2,E:4,F:5,G:7,A:9,B:11} as Record<string,number>)[match[1]] +
            (match[2] === '#' ? 1 : match[2] === 'b' ? -1 : 0);
          const duration = 60 / tune.bpm * Number(beats);
          const oscillator = ac.createOscillator(), gain = ac.createGain();
          oscillator.type = 'triangle';
          oscillator.frequency.value = 440 * 2 ** (((Number(match[3]) + 1) * 12 + semitone - 69) / 12);
          gain.gain.setValueAtTime(0, at);
          gain.gain.linearRampToValueAtTime(.12, at + .015);
          gain.gain.exponentialRampToValueAtTime(.001, at + duration * .88);
          oscillator.connect(gain);
          gain.connect(ac.destination);
          oscillator.start(at);
          oscillator.stop(at + duration);
          voices.current.push(oscillator);
          at += duration;
        }
        const last = voices.current.at(-1);
        if (last) last.onended = () => setPlaying(false);
      }
      if (generation.current === sequence) {setPlaying(true);setHeard(true);}
    } catch {
      if (generation.current !== sequence) return;
      if (automatic) setNeedsTap(true);
      else setError('Lecture impossible. Appuie à nouveau sur Écouter.');
    }
  }
  useEffect(() => {
    const element = media.current;
    if (sound) void play(true);
    return () => { element?.pause(); stop(); };
  }, [q.id, sound]);
  return <div className="quiz-player">
    {q.audio && <audio ref={media} src={q.audio} preload="auto" onEnded={() => setPlaying(false)} />}
    <button type="button" className="quiz-listen" onClick={() => playing ? stop() : void play(false)}>
      <span aria-hidden="true">{playing ? '■' : '▶'}</span> {playing ? 'Arrêter l’extrait' : heard ? 'Réécouter l’extrait' : q.audioLabel || 'Écouter la mélodie'}
    </button>
    {needsTap && <p role="status">Appuie sur Écouter pour lancer le son.</p>}
    {error && <p role="alert">{error}</p>}
  </div>;
}

function CollectionPoster({q, reveal = false}: {q: QuizPrompt; reveal?: boolean}) {
  const [failed, setFailed] = useState(false);
  const collection = '/quiz/collections/' + encodeURIComponent(q.posterCard!);
  return <figure className="quiz-collection-poster">
    <a href={collection + '/source'} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">
      {failed ? <p className="quiz-poster-description">
        <strong>Aperçu indisponible</strong>{q.imageAlt}
      </p> : <img className="quiz-poster-art" src={collection + '/apercu'} referrerPolicy="no-referrer"
        alt={q.imageAlt || 'Aperçu de l’affiche dans la collection'} onError={() => setFailed(true)}/>}
      <span>{q.posterPublisher ? 'Collection · ' + q.posterPublisher : 'Ouvrir la collection'} ↗</span>
    </a>
    {reveal && <figcaption>{q.imageCredit}
      {q.sources?.[0] && <a className="quiz-collection-original" href={q.sources[0]} target="_blank" rel="noopener noreferrer">Voir l’affiche dans la collection ↗</a>}
    </figcaption>}
  </figure>;
}

function PosterCorrection({q, answer}: {q: QuizPrompt; answer?: string}) {
  const [originalFailed, setOriginalFailed] = useState(false);
  const original = q.revealImage;
  const hasOriginal = Boolean(original) && !originalFailed;
  const preview = hasOriginal ? original : q.image || q.src;
  if (!preview) return null;
  const image = <img className="quiz-poster-art" src={preview}
    alt={hasOriginal ? 'Affiche originale' + (answer ? ' — ' + answer : '') : q.imageAlt || 'Affiche de la manche'}
    onError={hasOriginal ? () => setOriginalFailed(true) : undefined}/>;
  return <figure className="quiz-poster-correction">
    {hasOriginal ? <a href={original} target="_blank" rel="noopener noreferrer">
      {image}<span>Agrandir l’affiche originale ↗</span>
    </a> : image}
    {q.imageCredit && <figcaption>{q.imageCredit}</figcaption>}
  </figure>;
}

function CoverVideo({video, sound}: {video: NonNullable<QuizPrompt['revealVideo']>; sound:boolean}) {
  const frame = useRef<HTMLDivElement>(null);
  const [params, setParams] = useState<string>();
  useEffect(() => {
    const element = frame.current;
    if (!element) return;
    const start = () => {
      const params = new URLSearchParams({start:String(video.start), playsinline:'1', autoplay:sound?'1':'0'});
      setParams(params.toString());
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.intersectionRatio <= .5) return;
      observer.disconnect();
      start();
    }, {threshold:.51});
    observer.observe(element);
    return () => observer.disconnect();
  }, [video.id, video.start, sound]);

  return <div className="quiz-cover-video" ref={frame}>
    {params && <iframe title="Écouter la reprise sur YouTube"
      src={'https://www.youtube-nocookie.com/embed/' + video.id + '?' + params}
      allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen/>}
  </div>;
}

function QuizCorrection({q, answer, pairs, choice, sound, art, onImageError}: CorrectionArt & {q: QuizPrompt; answer?: string; pairs?: string[]; choice?: string; sound:boolean}) {
  const references = q.sources || [];
  const hasWikimedia = references.some(url => /(?:wikipedia|wiktionary|wikidata)\.org/i.test(url));
  return <div className="quiz-correction">
    <span className="category-chip">La réponse</span>
    {!art?.url && !q.poster && (q.image || q.src) && <img className="quiz-image correction-image" src={q.image || q.src}
      alt={q.imageAlt || 'Illustration de la manche'}/>}
    {pairs && q.solutionPairs && <p>{q.solutionPairs.filter((pair,i) => pair[1] === pairs[i]).length} / {q.solutionPairs.length} paires correctes</p>}
    {choice && choice !== answer && <p>Ton choix : {choice}</p>}
    {q.solutionPairs ? <ul className="quiz-solutions">{q.solutionPairs.map(([left, right],i) =>
      <li key={left}><span>{left}</span><span aria-hidden="true">→</span><strong>{right}{pairs && <span className={pairs[i]===right?'quiz-pair-right':'quiz-pair-missed'} aria-label={pairs[i]===right?'Paire trouvée':'Paire manquée'}>{pairs[i]===right?' ✓':' ×'}</span>}</strong></li>)}</ul>
      : q.solutionOrder ? <ol className="quiz-order-solution">{q.solutionOrder.map(item =>
      <li key={item}>{item}</li>)}</ol> : <h2>{answer}</h2>}
    {art?.url ? <figure className="quiz-answer-art">
      <img key={art.url} className={q.poster?'quiz-poster-art':'quiz-image correction-image'} src={art.url}
        alt={'Illustration de la réponse · '+(answer||q.prompt)} referrerPolicy="no-referrer" fetchPriority="high" onError={onImageError}/>
      {art.page && <figcaption><a href={art.page} target="_blank" rel="noreferrer">Wikipédia · source et crédits ↗</a></figcaption>}
    </figure> : q.posterCard ? <CollectionPoster q={q} reveal/> : q.poster && <PosterCorrection q={q} answer={answer}/>}
    {q.revealVideo && <CoverVideo key={q.revealVideo.id} video={q.revealVideo} sound={sound}/>}
    {q.explain && !q.solutionPairs && <p>{q.explain}</p>}
    {references.length > 0 && <details className="quiz-source-details"><summary>Sources</summary>
      <div className="quiz-sources">{references.map((url, i) =>
        <a key={url} href={url} target="_blank" rel="noopener noreferrer">Source {i+1} ↗</a>)}
      {hasWikimedia && <small>Wikipédia et Wiktionnaire, contributeurs, CC BY-SA 4.0. Descriptions Wikidata, CC0.</small>}</div>
    </details>}
  </div>;
}

export default function QuizQuestion({question: q, roundKey, sending, disabled, sound, context, onAnswer, reveal, answer, feedback, art, onImageError}: Props) {
  const [text, setText] = useState('');
  const [choice, setChoice] = useState('');
  const [submittedPairs,setSubmittedPairs] = useState<string[]>();
  const field = useRef<HTMLInputElement>(null);
  const estimate = q.type === 'estimate';
  const written = !q.options && q.type !== 'order' && q.type !== 'match';
  const locked = disabled || sending;
  useEffect(() => {
    if (!disabled && !reveal && written && window.matchMedia('(min-width:901px) and (pointer:fine)').matches &&
      (document.activeElement === document.body || document.activeElement === field.current)) field.current?.focus({preventScroll:true});
  }, [roundKey]);
  useEffect(() => {
    if (field.current && document.activeElement === field.current && ['close','incorrect'].includes(feedback?.kind || '')) field.current.select();
  }, [feedback]);
  if (reveal) return <div className="quiz-question"><QuizCorrection q={q} art={art} onImageError={onImageError} answer={answer} pairs={disabled ? submittedPairs : undefined} choice={disabled ? choice : undefined} sound={sound}/></div>;
  const picture = q.image || q.src;
  return <div className="quiz-question" data-type={q.type}>
    <span className="category-chip">{q.poster ? 'Affiche de cinéma' : q.audio ? q.audioRole === 'ear' ? 'À l’écoute' : 'Blind test' : QUIZ_FORMATS[q.type] || q.type}</span>
    <h2>{q.prompt}</h2>
    {q.visual && q.type !== 'rebus' && <div className="quiz-visual" aria-label="Énigme en emojis">{q.visual}</div>}
    {q.posterCard && <CollectionPoster key={q.posterCard} q={q}/>}
    {!q.posterCard && picture && <img className={q.poster ? 'quiz-poster-art' : 'quiz-image' + (q.type === 'rebus' ? ' quiz-rebus-image' : '')} src={picture} alt={q.imageAlt || (q.type === 'rebus' ? 'Images du rébus, à lire de gauche à droite' : 'Illustration à identifier')}/>}
    {(q.tune || q.audio) && <QuizAudio q={q} sound={sound} context={context}/>}
    {q.options && <div className="quiz-options">{q.options.map((option, i) =>
      <button key={option} type="button" disabled={locked} aria-pressed={choice === option}
        onClick={() => {setChoice(option); void onAnswer(option);}}>
        <b aria-hidden="true">{String.fromCharCode(65+i)}</b><span>{option}</span>
      </button>)}</div>}
    {q.type === 'order' && <QuizOrder items={q.items || []} locked={locked} onAnswer={onAnswer}/>}
    {q.type === 'match' && <QuizAssociations labels={q.pairLabels || []} options={q.pairOptions || []} locked={locked} onAnswer={async value => {
      setSubmittedPairs(JSON.parse(value) as string[]);
      await onAnswer(value);
    }}/>}
    {written && <form className="quiz-answer" onSubmit={event => {
      event.preventDefault();
      if (!locked && text.trim()) void onAnswer(text.trim());
    }}>
      <label htmlFor="quiz-answer">{estimate ? 'Ton estimation' + (q.unit ? ' en ' + q.unit : '') : 'Ta réponse'}</label>
      {estimate && <small>Tolérance ± {q.tolerance} {q.unit}</small>}
      <div><input id="quiz-answer" ref={field} value={text} onChange={event => setText(event.target.value)}
        disabled={disabled} readOnly={sending} autoComplete="off" autoCorrect="off" autoCapitalize="none" spellCheck={false}
        inputMode={estimate ? 'decimal' : 'text'} enterKeyHint="send" maxLength={estimate ? 20 : 200}/>
        <button className="primary" disabled={locked || !text.trim()}>Valider</button></div>
    </form>}
    {feedback && <GuessFeedback feedback={feedback}/>}
    {disabled && !feedback && <p role="status">Réponse enregistrée.</p>}
  </div>;
}
