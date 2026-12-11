import sheets from '../../lib/badge-costume-sprites.json';
import {eventAt} from '../../lib/ultimate-timing';

type Track = {name:string; box:number[]};
type Design = {url:string; tracks:Track[]};
const designs:Record<number,Design|undefined> = sheets;
const frames = 40, columns = 8, rowsPerTrack = frames / columns;

export function badgeCostumeSheet(id:number | undefined) {
  return id === undefined ? undefined : designs[id]?.url;
}

type Costume = {id:number; x:number; y:number; scale:number};

/** Sample the costume's independently timed sequences at their source-art coordinates. */
export default function BadgeCostumeEffects({costume,id,time,seed}:{
  costume:Costume; id:string; time:number; seed:number;
}) {
  const design = designs[costume.id];
  if (!design) return null;
  const sheet = id+'-badge-sheet', rows = design.tracks.length * rowsPerTrack;
  const tier = costume.id <= 244 ? costume.id-240 : 2;
  return <g aria-hidden="true" pointerEvents="none" data-badge-effects={costume.id}>
    <defs><image id={sheet} href={design.url} width={columns} height={rows} preserveAspectRatio="none"/></defs>
    {design.tracks.map(({name,box},lane)=>{
      const event = eventAt(time,seed ^ costume.id,80+lane,1100-180*tier,3600-350*tier,
        lane===0 ? 1150 : 1400, lane===0 ? 1800 : 2150, lane===0);
      if (!event || event.intensity<=0) return null;
      const progress = costume.id===246 || event.direction>0 ? event.progress : 1-event.progress;
      const exposure = progress*(frames-1), first = Math.floor(exposure), mix = exposure-first;
      const [x,y,w,h] = box;
      const cell = (frame:number) => <svg x={costume.x+x*costume.scale} y={costume.y+y*costume.scale}
        width={w*costume.scale} height={h*costume.scale} preserveAspectRatio="none" overflow="hidden"
        viewBox={`${frame%columns} ${lane*rowsPerTrack+Math.floor(frame/columns)} 1 1`}>
        <use href={'#'+sheet}/>
      </svg>;
      return <g key={name} data-badge-track={name} data-badge-frame={first}
        opacity={event.intensity*(.94+.06*event.variant)} style={{isolation:'isolate'}}>
        <g opacity={1-mix}>{cell(first)}</g>
        {mix>0&&<g opacity={mix} style={{mixBlendMode:'plus-lighter'}}>{cell(first+1)}</g>}
      </g>;
    })}
  </g>;
}
