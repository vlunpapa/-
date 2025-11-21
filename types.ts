
export interface FileItem {
  name: string;
  newName?: string; // The name after renaming rules are applied
  path: string; // Relative path if available, otherwise name
  size?: number;
  type?: string;
  handle?: any; // FileSystemFileHandle
}

export interface SortingRule {
  id: string;
  keyword: string;
  folderName: string;
  isActive: boolean;
}

export type RenameType = 'replace' | 'prefix' | 'suffix';

export interface RenameRule {
  id: string;
  type: RenameType;
  target?: string; // Only for 'replace'
  value: string;   // content to add or replace with
  isActive: boolean;
}

export interface OrganizedCategory {
  folderName: string;
  files: FileItem[];
}

// Gemini Response Schema Type
export interface GeminiRuleSuggestion {
  keyword: string;
  folderName: string;
  reasoning?: string;
}

export type OperationMode = 'move' | 'copy';

// File System Access API Types
export interface FileSystemHandle {
  kind: 'file' | 'directory';
  name: string;
  isSameEntry(other: FileSystemHandle): Promise<boolean>;
}

export interface FileSystemFileHandle extends FileSystemHandle {
  kind: 'file';
  getFile(): Promise<File>;
  createWritable(options?: { keepExistingData?: boolean }): Promise<FileSystemWritableFileStream>;
  move?(destination: FileSystemDirectoryHandle, newName?: string): Promise<void>; // Chrome specific
  move?(newName: string): Promise<void>; // Chrome specific
}

export interface FileSystemDirectoryHandle extends FileSystemHandle {
  kind: 'directory';
  getDirectoryHandle(name: string, options?: { create?: boolean }): Promise<FileSystemDirectoryHandle>;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<FileSystemFileHandle>;
  removeEntry(name: string, options?: { recursive?: boolean }): Promise<void>;
  resolve(possibleDescendant: FileSystemHandle): Promise<string[] | null>;
  values(): AsyncIterableIterator<FileSystemHandle>;
}

export interface FileSystemWritableFileStream extends WritableStream {
  write(data: BufferSource | Blob | string): Promise<void>;
  seek(position: number): Promise<void>;
  truncate(size: number): Promise<void>;
}
