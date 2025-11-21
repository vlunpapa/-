import React, { useState } from 'react';
import { Plus, Trash2, Sparkles, Wand2 } from 'lucide-react';
import { SortingRule } from '../types';

interface RuleBuilderProps {
  rules: SortingRule[];
  onAddRule: (rule: Omit<SortingRule, 'id' | 'isActive'>) => void;
  onRemoveRule: (id: string) => void;
  onGenerateAI: () => void;
  isAnalyzing: boolean;
}

const RuleBuilder: React.FC<RuleBuilderProps> = ({ rules, onAddRule, onRemoveRule, onGenerateAI, isAnalyzing }) => {
  const [keyword, setKeyword] = useState('');
  const [folder, setFolder] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (keyword && folder) {
      onAddRule({ keyword, folderName: folder });
      setKeyword('');
      setFolder('');
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200 bg-gray-50 rounded-t-xl flex justify-between items-center">
        <h2 className="font-bold text-gray-700 flex items-center gap-2">
          <Wand2 size={18} className="text-purple-600" />
          分类规则
        </h2>
        <button
          onClick={onGenerateAI}
          disabled={isAnalyzing}
          className="text-xs flex items-center gap-1 bg-gradient-to-r from-purple-600 to-indigo-600 text-white px-3 py-1.5 rounded-md hover:opacity-90 disabled:opacity-50 transition-all shadow-sm"
        >
          <Sparkles size={14} />
          {isAnalyzing ? '思考中...' : 'AI 自动分类'}
        </button>
      </div>

      <div className="p-4 border-b border-gray-100">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase">文件名包含</label>
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="例如 '发票' 或 'jpg'"
              className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase">移动/复制到文件夹</label>
            <input
              type="text"
              value={folder}
              onChange={(e) => setFolder(e.target.value)}
              placeholder="输入文件夹名称或完整路径 (例如: D:\Backup\2024)"
              className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            />
            <p className="text-[10px] text-gray-400 mt-1">支持相对路径（自动创建子文件夹）或绝对路径。</p>
          </div>
          <button 
            type="submit"
            disabled={!keyword || !folder}
            className="mt-2 w-full flex items-center justify-center gap-2 bg-gray-900 text-white py-2 rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
          >
            <Plus size={16} />
            添加规则
          </button>
        </form>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {rules.length === 0 ? (
          <div className="text-center text-gray-400 py-8 text-sm italic">
            尚未定义规则。
          </div>
        ) : (
          rules.map(rule => (
            <div key={rule.id} className="group flex items-center justify-between p-3 bg-white border border-gray-100 rounded-lg hover:border-blue-200 hover:shadow-sm transition-all">
              <div className="overflow-hidden">
                <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                  <span className="bg-yellow-100 text-yellow-800 px-1.5 py-0.5 rounded text-xs">"{rule.keyword}"</span>
                  <span className="text-gray-400">→</span>
                  <span className="bg-blue-100 text-blue-800 px-1.5 py-0.5 rounded text-xs truncate max-w-[100px]">{rule.folderName}</span>
                </div>
              </div>
              <button 
                onClick={() => onRemoveRule(rule.id)}
                className="text-gray-400 hover:text-red-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RuleBuilder;