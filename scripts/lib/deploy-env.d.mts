export const REQUIRED_KEYS: string[];
export const OPTIONAL_KEYS: string[];
export function parseEnv(text: string): Record<string, string>;
export function missingKeys(values: Record<string, string>): string[];
export function maskSecret(value: string | undefined): string;
export function redact(text: string, secrets: Array<string | undefined>): string;
