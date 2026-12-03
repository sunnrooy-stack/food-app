import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, Tag, Image as ImageIcon } from 'lucide-react';
import Modal from '@components/Modal';
import { adminApi } from '@api/adminApi';
import { useToast } from '@hooks/useToast';

export default function PromotionsPage() {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [banners, setBanners] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [showCouponModal, setShowCouponModal] = useState(false);
  const [showBannerModal, setShowBannerModal] = useState(false);

  const [couponForm, setCouponForm] = useState({
    code: '',
    title: '',
    description: '',
    discount_type: 'PERCENT',
    discount_value: 25,
    max_discount: 100,
    min_order_amount: 199,
    valid_until: '2027-12-31',
    usage_limit: 500,
    restaurant_id: '',
    badge_text: 'PROMO',
  });

  const [bannerForm, setBannerForm] = useState({
    title: '',
    subtitle: '',
    badge: 'SPECIAL DEAL',
    cta_text: 'Order Now',
    coupon_code: '',
    restaurant_id: '',
    image_url: '',
  });

  const load = useCallback(async () => {
    const [promoRes, restRes] = await Promise.all([adminApi.listPromotions(), adminApi.listRestaurants({})]);
    setCoupons(promoRes.coupons || []);
    setBanners(promoRes.banners || []);
    setRestaurants(restRes.restaurants || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateCoupon = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createCoupon(couponForm);
      showToast('Coupon created!', 'success');
      setShowCouponModal(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateBanner = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createBanner(bannerForm);
      showToast('Promotional banner published!', 'success');
      setShowBannerModal(false);
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Coupons */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-neutral-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#E53935]" />
            <h3 className="font-display font-bold text-sm text-[#171717]">Active Coupons & Discounts ({coupons.length})</h3>
          </div>
          <button
            type="button"
            onClick={() => setShowCouponModal(true)}
            className="crimson-gradient text-white text-xs font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Create Coupon
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-neutral-50 text-neutral-500 uppercase font-bold">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Offer</th>
                <th className="px-4 py-3">Min Order</th>
                <th className="px-4 py-3">Usage Limit</th>
                <th className="px-4 py-3">Expiry</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {coupons.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono font-extrabold text-[#B71C1C]">{c.code}</td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#171717]">{c.title}</p>
                    <p className="text-[11px] text-neutral-500">{c.restaurant_name || 'All Restaurants'}</p>
                  </td>
                  <td className="px-4 py-3">₹{c.min_order_amount}</td>
                  <td className="px-4 py-3">{c.used_count || 0} / {c.usage_limit || 500}</td>
                  <td className="px-4 py-3">{c.valid_until}</td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => adminApi.toggleCoupon(c.id, !c.is_active).then(load)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        c.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-neutral-200 text-neutral-600'
                      }`}
                    >
                      {c.is_active ? 'ACTIVE' : 'PAUSED'}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button type="button" onClick={() => adminApi.deleteCoupon(c.id).then(load)} className="p-1.5 rounded-lg bg-red-50 text-[#B71C1C]">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Banners */}
      <div className="bg-white rounded-2xl border border-neutral-200/80 p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#E53935]" />
            <h3 className="font-display font-bold text-sm text-[#171717]">Promotional App Banners ({banners.length})</h3>
          </div>
          <button
            type="button"
            onClick={() => setShowBannerModal(true)}
            className="crimson-gradient text-white text-xs font-bold px-3.5 py-2 rounded-xl inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add Banner
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {banners.map((b) => (
            <div key={b.id} className="rounded-2xl border border-neutral-200 overflow-hidden text-xs">
              <img src={b.image_url} alt={b.title} className="w-full h-32 object-cover" />
              <div className="p-3.5 flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-extrabold text-[#B71C1C] bg-red-50 px-2 py-0.5 rounded-full">{b.badge}</span>
                  <p className="font-bold text-sm mt-1">{b.title}</p>
                  <p className="text-neutral-500">{b.subtitle}</p>
                </div>
                <button type="button" onClick={() => adminApi.deleteBanner(b.id).then(load)} className="p-1.5 rounded-lg bg-red-50 text-[#B71C1C]">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Create Coupon Modal */}
      <Modal open={showCouponModal} title="Create Discount Coupon" onClose={() => setShowCouponModal(false)}>
        <form onSubmit={handleCreateCoupon} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <input required placeholder="Code (e.g. SAVE40)" value={couponForm.code} onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })} className="border border-neutral-200 rounded-xl px-3 py-2.5 font-mono uppercase" />
            <select value={couponForm.discount_type} onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2.5">
              <option value="PERCENT">Percentage (%)</option>
              <option value="FLAT">Fixed Amount (₹)</option>
            </select>
          </div>
          <input required placeholder="Title (e.g. 25% OFF up to ₹100)" value={couponForm.title} onChange={(e) => setCouponForm({ ...couponForm, title: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5" />
          <div className="grid grid-cols-3 gap-2">
            <input required type="number" placeholder="Value" value={couponForm.discount_value} onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2.5" />
            <input type="number" placeholder="Max Disc ₹" value={couponForm.max_discount} onChange={(e) => setCouponForm({ ...couponForm, max_discount: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2.5" />
            <input type="number" placeholder="Min Order ₹" value={couponForm.min_order_amount} onChange={(e) => setCouponForm({ ...couponForm, min_order_amount: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2.5" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={couponForm.valid_until} onChange={(e) => setCouponForm({ ...couponForm, valid_until: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2.5" />
            <select value={couponForm.restaurant_id} onChange={(e) => setCouponForm({ ...couponForm, restaurant_id: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2.5">
              <option value="">All Restaurants</option>
              {restaurants.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </div>
          <button type="submit" className="w-full crimson-gradient text-white font-bold py-3 rounded-xl">Publish Coupon</button>
        </form>
      </Modal>

      {/* Create Banner Modal */}
      <Modal open={showBannerModal} title="Add Promotional Banner" onClose={() => setShowBannerModal(false)}>
        <form onSubmit={handleCreateBanner} className="space-y-3 text-xs">
          <input required placeholder="Banner Title" value={bannerForm.title} onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5" />
          <input required placeholder="Subtitle" value={bannerForm.subtitle} onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Badge (e.g. FLASH SALE)" value={bannerForm.badge} onChange={(e) => setBannerForm({ ...bannerForm, badge: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2.5" />
            <input placeholder="Coupon Code" value={bannerForm.coupon_code} onChange={(e) => setBannerForm({ ...bannerForm, coupon_code: e.target.value.toUpperCase() })} className="border border-neutral-200 rounded-xl px-3 py-2.5" />
          </div>
          <button type="submit" className="w-full crimson-gradient text-white font-bold py-3 rounded-xl">Publish Banner</button>
        </form>
      </Modal>
    </div>
  );
}

