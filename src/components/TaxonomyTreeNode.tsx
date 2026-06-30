import React, { useState } from 'react';
import { ChevronRight, ChevronDown, Edit2, Plus, Trash2, Tag, UtensilsCrossed, Layers, PackagePlus } from 'lucide-react';
import { TaxonomyNode } from '../types';

interface TaxonomyTreeNodeProps {
  node: TaxonomyNode;
  onEdit: (node: TaxonomyNode) => void;
  onAddChild: (node: TaxonomyNode) => void;
  onDelete: (id: string) => void;
  depth?: number;
}

export const TaxonomyTreeNode: React.FC<TaxonomyTreeNodeProps> = ({ node, onEdit, onAddChild, onDelete, depth = 0 }) => {
  const [expanded, setExpanded] = useState(depth < 2);
  const hasChildren = node.children && node.children.length > 0;

  const getTypeIcon = () => {
    switch (node.type) {
      case 'CATEGORY': return <Layers className="w-4 h-4 text-indigo-500" />;
      case 'SUBCATEGORY': return <Layers className="w-4 h-4 text-blue-500" />;
      case 'MENU_ITEM': return <UtensilsCrossed className="w-4 h-4 text-brand-orange" />;
      case 'VARIANT': return <Tag className="w-4 h-4 text-emerald-500" />;
      case 'COMBO_GROUP': return <PackagePlus className="w-4 h-4 text-purple-500" />;
      case 'COMBO_ITEM': return <UtensilsCrossed className="w-4 h-4 text-purple-400" />;
      case 'TOPPING_GROUP': return <Tag className="w-4 h-4 text-amber-500" />;
      case 'TOPPING': return <Tag className="w-4 h-4 text-amber-400" />;
      case 'ADDON': return <Plus className="w-4 h-4 text-rose-500" />;
      default: return <Tag className="w-4 h-4 text-slate-500" />;
    }
  };

  const getTypeBadgeColor = () => {
    switch (node.type) {
      case 'CATEGORY': return 'bg-indigo-100 text-indigo-700';
      case 'SUBCATEGORY': return 'bg-blue-100 text-blue-700';
      case 'MENU_ITEM': return 'bg-orange-100 text-orange-700';
      case 'VARIANT': return 'bg-emerald-100 text-emerald-700';
      case 'COMBO_GROUP': return 'bg-purple-100 text-purple-700';
      case 'TOPPING_GROUP': return 'bg-amber-100 text-amber-700';
      default: return 'bg-slate-100 text-slate-700';
    }
  };

  return (
    <div className="select-none">
      <div 
        className={`flex items-center justify-between py-2 px-3 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-100 transition-colors ${!node.isActive ? 'opacity-60' : ''}`}
        style={{ paddingLeft: `${depth * 1.5 + 0.75}rem` }}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button 
            onClick={() => setExpanded(!expanded)}
            className={`p-1 rounded-md hover:bg-slate-200 transition-colors ${!hasChildren ? 'invisible' : ''}`}
          >
            {expanded ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronRight className="w-4 h-4 text-slate-500" />}
          </button>
          
          <div className="p-1.5 bg-white rounded-lg shadow-xs border border-slate-100">
            {getTypeIcon()}
          </div>
          
          <span className="font-semibold text-slate-800 truncate text-sm">
            {node.name}
          </span>
          
          <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md ${getTypeBadgeColor()}`}>
            {node.type.replace('_', ' ')}
          </span>

          {node.price !== null && node.price !== undefined && (
            <span className="text-xs font-mono text-slate-500 ml-2">
              Rs. {node.price}
            </span>
          )}
          
          {!node.isActive && (
            <span className="text-[10px] font-bold text-rose-500 bg-rose-50 px-2 py-0.5 rounded-md ml-2">Hidden</span>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 sm:opacity-100 transition-opacity">
          <button 
            onClick={() => onAddChild(node)}
            className="p-1.5 text-slate-400 hover:text-brand-orange hover:bg-orange-50 rounded-lg transition-colors"
            title="Add Child Node"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button 
            onClick={() => onEdit(node)}
            className="p-1.5 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"
            title="Edit"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button 
            onClick={() => onDelete(node.id)}
            className="p-1.5 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
            title="Delete"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {expanded && hasChildren && (
        <div className="mt-1 space-y-1">
          {node.children!.map((child: TaxonomyNode) => (
            <TaxonomyTreeNode 
              key={child.id}
              node={child}
              onEdit={onEdit}
              onAddChild={onAddChild}
              onDelete={onDelete}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
