import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const root=resolve(process.argv[2]);
const target=JSON.parse(readFileSync(new URL('../engineering/dependencies/targets.json',import.meta.url)));
const {pnpm,nuxt,vue}=target.versions;
const catalog={nuxt,vue,'@nuxt/schema':nuxt,'@vue/compiler-sfc':vue};
const overrides={};
const dirs=[];
for(const source of target.sources){
  const dir='apps/'+source.name;
  dirs.push(dir);
  const path=resolve(root,dir,'package.json');
  const p=JSON.parse(readFileSync(path,'utf8'));
  if(!/^pnpm@10\./.test(p.packageManager??'')) throw Error('Unexpected source manager');
  const {overrides:local={},...unknown}=p.pnpm??{};
  if(Object.keys(unknown).length) throw Error('Unreviewed package policy');
  for(const [k,v] of Object.entries(local)){
    const value=k==='vue'||k==='@vue/server-renderer'?vue:v;
    if(Object.hasOwn(overrides,k)&&overrides[k]!==value){
      if(k!=='node-forge'||!['1.4.2','1.4.4'].includes(value)||!['1.4.2','1.4.4'].includes(overrides[k])) throw Error('Unreviewed override conflict: '+k);
      overrides[k]='1.4.4';
    } else overrides[k]=value;
  }
  delete p.pnpm;
  delete p.scripts;
  p.private=true;
  p.packageManager='pnpm@'+pnpm;
  if(p.engines?.pnpm) p.engines.pnpm=pnpm;
  for(const group of ['dependencies','devDependencies','optionalDependencies']){
    for(const k of Object.keys(catalog)) if(Object.hasOwn(p[group]??{},k)) p[group][k]='catalog:';
  }
  // Only actual Vue consumers receive the synthetic shared package.
  if(p.dependencies?.vue) p.dependencies['@platform/ui-probe']='workspace:*';
  writeFileSync(path,JSON.stringify(p,null,2)+'\n');
}
const ui=resolve(root,'packages/ui-probe');
mkdirSync(ui,{recursive:true});
writeFileSync(resolve(ui,'package.json'),JSON.stringify({name:'@platform/ui-probe',private:true,version:'0.0.0',peerDependencies:{vue:'catalog:'}},null,2)+'\n');
writeFileSync(resolve(root,'package.json'),JSON.stringify({name:'product-platform-workspace-rehearsal',private:true,packageManager:'pnpm@'+pnpm},null,2)+'\n');
// JSON is valid YAML. Explicitly allow only the previously reviewed esbuild build script;
// the rehearsal still runs all installs with --ignore-scripts.
const config={packages:['apps/*','packages/*'],catalog,overrides,allowBuilds:{esbuild:true}};
writeFileSync(resolve(root,'pnpm-workspace.yaml'),JSON.stringify(config,null,2)+'\n');
console.log(JSON.stringify({projects:dirs,catalog,overrides,allowedBuilds:Object.keys(config.allowBuilds)}));
