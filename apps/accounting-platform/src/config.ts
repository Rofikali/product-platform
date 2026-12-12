// A deliberately narrow, non-executable configuration compiler for the first view.
export type ProfileId = 'SHG' | 'VO'
export const fieldIds = ['date','particulars','party','reference','receipt','payment','balance','bankReceipt','bankPayment','bankBalance'] as const
export type FieldId = typeof fieldIds[number]
type Label = Readonly<{en:string;as:string}>
type Field = Label & Readonly<{id:FieldId}>
type Profile = Label & Readonly<{id:ProfileId;partyLabel:string}>
export type BookConfig = Readonly<{version:1;profiles:readonly Profile[];fields:readonly Field[];columns:readonly FieldId[]}>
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
  const r=obj(input,['version','profiles','fields','columns'])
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
  return Object.freeze({version:1,profiles:Object.freeze(profiles),fields:Object.freeze(fields),columns:Object.freeze(columns)})
}
