import type {ImageOptions,Dimensions,ImageMime} from './index.mjs';
export interface ImageWorker {
 readonly activeCount:number;
 transform(blob:Blob,options?:ImageOptions,execution?:{signal?:AbortSignal}):Promise<Dimensions & {readonly blob:Blob;readonly mime:ImageMime}>;
 close():void;
}
export function createImageWorker(workerPath:string,options?:{concurrency?:number;timeoutMs?:number}):ImageWorker;
