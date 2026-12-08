// Classify CDP page-target requests without retaining URLs, headers or bodies.
import {HTTP_TYPES} from '../public/static-assets.js';
export function classifyPageRequest(request,origin){
 if(!request||typeof request.url!=='string')return 'invalid';
 let url;try{url=new URL(request.url);}catch{return 'invalid';}
 if(url.protocol!=='http:'&&url.protocol!=='https:')return 'non-http';
 if(url.origin!==origin)return 'external-origin';
 if(request.method!=='GET')return 'non-get';
 if(request.hasPostData===true||Object.hasOwn(request,'postData')||(Array.isArray(request.postDataEntries)&&request.postDataEntries.length>0))return 'request-body';
 // Exact URL comparison rejects even empty query/fragment delimiters and credentials.
 if(request.url!==origin+url.pathname)return 'noncanonical-url';
 // Chromium may request the conventional favicon when no icon link is declared.
 // This is a distinct denied probe, not a public asset or general path exception.
 if(url.pathname==='/favicon.ico')return 'favicon-probe';
 if(!Object.hasOwn(HTTP_TYPES,url.pathname))return 'unlisted-path';
 return 'static-get';
}
