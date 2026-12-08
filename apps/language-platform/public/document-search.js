// Literal, case-sensitive UTF-16 KMP. Never interpret regex or replacement tokens.
export const MAX_SEARCH_TEXT=1024*1024,MAX_TERM=256,MAX_REPLACEMENTS=10000;
function valid(value,max){return typeof value==='string'&&value.length<=max&&!/[\uD800-\uDFFF]/u.test(value);}
function prepare(text,query){
 if(!valid(text,MAX_SEARCH_TEXT)||!valid(query,MAX_TERM)||!query.length)throw new RangeError('Search text or term outside limits');
 const prefix=new Uint16Array(query.length);
 for(let i=1,j=0;i<query.length;i++){while(j&&query[i]!==query[j])j=prefix[j-1];if(query[i]===query[j])j++;prefix[i]=j;}
 return prefix;
}
function* matches(text,query,prefix,from=0){
 for(let i=from,j=0;i<text.length;i++){
  while(j&&text[i]!==query[j])j=prefix[j-1];if(text[i]===query[j])j++;
  if(j===query.length){yield i-query.length+1;j=0;} // nonoverlapping
 }
}
export function findNext(text,query,from=0){
 const prefix=prepare(text,query);
 if(!Number.isInteger(from)||from<0||from>text.length)throw new RangeError('Invalid search offset');
 const next=matches(text,query,prefix,from).next();
 if(!next.done)return {start:next.value,end:next.value+query.length,wrapped:false};
 const first=matches(text,query,prefix).next();
 return first.done?null:{start:first.value,end:first.value+query.length,wrapped:true};
}
export function replaceAllLiteral(text,query,replacement){
 const prefix=prepare(text,query);
 if(!valid(replacement,MAX_TERM))throw new RangeError('Replacement outside limits');
 let count=0;
 for(const start of matches(text,query,prefix)){count++;if(count>MAX_REPLACEMENTS)throw new RangeError('Too many matches; use a smaller document or longer term');}
 const size=text.length+count*(replacement.length-query.length);
 if(size>MAX_SEARCH_TEXT)throw new RangeError('Replacement would exceed document search limit');
 if(!count)return {text,count};
 const parts=[];let end=0;
 for(const start of matches(text,query,prefix)){parts.push(text.slice(end,start),replacement);end=start+query.length;}
 parts.push(text.slice(end));return {text:parts.join(''),count};
}
