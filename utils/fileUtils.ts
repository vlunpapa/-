
import { OrganizedCategory, OperationMode, FileSystemDirectoryHandle, FileSystemFileHandle, FileItem } from '../types';

// --- Script Generation (Legacy Mode) ---

export const generateBatScript = (categories: OrganizedCategory[], mode: OperationMode, sourcePath: string): string => {
  let script = `@echo off\r\n`;
  script += `chcp 65001 >nul\r\n`; // UTF-8 support
  
  // Navigate to the source directory provided by the user
  script += `cd /d "${sourcePath}"\r\n`;
  
  script += `echo 当前工作目录: %cd%\r\n`;
  script += `echo 开始处理文件 (模式: ${mode === 'move' ? '移动' : '复制'})...\r\n\r\n`;

  categories.forEach(cat => {
    if (cat.files.length === 0) return;
    const isUnsorted = cat.folderName === '未分类';

    // Create directory command (only if not unsorted)
    if (!isUnsorted) {
        script += `if not exist "${cat.folderName}" mkdir "${cat.folderName}"\r\n`;
    }

    const command = mode === 'move' ? 'move' : 'copy';
    const flags = mode === 'copy' ? '/Y' : '';

    cat.files.forEach(file => {
      // Browsers provide path as "RootFolder/SubFolder/File.ext"
      // We strip the first segment to align with 'cd /d sourcePath'
      let relativePath = file.name;
      if (file.path) {
        const parts = file.path.split('/');
        if (parts.length > 1) {
            relativePath = parts.slice(1).join('\\');
        }
      }

      const finalName = file.newName || file.name;

      if (isUnsorted) {
        if (finalName !== file.name) {
             if (mode === 'move') {
                script += `ren "${relativePath}" "${finalName}"\r\n`;
             } else {
                script += `copy /Y "${relativePath}" "${finalName}"\r\n`;
             }
        }
      } else {
        script += `${command} ${flags} "${relativePath}" "${cat.folderName}\\${finalName}"\r\n`;
      }
    });
    script += `\r\n`;
  });

  script += `echo 整理完成！\r\n`;
  script += `pause\r\n`;

  return script;
};

export const downloadScript = (content: string, filename: string) => {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

// --- Direct Execution (Smart Mode) ---

export const scanDirectory = async (dirHandle: FileSystemDirectoryHandle): Promise<FileItem[]> => {
  const files: FileItem[] = [];
  
  // We only scan top-level files for simplicity in this version, 
  // matching the behavior of "organizing a folder's loose files".
  for await (const entry of dirHandle.values()) {
    if (entry.kind === 'file') {
      const fileHandle = entry as FileSystemFileHandle;
      const file = await fileHandle.getFile();
      files.push({
        name: file.name,
        path: file.name, // Relative path inside root is just name for flat scan
        size: file.size,
        type: file.type,
        handle: fileHandle
      });
    }
  }
  return files;
};

export const executeFileOperations = async (
  categories: OrganizedCategory[],
  mode: OperationMode,
  rootDir: FileSystemDirectoryHandle,
  onProgress: (current: number, total: number, filename: string) => void
) => {
  let processedCount = 0;
  const totalFiles = categories.reduce((acc, cat) => acc + cat.files.length, 0);

  for (const cat of categories) {
    const isUnsorted = cat.folderName === '未分类';
    let destDirHandle = rootDir;

    // Get or create destination directory
    if (!isUnsorted) {
      try {
        destDirHandle = await rootDir.getDirectoryHandle(cat.folderName, { create: true });
      } catch (err) {
        console.error(`Failed to create directory: ${cat.folderName}`, err);
        continue;
      }
    }

    for (const file of cat.files) {
      processedCount++;
      onProgress(processedCount, totalFiles, file.name);

      const sourceHandle = file.handle as FileSystemFileHandle;
      if (!sourceHandle) continue;

      const finalName = file.newName || file.name;

      try {
        // Case 1: Unsorted (Just Rename or Skip)
        if (isUnsorted) {
          if (finalName !== file.name) {
            // Rename in place
            // @ts-ignore - Chrome specific move()
            if (sourceHandle.move) {
               // @ts-ignore
               await sourceHandle.move(finalName);
            } else {
               // Fallback for browsers without move(): Copy then remove
               // Not implemented for safety to avoid data loss in non-chrome browsers
               console.warn("Rename not supported in this browser without move()");
            }
          }
          continue;
        }

        // Case 2: Move/Copy to Folder
        
        // Check if efficient 'move' is available (Chromium)
        // @ts-ignore
        if (mode === 'move' && sourceHandle.move) {
             // @ts-ignore
             await sourceHandle.move(destDirHandle, finalName);
        } else {
            // Standard way: Copy content
            const fileData = await sourceHandle.getFile();
            const newFileHandle = await destDirHandle.getFileHandle(finalName, { create: true });
            const writable = await newFileHandle.createWritable();
            await writable.write(fileData);
            await writable.close();

            // If move mode, delete original
            if (mode === 'move') {
                await rootDir.removeEntry(file.name);
            }
        }
      } catch (error) {
        console.error(`Error processing file ${file.name}:`, error);
      }
    }
  }
};
