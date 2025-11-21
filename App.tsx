
import React, { useState, useMemo } from 'react';
import { FileItem, SortingRule, OrganizedCategory, OperationMode, RenameRule, FileSystemDirectoryHandle } from './types';
import FileDropzone from './components/FileDropzone';
import RuleBuilder from './components/RuleBuilder';
import RenameBuilder from './components/RenameBuilder';
import FilePreview from './components/FilePreview';
import { generateBatScript, downloadScript, executeFileOperations } from './utils/fileUtils';
import { suggestRules } from './services/geminiService';
import { Layout, Info, Wand2, Pencil, CheckCircle2, Loader2 } from 'lucide-react';

const App: React.FC = () => {
  const [files, setFiles] = useState<FileItem[]>([]);
  const [rules, setRules] = useState<SortingRule[]>([]);
  const [renameRules, setRenameRules] = useState<RenameRule[]>([]);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [operationMode, setOperationMode] = useState<OperationMode>('move');
  const [sourcePath, setSourcePath] = useState('');
  const [activeTab, setActiveTab] = useState<'rename' | 'sort'>('rename');
  
  // New State for Local Execution
  const [isLocalExecution, setIsLocalExecution] = useState(false);
  const [directoryHandle, setDirectoryHandle] = useState<FileSystemDirectoryHandle | null>(null);
  const [executionStatus, setExecutionStatus] = useState<'idle' | 'processing' | 'completed'>('idle');
  const [progress, setProgress] = useState({ current: 0, total: 0, currentFile: '' });

  const handleLegacyFilesSelected = (newFiles: FileItem[]) => {
    setFiles(newFiles);
    setIsLocalExecution(false);
    setDirectoryHandle(null);
  };

  const handleSmartFolderSelected = (newFiles: FileItem[], handle: FileSystemDirectoryHandle) => {
    setFiles(newFiles);
    setIsLocalExecution(true);
    setDirectoryHandle(handle);
    setSourcePath(handle.name); // Just for visual reference, not used logic-wise in local mode
  };

  const addRule = (ruleData: Omit<SortingRule, 'id' | 'isActive'>) => {
    const newRule: SortingRule = {
      id: crypto.randomUUID(),
      isActive: true,
      ...ruleData
    };
    setRules(prev => [...prev, newRule]);
  };

  const removeRule = (id: string) => {
    setRules(prev => prev.filter(r => r.id !== id));
  };

  const addRenameRule = (ruleData: Omit<RenameRule, 'id' | 'isActive'>) => {
    const newRule: RenameRule = {
      id: crypto.randomUUID(),
      isActive: true,
      ...ruleData
    };
    setRenameRules(prev => [...prev, newRule]);
  };

  const removeRenameRule = (id: string) => {
    setRenameRules(prev => prev.filter(r => r.id !== id));
  };

  const handleAIGenerate = async () => {
    if (files.length === 0) {
      alert("请先上传文件夹！");
      return;
    }
    
    setIsAnalyzing(true);
    try {
      const filenames = files.map(f => f.name);
      const suggestions = await suggestRules(filenames);
      
      const newRules: SortingRule[] = suggestions.map(s => ({
        id: crypto.randomUUID(),
        keyword: s.keyword,
        folderName: s.folderName,
        isActive: true
      }));

      setRules(prev => {
        const existingKeywords = new Set(prev.map(r => r.keyword.toLowerCase()));
        const uniqueNewRules = newRules.filter(r => !existingKeywords.has(r.keyword.toLowerCase()));
        return [...prev, ...uniqueNewRules];
      });
      
      setActiveTab('sort');
    } catch (error) {
      console.error(error);
      alert("生成 AI 规则失败。请检查您的 API 密钥或重试。");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const organizedData = useMemo(() => {
    const categories: Map<string, FileItem[]> = new Map();
    const unsorted: FileItem[] = [];

    // 1. Apply Rename Rules
    const processedFiles = files.map(file => {
       let newName = file.name;
       const lastDot = newName.lastIndexOf('.');
       let nameBody = lastDot !== -1 ? newName.substring(0, lastDot) : newName;
       const ext = lastDot !== -1 ? newName.substring(lastDot) : '';

       renameRules.forEach(rule => {
         if(!rule.isActive) return;
         
         if(rule.type === 'replace' && rule.target) {
            nameBody = nameBody.split(rule.target).join(rule.value);
         } else if (rule.type === 'prefix') {
            nameBody = rule.value + nameBody;
         } else if (rule.type === 'suffix') {
            nameBody = nameBody + rule.value;
         }
       });
       
       const finalName = nameBody + ext;
       return { ...file, newName: finalName };
    });

    // Initialize categories
    rules.forEach(r => {
      if (!categories.has(r.folderName)) {
        categories.set(r.folderName, []);
      }
    });

    // 2. Apply Sorting Rules
    processedFiles.forEach(file => {
      let matched = false;
      const nameToCheck = file.newName || file.name;

      for (const rule of rules) {
        if (rule.isActive && nameToCheck.toLowerCase().includes(rule.keyword.toLowerCase())) {
          const list = categories.get(rule.folderName) || [];
          list.push(file);
          categories.set(rule.folderName, list);
          matched = true;
          break;
        }
      }
      if (!matched) {
        unsorted.push(file);
      }
    });

    const result: OrganizedCategory[] = [];
    categories.forEach((fileList, folderName) => {
      result.push({ folderName, files: fileList });
    });
    
    if (unsorted.length > 0) {
      result.push({ folderName: '未分类', files: unsorted });
    }

    return result;
  }, [files, rules, renameRules]);

  const handleExecute = async () => {
    if (isLocalExecution && directoryHandle) {
      // Direct Execution
      if (!confirm(`确定要在 "${directoryHandle.name}" 中整理文件吗？此操作将直接修改硬盘上的文件。`)) {
        return;
      }

      setExecutionStatus('processing');
      try {
        await executeFileOperations(
          organizedData, 
          operationMode, 
          directoryHandle, 
          (current, total, name) => setProgress({ current, total, currentFile: name })
        );
        setExecutionStatus('completed');
        
        // Rescan to update view? Or just clear.
        // For simplicity, we prompt user.
        setTimeout(() => {
            alert("整理完成！");
            setExecutionStatus('idle');
            setFiles([]); // Clear to encourage re-scan
            setDirectoryHandle(null);
        }, 500);

      } catch (error) {
        console.error(error);
        alert("执行过程中出错，请查看控制台。");
        setExecutionStatus('idle');
      }

    } else {
      // Script Download Mode
      if (!sourcePath.trim()) {
        alert("请在输入框中填写文件夹的绝对路径（例如 D:\\Downloads）。");
        return;
      }
      if (!/^[a-zA-Z]:\\/.test(sourcePath)) {
        if (!confirm("路径看起来不像标准的 Windows 绝对路径 (例如 C:\\...)。确定要继续吗？")) {
          return;
        }
      }

      const scriptContent = generateBatScript(organizedData, operationMode, sourcePath.trim());
      downloadScript(scriptContent, 'organize_files.bat');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col font-sans text-gray-900 relative">
      
      {/* Execution Modal */}
      {executionStatus !== 'idle' && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm">
          <div className="bg-white rounded-xl p-8 max-w-md w-full shadow-2xl flex flex-col items-center">
             {executionStatus === 'processing' ? (
               <>
                 <Loader2 size={48} className="text-blue-600 animate-spin mb-4" />
                 <h3 className="text-xl font-bold text-gray-800 mb-2">正在整理文件...</h3>
                 <p className="text-gray-500 mb-6 text-center text-sm">请勿关闭浏览器窗口</p>
                 <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
                   <div 
                     className="bg-blue-600 h-2 rounded-full transition-all duration-300" 
                     style={{ width: `${(progress.current / (progress.total || 1)) * 100}%` }}
                   ></div>
                 </div>
                 <div className="flex justify-between w-full text-xs text-gray-500">
                   <span>{progress.current} / {progress.total}</span>
                   <span className="truncate max-w-[200px]">{progress.currentFile}</span>
                 </div>
               </>
             ) : (
               <>
                 <CheckCircle2 size={56} className="text-green-500 mb-4" />
                 <h3 className="text-xl font-bold text-gray-800">整理完成!</h3>
               </>
             )}
          </div>
        </div>
      )}

      <header className="bg-white border-b border-gray-200 px-6 py-4 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-blue-600 p-2 rounded-lg text-white shadow-md">
              <Layout size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-indigo-700">
                WinFile 智能文件整理
              </h1>
              <p className="text-xs text-gray-500">智能文件夹分类与批量重命名</p>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-medium border border-blue-100">
            <Info size={14} />
            <span>AI 驱动 & 本地安全执行</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Inputs */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* Step 1: Select Source */}
          <div>
            <h3 className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <span className="bg-blue-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs">1</span>
              选择输入模式 (二选一)
            </h3>
            <FileDropzone 
              onLegacyFilesSelected={handleLegacyFilesSelected}
              onSmartFolderSelected={handleSmartFolderSelected}
              sourcePath={sourcePath}
              setSourcePath={setSourcePath}
            />
          </div>

          {/* Step 2: Rules (Tabs) */}
          <div className="flex-1 flex flex-col min-h-[400px]">
            <h3 className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <span className="bg-blue-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs">2</span>
              配置规则
            </h3>
            
            <div className="flex gap-1 mb-2">
              <button
                onClick={() => setActiveTab('rename')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-t-lg transition-colors ${
                   activeTab === 'rename' 
                   ? 'bg-orange-50 text-orange-700 border-b-2 border-orange-500' 
                   : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                }`}
              >
                <Pencil size={14} />
                批量重命名
              </button>
              <button
                 onClick={() => setActiveTab('sort')}
                 className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-t-lg transition-colors ${
                    activeTab === 'sort' 
                    ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-500' 
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                 }`}
              >
                <Wand2 size={14} />
                智能分类
              </button>
            </div>

            <div className="flex-1">
              {activeTab === 'rename' ? (
                 <RenameBuilder
                   rules={renameRules}
                   onAddRule={addRenameRule}
                   onRemoveRule={removeRenameRule}
                 />
              ) : (
                 <RuleBuilder 
                    rules={rules} 
                    onAddRule={addRule} 
                    onRemoveRule={removeRule} 
                    onGenerateAI={handleAIGenerate}
                    isAnalyzing={isAnalyzing}
                  />
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Preview */}
        <div className="lg:col-span-7 flex flex-col h-full min-h-[600px]">
           <h3 className="text-sm font-bold text-gray-700 mb-2 flex items-center gap-2">
              <span className="bg-blue-600 text-white w-5 h-5 rounded-full flex items-center justify-center text-xs">3</span>
              预览并执行
            </h3>
          <FilePreview 
            categories={organizedData} 
            onExecute={handleExecute}
            operationMode={operationMode}
            setOperationMode={setOperationMode}
            isLocalExecution={isLocalExecution}
          />
        </div>

      </main>
    </div>
  );
};

export default App;
