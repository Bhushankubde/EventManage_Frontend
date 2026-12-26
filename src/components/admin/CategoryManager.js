import React, { useState, useEffect, useMemo } from 'react';
import { api } from '../../services/api';
import {
  Edit2,
  Trash2,
  Plus,
  ArrowLeft,
  Search,
  Save,
  Tag
} from 'lucide-react';
import { LoadingSpinner } from '../LoadingSpinner';
import { ConfirmDialog } from '../ConfirmDialog';
import { toast } from 'sonner';

export const CategoryManager = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // View mode: 'list' | 'form'
  const [view, setView] = useState('list');
  const [editingCategory, setEditingCategory] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

  const initialFormState = {
    name: '',
    description: '',
    displayOrder: 0,
    active: true,
  };
  const [formData, setFormData] = useState(initialFormState);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const data = await api.getCategories();
      const sorted = (Array.isArray(data) ? data : []).sort(
        (a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0)
      );
      setCategories(sorted);
    } catch (err) {
      console.error('Error fetching categories:', err);
      toast.error('Failed to load categories.');
    } finally {
      setLoading(false);
    }
  };

  const openAddPage = () => {
    setEditingCategory(null);
    setFormData({
      ...initialFormState,
      displayOrder: categories.length,
    });
    setView('form');
  };

  const openEditPage = (category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name || '',
      description: category.description || '',
      displayOrder: category.displayOrder ?? 0,
      active: category.active !== false,
    });
    setView('form');
  };

  const handleBackToList = () => {
    setView('list');
    setEditingCategory(null);
    setFormData(initialFormState);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Please enter a category name.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        displayOrder: parseInt(formData.displayOrder, 10) || 0,
        active: formData.active,
        ...(editingCategory?.imageUrl ? { imageUrl: editingCategory.imageUrl } : {}),
      };

      if (editingCategory) {
        await api.updateCategory(editingCategory.id, payload);
        toast.success('Category updated successfully!');
      } else {
        await api.createCategory(payload);
        toast.success('New category added successfully!');
      }

      handleBackToList();
      await fetchCategories();
    } catch (err) {
      console.error('Error saving category:', err);
      toast.error(err.message || 'Failed to save category.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteCategory(deleteTarget.id);
      toast.success(`Category "${deleteTarget.name}" deleted.`);
      setCategories((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      console.error('Error deleting category:', err);
      toast.error(err.message || 'Failed to delete category.');
    } finally {
      setDeleting(false);
    }
  };

  const filteredCategories = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.description || '').toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  if (loading) return <LoadingSpinner />;

  // ==========================================
  // CLEAN ADD / EDIT CATEGORY FORM
  // ==========================================
  if (view === 'form') {
    return (
      <div className="space-y-6 animate-in fade-in duration-300 max-w-2xl">
        <div>
          <button
            type="button"
            onClick={handleBackToList}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-amber-400 transition-colors mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Categories
          </button>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            {editingCategory ? 'Edit Category' : 'Add New Category'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Categories use clean icons automatically — upload photos inside individual items instead.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-[#0f1224] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
          <div className="flex items-center gap-2 pb-3 border-b border-white/5">
            <Tag className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">Category Details</h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Category Name <span className="text-amber-400">*</span>
              </label>
              <input
                required
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                placeholder="e.g. Stage Decoration"
                className="w-full px-4 py-2.5 bg-[#070914] border border-white/10 text-white placeholder-slate-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-400 transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Display Order
              </label>
              <input
                type="number"
                min="0"
                name="displayOrder"
                value={formData.displayOrder}
                onChange={handleInputChange}
                className="w-full sm:w-40 px-4 py-2.5 bg-[#070914] border border-white/10 text-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-400 transition-all"
              />
              <p className="text-[11px] text-slate-500 mt-1">Lower number shows first in the catalog.</p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                Description <span className="text-slate-500 font-normal normal-case">(Optional)</span>
              </label>
              <textarea
                name="description"
                rows="3"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Short note about items in this category..."
                className="w-full px-4 py-2.5 bg-[#070914] border border-white/10 text-white placeholder-slate-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-400 transition-all resize-none"
              />
            </div>

            {/* Active Toggle */}
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
              <div>
                <p className="text-sm font-bold text-white">Active Category</p>
                <p className="text-xs text-slate-400">Visible to customers on the website</p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  name="active"
                  checked={formData.active}
                  onChange={handleInputChange}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:bg-amber-500 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleBackToList}
              disabled={saving}
              className="sm:flex-1 py-3 px-4 rounded-xl border border-white/10 text-slate-300 hover:bg-white/5 font-bold text-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="sm:flex-[2] py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-amber-500/15 transition-all cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <>
                  <span className="w-4 h-4 border-2 border-black border-t-transparent rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4" />
                  {editingCategory ? 'Save Changes' : 'Add Category'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    );
  }

  // ==========================================
  // COMPACT CATEGORIES LIST VIEW
  // ==========================================
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">Categories</h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{categories.length} categories in catalog</p>
        </div>
        <button
          onClick={openAddPage}
          className="bg-amber-500 hover:bg-amber-400 text-black font-extrabold px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm shadow-lg shadow-amber-500/15 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      {/* Search */}
      <div className="bg-[#0f1224] border border-white/10 p-3.5 sm:p-4 rounded-2xl">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search categories..."
            className="w-full pl-10 pr-4 py-2 bg-[#070914] border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
          />
        </div>
      </div>

      {/* Compact Category Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filteredCategories.map((category) => (
          <div
            key={category.id}
            className="bg-[#0f1224] border border-white/10 rounded-xl p-3 flex items-center gap-3 hover:border-amber-400/35 transition-all shadow-md min-w-0"
          >
            {/* Clean Icon Badge */}
            <div className="w-11 h-11 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <Tag className="w-5 h-5" />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 min-w-0">
                <h3 className="text-sm font-bold text-white truncate">{category.name}</h3>
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    category.active !== false ? 'bg-emerald-400' : 'bg-slate-500'
                  }`}
                  title={category.active !== false ? 'Active' : 'Hidden'}
                />
              </div>
              <p className="text-[11px] text-slate-400 truncate mt-0.5">
                {category.description || 'No description'}
              </p>
              <span className="inline-block text-[10px] text-slate-500 font-semibold mt-0.5">
                Order #{category.displayOrder ?? 0}
              </span>
            </div>

            {/* Compact Actions */}
            <div className="flex flex-col gap-1 shrink-0">
              <button
                onClick={() => openEditPage(category)}
                className="p-1.5 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg border border-white/10 transition-colors cursor-pointer"
                title="Edit Category"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setDeleteTarget(category)}
                className="p-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/20 transition-colors cursor-pointer"
                title="Delete Category"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}

        {filteredCategories.length === 0 && (
          <div className="col-span-full bg-[#0f1224] border border-dashed border-white/15 rounded-2xl p-10 text-center text-sm text-slate-400">
            No categories found. Click <strong>Add Category</strong> to create one!
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete Category?"
        message={`Are you sure you want to delete "${deleteTarget?.name || 'this category'}"? Items inside this category may be affected.`}
        confirmLabel="Yes, Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
