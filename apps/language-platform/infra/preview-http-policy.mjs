import {HTTP_TYPES} from '../public/static-assets.js';
// Compare raw request-target with fixed registry; never decode or normalize.
export function admitPreviewRequest(method,target,headers){
 if(method!=='GET')return 405;
 if(!headers||typeof headers!=='object')return 400;
 if(Object.hasOwn(headers,'transfer-encoding')||(Object.hasOwn(headers,'content-length')&&headers['content-length']!=='0'))return 400;
 if(typeof target!=='string'||!Object.hasOwn(HTTP_TYPES,target))return 404;
 return 200;
}
