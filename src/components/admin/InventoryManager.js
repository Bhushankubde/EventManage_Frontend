import React, { useState, useEffect, useRef, useMemo } from 'react';
import { api } from '../../services/api';
import {
  Edit2,
  Trash2,
  Plus,
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  Search,
  X,
  CheckCircle2,
  Save,
  Package,
  Flame
} from 'lucide-react';
import { LoadingSpinner } from '../LoadingSpinner';
import { SafeImage } from '../SafeImage';
import { ConfirmDialog } from '../ConfirmDialog';
import { toast } from 'sonner';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export const InventoryManager = () => {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // View mode: 'list' | 'form'
  const [view, setView] = useState('list');
  const [editingItem, setEditingItem] = useState(null);

  // List filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  // Form state
  const initialFormState = {
    name: '',
    description: '',
    price: '',
    stock: '',
    categoryId: '',
    imageUrl: '',
    available: true,
    trending: false,
  };
  const [formData, setFormData] = useState(initialFormState);

  // Image upload state
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlOption, setShowUrlOption] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fetchData();
  }, []);

  // Clean up object URLs on unmount or change
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [itemsData, catsData] = await Promise.all([
        api.getItems(),
        api.getCategories(),
      ]);
      setItems(Array.isArray(itemsData) ? itemsData : []);
      setCategories(Array.isArray(catsData) ? catsData : []);
    } catch (err) {
      console.error('Error fetching inventory:', err);
      toast.error('Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  };

  const resetFileSelection = (fallbackUrl = '') => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(fallbackUrl);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openAddPage = () => {
    setEditingItem(null);
    setFormData(initialFormState);
    resetFileSelection('');
    setShowUrlOption(false);
    setView('form');
  };

  const openEditPage = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name || '',
      description: item.description || '',
      price: item.price ?? '',
      stock: item.totalQuantity ?? item.stock ?? '',
      categoryId: item.categoryId || item.tempCategoryId || '',
      imageUrl: item.imageUrl || '',
      available: item.available !== false,
      trending: Boolean(item.trending),
    });
    resetFileSelection(item.imageUrl || '');
    setShowUrlOption(false);
    setView('form');
  };

  const handleBackToList = () => {
    setView('list');
    setEditingItem(null);
    setFormData(initialFormState);
    resetFileSelection('');
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const processFile = (file) => {
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Only JPEG, PNG, WebP, or GIF images are allowed.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error('Image size must be under 10 MB.');
      return;
    }
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleFileChange = (e) => {
    processFile(e.target.files?.[0]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    processFile(e.dataTransfer.files?.[0]);
  };

  const handleRemoveImage = () => {
    resetFileSelection('');
    setFormData((prev) => ({ ...prev, imageUrl: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error('Please enter an item name.');
      return;
    }
    if (!formData.categoryId) {
      toast.error('Please select a category.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price),
        stock: parseInt(formData.stock, 10),
        imageUrl: formData.imageUrl.trim(),
        available: formData.available,
        trending: Boolean(formData.trending),
        tempCategoryId: formData.categoryId,
      };

      let savedItem;
      if (editingItem) {
        savedItem = await api.updateItem(editingItem.id, payload);
      } else {
        savedItem = await api.createItem(payload);
      }

      const targetItemId = savedItem?.id || editingItem?.id;

      // Upload image file if admin selected one
      if (selectedFile && targetItemId) {
        const uploadData = new FormData();
        uploadData.append('file', selectedFile);
        await api.uploadItemImage(targetItemId, uploadData);
      }

      toast.success(editingItem ? 'Item updated successfully!' : 'New item added successfully!');
      handleBackToList();
      await fetchData();
    } catch (err) {
      console.error('Error saving item:', err);
      toast.error(err.message || 'Failed to save item.');
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteItem(deleteTarget.id);
      toast.success(`"${deleteTarget.name}" deleted.`);
      setItems((prev) => prev.filter((item) => item.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      console.error('Error deleting item:', err);
      toast.error(err.message || 'Failed to delete item.');
    } finally {
      setDeleting(false);
    }
  };

  const getCategoryName = (item) => {
    const id = item.categoryId || item.tempCategoryId;
    const cat = categories.find((c) => c.id === id);
    return cat ? cat.name : 'Uncategorized';
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const itemCatId = item.categoryId || item.tempCategoryId || '';
      if (categoryFilter !== 'ALL' && itemCatId !== categoryFilter) return false;
      const q = searchQuery.toLowerCase().trim();
      if (!q) return true;
      return (
        (item.name || '').toLowerCase().includes(q) ||
        (item.description || '').toLowerCase().includes(q)
      );
    });
  }, [items, searchQuery, categoryFilter]);

  if (loading) return <LoadingSpinner />;

  // ==========================================
  // DEDICATED FULL-PAGE ADD / EDIT ITEM VIEW
  // ==========================================
  if (view === 'form') {
    return (
      <div className="space-y-6 animate-in fade-in duration-300 max-w-5xl">
        {/* Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={handleBackToList}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-amber-400 transition-colors mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Items
            </button>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              {editingItem ? 'Edit Rental Item' : 'Add New Rental Item'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Fill in item details and upload a clear photo for customers.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Item Details */}
          <div className="lg:col-span-7 bg-[#0f1224] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xl">
            <div className="flex items-center gap-2 pb-3 border-b border-white/5">
              <Package className="w-4 h-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">Basic Information</h3>
            </div>

            <div className="space-y-4">
              {/* Name */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Item Name <span className="text-amber-400">*</span>
                </label>
                <input
                  required
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  placeholder="e.g. Royal Wedding Stage Backdrop"
                  className="w-full px-4 py-2.5 bg-[#070914] border border-white/10 text-white placeholder-slate-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-400 transition-all"
                />
              </div>

              {/* Category */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Category <span className="text-amber-400">*</span>
                </label>
                <select
                  required
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleInputChange}
                  className="w-full px-4 py-2.5 bg-[#070914] border border-white/10 text-white rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-400 transition-all cursor-pointer"
                >
                  <option value="">Select a category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Price & Stock */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Price per Day (₹) <span className="text-amber-400">*</span>
                  </label>
                  <input
                    required
                    type="number"
                    step="1"
                    min="0"
                    name="price"
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="e.g. 5000"
                    className="w-full px-4 py-2.5 bg-[#070914] border border-white/10 text-white placeholder-slate-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-400 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                    Stock Quantity <span className="text-amber-400">*</span>
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    name="stock"
                    value={formData.stock}
                    onChange={handleInputChange}
                    placeholder="e.g. 10"
                    className="w-full px-4 py-2.5 bg-[#070914] border border-white/10 text-white placeholder-slate-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-400 transition-all"
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                  Description
                </label>
                <textarea
                  name="description"
                  rows="4"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Describe size, material, setup details, or what is included..."
                  className="w-full px-4 py-2.5 bg-[#070914] border border-white/10 text-white placeholder-slate-500 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-400 transition-all resize-none"
                />
              </div>

              {/* Availability Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-white/[0.03] border border-white/10">
                <div>
                  <p className="text-sm font-bold text-white">Available for Rent</p>
                  <p className="text-xs text-slate-400">Show this item in the customer catalog</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    name="available"
                    checked={formData.available}
                    onChange={handleInputChange}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:bg-amber-500 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
                </label>
              </div>

              {/* Trending Toggle */}
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-amber-500/[0.06] border border-amber-500/20">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/15 border border-amber-500/25 text-amber-400 flex items-center justify-center shrink-0">
                    <Flame className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Show in Trending Items</p>
                    <p className="text-xs text-slate-400">Feature this item in the homepage carousel</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
                  <input
                    type="checkbox"
                    name="trending"
                    checked={formData.trending}
                    onChange={handleInputChange}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:bg-amber-500 after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Image Upload Card */}
          <div className="lg:col-span-5 bg-[#0f1224] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-white/5">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Item Photo</h3>
              </div>
              {selectedFile && (
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full">
                  <CheckCircle2 className="w-3 h-3" /> Ready to Upload
                </span>
              )}
            </div>

            {/* Hidden File Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              className="hidden"
            />

            {previewUrl ? (
              <div className="space-y-3">
                <div className="relative aspect-[4/3] w-full rounded-xl overflow-hidden border border-white/10 bg-[#070914]">
                  <img
                    src={previewUrl}
                    alt="Item preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-black/70 hover:bg-red-500 text-white transition-colors cursor-pointer"
                    title="Remove image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {selectedFile && (
                  <p className="text-xs text-slate-400 truncate">
                    File: <span className="text-slate-200 font-medium">{selectedFile.name}</span> ({(selectedFile.size / 1024).toFixed(0)} KB)
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-bold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-amber-400" /> Change Photo
                </button>
              </div>
            ) : (
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`aspect-[4/3] w-full rounded-xl border-2 border-dashed flex flex-col items-center justify-center p-6 text-center transition-all cursor-pointer ${
                  isDragging
                    ? 'border-amber-400 bg-amber-500/10'
                    : 'border-white/15 bg-[#070914]/60 hover:border-amber-400/50 hover:bg-white/[0.03]'
                }`}
              >
                <div className="w-12 h-12 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center mb-3">
                  <Upload className="w-6 h-6" />
                </div>
                <p className="text-sm font-bold text-white">Click to upload photo</p>
                <p className="text-xs text-slate-400 mt-1">or drag and drop here</p>
                <p className="text-[11px] text-slate-500 mt-3">JPG, PNG, WebP or GIF &bull; Max 10 MB</p>
              </div>
            )}

            {/* Optional URL fallback */}
            <div className="pt-2 border-t border-white/5">
              <button
                type="button"
                onClick={() => setShowUrlOption((prev) => !prev)}
                className="text-xs text-slate-400 hover:text-amber-400 transition-colors cursor-pointer"
              >
                {showUrlOption ? 'Hide URL option' : 'Or paste an image URL instead'}
              </button>

              {showUrlOption && (
                <input
                  name="imageUrl"
                  value={formData.imageUrl}
                  onChange={(e) => {
                    handleInputChange(e);
                    if (!selectedFile) setPreviewUrl(e.target.value);
                  }}
                  placeholder="https://example.com/image.jpg"
                  className="mt-2 w-full px-3.5 py-2 bg-[#070914] border border-white/10 text-white placeholder-slate-500 rounded-xl text-xs focus:outline-none focus:border-amber-400"
                />
              )}
            </div>

            {/* Submit Actions */}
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
                    {editingItem ? 'Save Changes' : 'Add Item'}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    );
  }

  // ==========================================
  // INVENTORY LIST VIEW
  // ==========================================
  return (
    <div className="space-y-5 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">Items / Inventory</h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{items.length} rental items in catalog</p>
        </div>
        <button
          onClick={openAddPage}
          className="bg-amber-500 hover:bg-amber-400 text-black font-extrabold px-4 py-2.5 rounded-xl flex items-center gap-2 text-sm shadow-lg shadow-amber-500/15 transition-all cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Add Item
        </button>
      </div>

      {/* Search & Category Filter */}
      <div className="bg-[#0f1224] border border-white/10 p-3.5 sm:p-4 rounded-2xl flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search items..."
            className="w-full pl-10 pr-4 py-2 bg-[#070914] border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="sm:w-56 px-3.5 py-2 bg-[#070914] border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          <option value="ALL">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filteredItems.map((item) => (
          <div key={item.id} className="bg-[#0f1224] border border-white/10 rounded-2xl p-3.5 flex gap-3.5 items-center">
            <div className="w-16 h-16 rounded-xl bg-[#070914] border border-white/10 overflow-hidden shrink-0">
              <SafeImage
                src={item.imageUrl}
                fallbackSrc="https://images.unsplash.com/photo-1508215885820-4585e5610d32?w=500&q=80"
                alt={item.name}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-white text-sm truncate flex items-center gap-1.5">
                <span className="truncate">{item.name}</span>
                {item.trending && <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" title="Trending" />}
              </p>
              <p className="text-[11px] text-slate-400">{getCategoryName(item)}</p>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <span className="text-sm font-black text-amber-400">₹{Number(item.price || 0).toLocaleString()}</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  item.stock > 0 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                }`}>
                  {item.stock} in stock
                </span>
              </div>
            </div>
            <div className="flex flex-col gap-1.5 shrink-0">
              <button
                onClick={() => openEditPage(item)}
                className="p-2 bg-white/5 hover:bg-white/10 text-slate-200 rounded-lg border border-white/10 cursor-pointer"
                title="Edit"
              >
                <Edit2 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setDeleteTarget(item)}
                className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/20 cursor-pointer"
                title="Delete"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
        {filteredItems.length === 0 && (
          <div className="bg-[#0f1224] border border-white/10 rounded-2xl p-8 text-center text-sm text-slate-400">
            No items found. Click <strong>Add Item</strong> to create one.
          </div>
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-[#0f1224] border border-white/10 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/5 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                <th className="p-4">Photo</th>
                <th className="p-4">Item Name</th>
                <th className="p-4">Category</th>
                <th className="p-4">Price / Day</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Status</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-sm">
              {filteredItems.map((item) => (
                <tr key={item.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="p-4">
                    <div className="w-12 h-12 rounded-xl bg-[#070914] overflow-hidden border border-white/10">
                      <SafeImage
                        src={item.imageUrl}
                        fallbackSrc="https://images.unsplash.com/photo-1508215885820-4585e5610d32?w=500&q=80"
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </td>
                  <td className="p-4 font-bold text-white">
                    <div className="flex items-center gap-2">
                      <span>{item.name}</span>
                      {item.trending && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/25">
                          <Flame className="w-3 h-3" /> Trending
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="bg-white/5 border border-white/10 px-2.5 py-1 rounded-lg text-xs text-slate-300">
                      {getCategoryName(item)}
                    </span>
                  </td>
                  <td className="p-4 font-bold text-amber-400">₹{Number(item.price || 0).toLocaleString()}</td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                      item.stock > 10
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : item.stock > 0
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                        : 'bg-red-500/10 text-red-400 border-red-500/20'
                    }`}>
                      {item.stock} in stock
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      item.available !== false ? 'bg-emerald-500/10 text-emerald-400' : 'bg-slate-500/15 text-slate-400'
                    }`}>
                      {item.available !== false ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="p-4 text-right whitespace-nowrap space-x-1.5">
                    <button
                      onClick={() => openEditPage(item)}
                      className="p-2 bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white rounded-lg border border-white/10 transition-colors cursor-pointer"
                      title="Edit Item"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(item)}
                      className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-lg border border-red-500/20 transition-colors cursor-pointer"
                      title="Delete Item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan="7" className="p-10 text-center text-slate-400">
                    No items found. Click <strong>Add Item</strong> to add your first rental item!
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="Delete Item?"
        message={`Are you sure you want to delete "${deleteTarget?.name || 'this item'}"? This action cannot be undone.`}
        confirmLabel="Yes, Delete"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
