import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import wabtFactory from 'wabt';
import { chromium } from 'playwright';
const source=readFileSync(process.argv[2],'utf8');
const wabt=await wabtFactory();
function assemble(){
  const m=wabt.parseWat('add.wat',source);
  try { m.resolveNames();m.validate();return Uint8Array.from(m.toBinary({canonicalize_lebs:true,write_debug_names:false}).buffer); }
  finally {m.destroy();}
}
const bytes=assemble();
assert.deepEqual(bytes,assemble());
assert.equal(WebAssembly.validate(bytes),true);
assert.equal(WebAssembly.validate(bytes.subarray(0,bytes.length-1)),false);
const module=await WebAssembly.compile(bytes);
assert.deepEqual(WebAssembly.Module.imports(module),[]);
assert.deepEqual(WebAssembly.Module.exports(module),[{name:'add',kind:'function'}]);
const instance=await WebAssembly.instantiate(module,{});
assert.equal(instance.exports.add(19,23),42);
assert.equal(instance.exports.add(-4,4),0);
assert.equal(instance.exports.add(2147483647,1),-2147483648);
const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage();
  await page.setContent('<main>Browser WASM smoke</main>');
  const result=await page.evaluate(async raw=>{
    const bytes=Uint8Array.from(raw);
    const {instance}=await WebAssembly.instantiate(bytes,{});
    return {valid:WebAssembly.validate(bytes),invalid:WebAssembly.validate(bytes.subarray(0,bytes.length-1)),sum:instance.exports.add(19,23),zero:instance.exports.add(-4,4)};
  },Array.from(bytes));
  assert.deepEqual(result,{valid:true,invalid:false,sum:42,zero:0});
}finally{await browser.close();}
writeFileSync('add.wasm',bytes);
console.log('WAT assembly reproducible; Node and Chromium WASM execution passed; no C/Rust/Cargo build');
console.log('WASM SHA-256 '+createHash('sha256').update(bytes).digest('hex'));
