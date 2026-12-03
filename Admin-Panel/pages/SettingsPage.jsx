import React, { useState, useEffect, useCallback } from 'react';
import { Save, UserPlus, Shield } from 'lucide-react';
import StatusBadge from '@components/StatusBadge';
import { adminApi } from '@api/adminApi';
import { useAdminAuth } from '@hooks/useAdminAuth';
import { useToast } from '@hooks/useToast';
import { formatDateTime } from '@utils/formatters';

export default function SettingsPage() {
  const { isSuperAdmin } = useAdminAuth();
  const { showToast } = useToast();
  const [settings, setSettings] = useState(null);
  const [staff, setStaff] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [staffForm, setStaffForm] = useState({ name: '', email: '', password: '', role: 'STAFF' });

  const load = useCallback(async () => {
    const [sRes, stRes, logRes] = await Promise.all([
      adminApi.getSettings(),
      adminApi.listStaff(),
      adminApi.listAuditLogs(),
    ]);
    setSettings(sRes.settings);
    setStaff(stRes.staff || []);
    setAuditLogs(logRes.logs || []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    try {
      const res = await adminApi.updateSettings(settings);
      setSettings(res.settings);
      showToast(res.message, 'success');
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createStaff(staffForm);
      showToast('Staff account created!', 'success');
      setStaffForm({ name: '', email: '', password: '', role: 'STAFF' });
      load();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (!settings) return <div className="text-xs text-neutral-400">Loading system settings...</div>;

  return (
    <div className="space-y-6">
      {/* Platform, Pricing & Payment Settings */}
      <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl p-6 border border-neutral-200/80 space-y-5 text-xs shadow-xs">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-[#171717]">Platform & Payment Configuration</h3>
            <p className="text-neutral-500">Delivery fees, commissions, taxes, Razorpay & notification toggles</p>
          </div>
          {!isSuperAdmin && (
            <span className="text-[11px] font-bold bg-amber-50 text-amber-700 px-3 py-1 rounded-full">
              Read-Only (Super Admin required to save)
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="font-bold text-neutral-500 block mb-1">Platform Name</label>
            <input value={settings.platform_name} onChange={(e) => setSettings({ ...settings, platform_name: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5" />
          </div>
          <div>
            <label className="font-bold text-neutral-500 block mb-1">Support Email</label>
            <input value={settings.support_email} onChange={(e) => setSettings({ ...settings, support_email: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5" />
          </div>
          <div>
            <label className="font-bold text-neutral-500 block mb-1">Support Phone</label>
            <input value={settings.support_phone} onChange={(e) => setSettings({ ...settings, support_phone: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5" />
          </div>
          <div>
            <label className="font-bold text-neutral-500 block mb-1">Base Delivery Fee (₹)</label>
            <input type="number" value={settings.delivery_fee_base} onChange={(e) => setSettings({ ...settings, delivery_fee_base: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5" />
          </div>
          <div>
            <label className="font-bold text-neutral-500 block mb-1">Platform Commission (%)</label>
            <input type="number" value={settings.platform_commission_pct} onChange={(e) => setSettings({ ...settings, platform_commission_pct: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5" />
          </div>
          <div>
            <label className="font-bold text-neutral-500 block mb-1">Min Order Amount (₹)</label>
            <input type="number" value={settings.min_order_amount} onChange={(e) => setSettings({ ...settings, min_order_amount: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5" />
          </div>
          <div>
            <label className="font-bold text-neutral-500 block mb-1">GST / Tax (%)</label>
            <input type="number" value={settings.tax_pct} onChange={(e) => setSettings({ ...settings, tax_pct: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5" />
          </div>
          <div>
            <label className="font-bold text-neutral-500 block mb-1">Razorpay Mode</label>
            <select value={settings.razorpay_mode} onChange={(e) => setSettings({ ...settings, razorpay_mode: e.target.value })} className="w-full border border-neutral-200 rounded-xl px-3 py-2.5">
              <option value="sandbox">Sandbox / Test</option>
              <option value="live">Live Production</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="inline-flex items-center gap-2 font-bold">
            <input type="checkbox" checked={settings.cod_enabled} onChange={(e) => setSettings({ ...settings, cod_enabled: e.target.checked })} />
            Cash on Delivery Enabled
          </label>
          <label className="inline-flex items-center gap-2 font-bold">
            <input type="checkbox" checked={settings.upi_enabled} onChange={(e) => setSettings({ ...settings, upi_enabled: e.target.checked })} />
            UPI Payments Enabled
          </label>
          <label className="inline-flex items-center gap-2 font-bold">
            <input type="checkbox" checked={settings.push_notifications_enabled} onChange={(e) => setSettings({ ...settings, push_notifications_enabled: e.target.checked })} />
            Push Notifications Enabled
          </label>
        </div>

        <button
          type="submit"
          disabled={!isSuperAdmin}
          className="crimson-gradient text-white font-bold px-5 py-3 rounded-xl inline-flex items-center gap-2 disabled:opacity-45"
        >
          <Save className="w-4 h-4" /> Save System Settings
        </button>
      </form>

      {/* Admin Roles & Staff + Audit Logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-4 text-xs shadow-xs">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#E53935]" />
            <h3 className="font-display font-bold text-sm text-[#171717]">Admin Roles & Staff</h3>
          </div>

          <div className="divide-y divide-neutral-100">
            {staff.map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-[#171717]">{a.name}</p>
                  <p className="text-neutral-500">{a.email} • {a.role}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.is_active ? 'ACTIVE' : 'SUSPENDED'} />
                  {isSuperAdmin && (
                    <button
                      type="button"
                      onClick={() => adminApi.toggleStaffActive(a.id, !a.is_active).then(load).catch((e) => showToast(e.message, 'error'))}
                      className="px-2.5 py-1 rounded-lg bg-neutral-100 font-bold"
                    >
                      {a.is_active ? 'Disable' : 'Enable'}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {isSuperAdmin && (
            <form onSubmit={handleCreateStaff} className="pt-3 border-t border-neutral-100 space-y-2.5">
              <p className="font-bold text-[#171717] flex items-center gap-1"><UserPlus className="w-3.5 h-3.5 text-[#E53935]" /> Add Staff Member</p>
              <div className="grid grid-cols-2 gap-2">
                <input required placeholder="Name" value={staffForm.name} onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2" />
                <input required type="email" placeholder="Email" value={staffForm.email} onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input required type="password" placeholder="Password" value={staffForm.password} onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2" />
                <select value={staffForm.role} onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })} className="border border-neutral-200 rounded-xl px-3 py-2">
                  <option value="STAFF">STAFF</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                </select>
              </div>
              <button type="submit" className="w-full crimson-gradient text-white font-bold py-2.5 rounded-xl">Create Admin User</button>
            </form>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 border border-neutral-200/80 space-y-3 text-xs shadow-xs">
          <h3 className="font-display font-bold text-sm text-[#171717]">Security Audit Logs ({auditLogs.length})</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {auditLogs.map((log) => (
              <div key={log.id} className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-100">
                <div className="flex justify-between font-bold">
                  <span>{log.action}</span>
                  <span className="text-[10px] text-neutral-400">{formatDateTime(log.created_at)}</span>
                </div>
                <p className="text-[11px] text-neutral-500">
                  {log.entity_type} #{log.entity_id} • By {log.admin_email}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

