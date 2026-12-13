import { AdFormat, AdLogEntry, AdLogEventType } from './AdTypes';

const MAX_LOGS = 100;
const logs: AdLogEntry[] = [];
const listeners = new Set<(entry: AdLogEntry) => void>();

export function logAdEvent(event: AdLogEventType, format: AdFormat | 'sdk', detail: string): void {
  const entry: AdLogEntry = {
    timestamp: Date.now(),
    event,
    format,
    detail,
  };
  logs.unshift(entry);
  if (logs.length > MAX_LOGS) logs.pop();

  if (__DEV__) {
    // Debug telemetry without PII or secrets
    console.log(`[TilesWalaAds][${format}][${event}] ${detail}`);
  }
  listeners.forEach((fn) => fn(entry));
}

export function getAdLogs(): readonly AdLogEntry[] {
  return logs;
}

export function subscribeAdLogs(fn: (entry: AdLogEntry) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
