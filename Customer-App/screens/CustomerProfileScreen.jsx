import React, { useState } from 'react';
import {
  User,
  MapPin,
  ReceiptText,
  Percent,
  Bell,
  HelpCircle,
  LogOut,
  ChevronRight,
  Edit3,
  Check,
  X,
} from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import BottomNav from '@components/BottomNav';
import { useAuth } from '@frontend/context/AuthContext';
import { useLocation } from '@frontend/context/LocationContext';
import { useCart } from '@frontend/context/CartContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

export default function CustomerProfileScreen() {
  const { user, isAuthenticated, updateProfile, logout } = useAuth();
  const { addresses } = useLocation();
  const { unreadNotifications } = useCart();
  const { showToast } = useNetwork();
  const { navigate, resetTo } = useNavigation();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateProfile({ name, email });
      showToast('Profile updated!', 'success');
      setEditing(false);
    } catch (err) {
      showToast(err.message || 'Could not update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    logout();
    showToast('Signed out', 'info');
    resetTo(SCREENS.LOGIN);
  };

  const menuRows = [
    {
      icon: ReceiptText,
      label: 'Order History',
      sub: 'Track active & past orders',
      action: () => navigate(SCREENS.ORDER_HISTORY),
    },
    {
      icon: MapPin,
      label: 'Saved Addresses',
      sub: `${addresses.length} saved delivery locations`,
      action: () => navigate(SCREENS.ADDRESS_MANAGEMENT),
    },
    {
      icon: Percent,
      label: 'Offers & Coupons',
      sub: 'Save big on every meal',
      action: () => navigate(SCREENS.OFFERS_COUPONS),
    },
    {
      icon: Bell,
      label: 'Notifications',
      sub: unreadNotifications > 0 ? `${unreadNotifications} unread alerts` : 'Order updates & deals',
      badge: unreadNotifications,
      action: () => navigate(SCREENS.NOTIFICATIONS),
    },
    {
      icon: HelpCircle,
      label: 'Help & Support',
      sub: 'FAQs & raise support tickets',
      action: () => navigate(SCREENS.HELP_SUPPORT),
    },
  ];

  return (
    <div className="min-h-screen bg-neutral-50 pb-36">
      <MobileHeader title="My Profile" />

      <div className="p-4 space-y-4">
        {!isAuthenticated ? (
          <div className="crimson-gradient text-white rounded-3xl p-6 shadow-lg shadow-[#E53935]/20">
            <h2 className="font-display font-extrabold text-xl">Sign in to CrimsonBite</h2>
            <p className="text-xs text-red-100 mt-1">
              Manage your orders, saved addresses, and exclusive member coupons.
            </p>
            <button
              type="button"
              onClick={() => navigate(SCREENS.LOGIN)}
              className="mt-4 bg-white text-[#B71C1C] font-extrabold text-xs px-5 py-2.5 rounded-xl shadow"
            >
              Login with Mobile OTP
            </button>
          </div>
        ) : (
          <div className="crimson-gradient text-white rounded-3xl p-5 shadow-lg shadow-[#E53935]/20">
            {!editing ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-2xl font-display font-extrabold shrink-0">
                    {user?.name?.[0]?.toUpperCase() || <User className="w-7 h-7" />}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display font-extrabold text-lg truncate">{user?.name}</h2>
                    <p className="text-xs text-red-100">+91 {user?.phone}</p>
                    {user?.email && <p className="text-xs text-red-100/80 truncate">{user.email}</p>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setName(user?.name || '');
                    setEmail(user?.email || '');
                    setEditing(true);
                  }}
                  aria-label="Edit profile"
                  className="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center shrink-0 transition"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-red-100">
                    Edit Profile
                  </span>
                  <button type="button" onClick={() => setEditing(false)}>
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white text-[#171717] text-sm font-medium focus:outline-none"
                />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address (optional)"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-white text-[#171717] text-sm font-medium focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full bg-white text-[#B71C1C] font-bold text-xs py-2.5 rounded-xl inline-flex items-center justify-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            )}
          </div>
        )}

        {/* Navigation List */}
        <div className="bg-white rounded-3xl border border-neutral-100 divide-y divide-neutral-100 shadow-xs overflow-hidden">
          {menuRows.map((row) => {
            const Icon = row.icon;
            return (
              <button
                key={row.label}
                type="button"
                onClick={row.action}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-neutral-50 transition text-left"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-bold text-sm text-[#171717]">{row.label}</p>
                    <p className="text-xs text-neutral-500 truncate">{row.sub}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {row.badge > 0 && (
                    <span className="crimson-gradient text-white text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                      {row.badge}
                    </span>
                  )}
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </div>
              </button>
            );
          })}
        </div>

        {isAuthenticated && (
          <button
            type="button"
            onClick={handleLogout}
            className="w-full bg-white border border-red-200 text-[#B71C1C] font-bold text-sm py-3.5 rounded-2xl flex items-center justify-center gap-2 hover:bg-red-50 transition"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        )}
      </div>

      <BottomNav />
    </div>
  );
}

