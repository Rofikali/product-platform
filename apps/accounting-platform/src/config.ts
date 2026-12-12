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
const mappingKinds=['savings','principal','interest','loan','deposit','expense'] as const
type MappingField=typeof mappingFields[number]
type MappingKind=typeof mappingKinds[number]
type OcrMapping=Readonly<{fields:Readonly<Record<MappingField,readonly string[]>>;kinds:Readonly<Record<MappingKind,readonly string[]>>}>
export type BookConfig = Readonly<{version:1;profiles:readonly Profile[];fields:readonly Field[];columns:readonly FieldId[];register:RegisterConfig;ocrMapping:OcrMapping}>
function fail():never { throw new Error('INVALID_BOOK_CONFIG') }
function obj(x:unknown,keys:string[]):Record<string,unknown>{
  if(!x||typeof x!=='object'||Array.isArray(x)||![Object.prototype,null].includes(Object.getPrototypeOf(x)))return fail()
  if(Object.keys(x).sort().join(',')!==[...keys].sort().join(','))return fail()
  return x as Record<string,unknown>
}
function label(x:unknown):string{
  if(typeof x!=='string'||!x.trim()||x.length>120||/[\u0000-\u001f\u007f]/.test(x))return fail()
  return x
}
export function compileBookConfig(input:unknown):BookConfig{
  const r=obj(input,['version','profiles','fields','columns','register','ocrMapping'])
  if(r.version!==1||!Array.isArray(r.profiles)||r.profiles.length!==2||!Array.isArray(r.fields)||r.fields.length!==fieldIds.length||!Array.isArray(r.columns)||r.columns.length!==fieldIds.length)return fail()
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
  const mapping=obj(r.ocrMapping,['fields','kinds'])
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
  const ocrMapping=Object.freeze({fields:aliases(mapping.fields,mappingFields),kinds:aliases(mapping.kinds,mappingKinds)})
  return Object.freeze({version:1,profiles:Object.freeze(profiles),fields:Object.freeze(fields),columns:Object.freeze(columns),register,ocrMapping})
}

function aliasKey(text:string){return text.normalize('NFC').trim().toLowerCase()}
function digits(text:string){return text.replace(/[০-৯]/g,c=>String('০১২৩৪৫৬৭৮৯'.indexOf(c)))}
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
 const needsParty=['savings','principal','interest','loan'].includes(kind),party=fields.has('party')?digits(required('party')):undefined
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
