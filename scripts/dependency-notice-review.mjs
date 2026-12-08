import assert from 'node:assert/strict';
import {readFileSync,readdirSync,lstatSync} from 'node:fs';
import {join,relative} from 'node:path';
import {digest} from './scoped-transfer-lib.mjs';
const LIMIT=1024*1024;
const conventional=/^(licen[cs]e|copying|notice)([._-]|$)/i;
const alternative=/^(copyright|licen[cs]es|third[-_ ]party|authors|patents|legal|unlicense)([._-]|$)/i;
function regular(path){const s=lstatSync(path);return s.isFile()&&!s.isSymbolicLink()&&s.size>0&&s.size<=LIMIT;}
function fileEvidence(base,path){
 const bytes=readFileSync(path);
 assert.ok(bytes.length>0&&bytes.length<=LIMIT);
 return {path:relative(base,path),size:bytes.length,sha256:digest(bytes)};
}
export function inspectNoticePackage(path,p){
 assert.ok(typeof p.name==='string'&&/^(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+$/i.test(p.name));
 assert.ok(typeof p.version==='string'&&/^[0-9][a-z0-9.+-]{0,127}$/i.test(p.version));
 const license=typeof p.license==='string'&&p.license.length<=256?p.license:'UNDECLARED_OR_NONSTRING';
 const notices=[],alternatives=[],readmeLeads=[];
 for(const name of readdirSync(path).sort()){
  const full=join(path,name),s=lstatSync(full);
  if(s.isSymbolicLink())continue;
  if(s.isFile()&&regular(full)){
   if(conventional.test(name))notices.push(fileEvidence(path,full));
   else if(alternative.test(name))alternatives.push(fileEvidence(path,full));
   else if(/^readme([._-]|$)/i.test(name)){
    const text=readFileSync(full,'utf8');
    if(/^\s*(?:#{1,6}\s+(?:licen[cs]e|copyright)\b|(?:licen[cs]e|copyright)\s*$)/im.test(text))readmeLeads.push(fileEvidence(path,full));
   }
  }else if(s.isDirectory()&&(conventional.test(name)||alternative.test(name))){
   for(const child of readdirSync(full).sort().slice(0,128)){
    const nested=join(full,child);
    if(regular(nested))alternatives.push(fileEvidence(path,nested));
   }
  }
 }
 return {name:p.name,version:p.version,license,notices,alternatives,readmeLeads,status:notices.length?'conventional-notice-present-review-required':alternatives.length||readmeLeads.length?'alternative-notice-lead-review-required':'upstream-notice-required'};
}
export function inventoryInstalled(installed){
 const seen=new Map();
 for(const name of readdirSync(installed).sort()){
  const dir=join(installed,name,'node_modules');
  let children;try{children=readdirSync(dir);}catch(e){if(e.code==='ENOENT'||e.code==='ENOTDIR')continue;throw e;}
  for(const child of children.sort()){
   const scope=join(dir,child),s=lstatSync(scope);
   if(!s.isDirectory()||s.isSymbolicLink())continue;
   const paths=child.startsWith('@')?readdirSync(scope).sort().map(x=>join(scope,x)):[scope];
   for(const path of paths){
    const stat=lstatSync(path);if(!stat.isDirectory()||stat.isSymbolicLink())continue;
    let p;try{p=JSON.parse(readFileSync(join(path,'package.json')));}catch(e){if(e.code==='ENOENT')continue;throw e;}
    const item=inspectNoticePackage(path,p),key=item.name+'@'+item.version;
    if(seen.has(key))assert.deepEqual(seen.get(key),item,'inconsistent installed package metadata');
    else seen.set(key,item);
   }
  }
 }
 assert.ok(seen.size>0);
 return [...seen.values()].sort((a,b)=>(a.name+'@'+a.version).localeCompare(b.name+'@'+b.version,'en'));
}
export function githubLead(meta,item){
 if(meta.name!==item.name||meta.version!==item.version)return {status:'registry-identity-mismatch'};
 const raw=typeof meta.repository==='string'?meta.repository:meta.repository?.url;
 const match=typeof raw==='string'?raw.match(/^(?:git\+)?https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?\/?$/):null;
 const gitHead=typeof meta.gitHead==='string'&&/^[a-f0-9]{40}$/i.test(meta.gitHead)?meta.gitHead:null;
 return {status:'registry-metadata-lead-only',registryLicense:typeof meta.license==='string'&&meta.license.length<=256?meta.license:null,repository:match?'https://github.com/'+match[1]+'/'+match[2]:null,gitHead};
}
