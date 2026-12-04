import type {costumePlacement} from '../../lib/costumes';

type Costume=NonNullable<ReturnType<typeof costumePlacement>>;

// Coordinates in the original 1024 px artwork. Keep the two wizards' own curls,
// but attach them to the same local frame as the player's nose and smile.
const curls:Partial<Record<number,{box:string;outline:string;chin:string;beard:string}>>={
 103:{
  box:'350 544 319 76',
  outline:'M352 561 C411 586 428 517 510 568 C580 517 612 588 666 561 C636 648 555 601 510 591 C456 603 386 644 352 561Z',
  chin:'M352 557 Q380 568 409 540 Q506 584 605 540 Q638 564 666 557 L650 602 Q614 644 562 625 Q511 617 461 625 Q403 644 364 601Z',
  beard:'432 695 151 49',
 },
 111:{
  box:'339 554 315 75',
  outline:'M340 618 C384 584 419 541 495 569 C568 546 599 590 652 614 C591 641 534 610 495 594 C455 620 384 634 340 618Z',
  chin:'M335 617 Q378 576 408 560 Q496 576 582 561 Q634 590 657 617 Q624 664 567 673 Q496 685 416 671 Q356 650 335 617Z',
  beard:'355 629 285 49',
 },
};

// The other beards use the wardrobe's wool moustache, dyed to match their yarn.
const yarn={
 snow:['0 .32 .62 .91 1','0 .30 .59 .87 .99','0 .29 .56 .82 .97'],
 copper:['0 .15 .32 .62 .97','0 .03 .07 .18 .48','0 .01 .01 .04 .21'],
 chestnut:['0 .08 .17 .33 .62','0 .03 .07 .15 .35','0 .02 .03 .07 .20'],
};
const wool:Partial<Record<number,{width:number;height:number;shade:keyof typeof yarn}>>={
 50:{width:98,height:26,shade:'snow'},
 92:{width:94,height:25,shade:'snow'},
 102:{width:96,height:27,shade:'chestnut'},
 113:{width:105,height:26,shade:'copper'},
};

export function CostumeMoustache({costume:c,id}:{costume:Costume;id:string}){
 const curl=curls[c.id],thread=wool[c.id];
 if(!curl&&!thread)return null;
 const width=thread?.width??110,height=thread?.height??25;
 const crop=id+'-whiskers',tint=id+'-whisker-tint';
 return <g data-costume-moustache={c.id}>
  {curl?<svg x={128-width/2} y={148-height/2} width={width} height={height} viewBox={curl.box} preserveAspectRatio="none" overflow="hidden">
   <defs><clipPath id={crop}><path d={curl.outline}/></clipPath></defs>
   <image href={c.url} width={c.width} height={c.height} clipPath={'url(#'+crop+')'}/>
  </svg>:thread&&<>
   <defs><filter id={tint} colorInterpolationFilters="sRGB">
    <feColorMatrix type="saturate" values="0"/>
    <feComponentTransfer>
     <feFuncR type="table" tableValues={yarn[thread.shade][0]}/>
     <feFuncG type="table" tableValues={yarn[thread.shade][1]}/>
     <feFuncB type="table" tableValues={yarn[thread.shade][2]}/>
    </feComponentTransfer>
   </filter></defs>
   <svg x={128-width/2} y={147-height/2} width={width} height={height} viewBox="1362 385 93 33" preserveAspectRatio="none" overflow="hidden" filter={'url(#'+tint+')'}>
    <image href="/puppets/parts.webp?v=5" width="1792" height="768"/>
   </svg>
  </>}
 </g>;
}

// Continue the vertical beard locks through the vacated chin region. The
// original silhouette, clothing, jewelry and face aperture stay registered.
export function BeardInfill({costume:c,id}:{costume:Costume;id:string}){
 const curl=curls[c.id];
 if(!curl)return null;
 const clip=id+'-beard',fade=clip+'-fade';
 const archmage=c.id===103;
 return <g data-beard-infill={c.id} transform={`translate(${c.x} ${c.y}) scale(${c.scale})`}>
  <defs>
   <linearGradient id={fade} x1="0" x2="0" y1={archmage?600:618} y2={archmage?629:672} gradientUnits="userSpaceOnUse">
    <stop stopColor="white"/><stop offset="1" stopColor="white" stopOpacity="0"/>
   </linearGradient>
   <mask id={clip} maskUnits="userSpaceOnUse" x={330} y={530} width={350} height={150}>
    <path fill={'url(#'+fade+')'} d={curl.chin}/>
   </mask>
  </defs>
  <g mask={'url(#'+clip+')'}>
   <svg x={330} y={archmage?536:554} width={350} height={archmage?96:124} viewBox={curl.beard} preserveAspectRatio="none" overflow="hidden">
    <image href={c.url} width={c.width} height={c.height}/>
   </svg>
  </g>
 </g>;
}
