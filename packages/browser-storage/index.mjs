const PRODUCTS = new Set(['imgengine-free','language-platform','design-platform','accounting-platform']);
const STORE = 'records', DB_VERSION = 1, HARD_BYTES = 8 * 1024 * 1024, HARD_RECORDS = 128;
const encoder = new TextEncoder();
export class StoragePolicyError extends Error {
  constructor(code) { super('Local storage operation failed: '+code); this.name='StoragePolicyError'; this.code=code; }
}
const error = code => new StoragePolicyError(code);
function bounded(value,min,max) {
  if(!Number.isSafeInteger(value)||value<min||value>max)throw error('INVALID_POLICY');
  return value;
}
function policy(namespace, options) {
  if(!PRODUCTS.has(namespace))throw error('INVALID_NAMESPACE');
  if(namespace==='accounting-platform'){
    const limit=2*1024*1024;
    return {maxRecords:bounded(options.maxRecords??1,1,1),maxRecordBytes:bounded(options.maxRecordBytes??limit,1,limit),maxTotalBytes:bounded(options.maxTotalBytes??limit,1,limit)};
  }
  return {
    maxRecords:bounded(options.maxRecords??32,1,HARD_RECORDS),
    maxRecordBytes:bounded(options.maxRecordBytes??256*1024,1,HARD_BYTES),
    maxTotalBytes:bounded(options.maxTotalBytes??2*1024*1024,1,HARD_BYTES)
  };
}
function key(id) {
  if(typeof id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/.test(id))throw error('INVALID_KEY');
  return id;
}
function schema(v) {
  if(!Number.isSafeInteger(v)||v<1||v>65535)throw error('INVALID_SCHEMA');
  return v;
}
function record(id,version,text,p) {
  key(id);schema(version);
  if(typeof text!=='string')throw error('INVALID_JSON');
  // Cheap UTF-16 length preflight before allocating UTF-8 bytes.
  if(text.length>p.maxRecordBytes)throw error('RECORD_TOO_LARGE');
  const bytes=encoder.encode(text).byteLength;
  if(bytes>p.maxRecordBytes)throw error('RECORD_TOO_LARGE');
  try{JSON.parse(text);}catch{throw error('INVALID_JSON');}
  return {id,schemaVersion:version,json:text,bytes};
}
function checkedStored(value,p) {
  if(!value||typeof value!=='object')throw error('CORRUPT_RECORD');
  let r;
  try{r=record(value.id,value.schemaVersion,value.json,{maxRecordBytes:HARD_BYTES});}
  catch{throw error('CORRUPT_RECORD');}
  if(r.bytes!==value.bytes)throw error('CORRUPT_RECORD');
  if(r.bytes>p.maxRecordBytes)throw error('RECORD_TOO_LARGE');
  return r;
}
function platformError(value) {
  if(value?.name==='QuotaExceededError')return error('QUOTA');
  if(value?.name==='VersionError')return error('DATABASE_VERSION');
  return error('STORAGE_FAILED');
}
/** Opens a product-specific local database only when explicitly requested. */
export async function openBrowserStorage(namespace,options={}) {
  const p=policy(namespace,options);
  if(!globalThis.indexedDB)throw error('UNAVAILABLE');
  const db=await new Promise((resolve,reject)=>{
    let denied=false, req;
    try{req=indexedDB.open('product-platform:'+namespace,DB_VERSION);}
    catch(e){reject(platformError(e));return;}
    req.onblocked=()=>{denied=true;reject(error('BLOCKED'));};
    req.onerror=()=>reject(platformError(req.error));
    req.onupgradeneeded=()=>{
      if(denied){req.transaction.abort();return;}
      if(!req.result.objectStoreNames.contains(STORE))req.result.createObjectStore(STORE,{keyPath:'id'});
    };
    req.onsuccess=()=>{if(denied)req.result.close();else resolve(req.result);};
  });
  let closed=false;
  function close(){if(!closed){closed=true;db.close();}}
  db.onversionchange=close;
  db.onclose=()=>{closed=true;};
  // All mutation budgets are checked within one serialized readwrite transaction.
  // Resolve only on transaction completion, never on an individual request success.
  function transact(mode,work) {
    if(closed)return Promise.reject(error('CLOSED'));
    return new Promise((resolve,reject)=>{
      let tx, result, failure;
      try{tx=db.transaction(STORE,mode);}
      catch(e){reject(platformError(e));return;}
      const fail=e=>{failure=e instanceof StoragePolicyError?e:platformError(e);try{tx.abort();}catch{}};
      tx.oncomplete=()=>{if(failure)reject(failure);else resolve(result);};
      tx.onabort=()=>reject(failure??platformError(tx.error));
      tx.onerror=()=>{if(!failure)failure=platformError(tx.error);};
      const safe=fn=>event=>{try{fn(event);}catch(e){fail(e);}};
      try{work(tx.objectStore(STORE),v=>{result=v;},safe,fail);}
      catch(e){fail(e);}
    });
  }
  function put(id,version,json,expectedJson) {
    let next;
    try{next=record(id,version,json,p);if(expectedJson!==undefined&&expectedJson!==null)record(id,version,expectedJson,p);}
    catch(e){return Promise.reject(e);}
    return transact('readwrite',(store,done,safe,fail)=>{
      let count=0,bytes=0,scanned=0,current=null;
      const req=store.openCursor();
      req.onsuccess=safe(()=>{
        const cursor=req.result;
        if(cursor){
          if(++scanned>HARD_RECORDS)throw error('CORRUPT_RECORD');
          const existing=checkedStored(cursor.value,{maxRecordBytes:HARD_BYTES});
          if(existing.id!==cursor.primaryKey)throw error('CORRUPT_RECORD');
          if(existing.id!==id){count++;bytes+=existing.bytes;}else{current=existing;}
          if(bytes>HARD_BYTES)throw error('TOTAL_TOO_LARGE');
          cursor.continue();return;
        }
        if(expectedJson!==undefined&&(current===null?expectedJson!==null:current.schemaVersion!==version||current.json!==expectedJson))throw error('CONFLICT');
        if(count+1>p.maxRecords)throw error('RECORD_COUNT');
        if(bytes+next.bytes>p.maxTotalBytes)throw error('TOTAL_TOO_LARGE');
        store.put(next).onsuccess=safe(()=>done(undefined));
      });
    });
  }
  async function get(id,expectedVersion) {
    key(id);schema(expectedVersion);
    return transact('readonly',(store,done,safe)=>{
      const req=store.get(id);
      req.onsuccess=safe(()=>{
        if(req.result===undefined){done(null);return;}
        const r=checkedStored(req.result,p);
        if(r.id!==id)throw error('CORRUPT_RECORD');
        if(r.schemaVersion!==expectedVersion)throw error('SCHEMA_MISMATCH');
        done(Object.freeze(r));
      });
    });
  }
  async function remove(id,expectedJson) {
    key(id);
    if(expectedJson!==undefined&&typeof expectedJson!=='string')throw error('INVALID_JSON');
    return transact('readwrite',(store,done,safe)=>{
      const erase=()=>{store.delete(id).onsuccess=safe(()=>done(undefined));};
      if(expectedJson===undefined){erase();return;}
      const req=store.get(id);
      req.onsuccess=safe(()=>{
        if(req.result===undefined)throw error('CONFLICT');
        const current=checkedStored(req.result,p);
        if(current.id!==id||current.json!==expectedJson)throw error('CONFLICT');
        erase();
      });
    });
  }
  function clear() {
    return transact('readwrite',(store,done,safe)=>{store.clear().onsuccess=safe(()=>done(undefined));});
  }
  return Object.freeze({get,put,remove,clear,close,get closed(){return closed;}});
}
