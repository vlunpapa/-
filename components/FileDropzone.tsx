
import React, { useRef } from 'react';
import { FolderOpen, FileText, FolderInput } from 'lucide-react';
import { FileItem, FileSystemDirectoryHandle } from '../types';
import { scanDirectory } from '../utils/fileUtils';

interface FileDropzoneProps {
  onLegacyFilesSelected: (files: FileItem[]) => void;
  onSmartFolderSelected: (files: FileItem[], handle: FileSystemDirectoryHandle) => void;
  sourcePath: string;
  setSourcePath: (path: string) => void;
}

const FileDropzone: React.FC<FileDropzoneProps> = ({ 
  onLegacyFilesSelected, 
  onSmartFolderSelected,
  sourcePath,
  setSourcePath
}) => {
  const legacyInputRef = useRef<HTMLInputElement>(null);

  const handleSmartSelect = async () => {
    try {
      // @ts-ignore - Show directory picker is experimental/modern API
      const dirHandle = await window.showDirectoryPicker();
      const files = await scanDirectory(dirHandle);
      onSmartFolderSelected(files, dirHandle);
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        console.error('Failed to select folder:', err);
        alert('无法读取文件夹。请确保您使用的是支持 File System Access API 的浏览器 (如 Chrome/Edge)。');
      }
    }
  };

  const handleLegacySelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const fileList = Array.from(e.target.files);
      const fileItems: FileItem[] = fileList.map(f => ({
        name: f.name,
        path: f.webkitRelativePath || f.name,
        size: f.size,
        type: f.type
      }));
      onLegacyFilesSelected(fileItems);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
      
      {/* Left Column: Smart Mode */}
      <div 
        onClick={handleSmartSelect}
        className="relative group border-2 border-dashed border-blue-300 bg-blue-50/50 hover:bg-blue-50 hover:border-blue-500 rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-200 min-h-[220px]"
      >
        <div className="absolute top-3 right-3 bg-blue-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
          推荐
        </div>
        <div className="p-4 bg-white rounded-full text-blue-600 mb-4 shadow-sm group-hover:scale-110 transition-transform">
          <FolderOpen size={32} />
        </div>
        <h3 className="text-lg font-bold text-blue-900 mb-1">智能整理模式</h3>
        <p className="text-xs text-blue-700 mb-4 max-w-[80%]">
          直接在浏览器中读取和整理文件夹，无需下载脚本，快速且安全。
        </p>
        <button className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg shadow hover:bg-blue-700 pointer-events-none">
          打开文件夹
        </button>
      </div>

      {/* Right Column: Script Mode */}
      <div className="border-2 border-dashed border-gray-200 bg-gray-50 hover:border-gray-400 rounded-xl p-6 flex flex-col justify-between transition-all duration-200 min-h-[220px]">
        <div className="flex flex-col items-center text-center">
          <div className="p-3 bg-white rounded-full text-gray-500 mb-3 shadow-sm">
            <FileText size={24} />
          </div>
          <h3 className="text-lg font-bold text-gray-700 mb-1">生成脚本模式</h3>
          <p className="text-xs text-gray-500 mb-4">
            生成 .bat 批处理脚本供手动运行。适合不支持新 API 的浏览器。
          </p>
        </div>
        
        <div className="w-full space-y-3" onClick={(e) => e.stopPropagation()}>
          <div>
            <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1">1. 输入绝对路径</label>
            <input 
              type="text" 
              value={sourcePath}
              onChange={(e) => setSourcePath(e.target.value)}
              placeholder="例如 D:\Downloads"
              className="w-full px-3 py-1.5 text-sm border border-gray-300 rounded-md focus:ring-1 focus:ring-gray-500 focus:border-gray-500"
            />
          </div>
          <div onClick={() => legacyInputRef.current?.click()}>
             <label className="block text-[10px] font-bold text-gray-500 uppercase mb-1 cursor-pointer">2. 选择文件</label>
             <div className="w-full px-3 py-1.5 bg-white border border-gray-300 rounded-md text-sm text-gray-500 flex items-center gap-2 cursor-pointer hover:bg-gray-100">
                <FolderInput size={14} />
                <span>点击选择文件夹...</span>
             </div>
          </div>
        </div>
        
        <input 
          type="file" 
          ref={legacyInputRef} 
          className="hidden" 
          // @ts-ignore
          webkitdirectory="" 
          directory="" 
          multiple 
          onChange={handleLegacySelect} 
        />
      </div>

    </div>
  );
};

export default FileDropzone;
