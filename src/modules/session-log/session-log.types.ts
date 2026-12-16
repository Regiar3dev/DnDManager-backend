export type LogType = 'combat' | 'general' | 'action';
export type ManualLogType = 'combat' | 'general';

export interface SessionLogEntry {
  _id: string;
  session: string;
  type: LogType;
  message: string;
  characters: string[];
  sourceEvent?: string | null;
  metadata?: Record<string, unknown> | null;
  createdAt: string;
}

export interface NewLogEntry {
  session: string;
  type: LogType;
  message: string;
  characters: string[];
  sourceEvent?: string;
  metadata?: Record<string, unknown>;
}
