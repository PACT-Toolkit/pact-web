export const FILE_STATUSES = [
  'pending',
  'processing',
  'ready',
  'rejected',
  'deleted',
] as const;

export type FileStatus = (typeof FILE_STATUSES)[number];

export const DEFAULT_FILE_STATUS: FileStatus = 'pending';

export const isFileStatus = (value: string): value is FileStatus =>
  (FILE_STATUSES as readonly string[]).includes(value);
