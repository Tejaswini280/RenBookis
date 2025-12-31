export interface AuditEvent {
  id: string;
  timestamp: string;
  actorId: string;
  actorName: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, any>;
}

const STORAGE_KEY = 'renbooks_audit_log';

const readLog = (): AuditEvent[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
};

const writeLog = (events: AuditEvent[]) => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
  } catch {
    // ignore
  }
};

export const recordAuditEvent = (event: Omit<AuditEvent, 'id' | 'timestamp'>) => {
  const events = readLog();
  const newEvent: AuditEvent = {
    ...event,
    id: Date.now().toString(),
    timestamp: new Date().toISOString(),
  };
  events.unshift(newEvent);
  writeLog(events.slice(0, 500));
};

export const getAuditLog = (): AuditEvent[] => readLog();


