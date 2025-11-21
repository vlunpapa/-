
import React from 'react';
import { Folder, File, AlertCircle, Play, Copy, Move, ArrowRight, Download, Zap } from 'lucide-react';
import { OrganizedCategory, OperationMode } from '../types';

interface FilePreviewProps {
  categories: OrganizedCategory[];
  onExecute: () => void;
  operationMode: OperationMode;
  setOperationMode: (mode: OperationMode) => void;
  isLocalExecution: boolean;
}

const FilePreview: React.FC<FilePreviewProps> = ({ 
  categories, 
  onExecute, 
  operationMode, 
  setOperationMode,
  isLocalExecution
}) => {
  const totalFiles = categories.reduce((acc, cat) => acc + cat.files.length, 0);
  const unsortedCount = categories.find(c => c.folderName === '未分类')?.files.length || 0;
  const sortedCount = totalFiles - unsortedCount;
  
  const renamedCount = categories.reduce((acc, cat) => {
    return acc + cat.files.filter(f => f.newName && f.newName !== f.name).length;
  }, 0);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full overflow-hidden">
      <div className="p-4 border-b border-gray-200 bg-gray-50 flex flex-col xl:flex-row justify-between items-center gap-4">
        <div>
          <h2 className="font-bold text-gray-700 flex items-center gap-2">
            <Folder size={18} className="text-blue-600" />
            预览整理结果
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            {sortedCount} 个文件归档，{renamedCount} 个文件重命名。
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap justify-center">
          <div className="flex bg-gray-200 p-1 rounded-lg">
            <button
              onClick={() => setOperationMode('move')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                operationMode === 'move' 
                  ? 'bg-white text-blue-700 shadow-sm' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Move size={12} />
              剪切 (Move)
            </button>
            <button
              onClick={() => setOperationMode('copy')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                operationMode === 'copy' 
                  ? 'bg-white text-blue-700 shadow-sm' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Copy size={12} />
              复制 (Copy)
            </button>
          </div>

          <button
            onClick={onExecute}
            disabled={totalFiles === 0}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg shadow-sm transition-all font-medium text-sm whitespace-nowrap ${
              isLocalExecution 
              ? 'bg-blue-600 text-white hover:bg-blue-700' 
              : 'bg-green-600 text-white hover:bg-green-700'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            {isLocalExecution ? <Zap size={16} fill="currentColor" /> : <Download size={16} />}
            {isLocalExecution ? '开始整理 (本地运行)' : '下载批处理脚本'}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-gray-50/50">
        {categories.map((cat) => {
          if (cat.files.length === 0) return null;
          const isUnsorted = cat.folderName === '未分类';

          return (
            <div key={cat.folderName} className={`rounded-lg border ${isUnsorted ? 'border-gray-200 bg-gray-100' : 'border-blue-100 bg-white'}`}>
              <div className={`p-3 flex items-center gap-2 border-b ${isUnsorted ? 'border-gray-200 bg-gray-200/50' : 'border-blue-50 bg-blue-50/50'}`}>
                {isUnsorted ? (
                  <AlertCircle size={18} className="text-gray-400" />
                ) : (
                  <Folder size={18} className="text-blue-500" />
                )}
                <span className={`font-semibold text-sm ${isUnsorted ? 'text-gray-600' : 'text-blue-900'}`}>
                  {cat.folderName}
                </span>
                <span className="ml-auto text-xs text-gray-400 bg-white px-2 py-0.5 rounded-full border border-gray-100">
                  {cat.files.length} 项
                </span>
              </div>
              <div className="p-2 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                {cat.files.map((file, idx) => {
                  const hasRename = file.newName && file.newName !== file.name;
                  return (
                    <div key={`${file.name}-${idx}`} className="flex flex-col p-2 rounded hover:bg-gray-50 border border-transparent hover:border-gray-100 transition-all bg-white/50">
                      <div className="flex items-center gap-2 text-xs text-gray-600 truncate">
                        <File size={14} className="text-gray-400 flex-shrink-0" />
                        <span className={`truncate ${hasRename ? 'line-through text-gray-400' : ''}`} title={file.name}>
                          {file.name}
                        </span>
                      </div>
                      {hasRename && (
                        <div className="flex items-center gap-2 text-xs text-green-600 font-medium mt-1 truncate animate-in fade-in">
                          <ArrowRight size={10} className="flex-shrink-0" />
                          <span className="truncate" title={file.newName}>{file.newName}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
        
        {totalFiles === 0 && (
          <div className="flex flex-col items-center justify-center h-40 text-gray-400">
            <p>请先在左侧选择文件夹...</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default FilePreview;
