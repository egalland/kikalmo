import sources from '../../../../../data/quiz-ghana-poster-sources.json';

const cards: ReadonlyArray<{key:string; imageUrl:string; href:string}> = sources;

type Parameters = {key:string; target:string};
export async function GET(_request: Request, context: {params:Promise<Parameters>}) {
  const {key, target} = await context.params;
  const card = cards.find(entry => entry.key === key);
  const address = target === 'apercu' ? card?.imageUrl : target === 'source' ? card?.href : undefined;
  if (!address || !URL.canParse(address)) return new Response(null, {status:404});
  const destination = new URL(address);
  if (destination.protocol !== 'https:' || destination.username || destination.password) {
    return new Response(null, {status:404});
  }
  return new Response(null, {status:302, headers:{
    Location:destination.href,
    'Referrer-Policy':'no-referrer',
    'X-Robots-Tag':'noindex',
  }});
}
