
import React, { useState } from 'react';
import { Plus, Trash2, Pencil, Type } from 'lucide-react';
import { RenameRule, RenameType } from '../types';

interface RenameBuilderProps {
  rules: RenameRule[];
  onAddRule: (rule: Omit<RenameRule, 'id' | 'isActive'>) => void;
  onRemoveRule: (id: string) => void;
}

const RenameBuilder: React.FC<RenameBuilderProps> = ({ rules, onAddRule, onRemoveRule }) => {
  const [type, setType] = useState<RenameType>('replace');
  const [target, setTarget] = useState('');
  const [value, setValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (type === 'replace' && !target) return;
    
    onAddRule({ type, target, value });
    // Clear distinct fields but keep type mostly for UX flow or reset? Resetting target is enough.
    setTarget('');
    setValue('');
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 flex flex-col h-full">
      <div className="p-4 border-b border-gray-200 bg-gray-50 rounded-t-xl flex justify-between items-center">
        <h2 className="font-bold text-gray-700 flex items-center gap-2">
          <Pencil size={18} className="text-orange-600" />
          重命名规则
        </h2>
      </div>

      <div className="p-4 border-b border-gray-100">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <label className="text-xs font-medium text-gray-500 uppercase">操作类型</label>
            <div className="flex gap-2 mt-1">
              {(['replace', 'prefix', 'suffix'] as RenameType[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setType(t)}
                  className={`flex-1 py-1.5 px-2 text-xs font-medium rounded-md border transition-all ${
                    type === t
                      ? 'bg-orange-50 border-orange-500 text-orange-700'
                      : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {t === 'replace' && '替换文本'}
                  {t === 'prefix' && '添加前缀'}
                  {t === 'suffix' && '添加后缀'}
                </button>
              ))}
            </div>
          </div>

          {type === 'replace' && (
            <div>
              <label className="text-xs font-medium text-gray-500 uppercase">查找内容</label>
              <input
                type="text"
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                placeholder="输入要查找的文本"
                className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-sm"
              />
            </div>
          )}

          <div>
            <label className="text-xs font-medium text-gray-500 uppercase">
              {type === 'replace' ? '替换为' : '添加内容'}
            </label>
            <input
              type="text"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={type === 'replace' ? "留空则删除查找的文本" : "输入要添加的文本"}
              className="w-full mt-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent text-sm"
            />
          </div>

          <button 
            type="submit"
            disabled={type === 'replace' && !target}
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
            暂无重命名规则
          </div>
        ) : (
          rules.map(rule => (
            <div key={rule.id} className="group flex items-center justify-between p-3 bg-white border border-gray-100 rounded-lg hover:border-orange-200 hover:shadow-sm transition-all">
              <div className="overflow-hidden flex items-center gap-2 text-sm font-medium text-gray-700">
                <span className="bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded text-xs">
                   {rule.type === 'replace' && '替换'}
                   {rule.type === 'prefix' && '前缀'}
                   {rule.type === 'suffix' && '后缀'}
                </span>
                {rule.type === 'replace' ? (
                   <>
                     <span className="text-red-500 line-through decoration-red-300">"{rule.target}"</span>
                     <span className="text-gray-400">→</span>
                     <span className="text-green-600">"{rule.value}"</span>
                   </>
                ) : (
                   <span className="text-gray-800">"{rule.value}"</span>
                )}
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

export default RenameBuilder;
