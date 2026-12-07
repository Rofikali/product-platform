export type FileKind = 'png' | 'jpeg' | 'webp' | 'gif' | 'pdf';
export type FileScreeningCode = 'INVALID_POLICY' | 'FILE_COUNT' | 'INVALID_FILE' | 'EMPTY_FILE' | 'FILE_TOO_LARGE' | 'TOTAL_TOO_LARGE' | 'READ_FAILED' | 'FORMAT_NOT_ALLOWED' | 'MIME_MISMATCH';
export interface FilePolicy {
 readonly allowed: readonly FileKind[];
 readonly maxFiles?: number;
 readonly maxFileBytes?: number;
 readonly maxTotalBytes?: number;
}
export interface ScreenedFile {
 readonly index: number;
 readonly kind: FileKind;
 readonly mime: string;
 readonly size: number;
}
export class FileValidationError extends Error {
 readonly code: FileScreeningCode;
 readonly index: number | null;
 constructor(code: FileScreeningCode, index?: number | null);
}
/** Header screening, not full validation, decoding or malware detection. */
export function screenFiles(files: readonly Blob[], options: FilePolicy): Promise<readonly ScreenedFile[]>;
