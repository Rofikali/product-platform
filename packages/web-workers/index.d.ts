export type WorkerJobCode = 'INVALID_POLICY' | 'INVALID_URL' | 'INVALID_INPUT' | 'CLOSED' | 'BUSY' | 'ABORTED' | 'TIMEOUT' | 'START_FAILED' | 'WORKER_ERROR' | 'TASK_FAILED' | 'PROTOCOL' | 'OUTPUT_TOO_LARGE';
export class WorkerJobError extends Error { readonly code: WorkerJobCode; constructor(code: WorkerJobCode); }
export interface WorkerPolicy {
 readonly concurrency?: number;
 readonly timeoutMs?: number;
 readonly maxInputBytes?: number;
 readonly maxOutputBytes?: number;
}
export interface WorkerExecutor {
 readonly activeCount: number;
 readonly closed: boolean;
 run(input: ArrayBuffer, options?: {signal?: AbortSignal}): Promise<ArrayBuffer>;
 close(): void;
}
export function createWorkerExecutor(workerPath: string, options?: WorkerPolicy): WorkerExecutor;
