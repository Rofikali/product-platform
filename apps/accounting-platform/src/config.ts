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
export type BookConfig = Readonly<{version:1;profiles:readonly Profile[];fields:readonly Field[];columns:readonly FieldId[];register:RegisterConfig}>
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
  const r=obj(input,['version','profiles','fields','columns','register'])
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
  return Object.freeze({version:1,profiles:Object.freeze(profiles),fields:Object.freeze(fields),columns:Object.freeze(columns),register})
}
