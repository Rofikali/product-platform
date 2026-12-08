type Validator = (json: string) => string;
export function loadWasmValidator(): Promise<Validator | null>;
export function loadTypographyWasm(): Promise<Validator | null>;
export function loadLayoutWasm(): Promise<Validator | null>;
