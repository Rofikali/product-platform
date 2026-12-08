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
