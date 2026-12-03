import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Edit3, Upload, Image as ImageIcon } from 'lucide-react';
import Modal from '@components/Modal';
import StatusBadge from '@components/StatusBadge';
import { adminApi } from '@api/adminApi';
import { useToast } from '@hooks/useToast';
import { formatCurrency } from '@utils/formatters';
import { getAdminSocket } from '@services/socket';

export default function FoodMenuPage({ initialRestaurantId = '' }) {
  const { showToast } = useToast();
  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedRestId, setSelectedRestId] = useState(initialRestaurantId);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [form, setForm] = useState({
    restaurant_id: '',
    category_id: '',
    section_name: 'Chef Specials',
    name: '',
    description: '',
    price: '',
    image_url: '',
    is_veg: true,
    is_bestseller: false,
    is_featured: false,
    is_published: true,
    approval_status: 'APPROVED',
    in_stock: true,
  });

  const loadAll = useCallback(async () => {
    const [restRes, catRes, itemRes] = await Promise.all([
      adminApi.listRestaurants({}),
      adminApi.listCategories(),
      adminApi.listMenuItems(selectedRestId),
    ]);
    setRestaurants(restRes.restaurants || []);
    setCategories(catRes.categories || []);
    setItems(itemRes.items || []);
  }, [selectedRestId]);

  useEffect(() => {
    loadAll();
    const sock = getAdminSocket();
    const onFood = () => loadAll();
    sock.on('admin:food_updated', onFood);
    return () => sock.off('admin:food_updated', onFood);
  }, [loadAll]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      restaurant_id: selectedRestId || restaurants[0]?.id || '',
      category_id: categories[0]?.id || '',
      section_name: 'Chef Specials',
      name: '',
      description: '',
      price: '',
      image_url: '',
      is_veg: true,
      is_bestseller: false,
      is_featured: false,
      is_published: true,
      approval_status: 'APPROVED',
      in_stock: true,
    });
    setModalOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm({
      restaurant_id: item.restaurant_id,
      category_id: item.category_id,
      section_name: item.section_name,
      name: item.name,
      description: item.description,
      price: item.price,
      image_url: item.image_url || '',
      is_veg: item.is_veg,
      is_bestseller: item.is_bestseller,
      is_featured: item.is_featured,
      is_published: item.is_published,
      approval_status: item.approval_status || 'APPROVED',
      in_stock: item.in_stock,
    });
    setModalOpen(true);
  };

  const handleImageFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const res = await adminApi.uploadFoodImage(file);
      setForm((prev) => ({ ...prev, image_url: res.imageUrl }));
      showToast(
        res.storageProvider === 'CLOUDINARY'
          ? 'Image uploaded to Cloudinary!'
          : 'Image uploaded to server storage (Cloudinary NOT CONFIGURED).',
        'success'
      );
    } catch (err) {
      showToast(err.message || 'Image upload failed', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await adminApi.updateMenuItem(editing.id, form);
        showToast('Food product updated in MongoDB!', 'success');
      } else {
        await adminApi.createMenuItem(form);
        showToast('Food product saved to MongoDB!', 'success');
      }
      setModalOpen(false);
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const toggleFlag = async (item, field) => {
    try {
      if (field === 'is_published') {
        await adminApi.publishMenuItem(item.id, { is_published: !item.is_published });
      } else {
        await adminApi.updateMenuItem(item.id, { [field]: !item[field] });
      }
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleApprovalChange = async (item, approval_status) => {
    try {
      await adminApi.publishMenuItem(item.id, { approval_status });
      showToast(`Product marked as ${approval_status}`, 'success');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await adminApi.deleteMenuItem(id);
      showToast('Food item deleted from MongoDB', 'info');
      loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl p-4 border border-neutral-200/80 flex flex-wrap items-center justify-between gap-3">
        <select
          value={selectedRestId}
          onChange={(e) => setSelectedRestId(e.target.value)}
          className="text-xs font-bold border border-neutral-200 rounded-xl px-3.5 py-2.5 bg-neutral-50"
        >
          <option value="">All Restaurants ({items.length} products)</option>
          {restaurants.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>

        <button
          type="button"
          onClick={openAdd}
          className="crimson-gradient text-white text-xs font-bold px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add Food Item
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Dish</th>
                <th className="px-4 py-3">Restaurant</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Approval</th>
                <th className="px-4 py-3">Published</th>
                <th className="px-4 py-3">In Stock</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-neutral-50/70">
                  <td className="px-4 py-3 flex items-center gap-2.5">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} className="w-10 h-10 rounded-xl object-cover shrink-0" />
                    ) : (
                      <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-400 shrink-0">
                        <ImageIcon className="w-4 h-4" />
                      </div>
                    )}
                    <div>
                      <p className="font-bold text-[#171717]">{item.name}</p>
                      <p className="text-[10px] text-neutral-400">{item.is_veg ? 'VEG' : 'NON-VEG'}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium">{item.restaurant_name}</td>
                  <td className="px-4 py-3">{item.category_name}</td>
                  <td className="px-4 py-3 font-bold text-[#B71C1C]">{formatCurrency(item.price)}</td>
                  <td className="px-4 py-3">
                    <select
                      value={item.approval_status || 'APPROVED'}
                      onChange={(e) => handleApprovalChange(item, e.target.value)}
                      className="text-[10px] font-bold border border-neutral-200 rounded-lg px-2 py-1 bg-white"
                    >
                      <option value="APPROVED">APPROVED</option>
                      <option value="PENDING">PENDING</option>
                      <option value="REJECTED">REJECTED</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleFlag(item, 'is_published')}
                      className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                        item.is_published ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-200 text-neutral-600'
                      }`}
                    >
                      {item.is_published ? 'PUBLISHED' : 'DRAFT'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => toggleFlag(item, 'in_stock')}
                      className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                        item.in_stock ? 'bg-emerald-50 text-emerald-700' : 'bg-red-100 text-[#B71C1C]'
                      }`}
                    >
                      {item.in_stock ? 'AVAILABLE' : 'OUT'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right space-x-2">
                    <button type="button" onClick={() => openEdit(item)} className="p-1.5 rounded-lg bg-neutral-100 text-neutral-700">
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button type="button" onClick={() => handleDelete(item.id)} className="p-1.5 rounded-lg bg-red-50 text-[#B71C1C]">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {!items.length && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-neutral-400">
                    No food products available yet. Click &ldquo;Add Food Item&rdquo; to create real menu products in MongoDB.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title={editing ? 'Edit Food Item' : 'Add Food Item'} onClose={() => setModalOpen(false)}>
        <form onSubmit={handleSave} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <select required value={form.restaurant_id} onChange={(e) => setForm({ ...form, restaurant_id: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2.5" disabled={Boolean(editing)}>
              {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <select required value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2.5">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <input required placeholder="Dish Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5" />
          <textarea rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3.5 py-2.5" />
          <div className="grid grid-cols-2 gap-3">
            <input required type="number" min="1" placeholder="Price (₹)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="border border-neutral-200 rounded-xl px-3.5 py-2.5" />
            <select value={form.approval_status} onChange={(e) => setForm({ ...form, approval_status: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2.5">
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending Approval</option>
              <option value="REJECTED">Rejected</option>
            </select>
          </div>

          <div className="border border-dashed border-neutral-300 rounded-xl p-3 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="font-bold text-neutral-700 inline-flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#E53935]" />
                {uploadingImage ? 'Uploading image...' : 'Upload Product Photo'}
                <input type="file" accept="image/*" onChange={handleImageFileChange} className="hidden" />
              </label>
              {form.image_url && <StatusBadge status="UPLOADED" />}
            </div>
            <input
              placeholder="Or paste Image URL (optional)"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              className="w-full border border-neutral-200 rounded-xl px-3 py-2"
            />
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            <label className="inline-flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={form.is_veg} onChange={(e) => setForm({ ...form, is_veg: e.target.checked })} /> Pure Veg</label>
            <label className="inline-flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={form.is_bestseller} onChange={(e) => setForm({ ...form, is_bestseller: e.target.checked })} /> Bestseller</label>
            <label className="inline-flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /> Featured</label>
            <label className="inline-flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} /> Published</label>
            <label className="inline-flex items-center gap-1.5 font-semibold"><input type="checkbox" checked={form.in_stock} onChange={(e) => setForm({ ...form, in_stock: e.target.checked })} /> Available</label>
          </div>
          <button type="submit" disabled={uploadingImage} className="w-full crimson-gradient text-white font-bold py-3 rounded-xl disabled:opacity-50">
            Save Food Product
          </button>
        </form>
      </Modal>
    </div>
  );
}
