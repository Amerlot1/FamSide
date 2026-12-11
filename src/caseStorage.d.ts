export const DEMO_CASE_ID: string;
export function caseStorageKey(key: string, caseId: string): string;
export function safeSetItem(key: string, value: string): boolean;
export function readStoredArray<T>(raw: string | null, fallback: T[]): T[];
export function getStoredCaseId(initialCaseId?: string): string;
export function readCaseStoredArray<T>(key: string, caseId: string, fallback: T[], initialCaseId?: string): T[];
