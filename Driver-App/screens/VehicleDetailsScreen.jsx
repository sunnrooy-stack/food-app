import React, { useState } from 'react';
import { Bike, ArrowRight } from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import { driverApi } from '@api/driverApi';
import { useDriverAuth } from '@hooks/useDriverAuth';
import { useNetworkStatus } from '@hooks/useNetworkStatus';
import { useNavigation } from '@navigation/NavigationContext';

export default function VehicleDetailsScreen() {
  const { driver, setDriver, refreshProfile } = useDriverAuth();
  const { showToast } = useNetworkStatus();
  const { goBack } = useNavigation();

  const [form, setForm] = useState({
    vehicle_type: driver?.vehicle_type || 'Two-Wheeler',
    vehicle_model: driver?.vehicle_model || 'Honda Activa 6G',
    vehicle_number: driver?.vehicle_number || '',
    rc_number: driver?.rc_number || '',
    license_number: driver?.license_number || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await driverApi.updateVehicle(form);
      setDriver(res.driver);
      await refreshProfile();
      showToast('Vehicle details saved!', 'success');
      goBack();
    } catch (err) {
      showToast(err.message || 'Could not save vehicle details', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <MobileHeader title="Vehicle Details" subtitle="Registered Delivery Vehicle" />

      <form onSubmit={handleSave} className="p-6 space-y-4 flex-1">
        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-2">
            Vehicle Type
          </label>
          <div className="grid grid-cols-3 gap-2">
            {['Two-Wheeler', 'EV Scooter', 'Bicycle'].map((vt) => (
              <button
                key={vt}
                type="button"
                onClick={() => setForm((f) => ({ ...f, vehicle_type: vt }))}
                className={`py-2.5 px-2 rounded-2xl border text-xs font-bold flex flex-col items-center gap-1 transition ${
                  form.vehicle_type === vt
                    ? 'crimson-gradient text-white border-transparent'
                    : 'bg-neutral-50 text-neutral-700 border-neutral-200'
                }`}
              >
                <Bike className="w-4 h-4" />
                {vt}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1">
            Vehicle Make & Model
          </label>
          <input
            type="text"
            required
            value={form.vehicle_model}
            onChange={(e) => setForm((f) => ({ ...f, vehicle_model: e.target.value }))}
            placeholder="E.g. Honda Activa 6G / Ather 450X"
            className="w-full text-sm border-2 border-neutral-200 focus:border-[#E53935] rounded-2xl px-4 py-3 focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1">
            Registration Plate Number *
          </label>
          <input
            type="text"
            required
            value={form.vehicle_number}
            onChange={(e) => setForm((f) => ({ ...f, vehicle_number: e.target.value.toUpperCase() }))}
            placeholder="KA 03 JF 4821"
            className="w-full text-sm font-mono uppercase border-2 border-neutral-200 focus:border-[#E53935] rounded-2xl px-4 py-3 focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1">
            RC Number *
          </label>
          <input
            type="text"
            required
            value={form.rc_number}
            onChange={(e) => setForm((f) => ({ ...f, rc_number: e.target.value.toUpperCase() }))}
            placeholder="KA03RC20248812"
            className="w-full text-sm font-mono uppercase border-2 border-neutral-200 focus:border-[#E53935] rounded-2xl px-4 py-3 focus:outline-none"
          />
        </div>

        <div>
          <label className="text-xs font-bold uppercase tracking-wider text-neutral-500 block mb-1">
            Driving Licence Number *
          </label>
          <input
            type="text"
            required
            value={form.license_number}
            onChange={(e) => setForm((f) => ({ ...f, license_number: e.target.value.toUpperCase() }))}
            placeholder="KA0320200049123"
            className="w-full text-sm font-mono uppercase border-2 border-neutral-200 focus:border-[#E53935] rounded-2xl px-4 py-3 focus:outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full crimson-gradient text-white font-bold text-sm py-4 rounded-2xl shadow-lg shadow-[#E53935]/30 flex items-center justify-center gap-2 mt-2"
        >
          {saving ? 'Saving...' : 'Save Vehicle Details'}
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
}

