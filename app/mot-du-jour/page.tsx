import {env} from 'cloudflare:workers';
import {CircleHelp} from 'lucide-react';
import {pastChallenges} from '../../lib/daily-archive';
import {DAILY_TITLE,DAILY_DESCRIPTION,publicMetadata} from '../../lib/seo';
import {GameSchema} from '../components/SearchSchema';
import SiteHeader from '../components/SiteHeader';
import DailyPlay from './DailyPlay';
import './daily-page.css';

export const dynamic='force-dynamic';
export const metadata=publicMetadata(DAILY_TITLE,DAILY_DESCRIPTION,'/mot-du-jour');

const date=new Intl.DateTimeFormat('fr-FR',{dateStyle:'long',timeZone:'Europe/Paris'});

export default async function DailyPage(){
  const recent=(await pastChallenges(env.DB!)).slice(0,14);
  return <>
    <SiteHeader/>
    <main className="daily-page lobby-home">
      <div className="lobby-toolbar">
        <h1>Remets les voyelles<span className="sr-only"> du Mot du jour</span></h1>
        <a className="lobby-help" href="/regles-du-jeu#daily-rules"><CircleHelp size={18} aria-hidden="true"/>Règles</a>
        <p>Le chrono démarre quand tu ouvres le défi.</p>
        <div className="lobby-shortcuts"><DailyPlay/></div>
      </div>
      {recent.length>0&&<div id="archives" className="daily-archive guide-page">
        <details className="guide-mode">
          <summary>Défis précédents</summary>
          <div data-nosnippet="">
            {recent.map(({day,category,prompt,answer,attribution,source})=>
              <details key={day}>
                <summary>
                  <span>
                    <small><time dateTime={day}>{date.format(new Date(day))}</time> · {category}</small>
                    {prompt}<span className="sr-only"> — Solution</span>
                  </span>
                </summary>
                <p>{answer}</p>
                {(attribution||source)&&<small>
                  {attribution}{attribution&&source?' · ':null}
                  {source&&<a href={source}>Source</a>}
                </small>}
              </details>
            )}
          </div>
        </details>
      </div>}
      <GameSchema mode="daily"/>
    </main>
  </>;
}
