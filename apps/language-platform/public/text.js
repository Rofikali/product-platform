export const layouts = Object.freeze({
 'as-IN': Object.freeze(Array.from('অআইঈউঊঋএঐওঔকখগঘঙচছজঝঞটঠডঢণতথদধনপফবভমযৰলৱশষসহৎংঃঁািীুূৃেৈোৌ্০১২৩৪৫৬৭৮৯।').concat(['য়','ক্ষ','জ্ঞ','়'])),
 'en-IN': Object.freeze(Array.from('abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,?!-'))
});
// DOM selections use UTF-16 offsets. Preserve valid surrogate pairs even if
// a programmatic selection lands between their two code units.
function betweenPair(text,i){
 if(i<=0||i>=text.length)return false;
 const a=text.charCodeAt(i-1),b=text.charCodeAt(i);
 return a>=0xd800&&a<=0xdbff&&b>=0xdc00&&b<=0xdfff;
}
function safeRange(text,start,end){
 if(typeof text!=='string'||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<start||end>text.length)throw new RangeError('Invalid UTF-16 selection');
 if(start===end){const caret=start+Number(betweenPair(text,start));return [caret,caret];}
 return [start-Number(betweenPair(text,start)),end+Number(betweenPair(text,end))];
}
function replace(text,start,end,addition){return {text:text.slice(0,start)+addition+text.slice(end),cursor:start+addition.length};}
export function insertText(text,start,end,addition){
 if(typeof addition!=='string')throw new TypeError('Text addition required');
 const [a,b]=safeRange(text,start,end);return replace(text,a,b,addition);
}
export function deletePrevious(text,start,end,{Segmenter=Intl.Segmenter}={}){
 const [a,b]=safeRange(text,start,end);
 if(a!==b)return replace(text,a,b,'');
 if(a===0)return {text,cursor:0};
 if(typeof Segmenter!=='function'){const previous=a-1-Number(betweenPair(text,a-1));return replace(text,previous,a,'');}
 const item=new Segmenter(undefined,{granularity:'grapheme'}).segment(text).containing(a-1);
 return replace(text,item.index,item.index+item.segment.length,'');
}
