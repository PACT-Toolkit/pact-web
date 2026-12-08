import { type PactFiles } from '@/src/__codegen__/schema/pact-files';

export type FilesPayload = Partial<PactFiles>;

export const FILES_EVENT_LABELS: Record<PactFiles['event_type'], string> = {
  file_ready: 'File ready',
  file_rejected: 'File rejected',
  file_deleted: 'File deleted',
  file_scanned: 'File scanned',
};

export const decodeFilesPayload = (raw: string): FilesPayload | null => {
  try {
    const p = JSON.parse(raw) as unknown;
    if (typeof p !== 'object' || p === null || Array.isArray(p)) return null;

    return p as FilesPayload;
  } catch {
    return null;
  }
};
