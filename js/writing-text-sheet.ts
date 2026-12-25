/**
 * A reproducible, layered copybook line. Artwork is browser-shaped Unicode,
 * not a claim about the order in which a pen moved. InkPad on top must have
 * the identical viewBox; print consumes the same resolved TextLine object.
 */
export type TextKind='word'|'sentence'|'paragraph';
export type TextLineMode='model'|'trace'|'write';
export const TEXT_SHEET_VERSION='copyline-1';
export interface TextLine {
  readonly text:string;          // verbatim run, not normalized or respelled
  readonly after:string;         // original wrapping whitespace / hard break
  readonly key:string;           // storage identity includes content and font
  readonly index:number; readonly kind:TextKind;
  readonly width:number; readonly height:number; readonly x:number; readonly fontSize:number;
  readonly baseline:number; readonly headline:number; readonly midline:number;
  readonly fontFamily:string; readonly fontStyle:'handwriting'|'print';
  readonly minimumDisplayWidth:number; // optional sideways zoom for extreme unbreakable user text
}
type Face={family:string;id:string;style:'handwriting'|'print';headlineRatio:number};
const HAND='NW Copybook Kalam',PRINT='NW Copybook Noto';
const kinds:Record<TextKind,{height:number,size:number,baseline:number}>={
  word:{height:144,size:72,baseline:96},sentence:{height:106,size:51,baseline:71},paragraph:{height:98,size:47,baseline:65}
};
const WIDTH=480, INSET=19, AVAILABLE=WIDTH-2*INSET;
let loading:Promise<Face>|null=null;
function sheetFont():Promise<Face>{
  if(loading)return loading;
  async function load(name:string,file:string):Promise<boolean>{
    try{
      const font=new FontFace(name,'url('+JSON.stringify(new URL(file,import.meta.url).href)+')',{weight:'400',style:'normal'});
      await font.load();document.fonts.add(font);return font.status==='loaded';
    }catch{return false;}
  }
  loading=(async()=>{
    // Both local faces, with explicit readiness; do not measure a transient fallback.
    const [hand,print]=await Promise.all([load(HAND,'../assets/fonts/stroke-kalam/Kalam-Regular.ttf'),load(PRINT,'../assets/reading/type/noto-sans-devanagari.woff2')]);
    if(hand)return{family:print?'"'+HAND+'","'+PRINT+'"':'"'+HAND+'"',id:print?'kalam+noto':'kalam',style:'handwriting',headlineRatio:.63} as Face;
    if(print)return{family:'"'+PRINT+'"',id:'noto',style:'print',headlineRatio:.625} as Face;
    throw Error('The local writing-guide fonts could not be loaded.');
  })().catch(e=>{loading=null;throw e});
  return loading;
}
interface RawLine{text:string;after:string}
const onlyCloser=/^[।॥,.:;!?…%\)\]\}»›’”]+$/u, onlyOpener=/^[\(\[\{«‹‘“]+$/u;
// Never split a code point, consonant cluster, reph, re-ordered matra or joiner.
// Even an exceptionally long single word stays whole; authored whitespace is
// the only soft break opportunity (NBSP and narrow no-break space stay intact).
function wrapParagraph(part:string,accept:(s:string)=>boolean):RawLine[]{
  if(!part)return [{text:'',after:''}];
  let space='',leading='';const words:{space:string;text:string}[]=[];
  for(const atom of part.match(/[ \t]+|[^ \t]+/gu)||[]){
    if(/^[ \t]+$/u.test(atom)){space+=atom;continue;}
    const prev=words.at(-1);
    if(prev&&(onlyCloser.test(atom)||onlyOpener.test(prev.text))){prev.text+=space+atom;}
    else{if(!prev){leading=space;space=''}words.push({space,text:atom});}
    space='';
  }
  if(!words.length)return [{text:part,after:''}];
  const lines:RawLine[]=[];let current=leading+words[0].text;
  for(const next of words.slice(1)){
    const combined=current+next.space+next.text;
    if(!accept(combined)){lines.push({text:current,after:next.space});current=next.text;}
    else current=combined;
  }
  lines.push({text:current+space,after:''});return lines;
}
export async function planTextLines(text:string,kind:TextKind='sentence'):Promise<TextLine[]>{
  const face=await sheetFont(),g=kinds[kind],canvas=document.createElement('canvas');canvas.lang='ne';
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('Writing-guide measurement is unavailable.');
  ctx.direction='ltr';ctx.textAlign='left';ctx.textBaseline='alphabetic';ctx.fontKerning='normal';
  if('lang' in ctx)(ctx as CanvasRenderingContext2D&{lang:string}).lang='ne';
  const cache=new Map<string,{left:number,right:number,asc:number,desc:number}>();
  function measure(s:string){
    const found=cache.get(s);if(found)return found;
    // One shaped run; summing character widths would break conjuncts and matras.
    ctx!.font='400 100px '+face.family;
    const m=ctx!.measureText(s),result={left:Math.max(0,m.actualBoundingBoxLeft||0)/100,right:Math.max(m.width,m.actualBoundingBoxRight||0)/100,
      asc:Math.max(0,m.actualBoundingBoxAscent||0)/100,desc:Math.max(0,m.actualBoundingBoxDescent||0)/100};
    cache.set(s,result);return result;
  }
  const raw:RawLine[]=[];
  const parts=text.split(/(\r\n|[\r\n\u2028\u2029])/u);
  for(let i=0;i<parts.length;i+=2){
    const lines=wrapParagraph(parts[i],s=>{const m=measure(s);return (m.left+m.right)*g.size<=AVAILABLE-1});
    lines[lines.length-1].after+=parts[i+1]||'';raw.push(...lines);
  }
  return raw.map(({text:run,after},index)=>{
    const m=measure(run),span=m.left+m.right;
    // Fixed baseline across lines; fit actual black contours, not just advance.
    const max=Math.min(g.size,AVAILABLE/Math.max(.01,span),(g.baseline-7)/Math.max(.01,m.asc),(g.height-g.baseline-7)/Math.max(.01,m.desc));
    const size=Math.floor(max*100)/100;
    const x=kind==='word'?(WIDTH-span*size)/2+m.left*size:INSET+m.left*size;
    const headline=g.baseline-face.headlineRatio*size;
    return {text:run,after,index,kind,width:WIDTH,height:g.height,x,fontSize:size,baseline:g.baseline,headline,midline:(headline+g.baseline)/2,
      key:JSON.stringify([TEXT_SHEET_VERSION,face.id,kind,index,run]),fontStyle:face.style,fontFamily:face.family,
      minimumDisplayWidth:Math.ceil(24*WIDTH/Math.max(.01,size))};
  });
}
const NS='http://www.w3.org/2000/svg';
function node<K extends keyof SVGElementTagNameMap>(tag:K,attrs:Record<string,string|number>={}):SVGElementTagNameMap[K]{
  const el=document.createElementNS(NS,tag);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));return el;
}
export function renderTextLine(svg:SVGSVGElement,line:TextLine,mode:TextLineMode):void{
  svg.replaceChildren();svg.setAttribute('viewBox',`0 0 ${line.width} ${line.height}`);svg.setAttribute('preserveAspectRatio','xMidYMid meet');
  svg.setAttribute('lang','ne');svg.setAttribute('dir','ltr');svg.dataset.textSheet=TEXT_SHEET_VERSION;svg.dataset.lineMode=mode;
  const guides=node('g',{'aria-hidden':'true','pointer-events':'none'});
  for(const [role,y,color,dash] of [['headline',line.headline,'#bfcbd0',''],['midline',line.midline,'#d3dada','3 4'],['baseline',line.baseline,'#aab7bb','']] as const){
    const rule=node('line',{x1:8,y1:y,x2:line.width-8,y2:y,stroke:color,'stroke-width':.75,'data-guide':role});
    if(dash)rule.setAttribute('stroke-dasharray',dash);guides.append(rule);
  }
  svg.append(guides);
  if(mode==='write'||!line.text)return;
  const run=node('text',{x:line.x,y:line.baseline,lang:'ne','text-anchor':'start','dominant-baseline':'alphabetic','data-shaped-line':'',
    fill:mode==='trace'?'#aebac0':'#273945','pointer-events':'none'});
  // Inline family also survives the isolated print stylesheet; no letter spacing.
  run.style.fontFamily=line.fontFamily;run.style.fontWeight='400';run.style.fontStyle='normal';run.style.fontSize=line.fontSize+'px';
  run.style.fontKerning='normal';run.style.fontVariantLigatures='normal';run.style.letterSpacing='0';run.style.whiteSpace='pre';
  run.textContent=line.text;svg.append(run);
}
