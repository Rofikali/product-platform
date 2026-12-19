import bankAdapterSource from '../config/bank-adapter.json' with {type:'json'}
// A deliberately narrow, non-executable configuration compiler for the first view.
export type ProfileId = 'SHG' | 'VO'
export const fieldIds = ['date','particulars','party','reference','receipt','payment','balance','bankReceipt','bankPayment','bankBalance'] as const
export type FieldId = typeof fieldIds[number]
type Label = Readonly<{en:string;as:string}>
type Field = Label & Readonly<{id:FieldId}>
type Profile = Label & Readonly<{id:ProfileId;partyLabel:string}>
export const registerIds=['meetingDate','particulars','ledgerFolio','reference','cash','bank','total'] as const
export type RegisterId=typeof registerIds[number]
export type RegisterSide='receipt'|'payment'
type RegisterConfig=Readonly<{status:'provisional-training';columns:readonly (Label & {id:RegisterId})[];sides:Readonly<Record<RegisterSide,Label & {reference:Label}>>}>
const mappingFields=['date','kind','amount','party','reference','meetingDate','ledgerFolio'] as const
const mappingKinds=['savings','principal','interest','loan','deposit','withdrawal','expense','bank-expense','savings-refund','bank-savings-refund','bank-savings','bank-principal','bank-interest','bank-loan'] as const
type MappingField=typeof mappingFields[number]
type MappingKind=typeof mappingKinds[number]
const accountIds=['cash','bank','loan','savings','interest','expense','fund'] as const
type AccountId=typeof accountIds[number]
type BookLabels=Readonly<{accounts:Readonly<Record<AccountId,Label>>;kinds:Readonly<Record<MappingKind,Label>>}>
// Fixed, provisional migration defaults for existing v1 configurations only.
const v1Labels:BookLabels={
  "accounts": {
    "cash": {
      "en": "Cash",
      "as": "নগদ ধন"
    },
    "bank": {
      "en": "Bank",
      "as": "বেংক"
    },
    "loan": {
      "en": "Loan receivable",
      "as": "আদায় কৰিবলগীয়া ঋণ"
    },
    "savings": {
      "en": "Member / SHG savings",
      "as": "সদস্য / গোটৰ সঞ্চয়"
    },
    "interest": {
      "en": "Interest income",
      "as": "সুতৰ আয়"
    },
    "expense": {
      "en": "Expense",
      "as": "খৰচ"
    },
    "fund": {
      "en": "Opening own fund",
      "as": "প্ৰাৰম্ভিক নিজা পুঁজি"
    }
  },
  "kinds": {
    "savings": {
      "en": "Savings",
      "as": "সঞ্চয়"
    },
    "principal": {
      "en": "Loan principal recovery",
      "as": "ঋণৰ মূলধন আদায়"
    },
    "interest": {
      "en": "Interest received",
      "as": "সুত আদায়"
    },
    "loan": {
      "en": "Loan disbursed",
      "as": "ঋণ প্ৰদান"
    },
    "deposit": {
      "en": "Cash deposited to bank",
      "as": "বেংকত নগদ জমা"
    },
    "withdrawal": {
      "en": "Cash withdrawn from bank",
      "as": "বেংকৰ পৰা নগদ উত্তোলন"
    },
    "expense": {
      "en": "Expense",
      "as": "খৰচ"
    },
    "bank-expense": {
      "en": "Bank-paid expense / charge",
      "as": "বেংকৰ জৰিয়তে খৰচ / মাচুল"
    },
    "savings-refund": {
      "en": "Savings repaid in cash",
      "as": "নগদে সঞ্চয় ঘূৰাই দিয়া"
    },
    "bank-savings-refund": {
      "en": "Savings repaid through bank",
      "as": "বেংকৰ জৰিয়তে সঞ্চয় ঘূৰাই দিয়া"
    },
    "bank-savings": {
      "en": "Savings received through bank",
      "as": "বেংকৰ জৰিয়তে সঞ্চয় জমা"
    },
    "bank-principal": {
      "en": "Loan principal recovered through bank",
      "as": "বেংকৰ জৰিয়তে ঋণৰ মূলধন আদায়"
    },
    "bank-interest": {
      "en": "Interest received through bank",
      "as": "বেংকৰ জৰিয়তে সুত আদায়"
    },
    "bank-loan": {
      "en": "Loan disbursed through bank",
      "as": "বেংকৰ জৰিয়তে ঋণ প্ৰদান"
    }
  }
}
type OcrMapping=Readonly<{fields:Readonly<Record<MappingField,readonly string[]>>;kinds:Readonly<Record<MappingKind,readonly string[]>>;tableColumns:readonly Readonly<{id:MappingField;end:number}>[]}>
export type BookConfig = Readonly<{version:2;labels:BookLabels;profiles:readonly Profile[];fields:readonly Field[];columns:readonly FieldId[];register:RegisterConfig;ocrMapping:OcrMapping}>
function fail():never { throw new Error('INVALID_BOOK_CONFIG') }
function obj(x:unknown,keys:string[]):Record<string,unknown>{
  if(!x||typeof x!=='object'||Array.isArray(x)||![Object.prototype,null].includes(Object.getPrototypeOf(x)))return fail()
  const actual=Reflect.ownKeys(x)
  if(actual.length!==keys.length||!actual.every(k=>typeof k==='string'&&keys.includes(k)))return fail()
  for(const key of keys){const d=Object.getOwnPropertyDescriptor(x,key);if(!d||!d.enumerable||!('value' in d))return fail()}
  return x as Record<string,unknown>
}
function label(x:unknown):string{
  if(typeof x!=='string'||!x.trim()||x.length>120||/[\u0000-\u001f\u007f]/.test(x))return fail()
  return x
}
export function compileBookConfig(input:unknown):BookConfig{
  // Dispatch only on a plain own data property; never invoke a getter.
  if(!input||typeof input!=='object'||Array.isArray(input))return fail()
  const version=Object.getOwnPropertyDescriptor(input,'version')
  if(!version||!('value' in version)||(version.value!==1&&version.value!==2))return fail()
  const keys=['version','profiles','fields','columns','register','ocrMapping']
  const r=obj(input,version.value===1?keys:[...keys,'labels'])
  const rawLabels=obj(version.value===1?v1Labels:r.labels,['accounts','kinds'])
  const compileLabels=<K extends string>(input:unknown,ids:readonly K[]):Readonly<Record<K,Label>>=>{
    const raw=obj(input,[...ids]),result={} as Record<K,Label>
    for(const id of ids){const l=obj(raw[id],['en','as']);result[id]=Object.freeze({en:label(l.en),as:label(l.as)})}
    return Object.freeze(result)
  }
  const labels=Object.freeze({accounts:compileLabels(rawLabels.accounts,accountIds),kinds:compileLabels(rawLabels.kinds,mappingKinds)})
  if(!Array.isArray(r.profiles)||r.profiles.length!==2||!Array.isArray(r.fields)||r.fields.length!==fieldIds.length||!Array.isArray(r.columns)||r.columns.length!==fieldIds.length)return fail()
  const profiles=r.profiles.map(x=>{
    const p=obj(x,['id','en','as','partyLabel'])
    if(p.id!=='SHG'&&p.id!=='VO')return fail()
    return Object.freeze({id:p.id,en:label(p.en),as:label(p.as),partyLabel:label(p.partyLabel)})
  })
  const fields=r.fields.map(x=>{
    const f=obj(x,['id','en','as'])
    if(!fieldIds.includes(f.id as FieldId))return fail()
    return Object.freeze({id:f.id as FieldId,en:label(f.en),as:label(f.as)})
  })
  const columns=r.columns.map(x=>{if(!fieldIds.includes(x as FieldId))return fail();return x as FieldId})
  if(new Set(profiles.map(p=>p.id)).size!==2||new Set(fields.map(f=>f.id)).size!==fieldIds.length||new Set(columns).size!==fieldIds.length)return fail()
  const reg=obj(r.register,['status','columns','sides'])
  if(reg.status!=='provisional-training'||!Array.isArray(reg.columns)||reg.columns.length!==registerIds.length)return fail()
  const registerColumns=reg.columns.map(x=>{const f=obj(x,['id','en','as']);if(!registerIds.includes(f.id as RegisterId))return fail();return Object.freeze({id:f.id as RegisterId,en:label(f.en),as:label(f.as)})})
  if(new Set(registerColumns.map(c=>c.id)).size!==registerIds.length)return fail()
  const sides=obj(reg.sides,['receipt','payment'])
  const side=(v:unknown)=>{const t=obj(v,['en','as','reference']);const ref=obj(t.reference,['en','as']);return Object.freeze({en:label(t.en),as:label(t.as),reference:Object.freeze({en:label(ref.en),as:label(ref.as)})})}
  const register=Object.freeze({status:'provisional-training' as const,columns:Object.freeze(registerColumns),sides:Object.freeze({receipt:side(sides.receipt),payment:side(sides.payment)})})
  const mapping=obj(r.ocrMapping,['fields','kinds','tableColumns'])
  const aliases=<K extends string>(input:unknown,keys:readonly K[]):Readonly<Record<K,readonly string[]>>=>{
    const raw=obj(input,[...keys]),seen=new Set<string>(),result={} as Record<K,readonly string[]>
    for(const key of keys){
      const list=raw[key]
      if(!Array.isArray(list)||list.length<1||list.length>12)return fail()
      result[key]=Object.freeze(list.map(x=>{
        const value=label(x)
        if(value.includes(':')||value.includes('：'))return fail()
        const normalized=aliasKey(value)
        if(seen.has(normalized))return fail()
        seen.add(normalized);return value
      }))
    }
    return Object.freeze(result)
  }
  if(!Array.isArray(mapping.tableColumns)||mapping.tableColumns.length<4||mapping.tableColumns.length>7)return fail()
  let prior=0
  const tableColumns=mapping.tableColumns.map(x=>{
    const c=obj(x,['id','end'])
    if(!mappingFields.includes(c.id as MappingField)||typeof c.end!=='number'||!Number.isInteger(c.end)||c.end-prior<20||c.end>1000)return fail()
    prior=c.end;return Object.freeze({id:c.id as MappingField,end:c.end})
  })
  const tableIds=tableColumns.map(c=>c.id)
  if(prior!==1000||new Set(tableIds).size!==tableIds.length||!(['date','kind','amount','reference'] as const).every(k=>tableIds.includes(k)))return fail()
  const ocrMapping=Object.freeze({fields:aliases(mapping.fields,mappingFields),kinds:aliases(mapping.kinds,mappingKinds),tableColumns:Object.freeze(tableColumns)})
  return Object.freeze({version:2,labels,profiles:Object.freeze(profiles),fields:Object.freeze(fields),columns:Object.freeze(columns),register,ocrMapping})
}

function aliasKey(text:string){return text.normalize('NFC').trim().toLowerCase()}
function digits(text:string){return text.replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c)))}
// Only the declared YYYY-MM-DD order; insert separators without changing digits.
export function formatIsoDateCandidate(raw:string):string{
 const value=digits(raw.normalize('NFC').trim())
 const match=/^(\d{4})-?(\d{2})-?(\d{2})$/.exec(value)
 if(!match)throw Error('OCR_MAPPING_DATE')
 const canonical=match.slice(1).join('-')
 if(!Number.isFinite(Date.parse(canonical+'T00:00:00Z'))||new Date(canonical+'T00:00:00Z').toISOString().slice(0,10)!==canonical)throw Error('OCR_MAPPING_DATE')
 return canonical
}
export type MappedDraft=Readonly<{date:string;kind:MappingKind;amount:string;reference:string;party?:string;meetingDate?:string;ledgerFolio?:string}>
// Only explicit, labelled, single-transaction text. Never infer missing fields.
export function mapOcrDraft(config:BookConfig,text:string,profile:ProfileId):MappedDraft{
 const reject=(code:string):never=>{throw Error(code)}
 if(typeof text!=='string'||text.length>4096||!text.trim())return reject('OCR_MAPPING_LIMIT')
 const lines=text.split(/\r?\n/).filter(x=>x.trim())
 if(lines.length>mappingFields.length)return reject('OCR_MAPPING_LIMIT')
 const fields=new Map<MappingField,string>()
 for(const line of lines){
   const match=/^([^:：]+)[:：]\s*(.+)$/.exec(line.trim())
   if(!match||match[1]===undefined||match[2]===undefined)return reject('OCR_MAPPING_LABEL_REQUIRED')
   const key=mappingFields.find(k=>config.ocrMapping.fields[k].some(a=>aliasKey(a)===aliasKey(match[1]!)))
   if(!key||fields.has(key))return reject('OCR_MAPPING_UNKNOWN_OR_DUPLICATE_FIELD')
   const value=match[2].trim()
   if(!value||value.length>120||/[\u0000-\u001f\u007f]/.test(value))return reject('OCR_MAPPING_INVALID_VALUE')
   fields.set(key,value)
 }
 const required=(key:MappingField)=>fields.get(key)??reject('OCR_MAPPING_MISSING_FIELD')
 const iso=(value:string)=>{
   const d=digits(value)
   if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d+'T00:00:00Z'))||new Date(d+'T00:00:00Z').toISOString().slice(0,10)!==d)return reject('OCR_MAPPING_DATE')
   return d
 }
 const date=iso(required('date')),amount=digits(required('amount')),reference=required('reference'),rawKind=aliasKey(required('kind'))
 const kind=mappingKinds.find(k=>config.ocrMapping.kinds[k].some(a=>aliasKey(a)===rawKind))
 if(!kind)return reject('OCR_MAPPING_KIND')
 if(!/^\d{1,10}(?:\.\d{1,2})?$/.test(amount)||Number(amount)<=0)return reject('OCR_MAPPING_AMOUNT')
 const needsParty=['savings','principal','interest','loan','savings-refund','bank-savings-refund','bank-savings','bank-principal','bank-interest','bank-loan'].includes(kind),party=fields.has('party')?digits(required('party')):undefined
 if(needsParty?(!party||!(profile==='SHG'?/^M[0-9]+$/:/^SHG[0-9]+$/).test(party)):party!==undefined)return reject('OCR_MAPPING_PARTY')
 const meetingDate=fields.has('meetingDate')?iso(required('meetingDate')):undefined
 if(meetingDate&&meetingDate<date)return reject('OCR_MAPPING_DATE')
 const ledgerFolio=fields.get('ledgerFolio')
 return Object.freeze({date,kind,amount,reference,...(party!==undefined?{party}:{}),...(meetingDate!==undefined?{meetingDate}:{}),...(ledgerFolio!==undefined?{ledgerFolio}:{})})
}

// Explicit tabular transcription only: delimiter is a literal tab, not guessed whitespace.
export function mapOcrTable(config:BookConfig,text:string,profile:ProfileId):readonly MappedDraft[]{
 const reject=(code:string):never=>{throw Error(code)}
 if(typeof text!=='string'||text.length>40000)return reject('OCR_TABLE_LIMIT')
 const rows=text.replace(/(?:\r?\n)+$/,'').split(/\r?\n/)
 if(rows.length<2||rows.length>51)return reject('OCR_TABLE_LIMIT')
 const header=rows[0]!.split('\t').map(x=>x.trim())
 if(header.length<4||header.length>mappingFields.length)return reject('OCR_TABLE_HEADER')
 const keys=header.map(h=>mappingFields.find(k=>config.ocrMapping.fields[k].some(a=>aliasKey(a)===aliasKey(h))))
 if(keys.some(k=>!k)||new Set(keys).size!==keys.length||!(['date','kind','amount','reference'] as const).every(k=>keys.includes(k)))return reject('OCR_TABLE_HEADER')
 const result:MappedDraft[]=[]
 for(const row of rows.slice(1)){
   const cells=row.split('\t')
   if(cells.length!==header.length)return reject('OCR_TABLE_COLUMNS')
   const labeled=cells.flatMap((value,i)=>{
     const key=keys[i]!
     if(!value.trim()&&['party','meetingDate','ledgerFolio'].includes(key))return []
     return [header[i]+': '+value]
   }).join('\n')
   result.push(mapOcrDraft(config,labeled,profile))
 }
 return Object.freeze(result)
}

type OcrWord=Readonly<{left:number;top:number;width:number;height:number;confidence:number;text:string}>
// Constrained single-line printed tables: configured normalized column edges,
// word bounding boxes from Tesseract TSV, and an explicit matching header.
export type CellRegion=Readonly<{left:number;top:number;width:number;height:number}>
export function extractConfiguredTable(config:BookConfig,tsv:string,width:number,height:number):Readonly<{text:string;rows:number;minimumConfidence:number;regions:readonly (readonly CellRegion[])[]}>{
 const reject=(code:string):never=>{throw Error(code)}
 if(typeof tsv!=='string'||tsv.length>1000000||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096)return reject('OCR_GEOMETRY_LIMIT')
 const lines=tsv.replace(/(?:\r?\n)+$/,'').split(/\r?\n/)
 const header='level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext'
 // Tesseract API TSV has no CLI renderer header. Accept both exact forms.
 if(lines[0]===header)lines.shift()
 if(!lines.length||lines.length>5000)return reject('OCR_GEOMETRY_FORMAT')
 const words:OcrWord[]=[]
 for(const line of lines){
   const parts=line.split('\t')
   if(parts.length!==12||!['1','2','3','4','5'].includes(parts[0]??'')||parts[1]!=='1')return reject('OCR_GEOMETRY_FORMAT')
   if(parts.slice(1,10).some(x=>!/^\d+$/.test(x)))return reject('OCR_GEOMETRY_FORMAT')
   if(parts[0]!=='5')continue
   const [left,top,w,h,confidence]=parts.slice(6,11).map(Number)
   const text=parts[11]??''
   if(left===undefined||top===undefined||w===undefined||h===undefined||confidence===undefined||!Number.isInteger(left)||!Number.isInteger(top)||!Number.isInteger(w)||!Number.isInteger(h)||left<0||top<0||w<1||h<1||left+w>width||top+h>height||!Number.isFinite(confidence)||confidence<0||confidence>100||!text.trim()||text.length>120||/[\u0000-\u001f\u007f]/.test(text))return reject('OCR_GEOMETRY_WORD')
   words.push({left,top,width:w,height:h,confidence,text:text.trim()})
 }
 if(words.length<8||words.length>1000)return reject('OCR_GEOMETRY_LIMIT')
 const center=(w:OcrWord)=>w.top+w.height/2
 words.sort((a,b)=>center(a)-center(b)||a.left-b.left)
 const groups:{anchor:OcrWord;words:OcrWord[]}[]=[]
 for(const word of words){
   const matches=groups.filter(g=>Math.abs(center(g.anchor)-center(word))<=Math.min(g.anchor.height,word.height)*0.65)
   if(matches.length>1)return reject('OCR_GEOMETRY_AMBIGUOUS_ROW')
   if(matches[0])matches[0].words.push(word)
   else groups.push({anchor:word,words:[word]})
 }
 if(groups.length<2||groups.length>51)return reject('OCR_GEOMETRY_ROWS')
 // Reject vertically overlapping neighboring row bands rather than silently splitting a row.
 for(let i=1;i<groups.length;i++){
   const prev=groups[i-1]!,next=groups[i]!
   if(Math.max(...prev.words.map(w=>w.top+w.height))>Math.min(...next.words.map(w=>w.top)))return reject('OCR_GEOMETRY_AMBIGUOUS_ROW')
 }
 const cols=config.ocrMapping.tableColumns
 const rows=groups.map(group=>{
   const cells=cols.map(()=>[] as OcrWord[])
   for(const word of group.words){
     const index=cols.findIndex((col,i)=>word.left*1000>=(i===0?0:cols[i-1]!.end)*width&&(word.left+word.width)*1000<=col.end*width)
     if(index<0)return reject('OCR_GEOMETRY_COLUMN_BOUNDARY')
     cells[index]!.push(word)
   }
   return cells.map(cell=>{
     cell.sort((a,b)=>a.left-b.left)
     for(let i=1;i<cell.length;i++)if(cell[i-1]!.left+cell[i-1]!.width>cell[i]!.left)return reject('OCR_GEOMETRY_OVERLAP')
     return cell.map(w=>w.text).join(' ')
   })
 })
 if(!cols.every((c,i)=>config.ocrMapping.fields[c.id].some(a=>aliasKey(a)===aliasKey(rows[0]![i]!))))return reject('OCR_GEOMETRY_HEADER')
 const text=rows.map(r=>r.join('\t')).join('\n')
 if(text.length>40000)return reject('OCR_GEOMETRY_LIMIT')
 // Each region is the configured column within a non-overlapping row band.
 // Include padding for ascenders and glyphs missed by the initial OCR.
 const regions=groups.slice(1).map((group,i)=>{
   const previous=groups[i]!,following=groups[i+2]
   const top=Math.max(0,Math.floor((Math.max(...previous.words.map(w=>w.top+w.height))+Math.min(...group.words.map(w=>w.top)))/2))
   const bottom=following?Math.ceil((Math.max(...group.words.map(w=>w.top+w.height))+Math.min(...following.words.map(w=>w.top)))/2):height
   return Object.freeze(cols.map((col,j)=>{
     const left=Math.ceil((j===0?0:cols[j-1]!.end)*width/1000),right=Math.floor(col.end*width/1000)
     if(right<=left||bottom<=top)return reject('OCR_GEOMETRY_REGION')
     return Object.freeze({left,top,width:right-left,height:bottom-top})
   }))
 })
 return Object.freeze({text,rows:rows.length-1,minimumConfidence:Math.min(...words.map(w=>w.confidence)),regions:Object.freeze(regions)})
}


export type OcrQuality=Readonly<{characterEdits:number;referenceCharacters:number;wordEdits:number;referenceWords:number;referenceDigitRuns:number;recognizedDigitRuns:number;numericExact:boolean;characterErrorRate:number;wordErrorRate:number}>
// Local measurement only; NFC and whitespace normalization, no correction or
// accounting inference. Bounded two-row edit distance; digit runs preserve zeros.
export function measureOcrQuality(expected:string,recognized:string):OcrQuality{
 if(typeof expected!=='string'||typeof recognized!=='string'||expected.length>4000||recognized.length>4000)throw Error('OCR_QUALITY_LIMIT')
 const normalize=(v:string)=>v.normalize('NFC').replace(/\s+/gu,' ').trim()
 const reference=normalize(expected),actual=normalize(recognized)
 const a=Array.from(reference),b=Array.from(actual)
 if(a.length<1||a.length>2000||b.length>2000)throw Error('OCR_QUALITY_LIMIT')
 const words=(v:string)=>v.split(' ').filter(Boolean)
 const x=words(reference),y=words(actual)
 if(x.length>400||y.length>400)throw Error('OCR_QUALITY_LIMIT')
 function distance(left:readonly string[],right:readonly string[]){
   let prev=new Uint32Array(right.length+1),next=new Uint32Array(right.length+1)
   for(let j=0;j<prev.length;j++)prev[j]=j
   for(let i=0;i<left.length;i++){
     next[0]=i+1
     for(let j=0;j<right.length;j++)next[j+1]=Math.min(next[j]!+1,prev[j+1]!+1,prev[j]!+(left[i]===right[j]?0:1))
     const swap=prev;prev=next;next=swap
   }
   return prev[right.length]!
 }
 const digitRuns=(v:string)=>digits(v).match(/[0-9]+/g)??[]
 const p=digitRuns(reference),q=digitRuns(actual),characterEdits=distance(a,b),wordEdits=distance(x,y)
 return Object.freeze({characterEdits,referenceCharacters:a.length,wordEdits,referenceWords:x.length,referenceDigitRuns:p.length,recognizedDigitRuns:q.length,numericExact:p.length===q.length&&p.every((v,i)=>v===q[i]),characterErrorRate:characterEdits/a.length,wordErrorRate:wordEdits/x.length})
}


// ASRLM owner-sample format is independent of the journal schema.
// Geometry describes a manually cropped body, excluding titles and headers.
// This version accepts only the fixed nine physical columns, not arbitrary layouts.
const asrlmIds=['date','particulars','ledgerFolio','reference','cash','bank','total'] as const
const asrlmRoles=['opening','receiptTotal','paymentTotal','closing','overall'] as const
export type AsrlmRole=typeof asrlmRoles[number]
export type AsrlmSide='receipt'|'payment'
type AsrlmColumn=Readonly<{id:typeof asrlmIds[number];label:string;end:number;split?:number}>
type AsrlmCrop=Readonly<{left:number;top:number;right:number;bottom:number}>
export type AsrlmFormat=Readonly<{annual:FinacleAnnualPolicy;version:1;id:'asrlm-basic';status:'owner-sample-training-only';notice:string;organisationTitle:string;bookTitle:string;rowsPerPage:19;dateFormat:'DD/MM/YY';century:2000;columns:readonly AsrlmColumn[];sides:Readonly<Record<AsrlmSide,Readonly<{title:string;english:string;summary:readonly AsrlmRole[]}>>>;roles:Readonly<Record<AsrlmRole,string>>;ocr:Readonly<{geometry:'cropped-body-nine-columns';maxWords:1000;classification:'exact-labels-manual-side';posting:'review-required-no-direct-post';pageCrop:Readonly<Record<AsrlmSide,AsrlmCrop>>}>}>
export function compileAsrlmFormat(input:unknown):AsrlmFormat{
 const keys=['version','id','status','notice','organisationTitle','bookTitle','rowsPerPage','dateFormat','century','columns','sides','roles','ocr']
 const annualPresent=!!input&&typeof input==='object'&&Object.hasOwn(input,'annual')
 const r=obj(input,annualPresent?[...keys,'annual']:keys)
 if(r.version!==1||r.id!=='asrlm-basic'||r.status!=='owner-sample-training-only'||r.rowsPerPage!==19||r.dateFormat!=='DD/MM/YY'||r.century!==2000||!Array.isArray(r.columns)||r.columns.length!==7)return fail()
 const columns:AsrlmColumn[]=[];let previous=0
 for(const [i,id] of asrlmIds.entries()){
   const monetary=id==='cash'||id==='bank',col=obj(r.columns[i],monetary?['id','label','end','split']:['id','label','end'])
   const end=col.end
   if(col.id!==id||typeof end!=='number'||!Number.isInteger(end)||end<=previous||end>1000||end-previous<20)return fail()
   const split=col.split
   if(monetary&&(typeof split!=='number'||!Number.isInteger(split)||split-previous<20||end-split<20))return fail()
   columns.push(Object.freeze({id,label:label(col.label),end,...(monetary?{split:split as number}:{})}));previous=end
 }
 if(previous!==1000)return fail()
 const roleValues=obj(r.roles,[...asrlmRoles]),roles={} as Record<AsrlmRole,string>
 for(const id of asrlmRoles)roles[id]=label(roleValues[id])
 if(new Set(Object.values(roles).map(aliasKey)).size!==asrlmRoles.length)return fail()
 const s=obj(r.sides,['receipt','payment'])
 const compileSide=(side:AsrlmSide,expected:AsrlmRole[])=>{
   const x=obj(s[side],['title','english','summary'])
   const summary=x.summary
   if(!Array.isArray(summary)||summary.length!==expected.length||expected.some((id,i)=>summary[i]!==id))return fail()
   return Object.freeze({title:label(x.title),english:label(x.english),summary:Object.freeze(expected)})
 }
 const sides=Object.freeze({receipt:compileSide('receipt',['receiptTotal']),payment:compileSide('payment',['paymentTotal','closing','overall'])})
 if(aliasKey(sides.receipt.title)===aliasKey(sides.payment.title))return fail()
 const o=obj(r.ocr,['geometry','maxWords','classification','posting','pageCrop'])
 const crops=obj(o.pageCrop,['receipt','payment'])
 const compileCrop=(side:AsrlmSide):AsrlmCrop=>{
   const bounds=obj(crops[side],['left','top','right','bottom'])
   const {left,top,right,bottom}=bounds
   if(typeof left!=='number'||typeof top!=='number'||typeof right!=='number'||typeof bottom!=='number'||![left,top,right,bottom].every(Number.isInteger)||left<0||top<0||right>1000||bottom>1000||right-left<300||bottom-top<300)return fail()
   return Object.freeze({left,top,right,bottom})
 }
 const pageCrop=Object.freeze({receipt:compileCrop('receipt'),payment:compileCrop('payment')})
 if(o.geometry!=='cropped-body-nine-columns'||o.maxWords!==1000||o.classification!=='exact-labels-manual-side'||o.posting!=='review-required-no-direct-post')return fail()
 return Object.freeze({annual:annualPresent?compileFinacleAnnualPolicy(r.annual):FINACLE_ANNUAL_POLICY,version:1,id:'asrlm-basic',status:'owner-sample-training-only',notice:label(r.notice),organisationTitle:label(r.organisationTitle),bookTitle:label(r.bookTitle),rowsPerPage:19,dateFormat:'DD/MM/YY',century:2000,columns:Object.freeze(columns),sides,roles:Object.freeze(roles),ocr:Object.freeze({geometry:'cropped-body-nine-columns',maxWords:1000,classification:'exact-labels-manual-side',posting:'review-required-no-direct-post',pageCrop})})
}
// Approximate full-page scan crop from owner sample proportions; not detection.
export function asrlmPageCrop(format:AsrlmFormat,side:AsrlmSide,width:number,height:number){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<100||height<100||width>4096||height>4096||height/width<1.3||height/width>1.6)throw Error('ASRLM_PAGE_ASPECT — crop body manually')
 const {left,top,right,bottom}=format.ocr.pageCrop[side]
 const x=Math.round(width*left/1000),y=Math.round(height*top/1000)
 return {x,y,width:Math.round(width*right/1000)-x,height:Math.round(height*bottom/1000)-y}
}
export function asrlmPhysicalColumns(format:AsrlmFormat){
 let start=0
 return format.columns.flatMap(col=>{
   const widths=col.split===undefined?[col.end-start]:[col.split-start,col.end-col.split];start=col.end
   return widths.map((width,i)=>({id:col.id+(widths.length===2?(i===0?'-rupees':'-paise'):''),label:col.label+(widths.length===2?(i===0?' (rupees)':' (paise)'):''),width}))
 })
}
export function asrlmDisplayDate(iso:string):string{
 const m=/^20(\d{2})-(\d{2})-(\d{2})$/.exec(iso)
 return m?m[3]+'/'+m[2]+'/'+m[1]:iso
}
export type AsrlmCells=readonly string[]
export function extractAsrlmBody(format:AsrlmFormat,tsv:string,width:number,height:number,onUnplaced?:(word:string)=>void):string[][]{
 if(typeof tsv!=='string'||tsv.length>1000000||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096)throw Error('ASRLM_GEOMETRY_LIMIT')
 const lines=tsv.replace(/(?:\r?\n)+$/,'').split(/\r?\n/)
 if(lines[0]==='level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext')lines.shift()
 if(!lines.length||lines.length>5000)throw Error('ASRLM_GEOMETRY_FORMAT')
 const columns=asrlmPhysicalColumns(format),ends:number[]=[];let end=0
 for(const col of columns){end+=col.width;ends.push(end)}
 const cells:Array<Array<Array<{left:number;text:string}>>>=Array.from({length:format.rowsPerPage},()=>columns.map(()=>[]))
 let words=0
 for(const line of lines){
   const p=line.split('\t')
   if(p.length!==12||!['1','2','3','4','5'].includes(p[0]??'')||p[1]!=='1'||p.slice(1,10).some(v=>!/^\d+$/.test(v)))throw Error('ASRLM_GEOMETRY_FORMAT')
   if(p[0]!=='5')continue
   const [left,top,w,h,confidence]=p.slice(6,11).map(Number),text=p[11]!.trim()
   if(left===undefined||top===undefined||w===undefined||h===undefined||confidence===undefined||!Number.isSafeInteger(left)||!Number.isSafeInteger(top)||!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||left<0||top<0||w<1||h<1||left+w>width||top+h>height||!Number.isFinite(confidence)||confidence<0||confidence>100||!text||text.length>120||/[\u0000-\u001f\u007f]/.test(text)||++words>format.ocr.maxWords)throw Error('ASRLM_GEOMETRY_WORD')
   const row=Math.floor(top*format.rowsPerPage/height),column=ends.findIndex((e,i)=>left*1000>=(i===0?0:ends[i-1]!)*width&&(left+w)*1000<=e*width)
   if(row>=format.rowsPerPage||(top+h)*format.rowsPerPage>(row+1)*height||column<0){
     if(!onUnplaced)throw Error('ASRLM_GEOMETRY_BOUNDARY')
     onUnplaced(text);continue
   }
   cells[row]![column]!.push({left,text})
 }
 if(!words)throw Error('ASRLM_GEOMETRY_EMPTY')
 return cells.map(row=>row.map(cell=>{const value=cell.sort((a,b)=>a.left-b.left).map(x=>x.text).join(' ');if(value.length>120)throw Error('ASRLM_CELL_LIMIT');return value}))
}
// Source text is not a journal posting. In particular, blank paired monetary
// fields mean no amount shown, while one missing subdivision is unresolved.
function asrlmUnsigned(value:string){
 const v=digits(value.trim())
 if(!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})$/.test(v))throw Error('ASRLM_AMOUNT')
 const n=Number(v.replace(/,/g,''));if(!Number.isSafeInteger(n)||n>10000000000)throw Error('ASRLM_AMOUNT')
 return n
}
function asrlmSplit(rupees:string,paise:string){
 if(!rupees.trim()&&!paise.trim())return 0
 if(!rupees.trim()||!paise.trim()||!/^\d{2}$/.test(digits(paise.trim())))throw Error('ASRLM_AMOUNT_SUBDIVISION')
 const n=asrlmUnsigned(rupees)*100+Number(digits(paise.trim()))
 if(n>1e12)throw Error('ASRLM_AMOUNT');return n
}
function asrlmTotal(raw:string){
 const m=/^(.+?)(?:\.(\d{2}))?$/.exec(digits(raw.trim()))
 if(!m)throw Error('ASRLM_TOTAL')
 const n=asrlmUnsigned(m[1]!)*100+Number(m[2]??'0');if(n>1e12)throw Error('ASRLM_TOTAL');return n
}
function asrlmDate(format:AsrlmFormat,raw:string){
 const m=/^(\d{2})\/(\d{2})\/(\d{2})$/.exec(digits(raw.trim()))
 if(!m)throw Error('ASRLM_DATE')
 const iso=String(format.century+Number(m[3]))+'-'+m[2]+'-'+m[1]
 if(!Number.isFinite(Date.parse(iso+'T00:00:00Z'))||new Date(iso+'T00:00:00Z').toISOString().slice(0,10)!==iso)throw Error('ASRLM_DATE')
 return iso
}
type AsrlmAmount=Readonly<{cash:number;bank:number;total:number}>
const asrlmZero=():AsrlmAmount=>({cash:0,bank:0,total:0})
function asrlmAdd(a:AsrlmAmount,b:AsrlmAmount):AsrlmAmount{
 const result={cash:a.cash+b.cash,bank:a.bank+b.bank,total:a.total+b.total}
 if(Object.values(result).some(n=>!Number.isSafeInteger(n)||n>1e12))throw Error('ASRLM_TOTAL_LIMIT');return result
}
const asrlmEqual=(a:AsrlmAmount,b:AsrlmAmount)=>a.cash===b.cash&&a.bank===b.bank&&a.total===b.total
export function reviewAsrlmBody(format:AsrlmFormat,side:AsrlmSide,rows:readonly AsrlmCells[]){
 if(rows.length!==format.rowsPerPage||!['receipt','payment'].includes(side))throw Error('ASRLM_ROWS')
 let transactions=0,opening=asrlmZero(),movement=asrlmZero(),openingSeen=false,summaryIndex=0
 const summaries:Partial<Record<AsrlmRole,AsrlmAmount>>={}
 for(const [i,row] of rows.entries()){
   try{
     if(row.length!==9||row.some(x=>typeof x!=='string'||x.length>120||/[\u0000-\u001f\u007f]/.test(x)))throw Error('ASRLM_CELL')
     if(row.every(x=>!x.trim()))continue
     const [date,particulars,folio,reference,cr,cp,br,bp,total]=row as readonly [string,string,string,string,string,string,string,string,string]
     if(!particulars.trim())throw Error('ASRLM_PARTICULARS')
     const cash=asrlmSplit(cr,cp),bank=asrlmSplit(br,bp),amount={cash,bank,total:asrlmTotal(total)}
     if(cash+bank!==amount.total)throw Error('ASRLM_ROW_TOTAL')
     const role=asrlmRoles.find(id=>aliasKey(format.roles[id])===aliasKey(particulars))
     if(role==='opening'){
       if(side!=='receipt'||openingSeen||transactions||summaryIndex)throw Error('ASRLM_OPENING_ORDER')
       asrlmDate(format,date);opening=amount;openingSeen=true
     }else if(role){
       if(format.sides[side].summary[summaryIndex]!==role)throw Error('ASRLM_SUMMARY_ORDER')
       if(role==='closing')asrlmDate(format,date)
       else if(date.trim())throw Error('ASRLM_SUMMARY_DATE')
       if(folio.trim()||reference.trim())throw Error('ASRLM_SUMMARY_REFERENCE')
       summaries[role]=amount;summaryIndex++
     }else{
       if(summaryIndex)throw Error('ASRLM_TRANSACTION_AFTER_SUMMARY')
       asrlmDate(format,date);if(!reference.trim()||reference.trim()==='—'||!amount.total)throw Error('ASRLM_TRANSACTION_REFERENCE_OR_AMOUNT')
       movement=asrlmAdd(movement,amount);transactions++
     }
   }catch(e){throw Error('Row '+(i+1)+': '+(e instanceof Error?e.message:'ASRLM_ROW'))}
 }
 if(summaryIndex!==format.sides[side].summary.length)throw Error('ASRLM_SUMMARY_MISSING')
 const overall=side==='receipt'?asrlmAdd(opening,movement):asrlmAdd(movement,summaries.closing!)
 if(side==='receipt'?!asrlmEqual(overall,summaries.receiptTotal!):!asrlmEqual(movement,summaries.paymentTotal!)||!asrlmEqual(overall,summaries.overall!))throw Error('ASRLM_SUMMARY_MISMATCH')
 return Object.freeze({side,transactions,opening,movement,overall,closing:summaries.closing??null,postingAuthorized:false as const})
}


// A reviewed source copy is deliberately not a journal posting, opening or
// closure. Retain original text, blanks and row positions for the document.
// Split pages preserve the digest of the uploaded composite and the exact
// nonoverlapping region of the normalized composite. The crop file retains
// its own digest; no fabricated digest or relaxation of duplicate guards.

// PDF raster lineage is distinct from split-image lineage. This is only an
// identity contract: digest verification and safe rendering occur at admission.
// Sample identical raster coordinates to the original full-frame content
// check, but limit each temporary JS pixel readback to 64 rows.
export const PDF_RASTER_SAMPLE_STRIP_ROWS=64
export function sampleAccountingPdfRaster(width:number,height:number,readStrip:(top:number,rows:number)=>Uint8ClampedArray){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>4096||height>4096||width*height>8_000_000)throw Error('PDF_RASTER_LIMIT')
 const bands=Array<number>(16).fill(0),end=Math.floor(height*.93)
 for(let top=0;top<end;top+=PDF_RASTER_SAMPLE_STRIP_ROWS){
   const rows=Math.min(PDF_RASTER_SAMPLE_STRIP_ROWS,end-top)
   const pixels=readStrip(top,rows)
   if(!(pixels instanceof Uint8ClampedArray)||pixels.length!==width*rows*4)throw Error('PDF_RASTER_SAMPLE')
   for(let y=0;y<rows;y+=4)for(let x=0;x<width;x+=4){
     const offset=(y*width+x)*4
     if(pixels[offset+3]!>=200&&Math.min(pixels[offset]!,pixels[offset+1]!,pixels[offset+2]!)<180)bands[Math.floor((top+y)*16/height)]!++
   }
 }
 return Object.freeze({bands:Object.freeze(bands),hasContent:bands.filter(n=>n>=8).length>=2&&bands.reduce((n,b)=>n+b,0)>=32})
}
export const BANK_PDF_PAGE_LIMIT=8
export const BANK_PDF_TOTAL_PIXELS=24_000_000
export const BANK_PDF_TOTAL_PNG_BYTES=24*1024*1024
export type AccountingPdfPage=Readonly<{parentSha256:string;pageCount:number;pageIndex:number;pngSha256:string;width:number;height:number}>
export type AccountingPdfScope='asrlm'|'bank'
function pdfScopeLimit(scope:AccountingPdfScope){if(scope==='asrlm')return 2;if(scope==='bank')return BANK_PDF_PAGE_LIMIT;throw Error('ACCOUNTING_PDF_SCOPE')}
export function validateAccountingPdfPage(page:AccountingPdfPage,scope:AccountingPdfScope='asrlm'){
 const limit=pdfScopeLimit(scope)
 if(!page||typeof page!=='object'||!(/^[a-f0-9]{64}$/.test(page.parentSha256))||!(/^[a-f0-9]{64}$/.test(page.pngSha256))||page.parentSha256===page.pngSha256||
   !Number.isSafeInteger(page.pageCount)||page.pageCount<1||page.pageCount>limit||!Number.isSafeInteger(page.pageIndex)||page.pageIndex<1||page.pageIndex>page.pageCount||
   !Number.isSafeInteger(page.width)||!Number.isSafeInteger(page.height)||page.width<1||page.height<1||page.width>4096||page.height>4096||page.width*page.height>8_000_000)throw Error('ACCOUNTING_PDF_PAGE_IDENTITY')
 return Object.freeze({parentSha256:page.parentSha256,pageCount:page.pageCount,pageIndex:page.pageIndex,pngSha256:page.pngSha256,width:page.width,height:page.height})
}
export function validateAccountingPdfBatch(parentSha256:string,pages:readonly AccountingPdfPage[],scope:AccountingPdfScope='asrlm'){
 const limit=pdfScopeLimit(scope)
 if(!Array.isArray(pages)||pages.length<1||pages.length>limit)throw Error('ACCOUNTING_PDF_BATCH_IDENTITY')
 const seen=new Set<string>();let pixels=0
 const checked=pages.map((raw,index)=>{
   const page=validateAccountingPdfPage(raw,scope)
   pixels+=page.width*page.height
   if(scope==='bank'&&pixels>BANK_PDF_TOTAL_PIXELS)throw Error('ACCOUNTING_PDF_BATCH_IDENTITY')
   if(page.parentSha256!==parentSha256||page.pageCount!==pages.length||page.pageIndex!==index+1||seen.has(page.pngSha256))throw Error('ACCOUNTING_PDF_BATCH_IDENTITY')
   seen.add(page.pngSha256)
   return page
 })
 return Object.freeze(checked)
}

export type AsrlmSplitSource=Readonly<{parentSha256:string;layout:'horizontal'|'vertical';index:0|1;width:number;height:number}>
export function planAsrlmSplit(width:number,height:number){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<100||height<100||width>4096||height>4096||width*height>8_000_000)throw Error('ASRLM_SPLIT_DIMENSIONS')
 const upright=(w:number,h:number)=>w>=100&&h>=100&&h/w>=1.3&&h/w<=1.6
 if(upright(width,height))return null
 const halfW=Math.floor(width/2),halfH=Math.floor(height/2)
 if(upright(halfW,height)&&upright(width-halfW,height))return {layout:'horizontal' as const,regions:[{x:0,y:0,width:halfW,height},{x:halfW,y:0,width:width-halfW,height}]}
 if(upright(width,halfH)&&upright(width,height-halfH))return {layout:'vertical' as const,regions:[{x:0,y:0,width,height:halfH},{x:0,y:halfH,width,height:height-halfH}]}
 throw Error('ASRLM_SPLIT_LAYOUT — use two separate upright page images')
}
function validateAsrlmSplitSource(split:AsrlmSplitSource|undefined){
 if(!split)return undefined
 if(!/^[a-f0-9]{64}$/.test(split.parentSha256)||![0,1].includes(split.index)||planAsrlmSplit(split.width,split.height)?.layout!==split.layout)throw Error('ASRLM_SPLIT_IDENTITY')
 return Object.freeze({...split})
}
type AsrlmSourceIdentity={originalSha256:string;split?:AsrlmSplitSource;pdf?:AccountingPdfPage}
export function asrlmSourceConflicts(a:AsrlmSourceIdentity,b:AsrlmSourceIdentity){
 if(a.originalSha256===b.originalSha256)return true
 if(a.pdf?.parentSha256===b.originalSha256||b.pdf?.parentSha256===a.originalSha256)return true
 if(a.pdf&&b.pdf&&a.pdf.parentSha256===b.pdf.parentSha256)return a.pdf.pageCount!==b.pdf.pageCount||a.pdf.pageIndex===b.pdf.pageIndex
 if(a.pdf&&b.split&&a.pdf.parentSha256===b.split.parentSha256||b.pdf&&a.split&&b.pdf.parentSha256===a.split.parentSha256)return true
 if(a.split?.parentSha256===b.originalSha256||b.split?.parentSha256===a.originalSha256)return true
 if(a.split&&b.split&&a.split.parentSha256===b.split.parentSha256)return a.split.layout!==b.split.layout||a.split.width!==b.split.width||a.split.height!==b.split.height||a.split.index===b.split.index
 return false
}
export function captureAsrlmPage(format:AsrlmFormat,side:AsrlmSide,rows:readonly AsrlmCells[],originalSha256:string,previewSha256:string,reviewed:boolean,split?:AsrlmSplitSource,pdf?:AccountingPdfPage){
 if(reviewed!==true)throw Error('ASRLM_SOURCE_REVIEW_REQUIRED')
 if(!/^[a-f0-9]{64}$/.test(originalSha256)||!/^[a-f0-9]{64}$/.test(previewSha256))throw Error('ASRLM_SOURCE_DIGEST')
 const provenance=validateAsrlmSplitSource(split)
 if(provenance?.parentSha256===originalSha256)throw Error('ASRLM_SPLIT_IDENTITY')
 const pdfSource=pdf===undefined?undefined:validateAccountingPdfPage(pdf)
 if(pdfSource&&(provenance||pdfSource.pngSha256!==originalSha256))throw Error('ASRLM_PDF_IDENTITY')
 const report=reviewAsrlmBody(format,side,rows)
 let openingDate='',closingDate='',last='',firstTransaction='',lastTransaction=''
 for(const row of rows){
   if(row.every(v=>!v.trim()))continue
   const role=asrlmRoles.find(id=>aliasKey(format.roles[id])===aliasKey(row[1]!))
   if(role==='opening'){openingDate=asrlmDate(format,row[0]!);last=openingDate}
   else if(role==='closing'){closingDate=asrlmDate(format,row[0]!);if(last&&closingDate<last)throw Error('ASRLM_SOURCE_DATE_ORDER')}
   else if(!role){
     const date=asrlmDate(format,row[0]!)
     if(last&&date<last)throw Error('ASRLM_SOURCE_DATE_ORDER')
     if(!firstTransaction)firstTransaction=date
     lastTransaction=date;last=date
   }
 }
 const snapshot=Object.freeze(rows.map(row=>Object.freeze([...row])))
 return Object.freeze({formatId:format.id,formatVersion:format.version,side,originalSha256,previewSha256,...(provenance?{split:provenance}:{}),...(pdfSource?{pdf:pdfSource}:{}),rows:snapshot,openingDate,closingDate,firstTransaction,lastTransaction,report,postingAuthorized:false as const})
}
export type AsrlmSourcePage=ReturnType<typeof captureAsrlmPage>
export function reconcileAsrlmSourcePair(format:AsrlmFormat,receipt:AsrlmSourcePage,payment:AsrlmSourcePage){
 // Revalidate the snapshots instead of trusting a cached summary.
 const r=captureAsrlmPage(format,'receipt',receipt.rows,receipt.originalSha256,receipt.previewSha256,true,receipt.split,receipt.pdf)
 const p=captureAsrlmPage(format,'payment',payment.rows,payment.originalSha256,payment.previewSha256,true,payment.split,payment.pdf)
 if(receipt.side!=='receipt'||payment.side!=='payment'||receipt.formatId!==format.id||payment.formatId!==format.id||receipt.formatVersion!==format.version||payment.formatVersion!==format.version||asrlmSourceConflicts(r,p))throw Error('ASRLM_PAIR_IDENTITY')
 if(!r.openingDate||!p.closingDate||r.openingDate>p.closingDate)throw Error('ASRLM_PAIR_PERIOD')
 for(const date of [r.firstTransaction,r.lastTransaction,p.firstTransaction,p.lastTransaction])if(date&&(date<r.openingDate||date>p.closingDate))throw Error('ASRLM_PAIR_PERIOD')
 if(!asrlmEqual(r.report.overall,p.report.overall))throw Error('ASRLM_PAIR_TOTAL_MISMATCH')
 return Object.freeze({from:r.openingDate,to:p.closingDate,receipts:r.report.movement,payments:p.report.movement,opening:r.report.opening,closing:p.report.closing!,overall:r.report.overall,transactions:r.report.transactions+p.report.transactions,postingAuthorized:false as const})
}
export function asrlmSourceCsvRows(format:AsrlmFormat,page:AsrlmSourcePage):string[][]{
 const checked=captureAsrlmPage(format,page.side,page.rows,page.originalSha256,page.previewSha256,true,page.split,page.pdf)
 if(page.formatId!==format.id||page.formatVersion!==format.version)throw Error('ASRLM_PAIR_IDENTITY')
 const line=(text:string)=>[text,...Array<string>(8).fill('')]
 const headers=format.columns.flatMap(col=>col.split===undefined?[col.label]:[col.label,''])
 return [line(format.notice),line(format.organisationTitle),line(format.bookTitle),line(format.sides[page.side].title),line('Reviewed source transcription — not posted'+(checked.split?' | Composite '+checked.split.layout+' region '+(checked.split.index+1)+'/2 | Parent SHA-256 '+checked.split.parentSha256+' | Crop SHA-256 '+checked.originalSha256:checked.pdf?' | PDF page '+checked.pdf.pageIndex+'/'+checked.pdf.pageCount+' | Parent PDF SHA-256 '+checked.pdf.parentSha256+' | Raster PNG SHA-256 '+checked.originalSha256:'')),headers,...checked.rows.map(row=>[...row])]
}


// The title band is above the configured body, not a search of transaction
// particulars. Exact configured title or English label only; uncertainty
// is returned to the user rather than guessing from filename or order.
export function asrlmTitleCrop(format:AsrlmFormat,width:number,height:number){
 asrlmPageCrop(format,'receipt',width,height)
 const top=Math.min(format.ocr.pageCrop.receipt.top,format.ocr.pageCrop.payment.top)
 const left=Math.min(format.ocr.pageCrop.receipt.left,format.ocr.pageCrop.payment.left)
 const right=Math.max(format.ocr.pageCrop.receipt.right,format.ocr.pageCrop.payment.right)
 const x=Math.round(width*left/1000),y=Math.round(height*(top-105)/1000)
 return {x,y,width:Math.round(width*right/1000)-x,height:Math.round(height*(top-48)/1000)-y}
}
export function detectAsrlmSide(format:AsrlmFormat,text:string):AsrlmSide|null{
 if(typeof text!=='string'||text.length>100000)return null
 const lines=new Set(text.split(/\r?\n/).map(aliasKey))
 const sides=(['receipt','payment'] as const).filter(side=>[format.sides[side].title,format.sides[side].english].some(title=>lines.has(aliasKey(title))))
 return sides.length===1?sides[0]!:null
}


/** Reuse one full-page TSV result for heading identification and body placement.
 * Coordinates are relative to the exact prepared image; no crop OCR is run.
 * The configured regions are sample-derived, not automatic table detection. */
export function projectAsrlmFullPage(format:AsrlmFormat,tsv:string,width:number,height:number,chosen?:AsrlmSide){
 const title=asrlmTitleCrop(format,width,height)
 if(typeof tsv!=='string'||tsv.length>1000000)throw Error('ASRLM_GEOMETRY_LIMIT')
 if(chosen!==undefined&&chosen!=='receipt'&&chosen!=='payment')throw Error('ASRLM_SIDE')
 const lines=tsv.replace(/(?:\r?\n)+$/,'').split(/\r?\n/)
 if(lines[0]==='level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext')lines.shift()
 if(!lines.length||lines.length>5000)throw Error('ASRLM_GEOMETRY_FORMAT')
 type Word={fields:string[];left:number;top:number;width:number;height:number;text:string}
 const words:Word[]=[],heading=new Map<string,Word[]>()
 const inside=(w:Word,r:{x:number;y:number;width:number;height:number})=>w.left>=r.x&&w.top>=r.y&&w.left+w.width<=r.x+r.width&&w.top+w.height<=r.y+r.height
 for(const line of lines){
   const fields=line.split('\t')
   if(fields.length!==12||!['1','2','3','4','5'].includes(fields[0]??'')||fields[1]!=='1'||fields.slice(1,10).some(v=>!/^\d+$/.test(v)))throw Error('ASRLM_GEOMETRY_FORMAT')
   if(fields[0]!=='5')continue
   const left=Number(fields[6]),top=Number(fields[7]),w=Number(fields[8]),h=Number(fields[9]),confidence=Number(fields[10]),text=fields[11]!.trim()
   if(![left,top,w,h].every(Number.isSafeInteger)||left<0||top<0||w<1||h<1||left+w>width||top+h>height||!Number.isFinite(confidence)||confidence<0||confidence>100||!text||text.length>120||/[\u0000-\u001f\u007f]/.test(text)||words.length>=format.ocr.maxWords)throw Error('ASRLM_GEOMETRY_WORD')
   const word={fields,left,top,width:w,height:h,text};words.push(word)
   if(inside(word,title)){
     const key=fields.slice(1,5).join(':')
     const row=heading.get(key)??[];row.push(word);heading.set(key,row)
   }
 }
 if(!words.length)throw Error('ASRLM_GEOMETRY_EMPTY')
 const detected=detectAsrlmSide(format,[...heading.values()].map(row=>row.sort((a,b)=>a.left-b.left).map(w=>w.text).join(' ')).join('\n'))
 const side=chosen??detected
 if(!side)return {side:null,rows:[] as string[][],unplaced:[] as string[]}
 const crop=asrlmPageCrop(format,side,width,height),body:string[]=[],unplaced:string[]=[]
 for(const word of words){
   if(inside(word,crop)){
     const fields=[...word.fields];fields[6]=String(word.left-crop.x);fields[7]=String(word.top-crop.y)
     body.push(fields.join('\t'))
   }else if(word.left<crop.x+crop.width&&word.left+word.width>crop.x&&word.top<crop.y+crop.height&&word.top+word.height>crop.y){
     unplaced.push(word.text)
   }
 }
 if(!body.length)throw Error('ASRLM_GEOMETRY_EMPTY')
 const rows=extractAsrlmBody(format,body.join('\n'),crop.width,crop.height,word=>unplaced.push(word))
 return {side,rows,unplaced}
}


// Manual, provider-neutral transcription exchange. An array-only schema avoids
// duplicate object keys and makes every row/cell position explicit. The echoed
// digest is an accidental mix-up guard, not proof that an AI read the image.
export const ASRLM_AI_DRAFT_LIMIT=65536
export const ASRLM_AI_UNCLEAR='[unclear]'
export function asrlmAiPrompt(format:AsrlmFormat,side:AsrlmSide,originalSha256:string){
 if(!/^[a-f0-9]{64}$/.test(originalSha256)||!['receipt','payment'].includes(side))throw Error('ASRLM_AI_SOURCE')
 return [
   'Transcribe ONLY this synthetic/dummy ASRLM cash-book image. Do not translate or calculate, correct, infer, fill missing amounts, or invent rows.',
   'Read the actual page heading and confirm it matches '+format.sides[side].title+' ('+side+'). If not, return no JSON and explain the mismatch.',
   'Return raw JSON only, an array of exactly four elements: ["asrlm-draft-v1","'+side+'","'+originalSha256+'",ROWS].',
   'ROWS must be exactly '+format.rowsPerPage+' arrays of exactly 9 strings in physical top-to-bottom row order, including blank rows.',
   'Column order: date (DD/MM/YY as written), particulars, general ledger folio, receipt/voucher reference, cash rupees, cash paise, bank rupees, bank paise, total.',
   'Keep original Assamese text and digits, exact punctuation, commas, references and amounts. Preserve summary labels as printed. Use "" for a genuinely blank cell; use "[unclear]" for an unreadable cell. Never guess.',
   'No objects, numbers, nulls, Markdown fences, commentary or extra keys. Do not include headings in the body rows.'
 ].join('\n')
}
export function parseAsrlmAiDraft(format:AsrlmFormat,raw:string,side:AsrlmSide,originalSha256:string):string[][]{
 if(typeof raw!=='string'||raw.length>ASRLM_AI_DRAFT_LIMIT||!/^[a-f0-9]{64}$/.test(originalSha256)||!['receipt','payment'].includes(side))throw Error('ASRLM_AI_SOURCE_OR_LIMIT')
 let parsed:unknown
 try{parsed=JSON.parse(raw)}catch{throw Error('ASRLM_AI_JSON')}
 if(!Array.isArray(parsed)||parsed.length!==4||parsed[0]!=='asrlm-draft-v1'||parsed[1]!==side||parsed[2]!==originalSha256)throw Error('ASRLM_AI_IDENTITY')
 const rows:unknown=parsed[3]
 if(!Array.isArray(rows)||rows.length!==format.rowsPerPage)throw Error('ASRLM_AI_ROWS')
 const columns=asrlmPhysicalColumns(format).length
 const result=rows.map((row:unknown)=>{
   if(!Array.isArray(row)||row.length!==columns||row.some(cell=>typeof cell!=='string'||cell.length>120||/[\u0000-\u001f\u007f]/.test(cell)))throw Error('ASRLM_AI_CELL')
   return [...row] as string[]
 })
 if(!result.some(row=>row.some(cell=>cell.trim())))throw Error('ASRLM_AI_EMPTY')
 return result
}
export function asrlmAiHasUnclear(rows:readonly AsrlmCells[]){
 return rows.some(row=>row.some(cell=>cell.toLowerCase().includes(ASRLM_AI_UNCLEAR)))
}


// Advisory diagnostics only: no source edits, inferred amounts, or relaxed
// review. An offered grouping correction preserves all original digits.
export type AsrlmReviewIssue=Readonly<{row:number;column:number;message:string;suggestion?:string}>

// Mirror the existing review's ordered summary recognition, without changing
// the transcription or treating a missing label as proof of a missing amount.
export function asrlmSummaryProgress(format:AsrlmFormat,side:AsrlmSide,rows:readonly AsrlmCells[]){
 const expected=format.sides[side].summary
 const matched:Array<{role:AsrlmRole;row:number}>=[]
 const outOfOrder:Array<{role:AsrlmRole;row:number;expected:AsrlmRole|undefined}>=[]
 for(const [row,cells] of rows.entries()){
   if(typeof cells[1]!=='string')continue
   const role=asrlmRoles.find(id=>aliasKey(format.roles[id])===aliasKey(cells[1]!))
   if(!role||role==='opening')continue
   const next=expected[matched.length]
   if(role===next)matched.push({role,row})
   else outOfOrder.push({role,row,expected:next})
 }
 return {matched,outOfOrder,missing:expected.slice(matched.length)}
}

export function asrlmReviewIssues(format:AsrlmFormat,side:AsrlmSide,rows:readonly AsrlmCells[]):AsrlmReviewIssue[]{
 const issues:AsrlmReviewIssue[]=[]
 if(rows.length!==format.rowsPerPage||!['receipt','payment'].includes(side))return issues
 const summary=asrlmSummaryProgress(format,side,rows)
 for(const [rowIndex,row] of rows.entries()){
   if(row.length!==9||row.some(v=>typeof v!=='string')||row.every(v=>!v.trim()))continue
   const add=(column:number,message:string,suggestion?:string)=>issues.push({row:rowIndex,column,message,...(suggestion===undefined?{}:{suggestion})})
   const [date,particulars,folio,reference,cr,cp,br,bp,total]=row as readonly [string,string,string,string,string,string,string,string,string]
   for(const [column,cell] of row.entries())if(cell.toLowerCase().includes(ASRLM_AI_UNCLEAR))add(column,'Compare the unreadable cell with the image.')
   const role=asrlmRoles.find(id=>aliasKey(format.roles[id])===aliasKey(particulars))
   const order=summary.outOfOrder.find(issue=>issue.row===rowIndex)
   if(order)add(1,order.expected?'Summary out of order: expected '+format.roles[order.expected]+' before '+format.roles[order.role]+'. Check the earlier source rows; do not relabel a correct row.':'Unexpected extra summary '+format.roles[order.role]+'. Compare with the source.')
   if(!particulars.trim())add(1,'Particulars are missing.')
   else if(!role&&!date.trim()&&!folio.trim()&&!reference.trim())add(1,'Check whether this is a summary row. Select the exact printed summary label below.')
   if(role==='opening'||role==='closing'||!role&&date.trim())try{asrlmDate(format,date)}catch{add(0,'Check the date against the source (DD/MM/YY).')}
   if(!role&&date.trim()&&!reference.trim())add(3,'Check the missing transaction reference.')
   if(!role&&reference.trim()&&!date.trim())add(0,'Check the missing transaction date.')
   const monetary=(column:number,value:string,isTotal:boolean)=>{
     if(!value.trim()&&!isTotal)return
     try{if(isTotal)asrlmTotal(value);else asrlmUnsigned(value)}
     catch{
       // Exactly one dot and exactly three following digits: offer a
       // grouping separator candidate, never reinterpret a two-digit decimal.
       const candidate=/^\s*[0-9০-৯]{1,3}\.[0-9০-৯]{3}\s*$/.test(value)?value.replace('.',','):undefined
       if(candidate!==undefined){
         try{if(isTotal)asrlmTotal(candidate);else asrlmUnsigned(candidate);add(column,'Possible misread thousands separator. Confirm against the source.',candidate);return}catch{}
       }
       add(column,isTotal?'Check the written total.':'Check the written rupees.')
     }
   }
   monetary(4,cr,false);monetary(6,br,false);monetary(8,total,true)
   for(const [c,r,p] of [[5,cr,cp],[7,br,bp]] as const){
     if(r.trim()||p.trim()){
       if(!r.trim())add(c-1,'Rupees are missing; check the source.')
       if(!/^\d{2}$/.test(digits(p.trim())))add(c,'Check the two written paise digits; do not assume zero.')
     }
   }
   try{if(asrlmSplit(cr,cp)+asrlmSplit(br,bp)!==asrlmTotal(total))add(8,'Cash plus bank does not match the written total. Compare all three amounts.')}catch{}
 }
 return issues
}


// Conservative OCR-only grid suppression for the admitted upright ASRLM
// template. The source pixel array is never mutated. Geometry is unchanged.
// Require strong evidence on both axes; do not erase arbitrary handwriting.
export function suppressAsrlmGridLines(format:AsrlmFormat,source:Uint8ClampedArray,width:number,height:number){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<100||height<100||width>4096||height>4096||width*height>8_000_000||source.length!==width*height*4)throw Error('ASRLM_GRID_PIXELS')
 const receipt=asrlmPageCrop(format,'receipt',width,height),payment=asrlmPageCrop(format,'payment',width,height)
 const x0=Math.min(receipt.x,payment.x),y0=Math.min(receipt.y,payment.y)
 const x1=Math.max(receipt.x+receipt.width,payment.x+payment.width),y1=Math.max(receipt.y+receipt.height,payment.y+payment.height)
 const dark=(x:number,y:number)=>{
   const i=(y*width+x)*4
   return source[i+3]!>=200&&source[i]!<=110&&source[i+1]!<=110&&source[i+2]!<=110
 }
 // The two known crops differ slightly. Search around both calibrated
 // boundaries; a long continuous run is mandatory, not just many dark dots.
 const horizontal=new Set<number>(),vertical=new Set<number>()
 const boundaries=asrlmPhysicalColumns(format).map(c=>c.width)
 const xExpected:number[]=[],yExpected:number[]=[]
 for(const crop of [receipt,payment]){
   let sum=0;xExpected.push(crop.x)
   for(const w of boundaries){sum+=w;xExpected.push(crop.x+Math.round(crop.width*sum/1000))}
   for(let i=0;i<=format.rowsPerPage;i++)yExpected.push(crop.y+Math.round(crop.height*i/format.rowsPerPage))
 }
 const scan=(expected:number[],min:number,max:number,start:number,end:number,radius:number,h:boolean)=>{
   const accepted=new Set<number>(),tested=new Set<number>()
   for(const center of expected)for(let p=Math.max(min,center-radius);p<=Math.min(max-1,center+radius);p++){
     if(tested.has(p))continue;tested.add(p)
     let run=0,longest=0
     for(let q=start;q<end;q++){
       if(h?dark(q,p):dark(p,q)){run++;longest=Math.max(run,longest)}else run=0
     }
     if(longest>=Math.ceil((end-start)*.8))accepted.add(p)
   }
   return [...accepted].sort((a,b)=>a-b)
 }
 const thin=(positions:number[],target:Set<number>)=>{
   let groups=0
   for(let i=0;i<positions.length;){
     let j=i+1;while(j<positions.length&&positions[j]===positions[j-1]!+1)j++
     // Thick bands can contain real writing or a shaded cell. Leave intact.
     if(j-i<=4){groups++;for(let k=i;k<j;k++)target.add(positions[k]!)}
     i=j
   }
   return groups
 }
 const hCount=thin(scan(yExpected,y0,y1,x0,x1,Math.max(2,Math.min(10,Math.round(height*.004))),true),horizontal)
 const vCount=thin(scan(xExpected,x0,x1,y0,y1,Math.max(2,Math.min(10,Math.round(width*.004))),false),vertical)
 if(hCount<4||vCount<3)return {pixels:source,horizontalLines:0,verticalLines:0,removedPixels:0}
 const output=new Uint8ClampedArray(source)
 let removedPixels=0
 const erase=(x:number,y:number)=>{
   if(!dark(x,y))return
   // Preserve any candidate line pixel near perpendicular off-grid ink.
   // This deliberately leaves some intersections/noise rather than deleting
   // a pen stroke that touches a printed ruling.
   for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
     const a=x+dx,b=y+dy
     if(a<x0||a>=x1||b<y0||b>=y1||horizontal.has(b)||vertical.has(a))continue
     if(dark(a,b))return
   }
   const i=(y*width+x)*4
   if(output[i]===255&&output[i+1]===255&&output[i+2]===255)return
   output[i]=255;output[i+1]=255;output[i+2]=255;removedPixels++
 }
 for(const y of horizontal)for(let x=x0;x<x1;x++)erase(x,y)
 for(const x of vertical)for(let y=y0;y<y1;y++)erase(x,y)
 return {pixels:removedPixels?output:source,horizontalLines:hCount,verticalLines:vCount,removedPixels}
}


// Second-pass recognition is deliberately limited to existing, nonblank
// malformed date/amount cells. Do not infer values for absent cells or select
// a candidate based on whether it happens to balance the books.
export const ASRLM_NUMERIC_RETRY_LIMIT=4
export type AsrlmNumericTarget=Readonly<{row:number;column:number;previous:string;rectangle:Readonly<{left:number;top:number;width:number;height:number}>}>
export type AsrlmNumericCandidate=Readonly<{row:number;column:number;previous:string;value:string}>
function asrlmNumericValid(format:AsrlmFormat,column:number,value:string){
 if(!value.trim())return false
 try{
   if(column===0)asrlmDate(format,value)
   else if(column===4||column===6)asrlmUnsigned(value)
   else if(column===5||column===7){if(!/^\d{2}$/.test(digits(value.trim())))return false}
   else if(column===8)asrlmTotal(value)
   else return false
   return true
 }catch{return false}
}
function asrlmCellRectangle(crop:ReturnType<typeof asrlmPageCrop>,ends:readonly number[],rowCount:number,row:number,column:number){
 const x0=crop.x+Math.round(crop.width*ends[column]!/1000),x1=crop.x+Math.round(crop.width*ends[column+1]!/1000)
 const y0=crop.y+Math.round(crop.height*row/rowCount),y1=crop.y+Math.round(crop.height*(row+1)/rowCount)
 const inset=Math.min(2,Math.floor(Math.min(x1-x0,y1-y0)/8))
 const rectangle={left:x0+inset,top:y0+inset,width:x1-x0-2*inset,height:y1-y0-2*inset}
 return rectangle.width>=8&&rectangle.height>=8?rectangle:null
}
export function asrlmNumericTargets(format:AsrlmFormat,side:AsrlmSide,rows:readonly AsrlmCells[],width:number,height:number):AsrlmNumericTarget[]{
 const crop=asrlmPageCrop(format,side,width,height)
 if(rows.length!==format.rowsPerPage||rows.some(row=>row.length!==9||row.some(v=>typeof v!=='string'||v.length>120)))throw Error('ASRLM_NUMERIC_ROWS')
 const ends=[0];for(const col of asrlmPhysicalColumns(format))ends.push(ends[ends.length-1]!+col.width)
 const result:AsrlmNumericTarget[]=[]
 // Totals and monetary subdivisions first, dates last; stable physical order.
 for(const column of [8,4,6,5,7,0])for(const [row,cells] of rows.entries()){
   const previous=cells[column]!
   if(!previous.trim()||asrlmNumericValid(format,column,previous))continue
   const rectangle=asrlmCellRectangle(crop,ends,format.rowsPerPage,row,column)
   if(!rectangle)continue
   result.push({row,column,previous,rectangle})
   if(result.length>=ASRLM_NUMERIC_RETRY_LIMIT)return result
 }
 return result
}
export function asrlmNumericCandidate(format:AsrlmFormat,target:AsrlmNumericTarget,raw:string):AsrlmNumericCandidate|null{
 if(typeof raw!=='string'||raw.length>120)return null
 const value=raw.trim()
 if(!value||value===target.previous.trim()||/[\u0000-\u001f\u007f]/.test(value)||!asrlmNumericValid(format,target.column,value))return null
 return {row:target.row,column:target.column,previous:target.previous,value}
}


// Assamese-aware particulars pass: inspect suspicious existing cells only.
// Summary-like geometry is a prioritization signal, never proof of a role.
export const ASRLM_TEXT_RETRY_LIMIT=3
export type AsrlmTextTarget=AsrlmNumericTarget&Readonly<{summaryLike:boolean}>
export function asrlmTextTargets(format:AsrlmFormat,side:AsrlmSide,rows:readonly AsrlmCells[],width:number,height:number):AsrlmTextTarget[]{
 const crop=asrlmPageCrop(format,side,width,height)
 if(rows.length!==format.rowsPerPage||rows.some(row=>row.length!==9||row.some(v=>typeof v!=='string'||v.length>120)))throw Error('ASRLM_TEXT_ROWS')
 const ends=[0];for(const col of asrlmPhysicalColumns(format))ends.push(ends[ends.length-1]!+col.width)
 const summary:AsrlmTextTarget[]=[],other:AsrlmTextTarget[]=[]
 for(const [row,cells] of rows.entries()){
   const previous=cells[1]!
   if(!previous.trim()||asrlmRoles.some(role=>aliasKey(format.roles[role])===aliasKey(previous)))continue
   const summaryLike=!cells[0]!.trim()&&!cells[2]!.trim()&&!cells[3]!.trim()&&cells.slice(4).some(v=>v.trim())
   const suspicious=previous.toLowerCase().includes(ASRLM_AI_UNCLEAR)||/[|¦�]/u.test(previous)||(/[\u0980-\u09ff]/u.test(previous)&&/[A-Za-z]/.test(previous))
   if(!summaryLike&&!suspicious)continue
   const rectangle=asrlmCellRectangle(crop,ends,format.rowsPerPage,row,1)
   if(!rectangle)continue
   ;(summaryLike?summary:other).push({row,column:1,previous,rectangle,summaryLike})
 }
 return [...summary,...other].slice(0,ASRLM_TEXT_RETRY_LIMIT)
}
export function asrlmTextCandidate(format:AsrlmFormat,side:AsrlmSide,target:AsrlmTextTarget,raw:string):AsrlmNumericCandidate|null{
 if(typeof raw!=='string'||raw.length>120)return null
 const value=raw.trim()
 if(!value||aliasKey(value)===aliasKey(target.previous)||/[\u0000-\u001f\u007f|¦�]/u.test(value)||value.toLowerCase().includes(ASRLM_AI_UNCLEAR))return null
 if(!/[\u0980-\u09ff]/u.test(value))return null
 if(target.summaryLike&&!format.sides[side].summary.some(role=>aliasKey(format.roles[role])===aliasKey(value)))return null
 return {row:target.row,column:1,previous:target.previous,value}
}


// Ground-truth comparison uses physical cells, not accounting balances.
// Exclude mutual blanks from the primary denominator so sparse forms cannot
// inflate the accuracy score. Formatting differences count as differences.
export function measureAsrlmCellAccuracy(format:AsrlmFormat,observed:readonly AsrlmCells[],reference:readonly AsrlmCells[]){
 const valid=(rows:readonly AsrlmCells[])=>rows.length===format.rowsPerPage&&rows.every(row=>row.length===9&&row.every(v=>typeof v==='string'&&v.length<=120&&!/[\u0000-\u001f\u007f]/.test(v)))
 if(!valid(observed)||!valid(reference)||asrlmAiHasUnclear(reference))throw Error('ASRLM_BENCHMARK_REFERENCE')
 const normalize=(v:string)=>v.normalize('NFC').trim()
 const tally=()=>({compared:0,exact:0,missing:0,unexpected:0,different:0})
 const cells=tally(),numeric=tally(),particulars=tally()
 const update=(t:ReturnType<typeof tally>,actual:string,expected:string)=>{
   if(!actual&&!expected)return
   t.compared++
   if(actual===expected)t.exact++
   else if(!actual)t.missing++
   else if(!expected)t.unexpected++
   else t.different++
 }
 for(const [row,values] of reference.entries())for(const [column,value] of values.entries()){
   const expected=normalize(value),actual=normalize(observed[row]![column]!)
   update(cells,actual,expected)
   if([0,4,5,6,7,8].includes(column))update(numeric,actual,expected)
   if(column===1)update(particulars,actual,expected)
 }
 const result=(t:ReturnType<typeof tally>)=>({...t,accuracy:t.compared?t.exact/t.compared:null})
 return {cells:result(cells),numeric:result(numeric),particulars:result(particulars)}
}


// Bank-statement-derived drafts are deliberately separate from captured ASRLM
// source pages and the journal. A bank statement cannot establish cash entries,
// general-ledger folios, voucher references, or economic classifications.
export type FinacleBankRow=Readonly<{
 ledgerDate:string;valueDate:string;instrument:string|null;narrative:string;
 withdrawalPaise:number;depositPaise:number;balancePaise:number;
 sourcePageStart:number;sourcePageEnd:number
}>
export type FinacleBankStatement=Readonly<{
 sourceSha256:string;pageCount:number;order:'newest-first'|'oldest-first';pdfPages?:readonly AccountingPdfPage[];
 openingBankPaise:number;closingBankPaise:number;rows:readonly FinacleBankRow[]
}>
export const FINACLE_BANK_ROW_LIMIT=2000
export function projectFinacleBankDraft(statement:FinacleBankStatement){
 const fail=(code:string)=>{throw Error('FINACLE_'+code)}
 const amount=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=Number.MAX_SAFE_INTEGER
 const date=(s:string)=>{
   if(typeof s!=='string'||!/^(20\d{2})-\d{2}-\d{2}$/.test(s))return false
   const t=new Date(s+'T00:00:00Z')
   return Number.isFinite(t.getTime())&&t.toISOString().slice(0,10)===s
 }
 const bounded=(s:string,max:number)=>typeof s==='string'&&s.trim().length>0&&s.length<=max&&!/[\u0000-\u001f\u007f]/u.test(s)
 if(!/^[a-f0-9]{64}$/.test(statement.sourceSha256)||!Number.isInteger(statement.pageCount)||statement.pageCount<1||statement.pageCount>20||!['newest-first','oldest-first'].includes(statement.order))fail('SOURCE')
 const pdfPages=statement.pdfPages===undefined?undefined:validateAccountingPdfBatch(statement.sourceSha256,statement.pdfPages,'bank')
 if(pdfPages&&pdfPages.length!==statement.pageCount)fail('PDF_PAGE_COUNT')
 if(!amount(statement.openingBankPaise)||!amount(statement.closingBankPaise)||!Array.isArray(statement.rows)||statement.rows.length>FINACLE_BANK_ROW_LIMIT)fail('BOUNDS')
 // Exact repeated observations can be legitimate after intervening opposite
 // movements. Surface source indices for human review; never delete them.
 const observations=new Map<string,number[]>()
 const representedPages=new Set<number>()
 let previousPage=1,previousEnd=1
 for(const [i,r] of statement.rows.entries()){
   if(!date(r.ledgerDate)||!date(r.valueDate)||!bounded(r.narrative,500)||(r.instrument!==null&&!bounded(r.instrument,80)))fail('ROW_FIELDS_'+(i+1))
   if(!amount(r.depositPaise)||!amount(r.withdrawalPaise)||!amount(r.balancePaise)||((r.depositPaise>0)===(r.withdrawalPaise>0)))fail('ROW_AMOUNT_'+(i+1))
   if(!Number.isInteger(r.sourcePageStart)||!Number.isInteger(r.sourcePageEnd)||r.sourcePageStart<previousPage||r.sourcePageStart<previousEnd||r.sourcePageEnd<r.sourcePageStart||r.sourcePageEnd-r.sourcePageStart>1||r.sourcePageEnd>statement.pageCount)fail('ROW_SOURCE_'+(i+1))
   representedPages.add(r.sourcePageStart);representedPages.add(r.sourcePageEnd)
   previousPage=r.sourcePageStart;previousEnd=r.sourcePageEnd
   const key=JSON.stringify([r.ledgerDate,r.valueDate,r.instrument,r.narrative,r.withdrawalPaise,r.depositPaise,r.balancePaise])
   const group=observations.get(key)
   if(group)group.push(i);else observations.set(key,[i])
 }
 const duplicateCandidates=Object.freeze([...observations.values()].filter(g=>g.length>1).map(g=>Object.freeze(g)))
 const indexed=statement.rows.map((row,index)=>({row,sourceIndex:index}))
 if(statement.order==='newest-first')indexed.reverse()
 let balance=statement.openingBankPaise,deposits=0,withdrawals=0,depositCount=0,previousDate=''
 const months=new Map<string,{month:string;openingBankPaise:number;depositPaise:number;withdrawalPaise:number;closingBankPaise:number;transactions:ReturnType<typeof movement>[]}>()
 function movement(r:FinacleBankRow,sourceIndex:number){
   return Object.freeze({...r,sourceIndex,side:r.depositPaise>0?'receipt' as const:'payment' as const,bankPaise:r.depositPaise||r.withdrawalPaise,cashPaise:null,ledgerFolio:null,voucherReference:null,classification:null})
 }
 for(const {row:r,sourceIndex} of indexed){
   if(previousDate&&r.ledgerDate<previousDate)fail('DATE_ORDER')
   const month=r.ledgerDate.slice(0,7)
   let m=months.get(month)
   if(!m){m={month,openingBankPaise:balance,depositPaise:0,withdrawalPaise:0,closingBankPaise:balance,transactions:[]};months.set(month,m)}
   const next=balance+r.depositPaise-r.withdrawalPaise
   if(!amount(next)||next!==r.balancePaise)fail('RUNNING_BALANCE_'+(sourceIndex+1))
   if(r.depositPaise>0)depositCount++
   deposits+=r.depositPaise;withdrawals+=r.withdrawalPaise
   m.depositPaise+=r.depositPaise;m.withdrawalPaise+=r.withdrawalPaise
   if(!amount(deposits)||!amount(withdrawals)||!amount(m.depositPaise)||!amount(m.withdrawalPaise))fail('TOTAL_BOUNDS')
   balance=next;previousDate=r.ledgerDate;m.closingBankPaise=balance
   m.transactions.push(movement(r,sourceIndex))
 }
 // Independently cross-check aggregate totals without an unsafe intermediate
 // when opening plus gross deposits exceeds the safe integer range.
 if(balance!==statement.closingBankPaise||statement.closingBankPaise-statement.openingBankPaise!==deposits-withdrawals)fail('CLOSING_BALANCE')
 const pagesWithoutRows=Object.freeze(Array.from({length:statement.pageCount},(_,i)=>i+1).filter(page=>!representedPages.has(page)))
 return Object.freeze({
   scope:'bank-statement-movements-only' as const,sourceSha256:statement.sourceSha256,pageCount:statement.pageCount,...(pdfPages?{pdfPages}:{}),
   openingBankPaise:statement.openingBankPaise,depositPaise:deposits,withdrawalPaise:withdrawals,closingBankPaise:balance,
   transactionCount:indexed.length,depositCount,withdrawalCount:indexed.length-depositCount,duplicateCandidates,pagesWithoutRows,months:Object.freeze([...months.values()].map(m=>Object.freeze({...m,transactions:Object.freeze(m.transactions)}))),
   cashOpeningPaise:null,cashClosingPaise:null,sourceReviewed:false as const,postingAuthorized:false as const,completeCashBook:false as const
 })
}


// Seven printed Finacle columns. Each line is a source observation, not a
// completed transaction. Coordinates and page-specific calibration remain
// explicit so a misaligned scan cannot silently acquire a new interpretation.
export type FinacleLine=Readonly<{page:number;cells:readonly string[]}>
export type FinacleLayout=Readonly<{top:number;bottom:number;edges:readonly number[];rowTiltDegrees?:number}>
// The adapter may calibrate the existing seven semantic fields, never change
// their accounting meaning, execute patterns, or loosen reconciliation.
const bankColumnIds=['ledgerDate','valueDate','instrument','withdrawal','deposit','balance','narrative'] as const
const bankPresetIds=['first','continuation','portraitContinuation'] as const
export type BankPresetId=typeof bankPresetIds[number]
// Use the same bilingual vocabulary and directions as reviewed cash records.
// These are report labels only. A label never creates a cash or bank entry.
export const FINACLE_CASH_CATEGORIES=Object.freeze({
 savings:{side:'receipt',en:'Weekly savings',as:'সাপ্তাহিক জমা'},
 'member-savings':{side:'receipt',en:'Member savings',as:'সদস্যৰ সঞ্চয়'},
 principal:{side:'receipt',en:'Loan principal recovery',as:'ঋণৰ মূলধন আদায়'},
 instalment:{side:'receipt',en:'Loan instalment recovery',as:'ঋণৰ কিস্তি আদায়'},
 interest:{side:'receipt',en:'Loan interest collection',as:'ঋণৰ সুদ আদায়'},
 grant:{side:'receipt',en:'Grant receipt',as:'অনুদান'},
 'other-receipt':{side:'receipt',en:'Other receipts',as:'অন্যান্য জমা'},
 loan:{side:'payment',en:'Loan disbursement',as:'ঋণ প্ৰদান'},
 expense:{side:'payment',en:'General expenses',as:'সাধাৰণ খৰচ'},
 'savings-refund':{side:'payment',en:'Savings refund',as:'সঞ্চয় ঘূৰাই দিয়া'},
 'loan-repayment':{side:'payment',en:'Loan repayment',as:'ঋণ পৰিশোধ'},
 'other-payment':{side:'payment',en:'Other payments',as:'অন্যান্য খৰচ'}
} as const)

const bankPurposeLabels=Object.freeze({
 ...FINACLE_CASH_CATEGORIES,
 'bank-interest':{side:'receipt',en:'Bank interest (as narrated)',as:'বেংকৰ সুত (বিৱৰণ অনুসৰি)'},
 'bank-charges':{side:'payment',en:'Bank charges',as:'বেংকৰ মাচুল'}
} as const)
type BankPurpose=keyof typeof bankPurposeLabels
const narrativeKey=(value:string)=>aliasKey(value).replace(/\s+/gu,' ')
function compileBankPurposes(input:unknown){
 const invalid=():never=>{throw Error('FINACLE_ADAPTER_CONFIG')}
 if(!input||typeof input!=='object'||Array.isArray(input))return invalid()
 const policy=input as Record<string,unknown>
 if(Object.keys(policy).length!==2||!Object.hasOwn(policy,'version')||policy.version!==1||!Object.hasOwn(policy,'labels'))return invalid()
 const labels=policy.labels
 if(!labels||typeof labels!=='object'||Array.isArray(labels)||!Object.keys(labels).length)return invalid()
 const byText:Record<string,BankPurpose>=Object.create(null)
 for(const [id,phrases] of Object.entries(labels)){
   if(!Object.hasOwn(bankPurposeLabels,id)||!Array.isArray(phrases)||phrases.length<1||phrases.length>16)return invalid()
   for(const phrase of phrases){
     if(typeof phrase!=='string'||phrase.length>80||phrase.trim()!==phrase||!/^\p{L}[\p{L}\p{M} .:-]*$/u.test(phrase))return invalid()
     const key=narrativeKey(phrase)
     if(key.length<3||Object.hasOwn(byText,key))return invalid()
     byText[key]=id as BankPurpose
   }
 }
 return Object.freeze(byText)
}
export const statementFields=Object.freeze(['depositPaise','withdrawalPaise','depositCount','withdrawalCount','transactionCount'] as const)
type StatementField=typeof statementFields[number]
const summaryKeys=[...statementFields,'period'] as const
type SummaryKey=typeof summaryKeys[number]
const summaryText=(value:string)=>value.normalize('NFC').trim().toLowerCase().replace(/\s+/g,' ')
export function compileFinacleAdapter(raw:unknown){
 const fail=()=>{throw Error('FINACLE_ADAPTER_CONFIG')}
 const object=(value:unknown,keys:readonly string[])=>{
   if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==keys.length||!keys.every(k=>Object.hasOwn(value,k)))return fail() as never
   return value as Record<string,unknown>
 }
 const configured=!!raw&&typeof raw==='object'&&Object.hasOwn(raw,'particulars')
 const hasSummary=!!raw&&typeof raw==='object'&&Object.hasOwn(raw,'statementSummary')
 const root=object(raw,['version','id','columns','scanned',...(configured?['particulars']:[]),...(hasSummary?['statementSummary']:[])])
 const summary=Object.create(null) as Record<string,SummaryKey>
 if(hasSummary){
   const data=object(root.statementSummary,['version','labels'])
   if(data.version!==1)fail()
   const labels=object(data.labels,summaryKeys)
   for(const key of summaryKeys){
     const entries=labels[key]
     if(!Array.isArray(entries)||!entries.length||entries.length>12)throw Error('FINACLE_ADAPTER_CONFIG')
     for(const entry of entries){
       if(typeof entry!=='string'||entry.length>64||!/^\p{L}[\p{L}\p{M} ]*$/u.test(entry))fail()
       const normal=summaryText(entry)
       if(Object.hasOwn(summary,normal))fail()
       summary[normal]=key
     }
   }
 }
 const purposes=configured?compileBankPurposes(root.particulars):Object.freeze(Object.create(null) as Record<string,BankPurpose>)
 if(root.version!==1||root.id!=='finacle-seven-column-v1'||!Array.isArray(root.columns)||root.columns.length!==7)fail()
 const aliases=new Set<string>()
 const columns=(root.columns as unknown[]).map((value,i)=>{
   const c=object(value,['id','ocrLabel','digitalLabels'])
   if(c.id!==bankColumnIds[i]||typeof c.ocrLabel!=='string'||!/^[a-z]+(?: [a-z]+)?$/.test(c.ocrLabel)||!Array.isArray(c.digitalLabels)||c.digitalLabels.length<1||c.digitalLabels.length>8)fail()
   const digitalLabels=(c.digitalLabels as unknown[]).map(label=>{
     if(typeof label!=='string'||label.length>40||!/^[a-z][a-z0-9 .()]*$/.test(label)||label.trim()!==label||label.includes('  ')||aliases.has(label))return fail() as never
     aliases.add(label);return label
   })
   if(!digitalLabels.includes(c.ocrLabel as string))fail()
   return Object.freeze({id:bankColumnIds[i]!,ocrLabel:c.ocrLabel as string,digitalLabels:Object.freeze(digitalLabels)})
 })
 const s=object(root.scanned,[...bankPresetIds,'landscapeRatio'])
 if(typeof s.landscapeRatio!=='number'||!Number.isFinite(s.landscapeRatio)||s.landscapeRatio<1||s.landscapeRatio>2)fail()
 const presets=Object.fromEntries(bankPresetIds.map(id=>{
   const p=object(s[id],['top','bottom','edges']),top=p.top,bottom=p.bottom
   if(typeof top!=='number'||typeof bottom!=='number'||!Number.isSafeInteger(top)||!Number.isSafeInteger(bottom)||top<0||bottom>1000||top>=bottom||!Array.isArray(p.edges)||p.edges.length!==8) return fail() as never
   const edges=p.edges as number[]
   if(edges[0]!==0||edges[7]!==1000||edges.some((e,i)=>!Number.isSafeInteger(e)||e<0||e>1000||(i>0&&e<=edges[i-1]!)))fail()
   return [id,Object.freeze({top,bottom,edges:Object.freeze([...edges])})] as const
 })) as Record<BankPresetId,FinacleLayout>
 return Object.freeze({id:'finacle-seven-column-v1' as const,purposes,summary:Object.freeze(summary),columns:Object.freeze(columns),presets:Object.freeze(presets),landscapeRatio:s.landscapeRatio as number})
}
export const FINACLE_ADAPTER=compileFinacleAdapter(bankAdapterSource)
export function finacleScannedLayout(kind:BankPresetId):FinacleLayout{
 if(!Object.hasOwn(FINACLE_ADAPTER.presets,kind))throw Error('FINACLE_LAYOUT')
 return FINACLE_ADAPTER.presets[kind]
}
export function finacleInitialScannedLayout(index:number,width:number,height:number):FinacleLayout{
 if(!Number.isSafeInteger(index)||index<0||index>=20||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>4096||height>4096)throw Error('FINACLE_LAYOUT')
 return finacleScannedLayout(index===0?'first':width>height*FINACLE_ADAPTER.landscapeRatio?'continuation':'portraitContinuation')
}
export function suggestFinacleHeaderTop(tsv:string,width:number,height:number):number|null{
 if(typeof tsv!=='string'||tsv.length>1_000_000||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096)return null
 const names=FINACLE_ADAPTER.columns.slice(3).map(c=>c.ocrLabel),matches=names.map(()=>[] as {x:number;y:number;bottom:number}[])
 const lines=tsv.split(/\r?\n/);if(lines.length>5001)return null
 for(const line of lines){
   const p=line.split('\t');if(p.length!==12||p[0]!=='5'||p[1]!=='1')continue
   const index=names.indexOf(p[11]!.trim().toLowerCase());if(index<0)continue
   const [x,y,w,h,confidence]=p.slice(6,11).map(Number) as [number,number,number,number,number]
   if(![x,y,w,h].every(Number.isSafeInteger)||x<0||y<0||w<1||h<1||x+w>width||y+h>height||!Number.isFinite(confidence)||confidence<50||confidence>100)continue
   if(y/height<.15||y/height>.8)continue
   matches[index]!.push({x:(x+w/2)/width,y:(y+h/2)/height,bottom:(y+h)/height})
 }
 if(matches.some(m=>m.length===0||m.length>12))return null
 const bands:number[]=[]
 for(const a of matches[0]!)for(const b of matches[1]!)for(const c of matches[2]!)for(const d of matches[3]!){
   const group=[a,b,c,d],ys=group.map(w=>w.y)
   if(!group.every((w,i)=>i===0||w.x>group[i-1]!.x+.025)||Math.max(...ys)-Math.min(...ys)>.035)continue
   // Suggest an upper boundary; user must inspect and remove any residual header.
   bands.push(Math.ceil(Math.max(...group.map(w=>w.bottom))*1000))
 }
 return bands.length===1?bands[0]!:null
}
// Advisory column boundaries from one unambiguous seven-label OCR header.
// Exact labels only; no inferred missing columns, physical grid or financial facts.
export function suggestFinacleColumnLayout(tsv:string,width:number,height:number,bottom:number,tilt=0):FinacleLayout|null{
 if(typeof tsv!=='string'||tsv.length>1_000_000||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>4096||height>4096||!Number.isSafeInteger(bottom)||bottom<1||bottom>1000||!Number.isFinite(tilt)||Math.abs(tilt)>3)return null
 type Word={left:number;right:number;top:number;bottom:number;center:number;label:string}
 const words:Word[]=[],slope=Math.tan(tilt*Math.PI/180)
 const lines=tsv.trimEnd().split(/\r?\n/);if(lines.length>5001)return null
 for(const line of lines){
   const p=line.split('\t');if(p.length!==12||p[0]!=='5'||p[1]!=='1')continue
   const [x,y,w,h,confidence]=p.slice(6,11).map(Number) as [number,number,number,number,number]
   if(![x,y,w,h].every(Number.isSafeInteger)||x<0||y<0||w<1||h<1||x+w>width||y+h>height||!Number.isFinite(confidence)||confidence<60||confidence>100)continue
   const label=p[11]!.trim().toLowerCase().replace(/\s+/g,' ')
   if(!label||label.length>120)continue
   words.push({left:x,right:x+w,top:y,bottom:y+h,center:y+h/2-slope*(x+w/2-width/2),label})
   if(words.length>2000)return null
 }
 const labels=FINACLE_ADAPTER.columns.map(c=>c.ocrLabel)
 const anchors=words.filter(w=>w.label===labels[0]||w.label===labels[0]!.split(' ')[0])
 if(!anchors.length||anchors.length>12)return null
 const candidates:FinacleLayout[]=[]
 for(const anchor of anchors){
   const band=words.filter(w=>Math.abs(w.center-anchor.center)<=Math.min(w.bottom-w.top,anchor.bottom-anchor.top)*.6).sort((a,b)=>a.left-b.left)
   const groups:{left:number;right:number;bottom:number}[]=[]
   let cursor=0
   for(const label of labels){
     const first=band[cursor];if(!first)break
     let end=first
     if(first.label===label)cursor++
     else if(band[cursor+1]&&first.label+' '+band[cursor+1]!.label===label&&first.right<=band[cursor+1]!.left){end=band[cursor+1]!;cursor+=2}
     else break
     groups.push({left:first.left,right:end.right,bottom:Math.max(first.bottom,end.bottom)})
   }
   if(groups.length!==7||cursor!==band.length||groups.some((g,i)=>i>0&&g.left-groups[i-1]!.right<width*.008))continue
   const top=Math.ceil(Math.max(...groups.map(g=>g.bottom))*1000/height)
   const edges=[0,...groups.slice(1).map((g,i)=>Math.round((g.left+groups[i]!.right)*500/width)),1000]
   if(top>=bottom||edges.some((e,i)=>i>0&&e-edges[i-1]!<20))continue
   const layout={top,bottom,edges,rowTiltDegrees:tilt}
   // Require actual body observations without crossing any proposed boundary.
   // This only tests recognized geometry, never source completeness.
   try{
     const projected=extractFinaclePageLines(tsv,width,height,1,layout)
     if(!projected.unplaced.length&&projected.fragments.some(f=>f.cells[0]&&f.cells[1]&&f.cells[5]&&f.cells[6]))candidates.push(layout)
   }catch{}
 }
 return candidates.length===1?candidates[0]!:null
}
export function extractFinaclePageLines(tsv:string,width:number,height:number,page:number,layout:FinacleLayout){
 if(typeof tsv!=='string'||tsv.length>1_000_000||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096||!Number.isInteger(page)||page<1||page>20)throw Error('FINACLE_GEOMETRY_LIMIT')
 const {top,bottom,edges}=layout
 const tilt=layout.rowTiltDegrees??0
 if(typeof tilt!=='number'||!Number.isFinite(tilt)||Math.abs(tilt)>3||Math.abs(tilt*10-Math.round(tilt*10))>1e-8)throw Error('FINACLE_ROW_TILT')
 const slope=Math.tan(tilt*Math.PI/180)
 if(!Number.isInteger(top)||!Number.isInteger(bottom)||top<0||bottom>1000||top>=bottom||edges.length!==8||edges.some((n,i)=>!Number.isInteger(n)||n<0||n>1000||(i>0&&n<=edges[i-1]!)))throw Error('FINACLE_LAYOUT')
 const lines=tsv.replace(/(?:\r?\n)+$/,'').split(/\r?\n/)
 if(lines[0]==='level\tpage_num\tblock_num\tpar_num\tline_num\tword_num\tleft\ttop\twidth\theight\tconf\ttext')lines.shift()
 if(lines.length>5000)throw Error('FINACLE_GEOMETRY_LIMIT')
 type Word={x:number;y:number;h:number;top:number;w:number;text:string;column:number;confidence:number}
 const words:Word[]=[],unplaced:string[]=[]
 for(const line of lines){
   const p=line.split('\t')
   if(p.length!==12||!['1','2','3','4','5'].includes(p[0]??'')||p[1]!=='1'||p.slice(1,10).some(x=>!/^\d+$/.test(x)))throw Error('FINACLE_GEOMETRY_FORMAT')
   if(p[0]!=='5')continue
   const [x,y,w,h,confidence]=p.slice(6,11).map(Number) as [number,number,number,number,number]
   const value=p[11]!.trim()
   if(![x,y,w,h].every(Number.isSafeInteger)||x<0||y<0||w<1||h<1||x+w>width||y+h>height||!/^\d+(?:\.\d+)?$/.test(p[10]!)||!Number.isFinite(confidence)||confidence<0||confidence>100||!value||value.length>120||/[\u0000-\u001f\u007f]/u.test(value))throw Error('FINACLE_GEOMETRY_WORD')
   if((y+h)*1000<=top*height||y*1000>=bottom*height)continue
   const column=edges.slice(1).findIndex((end,i)=>x*1000>=edges[i]!*width&&(x+w)*1000<=end*width)
   if(column<0||y*1000<top*height||(y+h)*1000>bottom*height){unplaced.push(value);continue}
   // Adjust row grouping only; original word bounds, column and text remain unchanged.
   words.push({x,y:y+h/2-slope*(x+w/2-width/2),h,top:y,w,text:value,column,confidence})
   if(words.length>2000)throw Error('FINACLE_GEOMETRY_LIMIT')
 }
 words.sort((a,b)=>a.y-b.y||a.x-b.x)
 const groups:{anchor:Word;words:Word[]}[]=[]
 for(const word of words){
   const matches=groups.filter(g=>Math.abs(g.anchor.y-word.y)<=Math.min(g.anchor.h,word.h)*0.55)
   if(matches.length>1){unplaced.push(word.text);continue}
   if(matches[0])matches[0].words.push(word)
   else groups.push({anchor:word,words:[word]})
 }
 const fragments:FinacleLine[]=groups.map(g=>({page,cells:Array.from({length:7},(_,i)=>g.words.filter(w=>w.column===i).sort((a,b)=>a.x-b.x).map(w=>w.text).join(' '))}))
 const minimumScores=groups.map(g=>{
   const scores=Array<number|null>(7).fill(null)
   for(const word of g.words)scores[word.column]=Math.min(scores[word.column]??100,word.confidence)
   return Object.freeze(scores)
 })
 const regions=groups.map(g=>Array.from({length:7},(_,column)=>{
   const cell=g.words.filter(w=>w.column===column)
   if(!cell.length)return null
   const left=Math.min(...cell.map(w=>w.x)),top=Math.min(...cell.map(w=>w.top)),right=Math.max(...cell.map(w=>w.x+w.w)),bottom=Math.max(...cell.map(w=>w.top+w.h))
   // Tight source-word bounds only: do not consume neighboring rows or columns.
   const rectangle={left,top,width:right-left,height:bottom-top}
   const overlaps=words.some(w=>!cell.includes(w)&&w.x<right&&w.x+w.w>left&&w.top<bottom&&w.top+w.h>top)
   return overlaps?null:Object.freeze(rectangle)
 }))
 return {fragments,unplaced,regions,minimumScores:Object.freeze(minimumScores)}
}

// Keep immutable observations separate from editable fragments. The digital
// adapter uses a synthetic TSV sentinel, which must never become an OCR score.
export type BankPage={initial?:readonly BankObservation[];name:string;digest:string;preview:string;recognition?:'pdf-text'|'ocr';tsv:string;width:number;height:number;top:number;bottom:number;edges:string;headerTop:number|null;rowTiltDegrees?:number;tiltSuggestion?:number|null;sourceBlob?:Blob;originalTsv?:string;retryNotice?:string;unplaced:string[]}
type PrintedCells=readonly (CellRegion|null)[]
export type BankObservation=Readonly<{regions?:PrintedCells;page:number;line:number;cells:readonly string[];scores:readonly (number|null)[]|null}>
export function bankObservations(fragments:readonly FinacleLine[],scores:readonly (readonly (number|null)[])[]|null,regions?:readonly PrintedCells[]){
 if(regions&&regions.length!==fragments.length)throw Error('FINACLE_REGION_SHAPE')
 if(scores!==null&&scores.length!==fragments.length)throw Error('FINACLE_SCORE_SHAPE')
 return Object.freeze(fragments.map((fragment,i)=>{
   const values=scores?.[i]
   if(fragment.cells.length!==7||(scores!==null&&(!values||values.length!==7||fragment.cells.some((text,j)=>{
     const score=values[j]
     return text.trim()?typeof score!=='number'||!Number.isFinite(score)||score<0||score>100:score!==null
   }))))throw Error('FINACLE_SCORE_SHAPE')
   const rects=regions?.[i]
   if(regions&&(!rects||rects.length!==7))throw Error('FINACLE_REGION_SHAPE')
   const bounds=rects?.map((r,column)=>{
     if(r===null)return null
     if(!fragment.cells[column]||![r.left,r.top,r.width,r.height].every(Number.isSafeInteger)||r.left<0||r.top<0||r.width<1||r.height<1||r.left+r.width>4096||r.top+r.height>4096)throw Error('FINACLE_REGION_SHAPE')
     return Object.freeze({...r})
   })
   return Object.freeze({...(bounds?{regions:Object.freeze(bounds)}:{}),page:fragment.page,line:i+1,cells:Object.freeze([...fragment.cells]),scores:values?Object.freeze([...values]):null})
 }))
}
// Bound the review shortlist independently of document size. Preserve page
// order on ties. A low score suggests inspection and never changes a value.
export function bankReviewTargets(lines:readonly (FinacleLine&{observed?:BankObservation})[]){
 const targets:{line:number;column:number;score:number}[]=[]
 for(const [index,line] of lines.entries()){
   const original=line.observed
   if(!original?.scores||original.page!==line.page)continue
   for(const column of [0,1,3,4,5]){
     const score=original.scores[column]
     if(score==null||original.cells[column]!==line.cells[column])continue
     const position=targets.findIndex(t=>t.score>score)
     if(position<0&&targets.length===5)continue
     targets.splice(position<0?targets.length:position,0,{line:index+1,column,score})
     if(targets.length>5)targets.pop()
   }
 }
 return targets
}
// Only reread existing observed money cells on an unchanged original projection.
// A blank or edited row has no trustworthy region; never infer its position.
export function finacleNumericRegion(tsv:string,width:number,height:number,page:number,layout:FinacleLayout,lines:readonly FinacleLine[],row:number,column:number):CellRegion|null{
 if(![3,4,5].includes(column))return null
 return originalBankRegion(tsv,width,height,page,layout,lines,row,column)
}
export function originalBankRegion(tsv:string,width:number,height:number,page:number,layout:FinacleLayout,lines:readonly FinacleLine[],row:number,column:number):CellRegion|null{
 if(!Number.isSafeInteger(column)||column<0||column>6||!Number.isSafeInteger(row)||row<0||row>=lines.length)return null
 const projected=extractFinaclePageLines(tsv,width,height,page,layout)
 if(projected.unplaced.length||JSON.stringify(projected.fragments)!==JSON.stringify(lines))return null
 return projected.regions[row]?.[column]??null
}
export function bankFieldAlternative(previous:string,raw:string,column:number){
 if([3,4,5].includes(column))return finacleNumericAlternative(previous,raw,column)
 if(![0,1,2,6].includes(column)||!previous.trim()||typeof raw!=='string'||raw.length>120)return null
 const value=raw.trim().normalize('NFC')
 if(!value||/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufffd]/u.test(value)||value===previous.trim().normalize('NFC'))return null
 if(column<2){
   if(!/^\d{2}[-/]\d{2}[-/]20\d{2}$/.test(digits(value)))return null
   let date:string
   try{date=finacleDate(value)}catch{return null}
   try{if(date===finacleDate(previous))return null}catch{/* A malformed date may have a valid alternative. */}
 }else if(!/[\p{L}\p{N}]/u.test(value))return null
 return value
}
// View only original coordinates. Padding is for comparison, never OCR.
export function bankFieldView(observation:BankObservation,column:number,width:number,height:number,wholeLine=false){
 const cell=observation.regions?.[column]
 if(!cell||!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width>4096||height>4096||cell.left+cell.width>width||cell.top+cell.height>height)return null
 const margin=Math.max(6,Math.ceil(cell.height*.65))
 const left=wholeLine?0:Math.max(0,cell.left-2*margin),top=Math.max(0,cell.top-margin)
 const right=wholeLine?width:Math.min(width,cell.left+cell.width+2*margin),bottom=Math.min(height,cell.top+cell.height+margin)
 return {cell,box:[left,top,right-left,bottom-top].join(' ')}
}
export function finacleNumericAlternative(previous:string,raw:string,column:number):string|null{
 if(![3,4,5].includes(column)||typeof raw!=='string'||raw.length>120)return null
 const value=raw.trim().replace(/[ \t]+/g,' ')
 if(!value||/[\u0000-\u001f\u007f]/.test(value)||value===previous.trim())return null
 const side=column===3?'Dr':'Cr'
 try{
   const amount=finacleCreditAmount(value,side)
   if(column!==5&&amount===0)return null
   // Same monetary fact with cosmetic formatting differences is not an alternative.
   try{if(finacleCreditAmount(previous,side)===amount)return null}catch{}
   return value
 }catch{return null}
}
// Compare two observed transcriptions without treating either as truth.
// Positions are comparable only when unique nonempty row anchors agree.
// This deliberately abstains for split/wrapped or rearranged fragments.
export function compareFinacleCandidates(previous:readonly FinacleLine[],candidate:readonly FinacleLine[]){
 const validate=(lines:readonly FinacleLine[])=>{
   if(lines.length>8000||lines.some(l=>!Number.isSafeInteger(l.page)||l.page<1||l.page>20||l.cells.length!==7||l.cells.some(c=>typeof c!=='string'||c.length>500)))throw Error('FINACLE_CANDIDATE_LIMIT')
 }
 validate(previous);validate(candidate)
 const metrics=(lines:readonly FinacleLine[])=>{
   let occupied=0,valid=0
   for(const l of lines)for(const col of [3,4,5]){
     const value=l.cells[col]!.trim();if(!value)continue
     occupied++
     try{const n=finacleCreditAmount(value,col===3?'Dr':'Cr');if(col===5||n>0)valid++}catch{}
   }
   return Object.freeze({rows:lines.length,occupied,valid})
 }
 const anchor=(l:FinacleLine)=>l.cells[0]!.trim()&&l.cells[1]!.trim()&&l.cells[6]!.trim()?JSON.stringify([l.page,l.cells[0],l.cells[1],l.cells[6]]):null
 const a=previous.map(anchor),b=candidate.map(anchor)
 const aligned=a.length===b.length&&a.length>0&&a.every((key,i)=>key!==null&&key===b[i])&&new Set(a).size===a.length
 const differences:{line:number;column:number;before:string;after:string}[]=[]
 let changed=0
 if(aligned)for(let i=0;i<previous.length;i++)for(let col=0;col<7;col++){
   const before=previous[i]!.cells[col]!,after=candidate[i]!.cells[col]!
   if(before!==after){changed++;if(differences.length<8)differences.push(Object.freeze({line:i+1,column:col,before,after}))}
 }
 return Object.freeze({previous:metrics(previous),candidate:metrics(candidate),aligned,changed:aligned?changed:null,differences:Object.freeze(differences)})
}
export function describeFinacleComparison(previous:readonly FinacleLine[],candidate:readonly FinacleLine[]){
 const c=compareFinacleCandidates(previous,candidate),a=c.previous,b=c.candidate
 const summary='Previous → retry: '+a.rows+' → '+b.rows+' fragments; syntactically valid money fields '+a.valid+'/'+a.occupied+' → '+b.valid+'/'+b.occupied+'. '
 const columns=['Ledger date','Value date','Instrument','Withdrawal','Deposit','Balance','Narrative']
 return summary+(c.aligned?c.changed+' changed cells'+(c.differences.length?': '+c.differences.map(d=>'line '+d.line+' '+columns[d.column]+' '+JSON.stringify(d.before.slice(0,80))+' → '+JSON.stringify(d.after.slice(0,80))).join('; '):'')+(c.changed!>c.differences.length?' (first 8 shown)':'')+'.':'Row anchors differ or are ambiguous; no cell-by-cell pairing.')+' Syntax is not accuracy; verify against the original source.'
}
function finacleDate(raw:string){
 const value=digits(raw).replace(/\s+/g,'')
 const m=/^(\d{2})[-/](\d{2})[-/](20\d{2})$/.exec(value)
 if(!m)throw Error('FINACLE_DATE')
 const iso=m[3]+'-'+m[2]+'-'+m[1],t=new Date(iso+'T00:00:00Z')
 if(!Number.isFinite(t.getTime())||t.toISOString().slice(0,10)!==iso)throw Error('FINACLE_DATE')
 return iso
}
export function finacleCreditAmount(raw:string,side:'Cr'|'Dr',blank=false){
 if(blank&&!raw.trim())return 0
 const m=/^(.+?)\s+(Cr|Dr)$/i.exec(digits(raw.trim()))
 if(!m||m[2]!.toLowerCase()!==side.toLowerCase()||!/\.\d{2}$/.test(m[1]!))throw Error('FINACLE_AMOUNT')
 return asrlmTotal(m[1]!)
}
type SourceSpan=Readonly<{firstLine:number;lastLine:number}>
type SourceCell=Readonly<{line:number;column:number}>
class BankFieldError extends Error{
 readonly cell:SourceCell
 constructor(message:string,cell:SourceCell){super(message);this.cell=cell}
}
function observationCell(lines:readonly FinacleLine[],span:SourceSpan,column:number):SourceCell{
 for(let n=span.firstLine;n<=span.lastLine;n++)if(lines[n-1]?.cells[column]?.trim())return {line:n,column}
 return {line:span.firstLine,column}
}
// Only a new day/month prefix begins a new row. Year-only continuations
// may extend a pending date; amount fields may never be concatenated.
export function assembleFinacleLineReview(lines:readonly FinacleLine[],pageCount:number){
 if(!Number.isInteger(pageCount)||pageCount<1||pageCount>20||lines.length>8000)throw Error('FINACLE_LINE_LIMIT')
 const rows:FinacleBankRow[]=[],spans:{firstLine:number;lastLine:number}[]=[]
 let pending:{cells:string[];start:number;end:number;firstLine:number;lastLine:number}|null=null,previousPage=1
 function finish(){
   if(!pending)return
   const {cells,start,end}=pending
   let column=0
   try{
     const [ledger,value,instrument,withdrawal,deposit,balance,narrative]=cells as [string,string,string,string,string,string,string]
     const ledgerDate=finacleDate(ledger)
     column=1
     const valueDate=finacleDate(value)
     column=3
     const withdrawalPaise=finacleCreditAmount(withdrawal,'Dr',true)
     column=4
     const depositPaise=finacleCreditAmount(deposit,'Cr',true)
     column=5
     const balancePaise=finacleCreditAmount(balance,'Cr')
     const row={ledgerDate,valueDate,instrument:instrument||null,narrative,withdrawalPaise,depositPaise,balancePaise,sourcePageStart:start,sourcePageEnd:end}
     column=!narrative.trim()?6:3
     if(!narrative.trim()||((row.withdrawalPaise>0)===(row.depositPaise>0)))throw Error('FINACLE_ROW_FIELDS')
     column=-1
     rows.push(Object.freeze(row));spans.push(Object.freeze({firstLine:pending.firstLine,lastLine:pending.lastLine}))
     if(rows.length>FINACLE_BANK_ROW_LIMIT)throw Error('FINACLE_LINE_LIMIT')
   }catch(e){
     const message='Source pages '+start+'–'+end+', lines '+pending.firstLine+'–'+pending.lastLine+', transaction '+(rows.length+1)+': '+(e instanceof Error?e.message:'FINACLE_ROW')
     if(column<0)throw Error(message)
     throw new BankFieldError(message,observationCell(lines,pending,column))
   }
   pending=null
 }
 for(const [index,line] of lines.entries()){
   if(!Number.isInteger(line.page)||line.page<previousPage||line.page>pageCount||line.cells.length!==7||line.cells.some(v=>typeof v!=='string'||v.length>500||/[\u0000-\u001f\u007f]/u.test(v)))throw Error('FINACLE_LINE_'+(index+1))
   previousPage=line.page
   const cells=line.cells.map(s=>s.trim())
   if(cells.every(s=>!s))continue
   const ledger=digits(cells[0]!).replace(/\s+/g,'')
   const previousLedger=digits(pending?.cells[0]??'').replace(/\s+/g,'')
   // Only explicitly separated day fragments can start a row.
   const dayOnly=/^\d{2}[-/]$/
   const start=/^\d{2}[-/]\d{2}(?:[-/]|$)/.test(ledger)||dayOnly.test(ledger)&&(!pending||/^\d{2}[-/]\d{2}[-/]20\d{2}$/.test(previousLedger))
   if(start){finish();pending={cells:[...cells],start:line.page,end:line.page,firstLine:index+1,lastLine:index+1};continue}
   if(!pending||line.page-pending.start>1)throw Error('FINACLE_ORPHAN_LINE_'+(index+1))
   // Cross-page continuation must complete a date or a missing monetary
   // field; narrative-only material at a page boundary is ambiguous.
   if(line.page>pending.end&&!cells.slice(0,6).some(Boolean))throw Error('FINACLE_AMBIGUOUS_CONTINUATION_'+(index+1))
   for(let column=0;column<7;column++){
     const value=cells[column]!;if(!value)continue
     const previous=pending.cells[column]!
     if(!previous){pending.cells[column]=value;continue}
     if(column===6){pending.cells[column]=previous+' '+value;continue}
     if(column<=1&&/^\d{2}[-/]\d{2}[-/]?$/.test(digits(previous).replace(/\s+/g,''))&&/^20\d{2}$/.test(digits(value))){
       pending.cells[column]=previous.replace(/[-/]$/,'')+'-'+value;continue
     }
     // Wrapped value date may have day, month and year on separate lines.
     if((column===0&&/^\d{2}[-/]$/.test(digits(previous).replace(/\s+/g,''))||column===1&&/^\d{2}[-/]?$/.test(digits(previous)))&&/^\d{2}[-/]?$/.test(digits(value))){
       pending.cells[column]=previous.replace(/[-/]$/,'')+'-'+value;continue
     }
     throw Error('FINACLE_CONFLICTING_CONTINUATION_'+(index+1)+'_'+(column+1))
   }
   pending.end=line.page;pending.lastLine=index+1
 }
 finish()
 if(!rows.length)throw Error('FINACLE_NO_TRANSACTIONS')
 return Object.freeze({rows:Object.freeze(rows),spans:Object.freeze(spans)})
}
export function assembleFinacleLines(lines:readonly FinacleLine[],pageCount:number){return assembleFinacleLineReview(lines,pageCount).rows}


// Match the complete normalized narrative and require the bank direction.
// Unknown, reversed and mixed descriptions retain a neutral movement label.
export function finaclePurpose(row:FinacleBankRow){
 if(!Number.isSafeInteger(row.depositPaise)||!Number.isSafeInteger(row.withdrawalPaise))throw Error('FINACLE_ROW_AMOUNT')
 const side=row.depositPaise>0&&row.withdrawalPaise===0?'receipt':row.withdrawalPaise>0&&row.depositPaise===0?'payment':null
 if(!side)throw Error('FINACLE_ROW_AMOUNT')
 const id=FINACLE_ADAPTER.purposes[narrativeKey(row.narrative)]
 return id&&bankPurposeLabels[id].side===side?id:null
}
export function finacleParticularsSuggestion(row:FinacleBankRow,language:'en'|'as'){
 const id=finaclePurpose(row)
 if(id)return bankPurposeLabels[id][language]
 if(row.depositPaise>0)return language==='as'?'বেংকত জমা':'Bank deposit'
 return language==='as'?'বেংকৰ পৰা উলিওৱা':'Bank withdrawal'
}
export type FinacleParticulars=Readonly<Record<number,string>>
export function validateFinacleParticulars(value:string){
 if(typeof value!=='string'||value.length>120||/[\u0000-\u001f\u007f]/u.test(value))throw Error('FINACLE_PARTICULARS')
 return value.trim()
}
export function finacleMonthlyReport(format:AsrlmFormat,statement:FinacleBankStatement,month:string,reviewed:boolean,language:'en'|'as'='en',particulars:FinacleParticulars={}){
 if(reviewed!==true)throw Error('FINACLE_REVIEW_REQUIRED')
 const draft=projectFinacleBankDraft(statement),m=draft.months.find(x=>x.month===month)
 if(!m)throw Error('FINACLE_MONTH')
 const entries=Object.entries(particulars)
 if(entries.length>statement.rows.length||entries.some(([key,value])=>!/^(0|[1-9]\d*)$/.test(key)||Number(key)>=statement.rows.length||validateFinacleParticulars(value)!==value||!value))throw Error('FINACLE_PARTICULARS')
 const description=(t:typeof m.transactions[number])=>Object.hasOwn(particulars,t.sourceIndex)?particulars[t.sourceIndex]+' — '+t.narrative:t.narrative
 const labels:Record<AsrlmRole,string>={opening:'Opening bank balance',receiptTotal:'Total bank available',paymentTotal:'Total bank payments',closing:'Closing bank balance',overall:'Grand bank total'}
 const label=(r:AsrlmRole)=>language==='as'?format.roles[r]:labels[r]
 const blank=(text:string)=>([text,'','','','','',''] as (string|number)[])
 const row=(date:string,description:string,bank:number)=>([date,description,'','','',bank,bank] as (string|number)[])
 const available=m.openingBankPaise+m.depositPaise
 if(!Number.isSafeInteger(available)||available!==m.withdrawalPaise+m.closingBankPaise)throw Error('FINACLE_MONTH_BALANCE')
 const english=['Date','Particulars','General ledger folio','Reference','Cash','Bank','Bank-only total']
 const headers=format.columns.map((c,i)=>i===6?(language==='as'?'বেংকৰ মুঠ':'Bank-only total'):language==='as'?c.label:english[i]!)
 const receipts=[row('',label('opening'),m.openingBankPaise),...m.transactions.filter(t=>t.side==='receipt').map(t=>row(asrlmDisplayDate(t.ledgerDate),description(t),t.bankPaise)),row('',label('receiptTotal'),available)]
 const payments=[...m.transactions.filter(t=>t.side==='payment').map(t=>row(asrlmDisplayDate(t.ledgerDate),description(t),t.bankPaise)),row('',label('paymentTotal'),m.withdrawalPaise),row('',label('closing'),m.closingBankPaise),row('',label('overall'),available)]
 const audit=m.transactions.map(t=>[t.ledgerDate,t.valueDate,t.instrument??'',t.narrative,t.sourcePageStart===t.sourcePageEnd?String(t.sourcePageStart):t.sourcePageStart+'–'+t.sourcePageEnd,t.side==='receipt'?t.bankPaise:'',t.side==='payment'?t.bankPaise:''])
 const rows=[blank('BANK-STATEMENT-DERIVED TRAINING DRAFT — NOT A COMPLETE CASH BOOK'),blank('Activity month: '+month+'; coverage limited to supplied statement.'),blank('Cash, ledger folio and voucher fields unknown; totals are BANK ONLY.'),blank((draft.pdfPages?'Parent PDF SHA-256: ':'Source SHA-256: ')+draft.sourceSha256),...(draft.pdfPages??[]).map(p=>blank('PDF page '+p.pageIndex+'/'+p.pageCount+' | Raster PNG SHA-256: '+p.pngSha256+' | '+p.width+' × '+p.height)),blank(language==='as'?format.sides.receipt.title:'Receipts'),headers,...receipts,blank(''),blank(language==='as'?format.sides.payment.title:'Payments'),headers,...payments,blank(''),blank('Original bank movement evidence'),['Ledger date','Value date','Instrument','Original narrative','Source pages','Deposit','Withdrawal'],...audit]
 const physicalHeaders=headers.flatMap((value,i)=>i===4||i===5?[value+' '+(language==='as'?'টকা':'(Rs)'),language==='as'?'পইচা':'Paise']:[value])
 const physical=(values:readonly (string|number)[])=>values.flatMap((value,i)=>{
   if(i===4||i===5){
     if(value==='')return ['','']
     if(typeof value!=='number'||!Number.isSafeInteger(value)||value<0)throw Error('FINACLE_PHYSICAL_AMOUNT')
     return [Math.floor(value/100).toLocaleString('en-IN'),String(value%100).padStart(2,'0')]
   }
   return [typeof value==='number'?(Math.floor(value/100).toLocaleString('en-IN')+'.'+String(value%100).padStart(2,'0')):value]
 })
 return {month,headers,receipts,payments,rows,physical:{headers:physicalHeaders,receipts:receipts.map(physical),payments:payments.map(physical)},postingAuthorized:false as const,completeCashBook:false as const}
}


// Only explicitly labelled credit balances are OCR suggestions. Do not infer
// opening/closing balances from transaction rows or arithmetic.
export type FinacleHeaderCandidate=Readonly<{kind:'opening'|'closing';page:number;raw:string;paise:number}>
export function extractFinacleHeaderCandidates(text:string,page:number):readonly FinacleHeaderCandidate[]{
 if(typeof text!=='string'||text.length>1_000_000||!Number.isInteger(page)||page<1||page>20)throw Error('FINACLE_HEADER_LIMIT')
 const lines=text.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 if(lines.length>5000)throw Error('FINACLE_HEADER_LIMIT')
 const candidates:FinacleHeaderCandidate[]=[]
 for(let i=0;i<lines.length;i++){
   const line=lines[i]!
   const match=/^(opening|closing)\s+(?:bank\s+)?balance\s*[:=]?\s*(.*)$/i.exec(line)
   if(!match)continue
   // Sparse-text OCR sometimes puts the value on the immediately following
   // line. Only a standalone, fully specified Cr amount is eligible.
   const raw=(match[2]!.trim()||lines[i+1]||'').replace(/\s+/g,' ')
   if(raw.length>64||!/^[0-9০-৯,]+\.\d{2}\s+Cr$/i.test(digits(raw)))continue
   let paise:number
   try{paise=finacleCreditAmount(raw,'Cr')}catch{continue}
   const kind=match[1]!.toLowerCase() as 'opening'|'closing'
   if(candidates.some(c=>c.kind===kind&&c.paise===paise))continue
   if(candidates.length>=8)throw Error('FINACLE_HEADER_LIMIT')
   candidates.push(Object.freeze({kind,page,raw,paise}))
 }
 return Object.freeze(candidates)
}

// Spatially bind explicit labels to their adjacent amount on the same
// printed baseline, including two-column statement headers. Suggestions only.
export function extractFinacleSpatialHeaderCandidates(tsv:string,width:number,height:number,page:number,top:number):readonly FinacleHeaderCandidate[]{
 if(typeof tsv!=='string'||tsv.length>1_000_000||!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>4096||height>4096||!Number.isInteger(page)||page<1||page>20||!Number.isInteger(top)||top<1||top>1000)throw Error('FINACLE_HEADER_LIMIT')
 const lines=tsv.split(/\r?\n/);if(lines.length>5001)throw Error('FINACLE_HEADER_LIMIT')
 type Word={x:number;y:number;w:number;h:number;text:string}
 const words:Word[]=[]
 for(const line of lines){
   const p=line.split('\t');if(p.length!==12||p[0]!=='5'||p[1]!=='1')continue
   const [x,y,w,h,confidence]=p.slice(6,11).map(Number) as [number,number,number,number,number]
   const value=p[11]!.trim()
   if(![x,y,w,h].every(Number.isSafeInteger)||x<0||y<0||w<1||h<1||x+w>width||y+h>height||!Number.isFinite(confidence)||confidence<50||confidence>100||!value||value.length>120||/[\u0000-\u001f\u007f]/u.test(value)||(y+h)*1000>top*height)continue
   words.push({x,y,w,h,text:value});if(words.length>2000)throw Error('FINACLE_HEADER_LIMIT')
 }
 const candidates:FinacleHeaderCandidate[]=[]
 for(const anchor of words){
   const kind=anchor.text.toLowerCase()
   if(kind!=='opening'&&kind!=='closing')continue
   const near=words.filter(w=>w.x>=anchor.x+anchor.w&&Math.abs(w.y+w.h/2-anchor.y-anchor.h/2)<=Math.min(w.h,anchor.h)*.55).sort((a,b)=>a.x-b.x)
   let cursor=0,previous=anchor
   function take(maxGap:number){
     const w=near[cursor];if(!w||w.x<previous.x+previous.w||w.x-previous.x-previous.w>maxGap*width)return undefined
     cursor++;previous=w;return w.text
   }
   let label=take(.04)?.toLowerCase();if(label==='bank')label=take(.04)?.toLowerCase()
   if(!label||!/^balance[:=]?$/.test(label))continue
   let amount=take(.20);if(amount===':'||amount==='=')amount=take(.20)
   if(!amount)continue
   let raw=amount
   if(/^[0-9০-৯,]+\.\d{2}$/.test(digits(raw))){const suffix=take(.04);if(!suffix)continue;raw+=' '+suffix}
   if(!/^[0-9০-৯,]+\.\d{2}\s+Cr$/i.test(digits(raw)))continue
   let paise:number
   try{paise=finacleCreditAmount(raw,'Cr')}catch{continue}
   if(candidates.some(c=>c.kind===kind&&c.paise===paise))continue
   if(candidates.length>=8)throw Error('FINACLE_HEADER_LIMIT')
   candidates.push(Object.freeze({kind,page,raw,paise}))
 }
 return Object.freeze(candidates)
}

// Advisory deskew from several separated thin, nearly continuous rulings.
// Never transform a source or infer table cells; abstain on weak/ambiguous evidence.
export function suggestGridDeskew(source:Uint8ClampedArray,width:number,height:number){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<240||height<240||width>4096||height>4096||width*height>8_000_000||source.length!==width*height*4)throw Error('GRID_DESKEW_PIXELS')
 const columns=Array.from({length:31},(_,i)=>Math.round(width*(.2+.6*i/30)))
 const center=(width-1)/2,min=Math.ceil(height*.12),max=Math.floor(height*.88)
 const dark=(x:number,y:number)=>{const i=(y*width+x)*4;return source[i+3]!>=200&&source[i]!<=110&&source[i+1]!<=110&&source[i+2]!<=110}
 const candidates:{angle:number;lines:number;score:number}[]=[]
 for(let half=-24;half<=24;half++){
   const angle=half/2,slope=Math.tan(angle*Math.PI/180),offsets=columns.map(x=>Math.round((x-center)*slope))
   const hits:{y:number;count:number}[]=[]
   for(let y=min;y<max;y++){
     let count=0
     for(let j=0;j<columns.length;j++){const py=y+offsets[j]!;if(py>=0&&py<height&&dark(columns[j]!,py))count++}
     if(count>=27)hits.push({y,count})
   }
   const groups:{y:number;count:number}[]=[]
   for(let i=0;i<hits.length;){
     let j=i+1;while(j<hits.length&&hits[j]!.y===hits[j-1]!.y+1)j++
     if(j-i<=Math.max(4,Math.floor(height/500)))groups.push(hits.slice(i,j).reduce((a,b)=>a.count>=b.count?a:b))
     i=j
   }
   if(groups.length>=4&&groups[groups.length-1]!.y-groups[0]!.y>=height*.2&&groups.every((g,i)=>i===0||g.y-groups[i-1]!.y>=Math.max(8,height*.012)))candidates.push({angle,lines:groups.length,score:groups.reduce((n,g)=>n+g.count,0)})
 }
 candidates.sort((a,b)=>b.lines-a.lines||b.score-a.score||Math.abs(a.angle)-Math.abs(b.angle)||a.angle-b.angle)
 const best=candidates[0]
 if(!best||Math.abs(best.angle)===12||candidates.some(c=>Math.abs(c.angle-best.angle)>1&&c.lines>=best.lines-1&&c.score>=best.score*.9))return null
 return {correctionDegrees:best.angle===0?0:-best.angle,lineGroups:best.lines}
}


// Local independent reference for a dummy source page. Identity and physical
// cell shape are mandatory. Unlike AI import, this never returns editable rows.
export function measureAsrlmReferenceJson(format:AsrlmFormat,side:AsrlmSide,sourceSha256:string,observed:readonly AsrlmCells[],raw:string){
 if(typeof raw!=='string'||raw.length>ASRLM_AI_DRAFT_LIMIT||!/^[a-f0-9]{64}$/.test(sourceSha256)||!['receipt','payment'].includes(side))throw Error('ASRLM_REFERENCE_LIMIT')
 let parsed:unknown
 try{parsed=JSON.parse(raw)}catch{throw Error('ASRLM_REFERENCE_JSON')}
 if(!Array.isArray(parsed)||parsed.length!==4||parsed[0]!=='asrlm-reference-v1'||parsed[1]!==side||parsed[2]!==sourceSha256)throw Error('ASRLM_REFERENCE_IDENTITY')
 const rows:unknown=parsed[3]
 if(!Array.isArray(rows)||rows.length!==format.rowsPerPage||rows.some(row=>!Array.isArray(row)||row.length!==9||row.some(cell=>typeof cell!=='string'||cell.length>120||/[\u0000-\u001f\u007f]/.test(cell))))throw Error('ASRLM_REFERENCE_CELLS')
 const reference=rows as string[][]
 if(!reference.some(row=>row.some(cell=>cell.trim()))||asrlmAiHasUnclear(reference))throw Error('ASRLM_REFERENCE_UNRESOLVED')
 return measureAsrlmCellAccuracy(format,observed,reference)
}


// Conservative wrong-document warning, not an automatic classification.
// Never use extracted financial values or personal header details.
export function looksLikeFinacleStatement(tsv:string){
 if(typeof tsv!=='string'||tsv.length>1_000_000)return false
 const lines=tsv.split(/\r?\n/);if(lines.length>5001)return false
 const words=lines.flatMap(line=>{const p=line.split('\t');return p.length===12&&p[0]==='5'&&p[1]==='1'?[p[11]!]:[]})
 const text=words.join(' ').toLowerCase().replace(/[^a-z]+/g,' ').trim()
 const has=(label:string)=>(' '+text+' ').includes(' '+label+' ')
 return has('bank statement')||(has('opening balance')&&has('closing balance'))||
   ((has('ledger date')||has('date ledger'))&&(has('value date')||has('date value'))&&has('withdrawal')&&has('deposit')&&has('balance'))
}


// Annual bank-only report policy v1. Reporting boundaries and source coverage
// are independent: neither transaction dates nor a balanced ledger prove coverage.
export type FinacleAnnualPolicy=Readonly<{version:1;monthNames?:Readonly<Record<'en'|'as',readonly string[]>>;weekEnds:readonly number[];weekNames:Readonly<Record<'en'|'as',readonly string[]>>;weekSuffix:Readonly<Record<'en'|'as',Readonly<Record<AsrlmSide,string>>>>}>
export const FINACLE_ANNUAL_POLICY:FinacleAnnualPolicy=Object.freeze({
 version:1,weekEnds:Object.freeze([7,14,21,28,31]),
 weekNames:Object.freeze({en:Object.freeze(['First','Second','Third','Fourth','Fifth']),as:Object.freeze(['প্ৰথম','দ্বিতীয়','তৃতীয়','চতুৰ্থ','পঞ্চম'])}),
 weekSuffix:Object.freeze({en:Object.freeze({receipt:' weekly receipts',payment:' weekly payments'}),as:Object.freeze({receipt:' সাপ্তাহিক জমা',payment:' সাপ্তাহিক খৰচ'})})
})
export function compileFinacleAnnualPolicy(input:unknown):FinacleAnnualPolicy{
 const hasMonths=!!input&&typeof input==='object'&&Object.hasOwn(input,'monthNames')
 const r=obj(input,['version','weekEnds','weekNames','weekSuffix',...(hasMonths?['monthNames']:[])])
 // Weekly intervals are fixed in this revision; configuration changes labels,
 // not accounting dates or the established 1–7, 8–14, ... grouping contract.
 const ends=r.weekEnds
 if(r.version!==1||!Array.isArray(ends)||ends.length!==5||[7,14,21,28,31].some((v,i)=>ends[i]!==v))return fail()
 const names=obj(r.weekNames,['en','as']),suffixes=obj(r.weekSuffix,['en','as'])
 const compileNames=(values:unknown,count:number)=>{
   if(!Array.isArray(values)||values.length!==count)return fail()
   const out=Array.from(values,v=>label(v))
   if(new Set(out.map(aliasKey)).size!==count)return fail()
   return Object.freeze(out)
 }
 const months=hasMonths?obj(r.monthNames,['en','as']):null
 const monthNames=months?Object.freeze({en:compileNames(months.en,12),as:compileNames(months.as,12)}):undefined
 const compileSuffix=(lang:'en'|'as')=>{const v=obj(suffixes[lang],['receipt','payment']);return Object.freeze({receipt:label(v.receipt),payment:label(v.payment)})}
 return Object.freeze({version:1,...(monthNames?{monthNames}:{}),weekEnds:FINACLE_ANNUAL_POLICY.weekEnds,weekNames:Object.freeze({en:compileNames(names.en,5),as:compileNames(names.as,5)}),weekSuffix:Object.freeze({en:compileSuffix('en'),as:compileSuffix('as')})})
}
// Month keys remain the stable identifiers, even when labels are customized.
export function registerMonthLabel(format:AsrlmFormat,month:string,language:'en'|'as'){
 if(!/^20\d\d-(0[1-9]|1[012])$/.test(month))throw Error('FINACLE_ANNUAL_PERIOD')
 const name=format.annual.monthNames?.[language][Number(month.slice(5))-1]
 return name?name+' · '+month:month
}
export function registerHeadings(config:BookConfig,headers:readonly string[],side:AsrlmSide,language:'en'|'as'){
 if(headers.length!==9)throw Error('FINACLE_REGISTER_COLUMNS')
 return Object.freeze(headers.map((h,i)=>i===3?config.register.sides[side].reference[language]:h))
}
// Only generated dates and amount cells change script. Descriptions (including
// source narratives), references, folios and all source evidence stay verbatim.
export function registerDigits(text:string,numerals:'latin'|'as'){
 return numerals==='as'?text.replace(/[0-9]/g,d=>'০১২৩৪৫৬৭৮৯'[Number(d)]!):text
}
export function registerRows(rows:readonly (readonly string[])[],numerals:'latin'|'as'){
 if(numerals!=='latin'&&numerals!=='as')throw Error('FINACLE_REGISTER_NUMERALS')
 if(rows.some(row=>row.length!==9))throw Error('FINACLE_REGISTER_COLUMNS')
 if(numerals==='latin')return rows
 return Object.freeze(rows.map(row=>Object.freeze(row.map((s,i)=>i===0||i>=4?registerDigits(s,numerals):s))))
}
export type FinacleAnnualPeriod=Readonly<{startMonth:string;coverageStart:string;coverageEnd:string;coverageConfirmed:boolean}>
export type FinacleCoverage='covered'|'partial'|'uncovered'
type AnnualMovement=ReturnType<typeof projectFinacleBankDraft>['months'][number]['transactions'][number]
function annualDate(s:string){
 if(typeof s!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(s))throw Error('FINACLE_ANNUAL_DATE')
 const d=new Date(s+'T00:00:00Z')
 if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==s)throw Error('FINACLE_ANNUAL_DATE')
 return s
}
function statementCoverage(start:string,end:string,first:string,last:string):FinacleCoverage{
 return end<first||start>last?'uncovered':start<=first&&end>=last?'covered':'partial'
}
function annualSum(a:number,b:number){
 const n=a+b;if(!Number.isSafeInteger(n)||n<0)throw Error('FINACLE_ANNUAL_TOTAL_BOUNDS');return n
}
// Optional weekday comparison only. Never create, shift or infer a meeting.
export function plannedMeeting(begin:string,finish:string,weekday:number|null){
 if(weekday===null)return null
 if(!Number.isInteger(weekday)||weekday<0||weekday>6)throw Error('FINACLE_MEETING_WEEKDAY')
 const first=new Date(annualDate(begin)+'T00:00:00Z')
 const last=new Date(annualDate(finish)+'T00:00:00Z')
 if(finish<begin||last.getTime()-first.getTime()>6*86400000||begin.slice(0,7)!==finish.slice(0,7))throw Error('FINACLE_MEETING_RANGE')
 first.setUTCDate(first.getUTCDate()+(weekday-first.getUTCDay()+7)%7)
 return first<=last?first.toISOString().slice(0,10):null
}
export function finacleAnnualDraft(statement:FinacleBankStatement,period:FinacleAnnualPeriod,reviewed:boolean){
 if(reviewed!==true||period.coverageConfirmed!==true)throw Error('FINACLE_ANNUAL_REVIEW_REQUIRED')
 if(!/^20\d{2}-(01|04)$/.test(period.startMonth))throw Error('FINACLE_ANNUAL_PERIOD')
 const start=annualDate(period.coverageStart),end=annualDate(period.coverageEnd)
 if(start>end)throw Error('FINACLE_ANNUAL_COVERAGE')
 const draft=projectFinacleBankDraft(statement),transactions=draft.months.flatMap(m=>m.transactions)
 if(transactions.some(t=>t.ledgerDate<start||t.ledgerDate>end))throw Error('FINACLE_ANNUAL_COVERAGE_ROWS')
 const year=Number(period.startMonth.slice(0,4)),offset=Number(period.startMonth.slice(5))-1
 if(year===2099&&offset!==0)throw Error('FINACLE_ANNUAL_PERIOD')
 const balanceBefore=(date:string)=>{let balance=draft.openingBankPaise;for(const t of transactions){if(t.ledgerDate>=date)break;balance=t.balancePaise}return balance}
 let deposits=0,withdrawals=0,count=0
 const months=Array.from({length:12},(_,index)=>{
   const first=new Date(Date.UTC(year,offset+index,1)).toISOString().slice(0,10)
   const last=new Date(Date.UTC(year,offset+index+1,0)).toISOString().slice(0,10)
   const month=first.slice(0,7),days=Number(last.slice(8))
   const coverage=statementCoverage(start,end,first,last)
   const rows=transactions.filter(t=>t.ledgerDate>=first&&t.ledgerDate<=last)
   let credits=0,debits=0
   for(const t of rows){credits=annualSum(credits,t.depositPaise);debits=annualSum(debits,t.withdrawalPaise)}
   deposits=annualSum(deposits,credits);withdrawals=annualSum(withdrawals,debits);count+=rows.length
   const opening=coverage!=='uncovered'&&start<=first?balanceBefore(first):null
   const closing=coverage!=='uncovered'&&end>=last?(rows.at(-1)?.balancePaise??balanceBefore(first)):null
   // Even a partial month may have a known month-end, but a partial activity
   // total is not a complete-month total. No value is inferred for cash.
   const observed=coverage==='uncovered'?null:rows.at(-1)?.balancePaise??balanceBefore(first)
   if(opening!==null&&closing!==null&&annualSum(opening,credits)!==annualSum(closing,debits))throw Error('FINACLE_ANNUAL_MONTH_BALANCE')
   let carry=balanceBefore(first)
   const weeks=FINACLE_ANNUAL_POLICY.weekEnds.flatMap((limit,i)=>{
     const from=i*7+1;if(from>days)return []
     const to=Math.min(limit,days)
     const begin=month+'-'+String(from).padStart(2,'0'),finish=month+'-'+String(to).padStart(2,'0')
     const status=statementCoverage(start,end,begin,finish)
     const weekly=rows.filter(t=>t.ledgerDate>=begin&&t.ledgerDate<=finish)
     const deposits=weekly.reduce((n,t)=>annualSum(n,t.depositPaise),0)
     const withdrawals=weekly.reduce((n,t)=>annualSum(n,t.withdrawalPaise),0)
     const before=carry
     carry=weekly.at(-1)?.balancePaise??before
     if(annualSum(before,deposits)!==annualSum(carry,withdrawals))throw Error('FINACLE_WEEK_BALANCE')
     // A partial interval may establish just one of its two boundary balances.
     return [Object.freeze({week:i+1,from,to,begin,finish,coverage:status,transactions:Object.freeze(weekly),
       openingBankPaise:status!=='uncovered'&&start<=begin?before:null,
       closingBankPaise:status!=='uncovered'&&end>=finish?carry:null,
       depositPaise:status==='uncovered'?null:deposits,withdrawalPaise:status==='uncovered'?null:withdrawals})]
   })
   return Object.freeze({month,first,last,coverage,openingBankPaise:opening,closingBankPaise:closing,lastObservedBankPaise:observed,
     depositPaise:coverage==='uncovered'?null:credits,withdrawalPaise:coverage==='uncovered'?null:debits,
     cashOpeningPaise:null,cashClosingPaise:null,weeks:Object.freeze(weeks),transactionCount:rows.length})
 })
 const covered=months.filter(m=>m.coverage==='covered').length
 const partial=months.filter(m=>m.coverage==='partial').length
 const coverage=Object.freeze({covered,partial,uncovered:12-covered-partial,
   excludedCount:draft.transactionCount-count,excludedDeposits:draft.depositPaise-deposits,excludedWithdrawals:draft.withdrawalPaise-withdrawals})
 return Object.freeze({period:Object.freeze({...period}),sourceSha256:draft.sourceSha256,pdfPages:draft.pdfPages,months:Object.freeze(months),coverage,
   depositPaise:deposits,withdrawalPaise:withdrawals,transactionCount:count,postingAuthorized:false as const,completeCashBook:false as const})
}
export function annualScopeLabel(draft:ReturnType<typeof finacleAnnualDraft>,language:'as'|'en',numerals:'latin'|'as'){
 const c=draft.coverage
 const amount=(n:number)=>'₹'+Math.floor(n/100).toLocaleString('en-IN')+'.'+String(n%100).padStart(2,'0')
 const range=draft.months[0]!.first+' – '+draft.months[11]!.last
 const coverage=language==='as'
   ?'বেংক বিবৃতিৰ মাহ · সম্পূৰ্ণ '+c.covered+' · আংশিক '+c.partial+' · তথ্য নাই '+c.uncovered
   :'Bank statement months · Full '+c.covered+' · Partial '+c.partial+' · Uncovered '+c.uncovered
 const included=language==='as'?'বছৰটোৰ নথিভুক্ত লেনদেন ':'Recorded transactions in year '
 const excluded=language==='as'?'বছৰটোৰ বাহিৰৰ লেনদেন ':'Transactions outside this year '
 const totals=(count:number,credit:number,debit:number)=>count+' (Cr '+amount(credit)+', Dr '+amount(debit)+')'
 return registerDigits(range+' · '+coverage+'. '+included+totals(draft.transactionCount,draft.depositPaise,draft.withdrawalPaise)+'.'+
   (c.excludedCount?' '+excluded+totals(c.excludedCount,c.excludedDeposits,c.excludedWithdrawals)+'.':''),numerals)
}
export type FinacleAnnualPage=Readonly<{month:string;side:AsrlmSide;part:number;parts:number;coverage:FinacleCoverage;headings:readonly string[];rows:readonly (readonly string[])[]}>
// Select complete logical sheets, including every continuation of a side.
export function selectAnnualSheets(pages:readonly FinacleAnnualPage[],month:string|null,side:AsrlmSide|'both'){
 if(side!=='both'&&side!=='receipt'&&side!=='payment')throw Error('FINACLE_EXPORT_SIDE')
 const selected=pages.filter(p=>(month===null||month===p.month)&&(side==='both'||side===p.side))
 if(!selected.length)throw Error('FINACLE_EXPORT_SELECTION')
 return selected
}
export function finacleAnnualPages(format:AsrlmFormat,statement:FinacleBankStatement,period:FinacleAnnualPeriod,reviewed:boolean,language:'en'|'as'='en',particulars:FinacleParticulars={},supplement?:FinacleCashSupplement){
 const draft=finacleAnnualDraft(statement,period,reviewed),cash=supplement?projectFinacleCashSupplement(statement,period,reviewed,supplement):null
 if(!cash&&draft.coverage.uncovered===12)throw Error(language==='as'?'বেংক বিবৃতিৰ তাৰিখৰ সৈতে মিলা প্ৰতিবেদন বৰ্ষ বাছক।':'Choose a reporting year that overlaps the statement dates.')
 const contra=new Map(cash?.movements.filter(m=>m.kind==='contra').map(m=>[m.sourceIndex,m])??[])
 const classified=new Map(cash?.partyLedger?.bankClassifications.map(t=>[t.sourceIndex,t])??[])
 const entries=Object.entries(particulars)
 if(entries.length>statement.rows.length||entries.some(([key,value])=>!/^(0|[1-9]\d*)$/.test(key)||Number(key)>=statement.rows.length||validateFinacleParticulars(value)!==value||!value))throw Error('FINACLE_PARTICULARS')
 const headers=format.columns.map((c,i)=>language==='as'?(i===6&&!cash?'বেংকৰ মুঠ':c.label):['Date','Particulars','General ledger folio','Reference','Cash','Bank',cash?'Total':'Bank-only total'][i]!)
 const headings=Object.freeze(headers.flatMap((v,i)=>i===4||i===5?[v+' '+(language==='as'?'টকা':'(Rs)'),language==='as'?'পইচা':'Paise']:[v]))
 const amount=(n:number)=>Math.floor(n/100).toLocaleString('en-IN')+'.'+String(n%100).padStart(2,'0')
 const split=(n:number|null)=>n===null?['','']:[Math.floor(n/100).toLocaleString('en-IN'),String(n%100).padStart(2,'0')]
 const row=(date:string,label:string,n:number|null,c:number|null=null,folio='',reference='',total:number|null=n===null?c:c===null?n:annualSum(n,c))=>Object.freeze([date,label,folio,reference,...split(c),...split(n),total===null?'':amount(total)])
 const desc=(t:AnnualMovement)=>Object.hasOwn(particulars,t.sourceIndex)?particulars[t.sourceIndex]+' — '+t.narrative:t.narrative
 const label=(en:string,as:string)=>language==='as'?as:en
 const pages:FinacleAnnualPage[]=[]
 for(const m of draft.months)for(const side of ['receipt','payment'] as const){
   const cm=cash?.months.find(x=>x.month===m.month)
   const cashOpening=cm?.openingCashPaise??null,cashClosing=cm?.closingCashPaise??null
   const cashReceipts=cm?.receiptPaise??null,cashPayments=cm?.paymentPaise??null
   const combined=(bank:number|null,c:number|null)=>cash?(bank===null||c===null?null:annualSum(bank,c)):bank
   const combinedMovement=(bank:number|null,c:number|null)=>cash&&m.coverage!=='covered'?null:combined(bank,c)
   const chunks:(readonly string[])[][]=[[]]
   const add=(r:readonly string[])=>{let current=chunks.at(-1)!;if(current.length>=format.rowsPerPage){current=[];chunks.push(current)}current.push(r)}
   if(side==='receipt')add(row('',cash?label('Opening cash / bank balances','আৰম্ভণিৰ নগদ / বেংক বাকী'):label('Opening bank balance','আৰম্ভণিৰ বেংক বাকী'),m.openingBankPaise,cashOpening,'','',combined(m.openingBankPaise,cashOpening)))
   for(const week of m.weeks){
     const heading=row('',format.annual.weekNames[language][week.week-1]!+' '+format.annual.weekSuffix[language][side].trim()+' ('+week.from+'–'+week.to+')',null)
     const movements=week.transactions.filter(t=>t.side===side).map(t=>{
       const link=contra.get(t.sourceIndex)
       const classification=classified.get(t.sourceIndex)
       const description=classification&&classification.kind!=='non-party'?FINACLE_PARTY_KINDS[classification.kind][language]+' · '+classification.participant+' — '+desc(t):desc(t)
       return {date:t.ledgerDate,cells:row(asrlmDisplayDate(t.ledgerDate),link?'C ['+link.id+'] '+description:description,t.bankPaise,null,link?.ledgerFolio??'',link?.reference??classification?.reference??'')}
     })
     for(const t of cm?.movements??[]){
       const day=Number(t.date.slice(8))
       if(t.side!==side||day<week.from||day>week.to)continue
       const name=t.kind==='contra'?'C ['+t.id+'] '+(side==='receipt'?label('Bank-to-cash transfer','বেংকৰ পৰা টকা উলিওৱা'):label('Cash-to-bank transfer','বেংকত টকা জমা দিয়া')):FINACLE_CASH_CATEGORIES[t.category!][language]
       movements.push({date:t.date,cells:row(asrlmDisplayDate(t.date),name+(t.participant?' · '+t.participant:'')+(t.meetingDate?' · '+label('Meeting','সভা')+' '+asrlmDisplayDate(t.meetingDate):'')+(t.particulars?' — '+t.particulars:''),null,t.amountPaise,t.ledgerFolio,t.reference)})
     }
     movements.sort((a,b)=>a.date.localeCompare(b.date))
     if(movements.length&&chunks.at(-1)!.length===format.rowsPerPage-1)chunks.push([])
     add(heading)
     // Continuation headings are presentation-only: repeat week context when
     // its transaction rows spill, never copy money or a transaction.
     const continuation=row('',heading[1]!+' '+label('(continued)','(অব্যাহত)'),null)
     for(const t of movements){
       if(chunks.at(-1)!.length===format.rowsPerPage){chunks.push([]);add(continuation)}
       add(t.cells)
     }
   }
   // Keep the final month's summary block together, even if this leaves
   // blank lines on the previous page. Every summary is still emitted once.
   const summaryRows=side==='receipt'?2:3
   if(chunks.at(-1)!.length+summaryRows>format.rowsPerPage)chunks.push([])
   // Leave unused body slots above the final ruled totals, as in the register.
   while(chunks.at(-1)!.length<format.rowsPerPage-summaryRows)add(row('','',null))
   if(side==='receipt'){
     const bankAvailable=m.coverage==='covered'&&m.openingBankPaise!==null&&m.depositPaise!==null?annualSum(m.openingBankPaise,m.depositPaise):null
     const cashAvailable=cm?annualSum(cm.openingCashPaise,cm.receiptPaise):null
     add(row('',cash?label('Recorded cash / bank receipts','নথিভুক্ত নগদ / বেংক জমা'):label('Recorded bank receipts','নথিভুক্ত বেংক জমা'),m.depositPaise,cashReceipts,'','',combinedMovement(m.depositPaise,cashReceipts)))
     add(row('',cash?label('Total cash / bank available','মুঠ নগদ / বেংক জমা'):label('Total bank available','মুঠ বেংক জমা'),bankAvailable,cashAvailable,'','',combined(bankAvailable,cashAvailable)))
   }else{
     const bankGrand=m.coverage==='covered'&&m.closingBankPaise!==null&&m.withdrawalPaise!==null?annualSum(m.closingBankPaise,m.withdrawalPaise):null
     const cashGrand=cm?annualSum(cm.closingCashPaise,cm.paymentPaise):null
     add(row('',cash?label('Recorded cash / bank payments','নথিভুক্ত নগদ / বেংক খৰচ'):label('Recorded bank payments','নথিভুক্ত বেংক খৰচ'),m.withdrawalPaise,cashPayments,'','',combinedMovement(m.withdrawalPaise,cashPayments)))
     add(row('',cash?label('Closing cash / bank balances','শেষৰ নগদ / বেংক বাকী'):label('Closing bank balance','শেষৰ বেংক বাকী'),m.closingBankPaise,cashClosing,'','',combined(m.closingBankPaise,cashClosing)))
     add(row('',cash?label('Grand cash / bank total','সৰ্বমুঠ নগদ / বেংক'):label('Grand bank total','সৰ্বমুঠ বেংক'),bankGrand,cashGrand,'','',combined(bankGrand,cashGrand)))
   }
   for(const [i,rows] of chunks.entries()){
     while(rows.length<format.rowsPerPage)rows.push(row('','',null))
     pages.push(Object.freeze({month:m.month,side,part:i+1,parts:chunks.length,coverage:m.coverage,headings,rows:Object.freeze(rows)}))
   }
 }
 // Keep cash and bank movement totals separate. A confirmed transfer moves
 // both balances and cannot be summed as external income or expenditure.
 const weeklyReview=draft.months.map((m,index)=>{
   const cm=cash?.months[index]
   let carry=cm?.openingCashPaise??null
   const weeks=m.weeks.map(w=>{
     const openingCashPaise:number|null=carry
     const movements=cm?.movements.filter(t=>t.date>=w.begin&&t.date<=w.finish)
     const total=(side:AsrlmSide)=>movements?.reduce((n,t)=>t.side===side?annualSum(n,t.amountPaise):n,0)??null
     const receipts=total('receipt'),payments=total('payment')
     if(carry!==null&&receipts!==null&&payments!==null){
       carry=annualSum(carry,receipts)-payments
       if(carry<0)throw Error('FINACLE_WEEK_CASH')
     }
     const meetings=cash?.meetings.filter(t=>t.date>=w.begin&&t.date<=w.finish).map(t=>t.date)??[]
     return Object.freeze({...w,openingCashPaise,closingCashPaise:carry,receiptCashPaise:receipts,paymentCashPaise:payments,meetings:Object.freeze(meetings)})
   })
   if(cm&&carry!==cm.closingCashPaise)throw Error('FINACLE_WEEK_CASH')
   return Object.freeze({month:m.month,weeks:Object.freeze(weeks)})
 })
 return Object.freeze({draft,cash,pages:Object.freeze(pages),weeklyReview:Object.freeze(weeklyReview)})
}


// Separate, non-posting user-verified cash supplement. A bank row can be
// linked as contra only by an explicit, evidenced selection, never by OCR.
export type FinacleCashCategory=keyof typeof FINACLE_CASH_CATEGORIES
type CashRecordBase=Readonly<{id:string;date:string;reference:string;ledgerFolio:string;particulars:string;verified:true}>
export type FinacleMeeting=Readonly<{date:string;reference:string;attendance:number;verified:true}>
export const FINACLE_MEETING_LIMIT=366
export type FinacleCashRecord=CashRecordBase&(Readonly<{kind:'cash';category:FinacleCashCategory;amountPaise:number;participant?:string;meetingDate?:string}>|Readonly<{kind:'contra';sourceIndex:number}>)
export type FinacleCashSupplement=Readonly<{mode:'verified-cash';sourceSha256:string;periodStart:string;openingCashPaise:number;closingCashPaise:number;openingEvidence:string;closingEvidence:string;records:readonly FinacleCashRecord[];meetings?:readonly FinacleMeeting[];partyLedger?:FinaclePartyLedgerInput;reviewed:true}>
type CashMovement=Readonly<{id:string;date:string;side:AsrlmSide;amountPaise:number;reference:string;ledgerFolio:string;particulars:string;kind:'cash'|'contra';category?:FinacleCashCategory;sourceIndex?:number;participant?:string;meetingDate?:string}>
export const FINACLE_CASH_RECORD_LIMIT=1000
function cashText(s:string,max:number,required=true){
 if(typeof s!=='string'||s.length>max||s!==s.trim()||/[\u0000-\u001f\u007f]/u.test(s)||(required&&!s))throw Error('FINACLE_CASH_EVIDENCE')
 return s
}
function cashAmount(n:number,zero=false){
 if(!Number.isSafeInteger(n)||n<0||(!zero&&n===0)||n>1_000_000_000_000)throw Error('FINACLE_CASH_AMOUNT')
 return n
}
export function projectFinacleCashSupplement(statement:FinacleBankStatement,period:FinacleAnnualPeriod,reviewed:boolean,supplement:FinacleCashSupplement){
 const draft=finacleAnnualDraft(statement,period,reviewed)
 if(supplement.mode!=='verified-cash'||supplement.reviewed!==true||supplement.sourceSha256!==statement.sourceSha256||supplement.periodStart!==period.startMonth)throw Error('FINACLE_CASH_REVIEW_REQUIRED')
 cashAmount(supplement.openingCashPaise,true);cashAmount(supplement.closingCashPaise,true)
 cashText(supplement.openingEvidence,120);cashText(supplement.closingEvidence,120)
 if(!Array.isArray(supplement.records)||supplement.records.length>FINACLE_CASH_RECORD_LIMIT)throw Error('FINACLE_CASH_LIMIT')
 const records:readonly FinacleCashRecord[]=supplement.records
 const first=draft.months[0]!.first,last=draft.months.at(-1)!.last
 const indexed=new Map(draft.months.flatMap(m=>m.weeks.flatMap(w=>w.transactions)).map(t=>[t.sourceIndex,t]))
 const ids=new Set<string>(),references=new Set<string>(),links=new Set<number>(),movements:CashMovement[]=[]
 const meetings=new Map<string,FinacleMeeting>(),meetingRefs=new Set<string>()
 const meetingInput=supplement.meetings??[]
 if(!Array.isArray(meetingInput)||meetingInput.length>FINACLE_MEETING_LIMIT)throw Error('FINACLE_MEETING_LIMIT')
 let previousMeeting=''
 for(const meeting of meetingInput as readonly FinacleMeeting[]){
   if(!meeting||typeof meeting!=='object'||meeting.verified!==true)throw Error('FINACLE_MEETING_REVIEW')
   const date=annualDate(meeting.date),reference=cashText(meeting.reference,80)
   if(date<first||date>last||date<=previousMeeting||meetingRefs.has(reference)||!Number.isSafeInteger(meeting.attendance)||meeting.attendance<1||meeting.attendance>10000)throw Error('FINACLE_MEETING_FIELDS')
   previousMeeting=date;meetingRefs.add(reference);meetings.set(date,Object.freeze({date,reference,attendance:meeting.attendance,verified:true}))
 }
 let previous='',balance=supplement.openingCashPaise,receipts=0,payments=0
 for(const record of records){
   if(!record||typeof record!=='object'||record.verified!==true||!record.id||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(record.id)||ids.has(record.id))throw Error('FINACLE_CASH_ID')
   ids.add(record.id)
   const date=annualDate(record.date)
   if(date<first||date>last||date<previous)throw Error('FINACLE_CASH_ORDER')
   previous=date
   const reference=cashText(record.reference,80),folio=cashText(record.ledgerFolio,80,false),particulars=cashText(record.particulars,120,false)
   // Distinct document/line reference for each cash movement, including
   // multiple uses of one voucher via an explicit line suffix.
   if(references.has(reference))throw Error('FINACLE_CASH_DUPLICATE_REFERENCE')
   references.add(reference)
   let movement:CashMovement
   if(record.kind==='cash'){
     if(!Object.hasOwn(FINACLE_CASH_CATEGORIES,record.category))throw Error('FINACLE_CASH_CATEGORY')
     const participant=record.participant===undefined?'':cashText(record.participant,64)
     const meetingDate=record.meetingDate===undefined?'':annualDate(record.meetingDate)
     if(participant&&!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(participant))throw Error('FINACLE_CASH_PARTICIPANT')
     if(meetingDate&&(!meetings.has(meetingDate)||meetingDate!==date))throw Error('FINACLE_CASH_MEETING_LINK')
     movement={id:record.id,date,side:FINACLE_CASH_CATEGORIES[record.category].side,amountPaise:cashAmount(record.amountPaise),reference,ledgerFolio:folio,particulars,kind:'cash',category:record.category,...(participant?{participant}:{}),...(meetingDate?{meetingDate}:{})}
   }else if(record.kind==='contra'){
     if(Object.hasOwn(record,'participant')||Object.hasOwn(record,'meetingDate'))throw Error('FINACLE_CASH_CONTRA_LINK')
     const t=indexed.get(record.sourceIndex)
     if(!t||links.has(record.sourceIndex)||t.ledgerDate!==date)throw Error('FINACLE_CASH_CONTRA_LINK')
     links.add(record.sourceIndex)
     movement={id:record.id,date,side:t.side==='receipt'?'payment':'receipt',amountPaise:cashAmount(t.bankPaise),reference,ledgerFolio:folio,particulars,kind:'contra',sourceIndex:record.sourceIndex}
   }else throw Error('FINACLE_CASH_KIND')
   if(movement.side==='receipt'){receipts=annualSum(receipts,movement.amountPaise);balance=annualSum(balance,movement.amountPaise)}
   else{payments=annualSum(payments,movement.amountPaise);balance-=movement.amountPaise;if(balance<0)throw Error('FINACLE_CASH_INSUFFICIENT_'+record.id)}
   cashAmount(balance,true);movements.push(Object.freeze(movement))
 }
 if(balance!==supplement.closingCashPaise)throw Error('FINACLE_CASH_CLOSING_BALANCE')
 const meetingSummary=[...meetings.values()].map(meeting=>{
   const rows=movements.filter(t=>t.meetingDate===meeting.date)
   const savings=rows.filter(t=>t.category==='savings'||t.category==='member-savings')
   const identified=new Set(rows.flatMap(t=>t.participant?[t.participant]:[]))
   if(identified.size>meeting.attendance)throw Error('FINACLE_MEETING_ATTENDANCE')
   return Object.freeze({...meeting,linkedRecords:rows.length,identifiedParticipants:identified.size,recordedSavingsPaise:savings.length?savings.reduce((n,t)=>annualSum(n,t.amountPaise),0):null})
 })
 const participantMap=new Map<string,{participant:string;savingsPaise:number;refundPaise:number;loanDisbursedPaise:number;principalRecoveredPaise:number;interestPaise:number}>()
 for(const t of movements){
   if(!t.participant)continue
   let row=participantMap.get(t.participant)
   if(!row){row={participant:t.participant,savingsPaise:0,refundPaise:0,loanDisbursedPaise:0,principalRecoveredPaise:0,interestPaise:0};participantMap.set(t.participant,row)}
   const key=t.category==='savings'||t.category==='member-savings'?'savingsPaise':t.category==='savings-refund'?'refundPaise':t.category==='loan'?'loanDisbursedPaise':t.category==='principal'?'principalRecoveredPaise':t.category==='interest'?'interestPaise':null
   // Unsplit instalments are intentionally not treated as principal or interest.
   if(key)row[key]=annualSum(row[key],t.amountPaise)
 }
 const partyLedger=supplement.partyLedger===undefined?null:projectFinaclePartyLedger(draft,movements,supplement.partyLedger)
 let opening=supplement.openingCashPaise
 const months=draft.months.map(m=>{
   const rows=movements.filter(t=>t.date>=m.first&&t.date<=m.last)
   let credit=0,debit=0
   for(const row of rows)if(row.side==='receipt')credit=annualSum(credit,row.amountPaise);else debit=annualSum(debit,row.amountPaise)
   const closing=annualSum(opening,credit)-debit
   if(!Number.isSafeInteger(closing)||closing<0)throw Error('FINACLE_CASH_MONTH_BALANCE')
   const result=Object.freeze({month:m.month,openingCashPaise:opening,receiptPaise:credit,paymentPaise:debit,closingCashPaise:closing,movements:Object.freeze(rows)})
   opening=closing;return result
 })
 return Object.freeze({mode:'verified-cash' as const,months:Object.freeze(months),openingCashPaise:supplement.openingCashPaise,closingCashPaise:balance,receiptPaise:receipts,paymentPaise:payments,contraCount:links.size,
  movements:Object.freeze(movements),partyLedger,meetings:Object.freeze(meetingSummary),participantActivity:Object.freeze([...participantMap.values()].map(x=>Object.freeze(x))),openingEvidence:supplement.openingEvidence,closingEvidence:supplement.closingEvidence,postingAuthorized:false as const,completeCashBook:false as const})
}


// Positioned PDF text is a separate recognition source, not measured OCR
// confidence. The TSV adapter is internal geometry only; 100 is a sentinel
// required by the existing word parser, not a probability or accuracy claim.
export type FinaclePdfTextRun=Readonly<{left:number;top:number;width:number;height:number;text:string}>
export type FinacleDigitalPage=Readonly<{width:number;height:number;runs:readonly FinaclePdfTextRun[]}>
const digitalHeaders=FINACLE_ADAPTER.columns.map(c=>c.digitalLabels)
export function finacleDigitalPage(page:FinacleDigitalPage,index:number){
 const {width,height,runs}=page
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>4096||height>4096||runs.length<8||runs.length>2000)throw Error('FINACLE_DIGITAL_GEOMETRY')
 const words=[...runs]
 for(const w of words)if(![w.left,w.top,w.width,w.height].every(Number.isSafeInteger)||w.left<0||w.top<0||w.width<1||w.height<1||w.left+w.width>width||w.top+w.height>height||typeof w.text!=='string'||!w.text.trim()||w.text.length>120||/[\u0000-\u001f\u007f\ufffd]/u.test(w.text))throw Error('FINACLE_DIGITAL_RUN')
 const center=(w:FinaclePdfTextRun)=>w.top+w.height/2
 words.sort((a,b)=>center(a)-center(b)||a.left-b.left)
 const groups:{anchor:FinaclePdfTextRun;words:FinaclePdfTextRun[]}[]=[]
 for(const w of words){
   const matches=groups.filter(g=>Math.abs(center(g.anchor)-center(w))<=Math.min(g.anchor.height,w.height)*.55)
   if(matches.length>1)throw Error('FINACLE_DIGITAL_AMBIGUOUS')
   if(matches[0])matches[0].words.push(w);else groups.push({anchor:w,words:[w]})
 }
 for(const g of groups){g.words.sort((a,b)=>a.left-b.left);if(g.words.some((w,i)=>i>0&&w.left<g.words[i-1]!.left+g.words[i-1]!.width-1))throw Error('FINACLE_DIGITAL_OVERLAP')}
 // Recognize seven explicit, separately positioned header runs on one
 // baseline. Multi-line, merged, rotated and unfamiliar headers abstain.
 const matches=groups.filter(g=>g.words.length===7&&g.words.every((w,i)=>digitalHeaders[i]!.includes(w.text.trim().toLowerCase().replace(/\s+/g,' '))))
 if(matches.length!==1)throw Error('FINACLE_DIGITAL_HEADER')
 const header=matches[0]!,headerIndex=groups.indexOf(header)
 const top=Math.ceil(Math.max(...header.words.map(w=>w.top+w.height))*1000/height)
 const edges=[0,...header.words.slice(1).map(w=>Math.floor(w.left*1000/width)-3),1000]
 const layout={top,bottom:1000,edges}
 // All subsequent text is accounted for. Unknown footers, overlapping
 // columns and unplaced runs deliberately cause the entire batch to fall
 // back instead of treating a plausible subtotal as a complete statement.
 if(groups.length<=headerIndex+1)throw Error('FINACLE_DIGITAL_EMPTY')
 const tsv=words.map((w,i)=>[5,1,1,1,1,i+1,w.left,w.top,w.width,w.height,100,w.text.trim()].join('\t')).join('\n')
 const result=extractFinaclePageLines(tsv,width,height,index,layout)
 if(result.unplaced.length||!result.fragments.length)throw Error('FINACLE_DIGITAL_UNPLACED')
 const text=groups.slice(0,headerIndex).map(g=>g.words.map(w=>w.text.trim()).join(' ')).join('\n')
 const headers=[...extractFinacleHeaderCandidates(text,index),...extractFinacleSpatialHeaderCandidates(tsv,width,height,index,top)]
 return Object.freeze({tsv,text,layout,regions:result.regions,fragments:Object.freeze(result.fragments),headers:Object.freeze(headers),runCount:words.length})
}
export function finacleDigitalBatch(pages:readonly (FinacleDigitalPage|null)[],sourceSha256:string){
 if(!pages.length||pages.length>BANK_PDF_PAGE_LIMIT||pages.some(p=>p===null))return null
 if(pages.reduce((n,p)=>n+p!.width*p!.height,0)>BANK_PDF_TOTAL_PIXELS)return null
 try{
   const candidates=pages.map((p,i)=>finacleDigitalPage(p!,i+1))
   const headers=candidates.flatMap(p=>p.headers)
   const match=matchedBankDraft(sourceSha256,candidates,headers)
   return match?Object.freeze({pages:Object.freeze(candidates),...match}):null
 }catch{return null}
}

// Both extraction paths must account for every page and agree with the
// labelled header amounts. A match is a shortcut to review, never approval.
export function matchedBankDraft(sourceSha256:string,pages:readonly {fragments:readonly FinacleLine[];unplaced?:readonly string[]}[],headers:readonly FinacleHeaderCandidate[]){
 if(!pages.length||pages.length>BANK_PDF_PAGE_LIMIT||pages.some((p,i)=>p.unplaced?.length||!p.fragments.length||p.fragments.some(line=>line.page!==i+1)))return null
 try{
   if(headers.some(c=>!Number.isInteger(c.page)||c.page<1||c.page>pages.length||finacleCreditAmount(c.raw,'Cr')!==c.paise))return null
   const balance=(kind:'opening'|'closing')=>{
     const values=headers.filter(c=>c.kind===kind)
     if(!values.length||new Set(values.map(c=>c.paise)).size!==1)throw Error('FINACLE_BALANCE_LABEL')
     return values[0]!
   }
   const opening=balance('opening'),closing=balance('closing')
   const {rows}=assembleFinacleLineReview(pages.flatMap(p=>p.fragments),pages.length)
   if(!rows.length)return null
   const orders=(['newest-first','oldest-first'] as const).filter(order=>{
     try{
       const draft=projectFinacleBankDraft({sourceSha256,pageCount:pages.length,order,openingBankPaise:opening.paise,closingBankPaise:closing.paise,rows})
       return !draft.duplicateCandidates.length&&!draft.pagesWithoutRows.length
     }catch{return false}
   })
   if(!orders.length||(orders.length>1&&rows.length>1))return null
   return Object.freeze({opening,closing,order:orders[0]!,transactionCount:rows.length,reviewRequired:true as const})
 }catch{return null}
}


// A separately attested participant ledger, not a journal or an inferred
// allocation of bank credits. Require full-year coverage and classify every
// in-year bank transaction once (except previously confirmed contra pairs).
export const FINACLE_PARTY_LIMIT=500
export const FINACLE_PARTY_KINDS=Object.freeze({
 savings:{side:'receipt',en:'Savings',as:'সঞ্চয়'},
 principal:{side:'receipt',en:'Loan principal recovery',as:'ঋণৰ মূলধন আদায়'},
 interest:{side:'receipt',en:'Interest collection',as:'ঋণৰ সুদ আদায়'},
 loan:{side:'payment',en:'Loan disbursement',as:'ঋণ প্ৰদান'},
 refund:{side:'payment',en:'Savings refund',as:'সঞ্চয় ঘূৰাই দিয়া'}
} as const)
export type FinaclePartyKind=keyof typeof FINACLE_PARTY_KINDS
export type FinaclePartyBalanceInput=Readonly<{participant:string;openingSavingsPaise:number;openingLoanPaise:number;closingSavingsPaise:number;closingLoanPaise:number;openingEvidence:string;closingEvidence:string}>
export type FinaclePartyBankInput=Readonly<{sourceIndex:number;reference:string}&({kind:'non-party'}|{kind:FinaclePartyKind;participant:string})>
export type FinaclePartyLedgerInput=Readonly<{reviewed:true;parties:readonly FinaclePartyBalanceInput[];bank:readonly FinaclePartyBankInput[]}>
const partyCashKinds:Readonly<Partial<Record<FinacleCashCategory,FinaclePartyKind>>>=Object.freeze({savings:'savings','member-savings':'savings',principal:'principal',interest:'interest',loan:'loan','savings-refund':'refund'})
type PartyLedgerLine=Readonly<{date:string;kind:FinaclePartyKind;participant:string;amountPaise:number;channel:'cash'|'bank';reference:string;sourceIndex?:number}>
export function projectFinaclePartyLedger(draft:ReturnType<typeof finacleAnnualDraft>,cash:readonly CashMovement[],input:FinaclePartyLedgerInput){
 if(input.reviewed!==true||draft.months.some(m=>m.coverage!=='covered'))throw Error('FINACLE_PARTY_FULL_COVERAGE')
 if(!Array.isArray(input.parties)||input.parties.length<1||input.parties.length>FINACLE_PARTY_LIMIT||!Array.isArray(input.bank)||input.bank.length>8000)throw Error('FINACLE_PARTY_LIMIT')
 const balances=new Map<string,{source:FinaclePartyBalanceInput;savings:number;loan:number;contributions:number;refunds:number;disbursements:number;principal:number;interest:number}>()
 for(const p of input.parties as readonly FinaclePartyBalanceInput[]){
   if(!p||typeof p!=='object'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$/.test(p.participant)||balances.has(p.participant))throw Error('FINACLE_PARTY_ID')
   for(const n of [p.openingSavingsPaise,p.openingLoanPaise,p.closingSavingsPaise,p.closingLoanPaise])cashAmount(n,true)
   cashText(p.openingEvidence,120);cashText(p.closingEvidence,120)
   balances.set(p.participant,{source:p,savings:p.openingSavingsPaise,loan:p.openingLoanPaise,contributions:0,refunds:0,disbursements:0,principal:0,interest:0})
 }
 const bankRows=new Map(draft.months.flatMap(m=>m.weeks.flatMap(w=>w.transactions)).map(t=>[t.sourceIndex,t]))
 const contra=new Set(cash.filter(t=>t.kind==='contra').map(t=>t.sourceIndex))
 const references=new Set(cash.map(t=>t.reference)),bankSeen=new Set<number>(),lines:PartyLedgerLine[]=[],bankClassifications:FinaclePartyBankInput[]=[]
 for(const t of cash){
   if(t.kind==='contra')continue
   if(t.category==='instalment')throw Error('FINACLE_PARTY_UNSPLIT_INSTALMENT')
   const kind=partyCashKinds[t.category!]
   if(!kind){if(t.participant)throw Error('FINACLE_PARTY_CASH_CATEGORY');continue}
   if(!t.participant||!balances.has(t.participant))throw Error('FINACLE_PARTY_CASH_LINK')
   lines.push({date:t.date,kind,participant:t.participant,amountPaise:t.amountPaise,channel:'cash',reference:t.reference})
 }
 for(const row of input.bank as readonly FinaclePartyBankInput[]){
   if(!row||typeof row!=='object'||!Number.isSafeInteger(row.sourceIndex)||bankSeen.has(row.sourceIndex)||contra.has(row.sourceIndex))throw Error('FINACLE_PARTY_BANK_LINK')
   const t=bankRows.get(row.sourceIndex)
   if(!t)throw Error('FINACLE_PARTY_BANK_LINK')
   const reference=cashText(row.reference,80)
   if(references.has(reference))throw Error('FINACLE_PARTY_DUPLICATE_REFERENCE')
   references.add(reference);bankSeen.add(row.sourceIndex)
   if(row.kind==='non-party'){if(Object.hasOwn(row,'participant'))throw Error('FINACLE_PARTY_BANK_KIND')}
   else{
     if(!Object.hasOwn(FINACLE_PARTY_KINDS,row.kind)||FINACLE_PARTY_KINDS[row.kind].side!==t.side||!balances.has(row.participant))throw Error('FINACLE_PARTY_BANK_KIND')
     lines.push({date:t.ledgerDate,kind:row.kind,participant:row.participant,amountPaise:t.bankPaise,channel:'bank',reference,sourceIndex:row.sourceIndex})
   }
   bankClassifications.push(Object.freeze({...row}))
 }
 if(bankSeen.size+contra.size!==bankRows.size)throw Error('FINACLE_PARTY_BANK_UNCLASSIFIED')
 // Same-day cross-channel sequence is not established by source dates.
 // Validate end-of-day balances, never claim an intraday ledger balance.
 lines.sort((a,b)=>a.date.localeCompare(b.date))
 for(let i=0;i<lines.length;){
   const day=lines[i]!.date,changed=new Set<string>()
   while(i<lines.length&&lines[i]!.date===day){
     const t=lines[i++]!,p=balances.get(t.participant)!
     changed.add(t.participant)
     if(t.kind==='savings')p.contributions=annualSum(p.contributions,t.amountPaise)
     else if(t.kind==='refund')p.refunds=annualSum(p.refunds,t.amountPaise)
     else if(t.kind==='loan')p.disbursements=annualSum(p.disbursements,t.amountPaise)
     else if(t.kind==='principal')p.principal=annualSum(p.principal,t.amountPaise)
     else p.interest=annualSum(p.interest,t.amountPaise)
   }
   for(const id of changed){
     const p=balances.get(id)!
     p.savings=annualSum(p.source.openingSavingsPaise,p.contributions)-p.refunds
     p.loan=annualSum(p.source.openingLoanPaise,p.disbursements)-p.principal
     if(p.savings<0||p.loan<0)throw Error('FINACLE_PARTY_NEGATIVE_BALANCE_'+id)
     cashAmount(p.savings,true);cashAmount(p.loan,true)
   }
 }
 const parties=[...balances.values()].map(p=>{
   if(p.savings!==p.source.closingSavingsPaise||p.loan!==p.source.closingLoanPaise)throw Error('FINACLE_PARTY_CLOSING_MISMATCH_'+p.source.participant)
   return Object.freeze({...p.source,contributionsPaise:p.contributions,refundsPaise:p.refunds,disbursementsPaise:p.disbursements,principalRecoveredPaise:p.principal,interestPaise:p.interest})
 })
 return Object.freeze({mode:'reviewed-party-ledger' as const,parties:Object.freeze(parties),lines:Object.freeze(lines.map(t=>Object.freeze(t))),bankClassifications:Object.freeze(bankClassifications),postingAuthorized:false as const,independentlyAudited:false as const})
}


// Separate compact report projections. A participant's two balance equations,
// evidence and all selected movement references travel with the report. The
// renderer can paginate long IDs/evidence without silently clipping rows.
export function finacleParticipantReport(statement:FinacleBankStatement,period:FinacleAnnualPeriod,reviewed:boolean,supplement:FinacleCashSupplement,participant:string,language:'en'|'as'='en'){
 const ledger=projectFinacleCashSupplement(statement,period,reviewed,supplement).partyLedger
 if(!ledger)throw Error('FINACLE_PARTY_REPORT_REVIEW')
 const p=ledger.parties.find(t=>t.participant===participant)
 if(!p)throw Error('FINACLE_PARTY_REPORT_ID')
 const tr=(en:string,as:string)=>language==='as'?as:en
 const money=(n:number)=>Math.floor(n/100).toLocaleString('en-IN')+'.'+String(n%100).padStart(2,'0')
 const summary=[
   [tr('Opening savings','আৰম্ভণিৰ সঞ্চয়'),money(p.openingSavingsPaise)],
   [tr('Savings contributions','সঞ্চয় জমা'),money(p.contributionsPaise)],
   [tr('Savings refunds','সঞ্চয় ঘূৰাই দিয়া'),money(p.refundsPaise)],
   [tr('Closing savings','শেষৰ সঞ্চয়'),money(p.closingSavingsPaise)],
   [tr('Opening loan','আৰম্ভণিৰ ঋণ'),money(p.openingLoanPaise)],
   [tr('Loan disbursements','ঋণ প্ৰদান'),money(p.disbursementsPaise)],
   [tr('Principal recovered','মূলধন আদায়'),money(p.principalRecoveredPaise)],
   [tr('Closing outstanding loan','শেষৰ আদায় কৰিবলগীয়া ঋণ'),money(p.closingLoanPaise)],
   [tr('Interest collected (separate)','সুদ আদায় (পৃথক)'),money(p.interestPaise)]
 ]
 const lines=ledger.lines.filter(t=>t.participant===participant).map(t=>[t.date,FINACLE_PARTY_KINDS[t.kind][language],t.channel==='cash'?tr('Cash','নগদ'):tr('Bank','বেংক'),money(t.amountPaise),t.reference,t.sourceIndex===undefined?'':String(t.sourceIndex+1)])
 const notes=['USER-REVIEWED PARTICIPANT REPORT — NOT POSTED OR INDEPENDENTLY AUDITED',participant+' · '+period.startMonth+' · 12 months','Source SHA-256: '+statement.sourceSha256,'Opening evidence: '+p.openingEvidence,'Closing evidence: '+p.closingEvidence,'Amounts in INR. No intraday sequence or independent completeness certification.']
 const freezeRows=(rows:string[][])=>Object.freeze(rows.map(row=>Object.freeze(row)))
 return Object.freeze({participant,summary:freezeRows(summary),lines:freezeRows(lines),notes:Object.freeze(notes),summaryHeadings:Object.freeze([tr('Balance / activity','বাকী / লেনদেন'),tr('Amount (Rs)','টকা')]),lineHeadings:Object.freeze([tr('Date','তাৰিখ'),tr('Kind','প্ৰকাৰ'),tr('Channel','মাধ্যম'),tr('Amount (Rs)','টকা'),tr('Evidence','প্ৰমাণ'),tr('Bank row','বেংক শাৰী')]),postingAuthorized:false as const})
}

export function finacleParticipantSheets(report:ReturnType<typeof finacleParticipantReport>,language:'en'|'as'){
 const title=language==='as'?'সদস্য / গোটৰ সঞ্চয় আৰু ঋণ':'Participant savings and loan report'
 const summary={title,headings:report.summaryHeadings,widths:[70,30],rows:report.summary,notes:report.notes}
 const details=[]
 for(let i=0;i<report.lines.length;i+=150)details.push({title:title+' — '+(language==='as'?'লেনদেন':'Movements'),headings:report.lineHeadings,widths:[16,23,12,17,23,9],rows:report.lines.slice(i,i+150),notes:[...report.notes,'Movement records '+(i+1)+'–'+Math.min(i+150,report.lines.length)+' / '+report.lines.length]})
 return {summary,details}
}


// Optional, same-dimension OCR input only. Never modifies the source RGBA.
// Quantiles are deliberately conservative for sparse printed bank tables;
// cross median can remove fine marks, so both modes require explicit review.
export type FinaclePreprocessMode='contrast'|'median-contrast'|'deskew-contrast'|'shadow'

// A clipped window follows gradual changes in paper brightness. Keep grayscale
// edges around small digits and decimal points. Never rewrite the input page.
function evenBankLighting(gray:Uint8Array,width:number,height:number,output:Uint8ClampedArray){
 const radius=Math.min(48,Math.max(12,Math.floor(Math.min(width,height)/36)))
 const columns=new Uint32Array(width)
 const update=(row:number,sign:number)=>{
   const start=row*width
   for(let x=0;x<width;x++)columns[x]=columns[x]!+sign*gray[start+x]!
 }
 for(let y=0;y<Math.min(height,radius);y++)update(y,1)
 let ink=0
 for(let y=0;y<height;y++){
   if(y>radius)update(y-radius-1,-1)
   if(y+radius<height)update(y+radius,1)
   const rows=Math.min(height,y+radius+1)-Math.max(0,y-radius)
   let sum=0
   for(let x=0;x<Math.min(width,radius);x++)sum+=columns[x]!
   for(let x=0;x<width;x++){
     if(x>radius)sum-=columns[x-radius-1]!
     if(x+radius<width)sum+=columns[x+radius]!
     const area=rows*(Math.min(width,x+radius+1)-Math.max(0,x-radius))
     const index=y*width+x,mean=sum/area
     // Small paper fluctuations stay white. Clamp the gain in deep shadows.
     const dark=Math.round((mean-gray[index]!-6)*320/Math.max(80,mean))
     const value=255-Math.max(0,Math.min(255,dark)),j=index*4
     output[j]=output[j+1]=output[j+2]=value;output[j+3]=255
     if(value<160)ink++
   }
 }
 if(!ink)throw Error('FINACLE_PREPROCESS_LOW_RANGE')
}
export function finaclePreprocessPixels(input:Uint8ClampedArray,width:number,height:number,mode:FinaclePreprocessMode,angleDegrees=0){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>4096||height>4096||width*height>8_000_000||input.length!==width*height*4||!(input instanceof Uint8ClampedArray)||!['contrast','median-contrast','deskew-contrast','shadow'].includes(mode))throw Error('FINACLE_PREPROCESS_LIMIT')
 if(!Number.isFinite(angleDegrees)||Math.abs(angleDegrees)>3||(mode==='deskew-contrast'?(angleDegrees===0||width<2||height<2):angleDegrees!==0))throw Error('FINACLE_PREPROCESS_ANGLE')
 const count=width*height,gray=new Uint8Array(count)
 for(let i=0;i<count;i++){
   const j=i*4,a=input[j+3]!,v=(77*input[j]!+150*input[j+1]!+29*input[j+2]!+128)>>8
   gray[i]=Math.round((v*a+255*(255-a))/255)
 }
 let filtered=mode==='median-contrast'?gray.slice():gray
 if(mode==='deskew-contrast'){
   // Rotate opposite the observed clockwise slope, fitting the entire source
   // into the existing canvas. White padding, inverse bilinear interpolation;
   // no clipping or enlargement. Coordinates are candidate-space, not source.
   const radians=angleDegrees*Math.PI/180,c=Math.cos(radians),s=Math.sin(radians),a=Math.abs(s)
   const scale=Math.min(width/(width*c+height*a),height/(height*c+width*a))
   const cx=(width-1)/2,cy=(height-1)/2
   filtered=new Uint8Array(count);filtered.fill(255)
   const sample=(x:number,y:number)=>x<0||y<0||x>=width||y>=height?255:gray[y*width+x]!
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
     const dx=(x-cx)/scale,dy=(y-cy)/scale,ox=c*dx-s*dy+cx,oy=s*dx+c*dy+cy
     if(ox<=-1||oy<=-1||ox>=width||oy>=height)continue
     const ix=Math.floor(ox),iy=Math.floor(oy),fx=ox-ix,fy=oy-iy
     filtered[y*width+x]=Math.round((sample(ix,iy)*(1-fx)+sample(ix+1,iy)*fx)*(1-fy)+(sample(ix,iy+1)*(1-fx)+sample(ix+1,iy+1)*fx)*fy)
   }
 }
 if(mode==='median-contrast'){
   // Five-sample cross median, constant scratch storage, no image rotation.
   const scratch=new Uint8Array(5)
   for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++){
     const i=y*width+x
     scratch[0]=gray[i]!;scratch[1]=gray[i-1]!;scratch[2]=gray[i+1]!;scratch[3]=gray[i-width]!;scratch[4]=gray[i+width]!
     for(let j=1;j<5;j++){const v=scratch[j]!;let k=j;while(k>0&&scratch[k-1]!>v){scratch[k]=scratch[k-1]!;k--}scratch[k]=v}
     filtered[i]=scratch[2]!
   }
 }
 const hist=new Uint32Array(256)
 for(const v of filtered)hist[v]=hist[v]!+1
 const tail=Math.floor(count/1000)
 let low=0,high=255,n=0
 while(low<255&&n+hist[low]!<=tail)n+=hist[low++]!
 n=0;while(high>0&&n+hist[high]!<=tail)n+=hist[high--]!
 if(high-low<24)throw Error('FINACLE_PREPROCESS_LOW_RANGE')
 const output=new Uint8ClampedArray(input.length)
 if(mode==='shadow'){
   evenBankLighting(gray,width,height,output)
   return {pixels:output,low,high}
 }
 for(let i=0;i<count;i++){const v=Math.max(0,Math.min(255,Math.round((filtered[i]!-low)*255/(high-low)))),j=i*4;output[j]=output[j+1]=output[j+2]=v;output[j+3]=255}
 return {pixels:output,low,high}
}

// Optional whole-statement checks. Never derive the printed side of this
// comparison from the extracted rows. Empty means unavailable, including
// when the corresponding count or amount happens to be zero.
export type StatementControls=Partial<Record<StatementField,string>>
function printedFigure(raw:string,amount:boolean){
 if(raw.length>24||/[\u0000-\u001f\u007f]/u.test(raw))return null
 const text=digits(raw.trim())
 if(!text)return undefined
 // Gross turnover can exceed a single row's limit. Parse the complete
 // integer string in paise, never a floating point rupee amount.
 if(amount?!/^(?:\d+|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3})\.\d{2}$/.test(text):!/^\d+$/.test(text))return null
 const value=Number(text.replace(/[,.]/g,''))
 return Number.isSafeInteger(value)?value:null
}
export function checkStatementControls(draft:Pick<ReturnType<typeof projectFinacleBankDraft>,StatementField>,input:StatementControls){
 const fields=statementFields.map(key=>{
   const amount=key==='depositPaise'||key==='withdrawalPaise'
   const expected=printedFigure(input[key]??'',amount)
   const actual=draft[key]
   const status=expected===undefined?'absent':expected===null?'invalid':expected===actual?'matched':'different'
   return Object.freeze({key,amount,actual,status,difference:expected==null?null:actual-expected})
 })
 const matched=fields.filter(field=>field.status==='matched').length
 const blocked=fields.some(field=>field.status==='invalid'||field.status==='different')
 return Object.freeze({fields:Object.freeze(fields),matched,blocked})
}

type SummaryPage=Readonly<{tsv:string;originalTsv?:string;width:number;height:number;headerTop:number|null;recognition?:'ocr'|'pdf-text'}>
type PrintedHint=Readonly<{key:StatementField;page:number;label:string;raw:string;value:number}>
type PeriodHint=Readonly<{start:string;end:string;page:number}>
export type StatementHints=Readonly<{figures:readonly PrintedHint[];periods:readonly PeriodHint[];incomplete:boolean}>

// Use only original words above an explicitly located table. Never turn
// transaction narratives, editable boundaries or manual entries into hints.
function summaryLines(page:SummaryPage){
 const {width,height,headerTop}=page
 const tsv=page.recognition==='pdf-text'?page.tsv:page.originalTsv
 if(!tsv||headerTop===null)return []
 if(tsv.length>1_000_000||![width,height,headerTop].every(Number.isSafeInteger)||width<1||height<1||width>4096||height>4096||headerTop<1||headerTop>1000)throw Error('FINACLE_SUMMARY_LIMIT')
 const rows=tsv.split(/\r?\n/)
 if(rows.length>5001)throw Error('FINACLE_SUMMARY_LIMIT')
 type Word={x:number;y:number;right:number;h:number;text:string;trusted:boolean}
 const words:Word[]=[]
 for(const row of rows){
   const parts=row.split('\t')
   if(parts[0]!=='5')continue
   if(parts.length!==12||parts[1]!=='1')throw Error('FINACLE_SUMMARY_WORD')
   const [x,y,w,h,score]=parts.slice(6,11).map(Number) as [number,number,number,number,number]
   const text=parts[11]!.trim()
   if(![x,y,w,h].every(Number.isSafeInteger)||x<0||y<0||w<1||h<1||x+w>width||y+h>height||text.length>120||!text)throw Error('FINACLE_SUMMARY_WORD')
   if(y*1000>=headerTop*height)continue
   const trusted=score>=50&&score<=100&&(y+h)*1000<=headerTop*height
   words.push({x,y:y+h/2,right:x+w,h,text,trusted})
   if(words.length>2000)throw Error('FINACLE_SUMMARY_LIMIT')
 }
 words.sort((a,b)=>a.y-b.y||a.x-b.x)
 const groups:Word[][]=[]
 for(const w of words){
   const last=groups.at(-1),anchor=last?.[0]
   if(last&&anchor&&w.y-anchor.y<=Math.min(anchor.h,w.h)*.55)last.push(w)
   else groups.push([w])
 }
 const lines:string[]=[]
 for(const group of groups){
   group.sort((a,b)=>a.x-b.x)
   // A weak or overlapping token makes the whole line unsuitable, even
   // when dropping just that token would produce a plausible amount.
   if(group.length>18||group.some((w,i)=>!w.trusted||i>0&&w.x<group[i-1]!.right-1))continue
   lines.push(group.map(w=>w.text).join(' '))
 }
 return lines
}

export function statementHints(pages:readonly SummaryPage[]):StatementHints{
 const figures:PrintedHint[]=[],periods:PeriodHint[]=[]
 let incomplete=false
 if(pages.length>20)throw Error('FINACLE_SUMMARY_LIMIT')
 for(const [index,source] of pages.entries()){
   const page=index+1
   let lines:string[]
   try{lines=summaryLines(source)}catch{incomplete=true;continue}
   for(const line of lines){
     if(line.length>160)continue
     const parts=/^([^:=]{1,64})[:=]([^:=]+)$/.exec(line)
     if(!parts)continue
     const label=parts[1]!.trim(),key=FINACLE_ADAPTER.summary[summaryText(label)]
     if(!key)continue
     const value=parts[2]!.trim()
     if(key==='period'){
       const dates=/^(\d{2}([/-])\d{2}\2\d{4})\s+(?:to|–|-|পৰা)\s+(\d{2}([/-])\d{2}\4\d{4})$/i.exec(digits(value))
       if(!dates){incomplete=true;continue}
       try{
         const start=finacleDate(dates[1]!),end=finacleDate(dates[3]!)
         if(start>end){incomplete=true;continue}
         if(!periods.some(p=>p.start===start&&p.end===end))periods.push(Object.freeze({start,end,page}))
       }catch{incomplete=true}
     }else{
       const money=key==='depositPaise'||key==='withdrawalPaise'
       const raw=key==='depositPaise'?value.replace(/\s+Cr$/i,''):key==='withdrawalPaise'?value.replace(/\s+Dr$/i,''):value
       const number=printedFigure(raw,money)
       if(number==null){incomplete=true;continue}
       if(!figures.some(f=>f.key===key&&f.value===number))figures.push(Object.freeze({key,page,label,raw,value:number}))
     }
     // Never silently discard a conflicting observation to meet the bound.
     if(figures.length>20||periods.length>4)return Object.freeze({figures:[],periods:[],incomplete:true})
   }
 }
 return Object.freeze({figures:Object.freeze(figures),periods:Object.freeze(periods),incomplete})
}

type BankCheckInput=Readonly<{
 sourceSha256:string;pageCount:number;pdfPages?:readonly AccountingPdfPage[]|undefined
 order:FinacleBankStatement['order'];opening:string;closing:string;lines:readonly FinacleLine[]
}>
type BalanceGap=Readonly<{previous:number|null;line:number|null;variance:number}>
export type StatementProblem=Readonly<{cell:SourceCell|null;header:'opening'|'closing'|null;gaps:readonly BalanceGap[]}>
// Compare each adjacent pair of entered balances. Restart from the observed
// balance after each comparison so one gap does not propagate down the page.
function balanceGaps(statement:FinacleBankStatement,lines:readonly FinacleLine[],spans:readonly SourceSpan[]){
 const gaps:BalanceGap[]=[]
 let balance=statement.openingBankPaise,previous:number|null=null
 const count=statement.rows.length
 for(let n=0;n<count;n++){
   const i=statement.order==='oldest-first'?n:count-n-1
   const row=statement.rows[i]!,line=observationCell(lines,spans[i]!,5).line
   const variance=(row.balancePaise-balance)-(row.depositPaise-row.withdrawalPaise)
   if(!Number.isSafeInteger(variance))throw Error('FINACLE_TOTAL_BOUNDS')
   if(variance)gaps.push({previous,line,variance})
   balance=row.balancePaise
   previous=line
 }
 const variance=statement.closingBankPaise-balance
 if(variance)gaps.push({previous,line:null,variance})
 return Object.freeze(gaps)
}
export function checkFinacleSource(input:BankCheckInput){
 const {sourceSha256,pageCount,pdfPages,order,opening,closing,lines}=input
 let spans:readonly {firstLine:number;lastLine:number}[]=[]
 let statement:FinacleBankStatement|undefined
 let header:StatementProblem['header']=null
 try{
   if(!sourceSha256||!pageCount)throw Error('Upload the statement PDF or page images first.')
   const assembled=assembleFinacleLineReview(lines,pageCount)
   spans=assembled.spans
   header='opening'
   const openingBankPaise=finacleCreditAmount(opening,'Cr')
   header='closing'
   const closingBankPaise=finacleCreditAmount(closing,'Cr')
   header=null
   statement={sourceSha256,pageCount,...(pdfPages?{pdfPages}:{}),order,openingBankPaise,closingBankPaise,rows:assembled.rows}
   const draft=projectFinacleBankDraft(statement)
   return {ok:true as const,statement,spans,month:draft.months[0]?.month??''}
 }catch(e){
   const error=e instanceof Error?e.message:'FINACLE_RECONCILIATION'
   const line=/lines (\d+)–\d+/.exec(error)||/FINACLE_(?:ORPHAN_LINE|AMBIGUOUS_CONTINUATION|CONFLICTING_CONTINUATION|LINE)_(\d+)/.exec(error)
   const transaction=/FINACLE_RUNNING_BALANCE_(\d+)/.exec(error)
   const target=line?Number(line[1]):transaction?spans[Number(transaction[1])-1]?.firstLine:undefined
   let alternative:FinacleBankStatement['order']|null=null
   // Check the other interpretation without changing original source order.
   if(statement&&statement.rows.length>1&&(transaction||error==='FINACLE_DATE_ORDER')){
     const opposite=order==='newest-first'?'oldest-first':'newest-first'
     try{projectFinacleBankDraft({...statement,order:opposite});alternative=opposite}catch{/* Neither direction reconciles. */}
   }
   const conflict=/FINACLE_CONFLICTING_CONTINUATION_(\d+)_(\d+)/.exec(error)
   const cell=e instanceof BankFieldError?e.cell:conflict?{line:Number(conflict[1]),column:Number(conflict[2])-1}:null
   const gaps=statement&&!alternative&&(transaction||error==='FINACLE_CLOSING_BALANCE')?balanceGaps(statement,lines,spans):[]
   const problem:StatementProblem={cell,header,gaps}
   return {ok:false as const,error,target:target&&target<=lines.length?target:null,alternative,problem}
 }
}

type AnnualReview=ReturnType<typeof finacleAnnualPages>
export function annualRegisterNotes(report:AnnualReview,page:FinacleAnnualPage,coverage:string){
 return [report.cash?'CASH-SUPPLEMENTED DRAFT — NOT POSTED OR CERTIFIED':'BANK-DERIVED DRAFT — NOT A COMPLETE CASH BOOK',coverage,'Part '+page.part+'/'+page.parts+(report.cash?' · Cash from user-reviewed records; unclassified bank rows retained':' · Cash, folio and voucher unknown'),
   'Source SHA-256: '+report.draft.sourceSha256,...(report.draft.pdfPages??[]).map(p=>'PDF page '+p.pageIndex+'/'+p.pageCount+' · Raster PNG SHA-256: '+p.pngSha256),...(report.cash?[...(page.month===report.draft.months[0]!.month?['Opening cash evidence: '+report.cash.openingEvidence]:[]),...(page.month===report.draft.months.at(-1)!.month?['Closing cash evidence: '+report.cash.closingEvidence]:[])]:[])]
}

// These are separate reconciliation sheets. Never change the register rows.
// An internal transfer contributes equal amounts to the two gross sides.
// Subtract its value once on each side, only for verified linked records.
type BalanceLine=Readonly<{label:string;coverage:FinacleCoverage;opening:number|null;incoming:number|null;outgoing:number|null;closing:number|null}>
export function balanceSheets(report:AnnualReview,month:string|null,language:'en'|'as',numerals:'latin'|'as',organisation:string){
 const {draft,cash}=report
 const tr=(en:string,as:string)=>language==='as'?as:en
 const display=(s:string)=>registerDigits(s,numerals)
 const money=(n:number|null)=>n===null?'—':display(Math.floor(n/100).toLocaleString('en-IN')+'.'+String(n%100).padStart(2,'0'))
 const coverage={covered:tr('Full','সম্পূৰ্ণ'),partial:tr('Partial','আংশিক'),uncovered:tr('None','তথ্য নাই')}
 const byMonth=month===null
 const selected=byMonth?null:report.weeklyReview.find(m=>m.month===month)
 if(!byMonth&&!selected)throw Error('FINACLE_EXPORT_SELECTION')
 const bank:BalanceLine[]=[],physical:BalanceLine[]=[],combined:BalanceLine[]=[]
 const periods=selected?selected.weeks.map(w=>({
   label:w.from+'–'+w.to,from:w.begin,to:w.finish,b:w,
   c:cash?{openingCashPaise:w.openingCashPaise!,receiptPaise:w.receiptCashPaise!,paymentPaise:w.paymentCashPaise!,closingCashPaise:w.closingCashPaise!}:null
 })):draft.months.map((m,i)=>({label:m.month,from:m.first,to:m.last,b:m,c:cash?.months[i]??null}))
 const linked=cash?.movements.filter(t=>t.kind==='contra')??[]
 for(const {label,from,to,b,c} of periods){
   bank.push({label,coverage:b.coverage,opening:b.openingBankPaise,incoming:b.depositPaise,outgoing:b.withdrawalPaise,closing:b.closingBankPaise})
   if(!c)continue
   physical.push({label,coverage:'covered',opening:c.openingCashPaise,incoming:c.receiptPaise,outgoing:c.paymentPaise,closing:c.closingCashPaise})
   if(b.coverage!=='covered'){
     combined.push({label,coverage:b.coverage,opening:null,incoming:null,outgoing:null,closing:null})
     continue
   }
   const transfers=linked.reduce((n,t)=>t.date>=from&&t.date<=to?annualSum(n,t.amountPaise):n,0)
   const opening=annualSum(b.openingBankPaise!,c.openingCashPaise)
   const closing=annualSum(b.closingBankPaise!,c.closingCashPaise)
   const incoming=annualSum(b.depositPaise!,c.receiptPaise)-transfers
   const outgoing=annualSum(b.withdrawalPaise!,c.paymentPaise)-transfers
   if(incoming<0||outgoing<0||closing-opening!==incoming-outgoing)throw Error('FINACLE_COMBINED_BALANCE')
   combined.push({label,coverage:'covered',opening,incoming,outgoing,closing})
 }
 const range=periods[0]!.from+' – '+periods.at(-1)!.to
 const sheet=(title:string,lines:BalanceLine[],note:string,includeCash=false)=>{
   const full=lines.every(r=>r.coverage==='covered')
   const totals=(key:'incoming'|'outgoing')=>lines.reduce((n,r)=>annualSum(n,r[key]!),0)
   const rows=lines.map(r=>[display(r.label),coverage[r.coverage],money(r.opening),money(r.incoming),money(r.outgoing),money(r.closing)])
   if(full){
     const opening=lines[0]!.opening!,closing=lines.at(-1)!.closing!,incoming=totals('incoming'),outgoing=totals('outgoing')
     if(closing-opening!==incoming-outgoing||lines.some((r,i)=>i>0&&lines[i-1]!.closing!==r.opening))throw Error('FINACLE_SUMMARY_BALANCE')
     rows.push([tr('Period','সময়ছোৱা'),coverage.covered,money(opening),money(incoming),money(outgoing),money(closing)])
   }
   return {
     title:title+' · '+display(range)+(organisation?'\n'+organisation:''),
     headings:[byMonth?tr('Month','মাহ'):tr('Days','দিন'),tr('Coverage','তথ্য'),tr('Opening','আৰম্ভণি'),tr('Receipts','জমা'),tr('Payments','খৰচ'),tr('Closing','শেষৰ বাকী')],
     widths:[15,13,18,18,18,18],rows,
     notes:[
       tr('Draft · INR · — unknown. Period totals require full coverage.','খচৰা · টকা · — অজ্ঞাত। সম্পূৰ্ণ তথ্য থাকিলেহে সময়ছোৱাৰ মুঠ দেখুওৱা হয়।'),
       note+' · '+tr('Bank dates','বেংকৰ তাৰিখ')+' '+display(draft.period.coverageStart+' – '+draft.period.coverageEnd),
       'Source SHA-256: '+draft.sourceSha256,
       ...(draft.pdfPages??[]).map(p=>'PDF '+p.pageIndex+'/'+p.pageCount+' · PNG SHA-256: '+p.pngSha256),
       ...(cash&&includeCash?[tr('Annual opening cash evidence','বছৰৰ আৰম্ভণিৰ নগদৰ প্ৰমাণ')+' · '+cash.openingEvidence,tr('Annual closing cash evidence','বছৰৰ শেষৰ নগদৰ প্ৰমাণ')+' · '+cash.closingEvidence]:[])
     ]
   }
 }
 const sheets=[sheet(tr('Bank','বেংক'),bank,tr('Gross bank activity. Partial rows show recorded movements only.','বেংকৰ মুঠ লেনদেন। আংশিক শাৰীত কেৱল নথিভুক্ত লেনদেন দেখুওৱা হৈছে।'))]
 if(cash){
   sheets.push(sheet(tr('Cash','নগদ'),physical,tr('Reviewed cash including transfers.','স্থানান্তৰসহ পৰীক্ষিত নগদ লেনদেন।'),true))
   sheets.push(sheet(tr('Cash and bank','নগদ আৰু বেংক'),combined,tr('Excludes confirmed internal transfers. Unclassified movements remain.','নিশ্চিত আভ্যন্তৰীণ স্থানান্তৰ বাদ দিয়া হৈছে। শ্ৰেণী নিৰ্ধাৰণ নকৰা লেনদেন আছে।'),true))
 }
 return sheets
}

export const bankColumns=Object.freeze(['Ledger date','Value date','Instrument','Withdrawal (Dr)','Deposit (Cr)','Balance (Cr)','Narrative'])
export const BANK_REVIEW_SIZE=50
// Full draft, latest observation per line. Positions only, with no copy of
// any dates, amounts or descriptions. Blank replacements count as edits.
export function bankEditSummary(lines:readonly (FinacleLine&{observed?:BankObservation})[]){
 const positions={amount:[] as number[],date:[] as number[],other:[] as number[],manual:[] as number[]}
 let editedLines=0
 for(const [i,line] of lines.entries()){
   const base=i*bankColumns.length
   if(!line.observed||line.observed.page!==line.page){
     positions.manual.push(base+Math.max(0,line.cells.findIndex(v=>v.trim()!=='')))
     continue
   }
   let changed=false
   for(let j=0;j<bankColumns.length;j++){
     if(line.cells[j]===line.observed.cells[j])continue
     changed=true
     positions[j<2?'date':j>=3&&j<=5?'amount':'other'].push(base+j)
   }
   if(changed)editedLines++
 }
 return {positions,editedLines,editedCells:positions.date.length+positions.amount.length+positions.other.length}
}
// Indices are always relative to the entire input, including empty source
// fragments and continuations. Never pass a slice into reconciliation.
export function reviewWindow<T>(rows:readonly T[],requested:number){
 const count=Math.max(1,Math.ceil(rows.length/BANK_REVIEW_SIZE))
 const page=Number.isSafeInteger(requested)?Math.min(count,Math.max(1,requested)):1
 const offset=(page-1)*BANK_REVIEW_SIZE
 return {count,page,offset,items:rows.slice(offset,offset+BANK_REVIEW_SIZE).map((line,i)=>({index:offset+i,line}))}
}
const bankQuery=(text:string)=>digits(text.normalize('NFC')).toLowerCase().trim().replace(/\s+/g,' ')
export function sourceMatches(lines:readonly (FinacleLine&{observed?:BankObservation})[],query:string,changes:boolean){
 const term=bankQuery(query.slice(0,120))
 const matches:{line:number;column:number}[]=[]
 if(!term&&!changes)return matches
 for(const [index,row] of lines.entries()){
   const column=row.cells.findIndex((cell,j)=>{
     if(changes&&row.observed&&cell===row.observed.cells[j])return false
     return !term||bankQuery(cell).includes(term)
   })
   if(column>=0)matches.push({line:index+1,column})
 }
 return matches
}
export function findBankMovements(projection:ReturnType<typeof projectFinacleBankDraft>,query:string,side:'all'|AsrlmSide,month:string,amount:string){
 const term=bankQuery(query.slice(0,120)),value=printedFigure(amount,true)
 const rows=projection.months.flatMap(m=>month&&m.month!==month?[]:m.transactions.filter(row=>
   (side==='all'||row.side===side)&&(value===undefined||row.bankPaise===value)&&
   (!term||[row.narrative,row.instrument??'',row.ledgerDate,row.valueDate].some(text=>bankQuery(text).includes(term)))))
 // Each subtotal is a subset of its validated nonnegative statement total.
 return {rows,invalidAmount:value===null,filtered:!!term||side!=='all'||!!month||value!==undefined,
   credits:rows.reduce((n,r)=>n+r.depositPaise,0),debits:rows.reduce((n,r)=>n+r.withdrawalPaise,0)}
}

// Estimate the observed clockwise tilt, not the rotation to apply. Unlike
// grid detection, this uses the alignment of ink edges across printed text.
// Sample at most 768 columns, then score a fixed number of projections.
export function estimateBankTilt(input:Uint8ClampedArray,width:number,height:number){
 if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width>4096||height>4096||width*height>8_000_000||!(input instanceof Uint8ClampedArray)||input.length!==4*width*height)throw Error('FINACLE_PREPROCESS_LIMIT')
 if(width<480||height<240)return null
 const step=Math.ceil(width/768),pad=Math.ceil(width*.065)+4,rows=height+2*pad
 const xPos=new Int16Array(96000),yPos=new Int16Array(96000),weight=new Int16Array(96000)
 const bands=new Uint32Array(8)
 let size=0,total=0
 const gray=(i:number)=>{
   const luminance=(77*input[i]!+150*input[i+1]!+29*input[i+2]!+128)>>8
   return 255-Math.round((255-luminance)*input[i+3]!/255)
 }
 // Strong vertical transitions with adjacent ink suppress isolated specks.
 // Separate light-to-dark and dark-to-light edges in the profile.
 for(let x=Math.ceil(width*.02);x<width*.98;x+=step){
   let a=255,b=255
   for(let y=Math.ceil(height*.02);y<height*.98;y++){
     const i=(y*width+x)*4,c=gray(i)
     const strength=Math.abs(c-a)
     if(strength>=48&&Math.min(a,c)<200&&Math.min(gray(i-4),gray(i+4),gray(i-8*width-4),gray(i-8*width+4))<200){
       if(size>=xPos.length)return null
       xPos[size]=x;yPos[size]=y;weight[size]=c-a;size++
       const band=Math.floor(x*8/width)
       bands[band]=bands[band]!+strength
       total+=strength
     }
     a=b;b=c
   }
 }
 if(size<240||bands.filter(n=>n>total*.025).length<4)return null
 const profile=new Float64Array(rows*2)
 function score(tenth:number){
   profile.fill(0)
   const slope=Math.tan(tenth*Math.PI/1800)
   for(let i=0;i<size;i++){
     const w=weight[i]!,y=yPos[i]!+pad-(xPos[i]!-width/2)*slope
     const lo=Math.floor(y),t=y-lo,j=lo+(w>0?rows:0)
     profile[j]=profile[j]!+Math.abs(w)*(1-t)
     profile[j+1]=profile[j+1]!+Math.abs(w)*t
   }
   let energy=0
   for(let i=0;i<profile.length;i++)energy+=profile[i]!*profile[i]!
   return energy
 }
 const scores=Array.from({length:69},(_,n)=>score(n-34))
 const best=Math.max(...scores),index=scores.indexOf(best),angle=index-34
 if(Math.abs(angle)<3||Math.abs(angle)>30||best<scores[34]!*1.10)return null
 if(scores.some((value,i)=>Math.abs(i-index)>=5&&value>=best*.96))return null
 // Require more than one horizontal band. A single border is insufficient.
 score(angle)
 let peak=0,at=0
 for(let i=pad;i<rows-pad;i++){
   const n=profile[i]!+profile[rows+i]!
   if(n>peak){peak=n;at=i}
 }
 let other=0
 for(let i=pad;i<rows-pad;i++)if(Math.abs(i-at)>Math.max(24,height*.07))other=Math.max(other,profile[i]!+profile[rows+i]!)
 if(peak<=0||other<peak*.16)return null
 return angle/10
}

export type BankStage='pdf'|'scan'|'retry'|'field'
export function bankActivity(stage:BankStage,page:number,total:number,language:'en'|'as'){
 if(!Number.isSafeInteger(total)||total<1||total>BANK_PDF_PAGE_LIMIT||!Number.isSafeInteger(page)||page<1||page>total)throw Error('FINACLE_ACTIVITY_PAGE')
 const label=language==='as'?{pdf:'PDF পৃষ্ঠা প্ৰস্তুত কৰা হৈছে',scan:'পৃষ্ঠা পঢ়া হৈছে',retry:'পৃষ্ঠা পুনৰ পৰীক্ষা কৰা হৈছে',field:'ঘৰ পুনৰ পঢ়া হৈছে'}:{pdf:'Rendering PDF page',scan:'Reading scanned page',retry:'Checking page',field:'Rereading field on page'}
 return {stage,page,total,message:label[stage]+' · '+page+' / '+total,discardBatch:stage==='pdf'||stage==='scan'}
}

// Align only an explicitly printed, complete year containing every ledger date.
// Neither activity endpoints nor an incomplete header establish coverage.
export function printedReportingYear(hints:StatementHints,rows:readonly Pick<FinacleBankRow,'ledgerDate'>[]){
 if(hints.incomplete||hints.periods.length!==1||!rows.length)return null
 const {start,end}=hints.periods[0]!
 if(!/^20\d\d-(01|04)-01$/.test(start))return null
 const month=start.slice(0,7),year=Number(start.slice(0,4))
 const closing=month.endsWith('-04')?(year+1)+'-03-31':year+'-12-31'
 if(end!==closing||!end.startsWith('20')||rows.some(t=>t.ledgerDate<start||t.ledgerDate>end))return null
 return month
}

// Count logical register sheets in exactly the selected download order.
// A long sheet may span multiple physical PDF pages.
export function annualSheetRange(pages:readonly FinacleAnnualPage[],month:string,side:AsrlmSide|'both',language:'en'|'as',numerals:'as'|'latin'){
 const selected=selectAnnualSheets(pages,null,side)
 const first=selected.findIndex(p=>p.month===month)
 if(first<0)return ''
 const count=selected.filter(p=>p.month===month).length
 const range=count===1?String(first+1):(first+1)+'–'+(first+count)
 const label=language==='as'?'বাৰ্ষিক PDF · বহীৰ পৃষ্ঠা':'Annual PDF · register sheets'
 return registerDigits(month+' · '+label+' '+range+' / '+selected.length,numerals)
}
