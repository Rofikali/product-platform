// Original generic writing scaffolds, not official forms or approved legal documents.
const catalog=[
 ['as-letter','as','সাধাৰণ চিঠি / General letter','তাৰিখ: [তাৰিখ]\nপ্ৰতি: [প্ৰাপকৰ নাম]\nঠিকনা: [ঠিকনা]\nবিষয়: [বিষয়]\n\nমহাশয়/মহাশয়া,\n\n[চিঠিৰ মূল বক্তব্য]\n\nধন্যবাদেৰে,\n[নাম]\n'],
 ['as-notice','as','জাননী / Notice','জাননী\n[প্ৰতিষ্ঠানৰ নাম]\nতাৰিখ: [তাৰিখ]\nবিষয়: [বিষয়]\n\n[জাননীৰ বিৱৰণ]\n\n[নাম আৰু পদবী]\n'],
 ['as-meeting','as','সভাৰ টোকা / Meeting notes','সভাৰ টোকা\nতাৰিখ: [তাৰিখ]\nস্থান: [স্থান]\nউপস্থিত সদস্য: [নাম]\n\nআলোচ্য বিষয়:\n[বিষয়]\n\nসিদ্ধান্ত:\n[সিদ্ধান্ত]\n\nপৰৱৰ্তী কাম:\n[কাম, দায়িত্ব আৰু সময়সীমা]\n'],
 ['en-letter','en','General letter','Date: [Date]\nTo: [Recipient]\nAddress: [Address]\nSubject: [Subject]\n\nDear [Recipient],\n\n[Main message]\n\nYours sincerely,\n[Name]\n'],
 ['en-notice','en','Notice','NOTICE\n[Organisation]\nDate: [Date]\nSubject: [Subject]\n\n[Notice details]\n\n[Name and role]\n'],
 ['en-meeting','en','Meeting notes','Meeting notes\nDate: [Date]\nLocation: [Location]\nAttendees: [Names]\n\nAgenda:\n[Topics]\n\nDecisions:\n[Decisions]\n\nNext actions:\n[Action, owner and deadline]\n']
];
export const TEMPLATES=Object.freeze(catalog.map(([id,lang,label,text])=>Object.freeze({id,lang,label,text})));
const byId=new Map(TEMPLATES.map(t=>[t.id,t]));
export function getTemplate(id){return typeof id==='string'?byId.get(id)||null:null;}
export function templatesFor(lang){return TEMPLATES.filter(t=>t.lang===lang);}

// Guided drafts are separate from the six editable starter templates.
// Only the names in this fixed schema can be substituted. User text stays literal.
const fields={
 date:['Date','তাৰিখ'],school:['School name','বিদ্যালয়ৰ নাম'],student:['Student name','ছাত্ৰ বা ছাত্ৰীৰ নাম'],
 className:['Class','শ্ৰেণী'],from:['First day of leave','ছুটীৰ প্ৰথম দিন'],until:['Last day of leave','ছুটীৰ শেষ দিন'],
 reason:['Reason for leave','ছুটীৰ কাৰণ'],recipient:['Recipient','প্ৰাপকৰ নাম'],address:['Address','ঠিকনা'],
 sender:['Sender','প্ৰেৰকৰ নাম'],subject:['Subject','বিষয়'],body:['Message','মূল বক্তব্য'],
 organisation:['Organisation','প্ৰতিষ্ঠানৰ নাম'],signer:['Name and role','নাম আৰু পদবী'],
 group:['Group or organisation name','গোট বা সংগঠনৰ নাম'],venue:['Meeting place','সভাৰ স্থান'],
 members:['Members present','উপস্থিত সদস্যসকল'],agenda:['Agenda','আলোচ্য বিষয়'],
 decisions:['Decisions','সিদ্ধান্তসমূহ'],actions:['Next steps, person responsible and due date','পৰৱৰ্তী কাম, দায়িত্ব আৰু সময়সীমা'],
};
const multiline=new Set(['reason','body','members','agenda','decisions','actions']);
const guides=[
 ['leave','School leave application','বিদ্যালয়ৰ ছুটীৰ আবেদন',
  'date school student className from until reason',
  'Date: {date}\nTo the Head Teacher\n{school}\n\nSubject: Application for leave\n\nDear Sir or Madam,\n\nI am {student}, a student of Class {className}. I request leave from {from} to {until} for the following reason.\n\n{reason}\n\nThank you for considering my request.\n\nYours faithfully,\n{student}\n',
  'তাৰিখ: {date}\nপ্ৰতি,\nপ্ৰধান শিক্ষক / শিক্ষয়িত্ৰী\n{school}\n\nবিষয়: ছুটীৰ বাবে আবেদন\n\nমহাশয় / মহাশয়া,\n\nমোৰ নাম {student}। মই {className} শ্ৰেণীত পঢ়োঁ। তলত উল্লেখ কৰা কাৰণত মোক {from}ৰ পৰা {until}লৈ ছুটী মঞ্জুৰ কৰিবলৈ অনুৰোধ জনালোঁ।\n\n{reason}\n\nধন্যবাদেৰে,\n{student}\n'],
 ['business','Business letter','ব্যৱসায়িক চিঠি','date recipient address subject body sender',
  'Date: {date}\nTo: {recipient}\n{address}\n\nSubject: {subject}\n\nDear {recipient},\n\n{body}\n\nYours sincerely,\n{sender}\n',
  'তাৰিখ: {date}\nপ্ৰতি: {recipient}\n{address}\n\nবিষয়: {subject}\n\nমহাশয় / মহাশয়া,\n\n{body}\n\nধন্যবাদেৰে,\n{sender}\n'],
 ['notice','Public notice','ৰাজহুৱা জাননী','organisation date subject body signer',
  '{organisation}\nNOTICE\nDate: {date}\nSubject: {subject}\n\n{body}\n\n{signer}\n',
  '{organisation}\nজাননী\nতাৰিখ: {date}\nবিষয়: {subject}\n\n{body}\n\n{signer}\n'],
 ['meeting','SHG / VO meeting minutes','SHG / VO সভাৰ কাৰ্যবিৱৰণী','group date venue members agenda decisions actions signer',
  '{group}\nMeeting minutes\nDate: {date}\nVenue: {venue}\n\nMembers present\n{members}\n\nAgenda\n{agenda}\n\nDecisions\n{decisions}\n\nNext steps\n{actions}\n\nPrepared by: {signer}\n',
  '{group}\nসভাৰ কাৰ্যবিৱৰণী\nতাৰিখ: {date}\nস্থান: {venue}\n\nউপস্থিত সদস্যসকল\n{members}\n\nআলোচ্য বিষয়\n{agenda}\n\nসিদ্ধান্তসমূহ\n{decisions}\n\nপৰৱৰ্তী কাম\n{actions}\n\nপ্ৰস্তুতকৰ্তা: {signer}\n']
];
export const GUIDES=Object.freeze(guides.map(([id,en,as,ids,english,assamese])=>Object.freeze({
 id,en,as,formats:Object.freeze({en:english,as:assamese}),
 fields:Object.freeze(ids.split(' ').map(key=>Object.freeze({
  key,en:fields[key][0],as:fields[key][1],multiline:multiline.has(key),limit:multiline.has(key)?2048:160
 })))
})));
export function guidedDraft(id,lang,values){
 const guide=GUIDES.find(item=>item.id===id);
 if(!guide||!['en','as'].includes(lang)||!values||typeof values!=='object'||Array.isArray(values))throw new TypeError('Invalid draft');
 const content=new Map();
 for(const field of guide.fields){
  const value=Object.getOwnPropertyDescriptor(values,field.key)?.value;
  if(typeof value!=='string'||!value.trim()||value.length>field.limit||
     /[\uD800-\uDFFF\0-\x08\x0b-\x1f\u2028\u2029]/u.test(value)||(!field.multiline&&/[\n\t]/u.test(value)))
   throw new RangeError('Invalid field: '+field.key);
  content.set(field.key,value);
 }
 if(Object.keys(values).length!==content.size)throw new TypeError('Unexpected fields');
 return guide.formats[lang].replace(/\{([a-zA-Z]+)\}/gu,(_,key)=>{
  if(!content.has(key))throw new Error('Missing template field');
  return content.get(key);
 });
}
