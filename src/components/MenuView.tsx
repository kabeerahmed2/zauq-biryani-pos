import React, { useState } from 'react';
import { Plus, RotateCcw, Pencil, Trash2, Check, X } from 'lucide-react';
import { MENU_CATEGORIES } from '../data/menu';
import type { ItemUnit, MenuCategory, MenuItem } from '../types';
import { formatRs } from '../utils/format';

interface MenuViewProps {
  menuItems: MenuItem[];
  onAddMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  onUpdateMenuItem: (id: string, patch: Partial<MenuItem>) => void;
  onDeleteMenuItem: (id: string) => void;
  onResetMenu: () => void;
}

export const MenuView: React.FC<MenuViewProps> = ({
  menuItems,
  onAddMenuItem,
  onUpdateMenuItem,
  onDeleteMenuItem,
  onResetMenu,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<MenuCategory | 'All'>('All');
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFullPrice, setEditFullPrice] = useState('');
  const [editHalfPrice, setEditHalfPrice] = useState('');

  // Add Form State
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MenuCategory>('Biryani & Rice');
  const [defaultUnit, setDefaultUnit] = useState<ItemUnit>('Plate');
  const [fullPrice, setFullPrice] = useState('');
  const [halfPrice, setHalfPrice] = useState('');

  const filtered = menuItems.filter(
    (m) => selectedCategory === 'All' || m.category === selectedCategory
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const fp = parseFloat(fullPrice) || 0;
    const hp = halfPrice.trim() ? parseFloat(halfPrice) : null;
    onAddMenuItem({
      name: name.trim(),
      category,
      defaultUnit,
      fullPrice: fp,
      halfPrice: hp !== null && !Number.isNaN(hp) ? hp : null,
      isActive: true,
    });
    setName('');
    setFullPrice('');
    setHalfPrice('');
    setAddModalOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#1A1A1D]">
            Menu &amp; Custom Items
          </h2>
          <p className="text-xs sm:text-sm text-zinc-500">
            Update Zauq rates anytime — unlimited daily sales with zero stock caps
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset menu to the default Zauq Biryani & Catering list?')) {
                onResetMenu();
              }
            }}
            className="px-3.5 py-2.5 rounded-xl bg-white border border-zinc-300 text-zinc-700 hover:bg-zinc-50 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default
          </button>
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-[#D9821B] hover:bg-[#B86B11] text-white font-extrabold text-xs sm:text-sm shadow-md flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Menu Item
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {(['All', ...MENU_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              selectedCategory === cat
                ? 'bg-[#1A1A1D] text-white shadow'
                : 'bg-white text-zinc-700 border border-zinc-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Menu Table / Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {filtered.map((item) => {
          const isEditing = editingId === item.id;
          return (
            <div
              key={item.id}
              className={`bg-white rounded-2xl border p-4 shadow-xs flex items-center justify-between gap-3 ${
                item.isActive ? 'border-zinc-200' : 'border-zinc-200 opacity-60'
              }`}
            >
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D9821B]">
                  {item.category} • {item.defaultUnit}
                </span>
                <h3 className="text-sm font-extrabold text-[#1A1A1D] truncate">{item.name}</h3>

                {isEditing ? (
                  <div className="flex items-center gap-2 mt-2">
                    <label className="text-[11px] font-bold text-zinc-500">
                      Full:
                      <input
                        type="number"
                        value={editFullPrice}
                        onChange={(e) => setEditFullPrice(e.target.value)}
                        className="ml-1 w-20 px-2 py-1 rounded-lg border border-zinc-300 text-xs font-bold text-[#1A1A1D]"
                      />
                    </label>
                    {item.halfPrice !== null && (
                      <label className="text-[11px] font-bold text-zinc-500">
                        Half:
                        <input
                          type="number"
                          value={editHalfPrice}
                          onChange={(e) => setEditHalfPrice(e.target.value)}
                          className="ml-1 w-20 px-2 py-1 rounded-lg border border-zinc-300 text-xs font-bold text-[#1A1A1D]"
                        />
                      </label>
                    )}
                  </div>
                ) : (
                  <p className="text-xs font-bold text-zinc-600 mt-0.5">
                    {item.halfPrice !== null
                      ? `Full ${formatRs(item.fullPrice)} • Half ${formatRs(item.halfPrice)}`
                      : formatRs(item.fullPrice)}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateMenuItem(item.id, {
                          fullPrice: parseFloat(editFullPrice) || 0,
                          halfPrice:
                            item.halfPrice !== null
                              ? parseFloat(editHalfPrice) || 0
                              : null,
                        });
                        setEditingId(null);
                      }}
                      className="p-2 rounded-xl bg-emerald-600 text-white cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="p-2 rounded-xl bg-zinc-200 text-zinc-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateMenuItem(item.id, { isActive: !item.isActive })
                      }
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-extrabold cursor-pointer ${
                        item.isActive
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-zinc-200 text-zinc-600'
                      }`}
                    >
                      {item.isActive ? 'On POS' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(item.id);
                        setEditFullPrice(String(item.fullPrice));
                        setEditHalfPrice(
                          item.halfPrice !== null ? String(item.halfPrice) : ''
                        );
                      }}
                      className="p-2 rounded-xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 cursor-pointer"
                      aria-label="Edit price"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Remove ${item.name} from menu?`)) {
                          onDeleteMenuItem(item.id);
                        }
                      }}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                      aria-label="Delete item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Menu Item Modal */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-4 py-3.5 bg-[#1A1A1D] text-white flex items-center justify-between">
              <h3 className="font-extrabold text-sm">Add New Zauq Menu Item</h3>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-4 space-y-3">
              <label className="block">
                <span className="text-xs font-bold text-zinc-700">Item Name *</span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Chicken Biryani (500 Gram)"
                  className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-semibold"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Category</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MenuCategory)}
                    className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-zinc-300 text-xs font-bold bg-white"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Default Unit</span>
                  <select
                    value={defaultUnit}
                    onChange={(e) => setDefaultUnit(e.target.value as ItemUnit)}
                    className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-zinc-300 text-xs font-bold bg-white"
                  >
                    <option value="Plate">Plate</option>
                    <option value="Pcs">Pcs</option>
                    <option value="KG">KG</option>
                    <option value="Gram">Gram</option>
                    <option value="Daig">Daig</option>
                    <option value="Cup">Cup</option>
                    <option value="Bottle">Bottle</option>
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Full / Standard Price (Rs.) *</span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={fullPrice}
                    onChange={(e) => setFullPrice(e.target.value)}
                    placeholder="300"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-bold"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-bold text-zinc-700">Half Price (Optional)</span>
                  <input
                    type="number"
                    min="0"
                    value={halfPrice}
                    onChange={(e) => setHalfPrice(e.target.value)}
                    placeholder="Leave blank if N/A"
                    className="mt-1 w-full px-3 py-2.5 rounded-xl border border-zinc-300 text-sm font-bold"
                  />
                </label>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="flex-1 py-3 rounded-xl bg-zinc-100 font-bold text-sm text-zinc-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-[#D9821B] hover:bg-[#B86B11] text-white font-extrabold text-sm cursor-pointer"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
