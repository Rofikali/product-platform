import {fileURLToPath} from 'node:url';
export function buildProfile(value=process.env.DP_BUILD_PROFILE){
 if(value===undefined||value==='legacy')return 'legacy';
 if(value==='static')return 'static';
 throw Error('Unknown DP_BUILD_PROFILE; expected legacy or static');
}
export function validationAlias(profile){
 if(!['legacy','static'].includes(profile))throw Error('Invalid validation profile');
 return {'#dp-validation-engine':fileURLToPath(new URL('./utils/wasm-adapter-'+profile+'.mjs',import.meta.url))};
}
