export type ProductNamespace = 'imgengine-free' | 'language-platform' | 'design-platform' | 'accounting-platform';
export type StorageErrorCode = 'INVALID_NAMESPACE' | 'INVALID_POLICY' | 'INVALID_KEY' | 'INVALID_SCHEMA' | 'INVALID_JSON' | 'RECORD_TOO_LARGE' | 'CORRUPT_RECORD' | 'QUOTA' | 'DATABASE_VERSION' | 'STORAGE_FAILED' | 'UNAVAILABLE' | 'BLOCKED' | 'CLOSED' | 'RECORD_COUNT' | 'TOTAL_TOO_LARGE' | 'SCHEMA_MISMATCH' | 'CONFLICT';
export class StoragePolicyError extends Error { readonly code: StorageErrorCode; constructor(code: StorageErrorCode); }
export interface StoragePolicy { readonly maxRecords?: number; readonly maxRecordBytes?: number; readonly maxTotalBytes?: number; }
export interface LocalRecord { readonly id: string; readonly schemaVersion: number; readonly json: string; readonly bytes: number; }
export interface BrowserStorage {
 readonly closed: boolean;
 put(id:string, version:number, json:string, expectedJson?:string|null):Promise<void>;
 get(id:string, expectedVersion:number):Promise<LocalRecord|null>;
 remove(id:string, expectedJson?:string):Promise<void>;
 clear():Promise<void>;
 close():void;
}
export function openBrowserStorage(namespace:ProductNamespace, options?:StoragePolicy):Promise<BrowserStorage>;
