export const MAX_TEXT_BYTES=1024*1024;
export function decodeText(bytes){if(!(bytes instanceof Uint8Array))throw new TypeError('Expected bytes');if(bytes.byteLength>MAX_TEXT_BYTES)throw new RangeError('Text file exceeds 1 MiB');const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);if(text.includes('\0'))throw new Error('NUL is not supported');return text.replace(/\r\n|\r/g,'\n');}
// Same ECMAScript whitespace and CR/LF semantics as the original array-based counter.
export function textMetrics(text){
 if(typeof text!=='string')throw new TypeError('Expected text');
 let points=0,words=0,lines=1,inWord=false,previousCR=false;
 for(const ch of text){
  points++;
  if(/\s/u.test(ch))inWord=false;
  else if(!inWord){words++;inWord=true;}
  if(ch==='\r'||(ch==='\n'&&!previousCR))lines++;
  previousCR=ch==='\r';
 }
 return {points,words,lines};
}
export const MAX_LIVE_METRIC_UNITS=1048576,MAX_INSPECT_UNITS=128;
function byteLength(cp){return cp<=0x7f?1:cp<=0x7ff?2:cp<=0xffff?3:4;}
function category(ch){
 if(ch==='ৰ')return 'Assamese ra';
 if(ch==='ৱ')return 'Assamese wa';
 if(ch==='র')return 'Bengali ra';
 if(/\p{M}/u.test(ch))return 'Combining mark';
 if(/\p{Cf}/u.test(ch))return 'Format character';
 if(/\p{Cc}/u.test(ch))return 'Control character';
 if(/\s/u.test(ch))return 'Whitespace';
 if(/\p{L}/u.test(ch))return 'Letter';
 if(/\p{N}/u.test(ch))return 'Number';
 if(/\p{P}/u.test(ch))return 'Punctuation';
 if(/\p{S}/u.test(ch))return 'Symbol';
 return 'Other';
}
export function inspectSelection(text,start,end){
 if(typeof text!=='string'||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>text.length||end-start>MAX_INSPECT_UNITS)throw new RangeError('Select 1–128 UTF-16 units.');
 const selection=text.slice(start,end);
 if(/[\uD800-\uDFFF]/u.test(selection))throw new RangeError('Select complete Unicode code points.');
 let offset=start,bytes=0;const rows=[];
 for(const ch of selection){
  const cp=ch.codePointAt(0),length=byteLength(cp);
  rows.push({offset,code:'U+'+cp.toString(16).toUpperCase().padStart(4,'0'),units:ch.length,bytes:length,category:category(ch)});
  offset+=ch.length;bytes+=length;
 }
 return {start,end,units:end-start,points:rows.length,bytes,rows};
}

// Tab-memory undo/redo. Bound logical UTF-16 units, not physical JS heap usage.
export const MAX_HISTORY_STATES=40,MAX_HISTORY_UNITS=2*1024*1024;
function historySnapshot(value){
 if(!value||typeof value.text!=='string'||!Number.isSafeInteger(value.start)||!Number.isSafeInteger(value.end)||value.start<0||value.end<value.start||value.end>value.text.length||!['forward','backward','none'].includes(value.direction))throw new Error('Invalid history snapshot');
 if(value.text.length>MAX_LIVE_METRIC_UNITS)return null;
 return Object.freeze({text:value.text,start:value.start,end:value.end,direction:value.direction,...(value.layout?{layout:value.layout}:{})});
}
export function createDocumentHistory(initial){
 let current=historySnapshot(initial),past=[],future=[];
 const units=()=>[...past,...future,...(current?[current]:[])].reduce((sum,s)=>sum+s.text.length,0);
 function trim(){while(past.length+future.length>MAX_HISTORY_STATES||units()>MAX_HISTORY_UNITS){if(past.length)past.shift();else if(future.length)future.shift();else break;}}
 function reset(value){current=historySnapshot(value);past=[];future=[];}
 function sync(value){
  const next=historySnapshot(value);
  if(!next||!current||next.text!==current.text||next.layout!==current.layout){reset(value);return false;}
  current=next;return true;
 }
 function record(value,before){
  if(before)sync(before);
  const next=historySnapshot(value);
  if(!next||!current){reset(value);return;}
  if(next.text===current.text&&next.layout===current.layout){current=next;return;}
  past.push(current);future=[];current=next;trim();
 }
 function move(value,from,to){
  if(!sync(value)||!from.length)return null;
  to.push(current);current=from.pop();return current;
 }
 return Object.freeze({record,reset,undo:value=>move(value,past,future),redo:value=>move(value,future,past),
  state:()=>Object.freeze({canUndo:past.length>0,canRedo:future.length>0,tracked:current!==null,states:past.length+future.length,units:units()})});
}

// A conservative acknowledgement tracker: never infer a saved file from an export request.
// Identity tokens contain no document text, filesystem handle or persistent data.
export function createUnsavedTracker(){
 let revision=Object.freeze({}),acknowledged=revision;
 return Object.freeze({
  edited(){revision=Object.freeze({});},
  token:()=>revision,
  dirty:()=>revision!==acknowledged,
  acknowledge(token){if(token!==revision)return false;acknowledged=revision;return true;}
 });
}

// A document is plain editor text plus an immutable layout. Offsets use the
// textarea's UTF-16 coordinates. The preview and Word exporter share one model.
export const PAGE_DEFAULTS=Object.freeze({margin:20,header:'',footer:'',numbers:false,
 runs:Object.freeze([]),blocks:Object.freeze({})});
export const PAGE_FONTS=Object.freeze({sans:'Noto Sans Bengali',serif:'Noto Serif Bengali',system:'Nirmala UI'});
export const PAGE_SIZES=Object.freeze([10,11,12,14,16,18,20,24,28,32]);
const kinds=['body','heading','bullets','numbers','table'],alignments=['left','center','right','justify'];
const maxRuns=1024,maxBlocks=4096;
function immutablePage(base,changes){
 const page={...(base||PAGE_DEFAULTS),...changes};
 if(page.runs.length>maxRuns||Object.keys(page.blocks).length>maxBlocks)throw new RangeError('Too many styles. Clear some formatting first.');
 return Object.freeze(page);
}
export function pageSettings(base,options){
 for(const [key,value] of Object.entries(options)){
  if(key==='numbers'&&typeof value==='boolean')continue;
  if(key==='margin'&&[15,20,25,30].includes(value))continue;
  if((key==='header'||key==='footer')&&typeof value==='string'&&value.length<=60&&
     !/[\x00-\x1f\ud800-\udfff\ufffe\uffff]/u.test(value))continue;
  throw new RangeError('Check page settings and keep header and footer to 60 characters each.');
 }
 return immutablePage(base,options);
}
function selection(text,start,end){
 if(typeof text!=='string'||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<start||end>text.length)
  throw new RangeError('Invalid selection.');
 if(text.length>65536||text.split('\n').length>maxBlocks)throw new RangeError('Layout supports 65,536 UTF-16 units and 4,096 paragraphs.');
}
function clusters(text){
 if(typeof Intl.Segmenter!=='function')throw new Error('This browser cannot safely split combined letters.');
 return new Intl.Segmenter('as',{granularity:'grapheme'}).segment(text);
}
function compact(runs){
 const merged=[];
 for(const r of runs){
  if(r.start>=r.end||!Object.keys(r.style).length)continue;
  const last=merged.at(-1);
  if(last&&last.end===r.start&&['bold','italic','underline','highlight','size','font'].every(k=>last.style[k]===r.style[k]))last.end=r.end;
  else merged.push({start:r.start,end:r.end,style:Object.freeze(r.style)});
 }
 return Object.freeze(merged.map(Object.freeze));
}
export function formatSelection(base,text,start,end,key,value){
 selection(text,start,end);
 if(start===end)throw new RangeError('Select text in the editor first.');
 const toggle=['bold','italic','underline','highlight'].includes(key);
 if(!(toggle||key==='clear'||(key==='size'&&PAGE_SIZES.includes(value))||
      (key==='font'&&Object.hasOwn(PAGE_FONTS,value))))throw new RangeError('Unsupported text style.');
 const segments=clusters(text);
 start=segments.containing(start).index;
 const tail=segments.containing(end-1);end=tail.index+tail.segment.length;
 const runs=base?.runs||[],points=new Set([start,end]);
 for(const run of runs){points.add(run.start);points.add(run.end);}
 const edges=[...points].sort((a,b)=>a-b),pieces=[];
 let i=0;
 for(let j=1;j<edges.length;j++){
  const a=edges[j-1],b=edges[j];
  while(runs[i]&&runs[i].end<=a)i++;
  const style=runs[i]&&runs[i].start<=a?runs[i].style:{};
  pieces.push({start:a,end:b,style,selected:a>=start&&b<=end});
 }
 const remove=toggle&&pieces.every(p=>!p.selected||p.style[key]);
 for(const part of pieces)if(part.selected){
  part.style=key==='clear'?{}:{...part.style};
  if(remove)delete part.style[key];
  else if(key!=='clear')part.style[key]=toggle?true:value;
 }
 return immutablePage(base,{runs:compact(pieces)});
}
function lineNumber(text,at){return text.slice(0,at).split('\n').length-1;}
export function formatParagraphs(base,text,start,end,key,value){
 selection(text,start,end);
 if(!((key==='kind'&&kinds.includes(value))||(key==='align'&&alignments.includes(value))||key==='breakBefore'))
  throw new RangeError('Unsupported paragraph style.');
 const first=lineNumber(text,start),last=lineNumber(text,Math.max(start,end-1));
 const blocks={...base?.blocks};
 for(let i=first;i<=last;i++){
  const block={...blocks[i]};
  if(key==='breakBefore'){
   if(!i)throw new RangeError('Choose a paragraph after the first one.');
   block.breakBefore=!block.breakBefore;
  }else block[key]=value;
  blocks[i]=Object.freeze(block);
  if(key==='breakBefore')break;
 }
 return immutablePage(base,{blocks:Object.freeze(blocks)});
}

// Relocate existing ranges across a text edit. A replacement takes the first
// affected style. A plain insertion inside a run extends that run.
function moveRanges(runs,edits){
 let offset=0,index=0;
 function translate(position,isEnd){
  while(index<edits.length&&edits[index].end<=position){
   const e=edits[index];
   if(e.end===position&&e.start===position&&isEnd)break;
   offset+=e.length-(e.end-e.start);index++;
  }
  const e=edits[index];
  if(e&&position>e.start&&position<e.end)return offset+e.start+e.length;
  return position+offset;
 }
 return compact(runs.map(r=>({start:translate(r.start,false),end:translate(r.end,true),style:r.style})));
}
export function moveLayout(base,before,after,selectionBefore=null,replace=null){
 if(!base||before===after||(!base.runs.length&&!Object.keys(base.blocks).length))return base;
 if(!after)return immutablePage(base,{runs:PAGE_DEFAULTS.runs,blocks:PAGE_DEFAULTS.blocks});
 let start=0,a=before.length,b=after.length;
 const hint=selectionBefore?.text===before?selectionBefore:null;
 let left=hint?.start,right=hint?.end;
 if(hint&&left===right&&a>b&&hint.inputType?.endsWith('Backward'))left=Math.max(0,left-(a-b));
 if(hint&&right+(b-a)>=left&&after.startsWith(before.slice(0,left))&&after.endsWith(before.slice(right))){
  start=left;b=right+(b-a);a=right;
 }else{
  while(start<a&&start<b&&before[start]===after[start])start++;
  while(a>start&&b>start&&before[a-1]===after[b-1]){a--;b--;}
 }
 let edits=[{start,end:a,length:b-start}];
 if(replace&&replace.term&&!/[\r\n]/u.test(replace.term+replace.value)){
  edits=[];
  for(let p=before.indexOf(replace.term);p!==-1;p=before.indexOf(replace.term,p+replace.term.length))
   edits.push({start:p,end:p+replace.term.length,length:replace.value.length});
 }
 let runs=moveRanges(base.runs,edits);
 if(runs.length&&after.length<=65536&&typeof Intl.Segmenter==='function'){
  // Combining marks typed at a style boundary belong to the previous letter.
  const seg=clusters(after);
  const edge=pos=>{
   if(!pos||pos===after.length)return pos;
   const g=seg.containing(pos);
   return g.index===pos?pos:g.index+g.segment.length;
  };
  runs=compact(runs.map(r=>({start:edge(r.start),end:edge(r.end),style:r.style})));
 }
 let blocks=base.blocks;
 if(!replace&&Object.keys(blocks).length&&(before.slice(start,a).includes('\n')||after.slice(start,b).includes('\n'))){
  const first=lineNumber(before,start),last=lineNumber(before,a),to=lineNumber(after,b);
  const shifted={};
  for(const [key,block] of Object.entries(blocks)){
   const line=Number(key);
   if(line<first)shifted[line]=block;
   if(line>last)shifted[line+to-last]=block;
  }
  if(blocks[first])shifted[first]=blocks[first];
  if(start===0||before[start-1]==='\n'){
   if(after[b-1]==='\n'&&before[a]!==undefined&&blocks[last])shifted[to]=blocks[last];
   if(a>start&&before[a-1]==='\n'&&b===start){
    if(blocks[last])shifted[first]=blocks[last];else delete shifted[first];
   }
  }
  blocks=Object.freeze(shifted);
 }
 return immutablePage(base,{runs,blocks});
}

export function documentBlocks(text,layout){
 selection(text,0,0);
 const page=layout||PAGE_DEFAULTS,lines=text.split('\n');
 let pos=0,index=0,number=0;
 function fragments(cell){
  const parts=[],end=pos+cell.length;
  while(pos<end){
   while(page.runs[index]?.end<=pos)index++;
   const run=page.runs[index],active=run&&run.start<=pos;
   const stop=Math.min(end,active?run.end:run?.start??end);
   if(stop<=pos)throw new RangeError('Invalid formatting range.');
   parts.push({text:text.slice(pos,stop),style:active?run.style:{}});
   pos=stop;
  }
  pos++;
  return parts;
 }
 return lines.map((line,i)=>{
  const {kind='body',align='left',breakBefore=false}=page.blocks[i]||{};
  const columns=kind==='table'?line.split('\t'):[line];
  if(kind==='table'&&(columns.length<2||columns.length>6))throw new RangeError('Table row '+(i+1)+' needs 2 to 6 tab-separated cells.');
  number=kind==='numbers'?number+1:0;
  return {kind,align,breakBefore:i>0&&breakBefore,prefix:number?number+'. ':kind==='bullets'?'• ':'',cells:columns.map(fragments)};
 });
}

// Portable, opt-in file. Only the current document can leave through this path.
// Treat every imported layout as untrusted and reconstruct a closed schema.
function exactKeys(obj,keys){
 return obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&
  keys.every(k=>Object.hasOwn(obj,k));
}
function checkedProject(record){
 const invalid=()=>{throw new Error('Invalid or unsupported writing project.');};
 if(!exactKeys(record,['format','text','layout'])||record.format!=='language-platform/1')invalid();
 const {text,layout:p}=record;
 if(typeof text!=='string'||/[\x00\r\ud800-\udfff]/u.test(text))invalid();
 selection(text,0,0);
 if(p===null)return {text,layout:null};
 if(!exactKeys(p,['header','footer','numbers','margin','blocks','runs'])||!Array.isArray(p.runs)||
  p.runs.length>maxRuns||!p.blocks||typeof p.blocks!=='object'||Array.isArray(p.blocks))invalid();
 const settings=pageSettings(null,{header:p.header,footer:p.footer,numbers:p.numbers,margin:p.margin});
 let previous=0;
 const segments=p.runs.length?clusters(text):null;
 const atBoundary=n=>n===text.length||segments.containing(n)?.index===n;
 const runs=p.runs.map(r=>{
  if(!exactKeys(r,['start','end','style'])||!Number.isInteger(r.start)||!Number.isInteger(r.end)||
   r.start<previous||r.end<=r.start||r.end>text.length||!atBoundary(r.start)||!atBoundary(r.end))invalid();
  previous=r.end;
  if(!r.style||typeof r.style!=='object'||Array.isArray(r.style)||!Object.keys(r.style).length)invalid();
  for(const [k,v] of Object.entries(r.style)){
   if(['bold','italic','underline','highlight'].includes(k)&&v===true)continue;
   if(k==='size'&&PAGE_SIZES.includes(v))continue;
   if(k==='font'&&typeof v==='string'&&Object.hasOwn(PAGE_FONTS,v))continue;
   invalid();
  }
  return {start:r.start,end:r.end,style:{...r.style}};
 });
 const count=text.split('\n').length,blocks={};
 for(const [key,block] of Object.entries(p.blocks)){
  if(!/^(0|[1-9][0-9]{0,3})$/.test(key)||Number(key)>=count||!block||typeof block!=='object'||Array.isArray(block))invalid();
  for(const [k,v] of Object.entries(block)){
   if(k==='align'&&alignments.includes(v))continue;
   if(k==='kind'&&kinds.includes(v))continue;
   if(k==='breakBefore'&&typeof v==='boolean')continue;
   invalid();
  }
  blocks[key]=Object.freeze({...block});
 }
 const layout=immutablePage(settings,{runs:compact(runs),blocks:Object.freeze(blocks)});
 documentBlocks(text,layout);
 return {text,layout};
}
export function saveProject(text,layout){
 const record={format:'language-platform/1',text,layout};
 checkedProject(record);
 const bytes=new TextEncoder().encode(JSON.stringify(record));
 if(bytes.length>MAX_TEXT_BYTES)throw new RangeError('Writing project exceeds 1 MiB.');
 return bytes;
}
export function openProject(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.length>MAX_TEXT_BYTES)throw new Error('Invalid writing project size.');
 const data=new TextDecoder('utf-8',{fatal:true}).decode(bytes);
 return checkedProject(JSON.parse(data));
}
