// Original experimental palette, not standard InScript or phonetic layout.
import {layouts} from './text.js';
const groups={
'as-IN':[['স্বৰবৰ্ণ','অআইঈউঊঋএঐওঔ'],['ব্যঞ্জনবৰ্ণ','কখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযৰলৱশষসহৎ'],['চিহ্ন','ংঃঁািীুূৃেৈোৌ়্'],['সংখ্যা আৰু যতি চিহ্ন','০১২৩৪৫৬৭৮৯।,?!-']],
'en-IN':[['Letters','qwertyuiopasdfghjklzxcvbnm'],['Uppercase','QWERTYUIOPASDFGHJKLZXCVBNM'],['Numbers and punctuation','0123456789.,?!-']]
};
export function keyGroups(lang){return (groups[lang]||[]).map(([label,keys],i)=>({label,keys:Array.from(keys).concat(lang==='as-IN'&&i===1?['য়','ক্ষ','জ্ঞ']:[])}));}
export {suggestion} from './transliteration.js';
export function paletteCoverage(lang){const keys=new Set(keyGroups(lang).flatMap(g=>g.keys));return layouts[lang].every(k=>keys.has(k));}
