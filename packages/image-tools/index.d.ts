export type ImageMime='image/png'|'image/jpeg'|'image/webp';
export type ImageToolCode='INVALID_OPTIONS'|'INVALID_HEADER'|'UNSUPPORTED_JPEG'|'DIMENSION_LIMIT'|'PIXEL_LIMIT'|'UNAVAILABLE'|'INPUT_REJECTED'|'DECODE_FAILED'|'DIMENSION_MISMATCH'|'ENCODE_FAILED'|'OUTPUT_TOO_LARGE'|'PROCESS_FAILED';
export class ImageToolError extends Error {readonly code:ImageToolCode;constructor(code:ImageToolCode);}
export interface Dimensions {readonly width:number;readonly height:number}
export interface Crop extends Dimensions {readonly x:number;readonly y:number}
export interface ImageOptions {readonly maxPixels?:number;readonly maxSide?:number;readonly maxInputBytes?:number;readonly maxOutputBytes?:number;readonly crop?:Crop;readonly width?:number;readonly height?:number;readonly rotation?:0|90|180|270;readonly format?:ImageMime;readonly quality?:number;readonly deskew?:number;readonly contrast?:number;readonly threshold?:number;readonly grayscale?:boolean}
export interface ImagePlan extends Dimensions {readonly crop:Crop;readonly rotation:0|90|180|270;readonly format:ImageMime;readonly quality:number;readonly deskew:number;readonly contrast:number;readonly threshold:number;readonly grayscale:boolean;readonly outputWidth:number;readonly outputHeight:number}
export function inspectImageHeader(bytes:Uint8Array,kind:'png'|'jpeg'):Dimensions;
export function planTransform(source:Dimensions,options?:ImageOptions):ImagePlan;
export function transformImage(blob:Blob,options?:ImageOptions):Promise<Dimensions & {readonly blob:Blob;readonly mime:ImageMime}>;

export function enhancePixels(data:Uint8ClampedArray,options?:Pick<ImageOptions,'contrast'|'threshold'|'grayscale'>):Uint8ClampedArray;
