import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  MapPin,
  Plus,
  CheckCircle2,
  Trash2,
  Edit3,
  Home,
  Briefcase,
  Navigation,
  Search,
  Crosshair,
  RefreshCw,
  AlertCircle,
  X,
} from 'lucide-react';
import MobileHeader from '@components/MobileHeader';
import EmptyState from '@components/EmptyState';
import { api } from '@frontend/services/api';
import { loadGoogleMapsPlaces } from '@frontend/services/googleMaps';
import { useLocation } from '@frontend/context/LocationContext';
import { useAuth } from '@frontend/context/AuthContext';
import { useNetwork } from '@frontend/context/NetworkContext';
import { SCREENS, useNavigation } from '@frontend/context/NavigationContext';

const emptyForm = (user) => ({
  label: 'Home',
  recipient_name: user?.name || '',
  phone: user?.phone || '',
  house_flat_no: '',
  floor_no: '',
  block_tower: '',
  building_name: '',
  street_name: '',
  area_locality: '',
  full_address: '',
  landmark: '',
  city: '',
  state: '',
  pincode: '',
  delivery_instructions: '',
  lat: null,
  lng: null,
  is_default: false,
});

function parseAddressComponents(components = []) {
  const out = {
    street_name: '',
    area_locality: '',
    city: '',
    state: '',
    pincode: '',
  };
  for (const c of components) {
    const types = c.types || [];
    if (types.includes('route')) out.street_name = c.long_name;
    if (types.includes('sublocality_level_1') || types.includes('sublocality') || types.includes('neighborhood')) {
      if (!out.area_locality) out.area_locality = c.long_name;
    }
    if (types.includes('locality')) out.city = c.long_name;
    if (types.includes('administrative_area_level_1')) out.state = c.long_name;
    if (types.includes('postal_code')) out.pincode = c.long_name;
  }
  return out;
}

export default function AddressManagementScreen() {
  const { addresses, selectedAddress, refreshAddresses, selectAddress } = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useNetwork();
  const { params, goBack, navigate } = useNavigation();

  const [showMapPicker, setShowMapPicker] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(() => emptyForm(user));

  // Google Maps & GPS state
  const [gmapsApi, setGmapsApi] = useState(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState('');
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [pinCoords, setPinCoords] = useState(null);
  const [resolvedAddress, setResolvedAddress] = useState('');

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerInstanceRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    let active = true;
    fetch('/api/public/integrations')
      .then((r) => r.json())
      .then((data) => {
        const key = data?.googleMaps?.apiKey;
        if (!key) return null;
        return loadGoogleMapsPlaces(key);
      })
      .then((gmaps) => {
        if (active && gmaps) setGmapsApi(gmaps);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, []);

  const reverseGeocode = useCallback(
    (lat, lng) => {
      if (!gmapsApi) return;
      const geocoder = new gmapsApi.Geocoder();
      geocoder.geocode({ location: { lat, lng } }, (results, status) => {
        if (status === 'OK' && results?.[0]) {
          const best = results[0];
          const parsed = parseAddressComponents(best.address_components);
          setResolvedAddress(best.formatted_address || '');
          setForm((prev) => ({
            ...prev,
            full_address: best.formatted_address || prev.full_address,
            street_name: parsed.street_name || prev.street_name,
            area_locality: parsed.area_locality || prev.area_locality,
            city: parsed.city || prev.city,
            state: parsed.state || prev.state,
            pincode: parsed.pincode || prev.pincode,
            lat,
            lng,
          }));
        } else {
          setResolvedAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
          setForm((prev) => ({ ...prev, lat, lng }));
        }
      });
    },
    [gmapsApi]
  );

  const detectCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }
    setGpsLoading(true);
    setGpsError('');

    const onSuccess = (pos) => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;
      setGpsAccuracy(Math.round(pos.coords.accuracy || 0));
      setPinCoords({ lat, lng });
      setGpsLoading(false);
      reverseGeocode(lat, lng);
      if (mapInstanceRef.current && markerInstanceRef.current) {
        mapInstanceRef.current.panTo({ lat, lng });
        mapInstanceRef.current.setZoom(16);
        markerInstanceRef.current.setPosition({ lat, lng });
      }
    };

    const onError = (err) => {
      if (err.code === 3 || err.code === 2) {
        navigator.geolocation.getCurrentPosition(
          onSuccess,
          (fallbackErr) => {
            setGpsLoading(false);
            setGpsError(fallbackErr.message || 'Unable to detect GPS location. Please search manually.');
          },
          { enableHighAccuracy: false, timeout: 10000, maximumAge: 30000 }
        );
        return;
      }
      setGpsLoading(false);
      setGpsError(
        err.code === 1
          ? 'Location permission denied. Enable location access or search manually.'
          : err.message || 'Unable to detect location.'
      );
    };

    navigator.geolocation.getCurrentPosition(onSuccess, onError, {
      enableHighAccuracy: true,
      timeout: 8000,
      maximumAge: 10000,
    });
  }, [reverseGeocode]);

  // Initialize Google Map & Places Autocomplete when full-screen map picker opens
  useEffect(() => {
    if (!showMapPicker || !gmapsApi || !mapContainerRef.current) return;

    const initialCenter = pinCoords ||
      (form.lat && form.lng ? { lat: Number(form.lat), lng: Number(form.lng) } : null);

    if (initialCenter) {
      const map = new gmapsApi.Map(mapContainerRef.current, {
        center: initialCenter,
        zoom: 16,
        disableDefaultUI: true,
        zoomControl: true,
      });
      const marker = new gmapsApi.Marker({
        position: initialCenter,
        map,
        draggable: true,
        title: 'Drag to adjust delivery pin',
      });
      marker.addListener('dragend', () => {
        const pos = marker.getPosition();
        if (!pos) return;
        const lat = pos.lat();
        const lng = pos.lng();
        setPinCoords({ lat, lng });
        reverseGeocode(lat, lng);
      });
      map.addListener('click', (e) => {
        if (!e.latLng) return;
        const lat = e.latLng.lat();
        const lng = e.latLng.lng();
        marker.setPosition({ lat, lng });
        setPinCoords({ lat, lng });
        reverseGeocode(lat, lng);
      });
      mapInstanceRef.current = map;
      markerInstanceRef.current = marker;
    }

    if (searchInputRef.current) {
      const autocomplete = new gmapsApi.places.Autocomplete(searchInputRef.current, {
        fields: ['formatted_address', 'address_components', 'geometry', 'name'],
      });
      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        if (!place?.geometry?.location) return;
        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        const parsed = parseAddressComponents(place.address_components || []);
        setPinCoords({ lat, lng });
        setResolvedAddress(place.formatted_address || place.name || '');
        setForm((prev) => ({
          ...prev,
          full_address: place.formatted_address || place.name || prev.full_address,
          street_name: parsed.street_name || prev.street_name,
          area_locality: parsed.area_locality || prev.area_locality,
          city: parsed.city || prev.city,
          state: parsed.state || prev.state,
          pincode: parsed.pincode || prev.pincode,
          lat,
          lng,
        }));
        if (mapInstanceRef.current && markerInstanceRef.current) {
          mapInstanceRef.current.panTo({ lat, lng });
          mapInstanceRef.current.setZoom(16);
          markerInstanceRef.current.setPosition({ lat, lng });
        }
      });
    }
  }, [showMapPicker, gmapsApi, pinCoords, form.lat, form.lng, reverseGeocode]);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-neutral-50">
        <MobileHeader title="Delivery Addresses" />
        <div className="p-4">
          <EmptyState
            title="Login to manage addresses"
            description="Sign in to save your delivery addresses and checkout faster."
            actionLabel="Login"
            onAction={() => navigate(SCREENS.MOBILE_LOGIN)}
          />
        </div>
      </div>
    );
  }

  const openAddNew = () => {
    setEditingId(null);
    setForm(emptyForm(user));
    setPinCoords(null);
    setResolvedAddress('');
    setGpsError('');
    setShowMapPicker(true);
    setShowForm(false);
    detectCurrentLocation();
  };

  const openEdit = (addr) => {
    setEditingId(addr.id);
    setForm({
      label: addr.label || 'Home',
      recipient_name: addr.recipient_name || user?.name || '',
      phone: addr.phone || user?.phone || '',
      house_flat_no: addr.house_flat_no || '',
      floor_no: addr.floor_no || '',
      block_tower: addr.block_tower || '',
      building_name: addr.building_name || '',
      street_name: addr.street_name || '',
      area_locality: addr.area_locality || '',
      full_address: addr.full_address || '',
      landmark: addr.landmark || '',
      city: addr.city || '',
      state: addr.state || '',
      pincode: addr.pincode || '',
      delivery_instructions: addr.delivery_instructions || '',
      lat: addr.lat || null,
      lng: addr.lng || null,
      is_default: Boolean(addr.is_default),
    });
    if (addr.lat && addr.lng) {
      setPinCoords({ lat: Number(addr.lat), lng: Number(addr.lng) });
    }
    setResolvedAddress(addr.full_address || '');
    setShowForm(true);
  };

  const handleConfirmLocation = () => {
    if (!pinCoords && !form.full_address.trim()) {
      showToast('Please select a location on the map or search an address.', 'error');
      return;
    }
    setShowMapPicker(false);
    setShowForm(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.full_address.trim()) {
      showToast('Complete address is required.', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        lat: pinCoords?.lat ?? form.lat,
        lng: pinCoords?.lng ?? form.lng,
      };
      if (editingId) {
        await api.updateAddress(editingId, payload);
        showToast('Address updated.', 'success');
      } else {
        const res = await api.createAddress(payload);
        if (res.address) selectAddress(res.address);
        showToast('Address saved.', 'success');
      }
      await refreshAddresses();
      setShowForm(false);
      setEditingId(null);
      if (params?.selectForCheckout) goBack();
    } catch (err) {
      showToast(err.message || 'Failed to save address.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteAddress(id);
      await refreshAddresses();
      showToast('Address deleted.', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleSetDefault = async (addr) => {
    try {
      await api.setDefaultAddress(addr.id);
      selectAddress(addr);
      await refreshAddresses();
      showToast(`${addr.label} set as default.`, 'success');
      if (params?.selectForCheckout) goBack();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Full-Screen Map Location Confirmation
  if (showMapPicker) {
    return (
      <div className="fixed inset-0 z-50 bg-white flex flex-col max-w-[480px] mx-auto">
        <div className="px-4 py-3 border-b border-neutral-100 flex items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setShowMapPicker(false)}
              className="w-9 h-9 rounded-full bg-neutral-100 flex items-center justify-center shrink-0"
              aria-label="Close Map"
            >
              <X className="w-4 h-4 text-[#171717]" />
            </button>
            <div>
              <h2 className="font-display font-bold text-sm text-[#171717]">Select Delivery Location</h2>
              <p className="text-[11px] text-neutral-500">Drag pin or search your area</p>
            </div>
          </div>
          {gpsAccuracy !== null && (
            <span className="text-[10px] font-bold px-2 py-1 rounded-full bg-red-50 text-[#E53935]">
              GPS ±{gpsAccuracy}m
            </span>
          )}
        </div>

        <div className="p-3 bg-white border-b border-neutral-100 space-y-2">
          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search for area, street, building or location"
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs font-medium outline-none focus:border-[#E53935]"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={detectCurrentLocation}
              disabled={gpsLoading}
              className="flex-1 py-2 px-3 rounded-xl bg-red-50 text-[#E53935] text-xs font-bold inline-flex items-center justify-center gap-1.5"
            >
              <Crosshair className="w-3.5 h-3.5" />
              {gpsLoading ? 'Detecting GPS...' : 'Use Current Location'}
            </button>
            {gpsError && (
              <button
                type="button"
                onClick={detectCurrentLocation}
                className="py-2 px-3 rounded-xl border border-red-200 text-[#E53935] text-xs font-bold inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            )}
          </div>

          {gpsError && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-red-50 border border-red-100 text-[11px] text-[#B71C1C]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{gpsError}</span>
            </div>
          )}
        </div>

        <div className="relative flex-1 bg-neutral-100">
          <div ref={mapContainerRef} className="w-full h-full" />
          {!pinCoords && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-white/80">
              <MapPin className="w-8 h-8 text-[#E53935] mb-2" />
              <p className="text-sm font-bold text-[#171717]">Waiting for GPS or Search</p>
              <p className="text-xs text-neutral-500 mt-1">
                Tap &ldquo;Use Current Location&rdquo; or search your area above to drop the delivery pin.
              </p>
            </div>
          )}
          <button
            type="button"
            onClick={detectCurrentLocation}
            className="absolute bottom-4 right-4 w-11 h-11 rounded-full bg-white shadow-lg border border-neutral-200 flex items-center justify-center text-[#E53935]"
            aria-label="Locate Me"
          >
            <Crosshair className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 bg-white border-t border-neutral-100 space-y-3">
          <div className="flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[#E53935] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase text-neutral-400">Selected Location</p>
              <p className="text-xs font-semibold text-[#171717] line-clamp-2">
                {resolvedAddress || form.full_address || 'No location selected yet'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleConfirmLocation}
            className="w-full py-3.5 rounded-2xl crimson-gradient text-white font-display font-bold text-sm"
          >
            Confirm Location &amp; Enter Details
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 pb-24">
      <MobileHeader
        title="Manage Addresses"
        rightAction={
          <button
            type="button"
            onClick={openAddNew}
            className="px-3 py-1.5 rounded-xl crimson-gradient text-white text-xs font-bold inline-flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Add New
          </button>
        }
      />

      <div className="p-4 space-y-4">
        {showForm && (
          <form
            onSubmit={handleSave}
            className="bg-white rounded-3xl p-5 border border-neutral-100 shadow-sm space-y-3"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-[#171717]">
                {editingId ? 'Edit Address' : 'Enter Complete Address'}
              </h3>
              <button
                type="button"
                onClick={() => setShowMapPicker(true)}
                className="text-xs font-bold text-[#E53935] inline-flex items-center gap-1"
              >
                <MapPin className="w-3.5 h-3.5" /> Change Pin
              </button>
            </div>

            <div className="flex gap-2">
              {['Home', 'Work', 'Other'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setForm({ ...form, label: type })}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition ${
                    form.label === type
                      ? 'border-[#E53935] bg-red-50 text-[#E53935]'
                      : 'border-neutral-200 text-neutral-600'
                  }`}
                >
                  {type}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Receiver Name *"
                value={form.recipient_name}
                onChange={(e) => setForm({ ...form, recipient_name: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
              />
              <input
                type="tel"
                placeholder="Mobile Number *"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
              />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="House / Flat *"
                value={form.house_flat_no}
                onChange={(e) => setForm({ ...form, house_flat_no: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
              />
              <input
                type="text"
                placeholder="Floor No"
                value={form.floor_no}
                onChange={(e) => setForm({ ...form, floor_no: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
              />
              <input
                type="text"
                placeholder="Block / Tower"
                value={form.block_tower}
                onChange={(e) => setForm({ ...form, block_tower: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
              />
            </div>

            <input
              type="text"
              placeholder="Building / Apartment Name"
              value={form.building_name}
              onChange={(e) => setForm({ ...form, building_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
            />

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="text"
                placeholder="Street Name"
                value={form.street_name}
                onChange={(e) => setForm({ ...form, street_name: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
              />
              <input
                type="text"
                placeholder="Area / Locality"
                value={form.area_locality}
                onChange={(e) => setForm({ ...form, area_locality: e.target.value })}
                className="px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
              />
            </div>

            <textarea
              rows={2}
              placeholder="Complete Address (auto-filled from map) *"
              value={form.full_address}
              onChange={(e) => setForm({ ...form, full_address: e.target.value })}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
            />

            <input
              type="text"
              placeholder="Nearby Landmark (optional)"
              value={form.landmark}
              onChange={(e) => setForm({ ...form, landmark: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
            />

            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                placeholder="City"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
              />
              <input
                type="text"
                placeholder="State"
                value={form.state}
                onChange={(e) => setForm({ ...form, state: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
              />
              <input
                type="text"
                placeholder="PIN Code"
                value={form.pincode}
                onChange={(e) => setForm({ ...form, pincode: e.target.value })}
                className="px-3 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
              />
            </div>

            <input
              type="text"
              placeholder="Delivery Instructions (e.g. Ring bell, Leave at gate)"
              value={form.delivery_instructions}
              onChange={(e) => setForm({ ...form, delivery_instructions: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-neutral-50 border border-neutral-200 text-xs outline-none focus:border-[#E53935]"
            />

            <div className="flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="flex-1 py-3 rounded-2xl border border-neutral-200 text-xs font-bold text-neutral-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-3 rounded-2xl crimson-gradient text-white text-xs font-bold disabled:opacity-60"
              >
                {saving ? 'Saving...' : editingId ? 'Update Address' : 'Save Address'}
              </button>
            </div>
          </form>
        )}

        {addresses.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="No saved addresses"
            description="Add your home or work address using real GPS or search."
            actionLabel="Add Address"
            onAction={openAddNew}
          />
        ) : (
          <div className="space-y-3">
            {addresses.map((addr) => {
              const isSelected = selectedAddress?.id === addr.id;
              const Icon = addr.label === 'Work' ? Briefcase : addr.label === 'Home' ? Home : Navigation;
              return (
                <div
                  key={addr.id}
                  className={`bg-white rounded-3xl p-4 border transition ${
                    isSelected ? 'border-[#E53935] ring-2 ring-red-100' : 'border-neutral-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-2xl bg-red-50 text-[#E53935] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-sm text-[#171717]">
                            {addr.label}
                          </span>
                          {addr.is_default && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-[#E53935]">
                              DEFAULT
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-600 mt-1">
                          {[addr.house_flat_no, addr.floor_no && `Floor ${addr.floor_no}`, addr.block_tower, addr.building_name]
                            .filter(Boolean)
                            .join(', ')}
                        </p>
                        <p className="text-xs text-neutral-600 mt-0.5">{addr.full_address}</p>
                        {addr.landmark && (
                          <p className="text-[11px] text-neutral-400 mt-0.5">
                            Landmark: {addr.landmark}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(addr)}
                        className="p-2 rounded-xl text-neutral-400 hover:text-[#171717] hover:bg-neutral-50"
                        aria-label="Edit address"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(addr.id)}
                        className="p-2 rounded-xl text-neutral-400 hover:text-[#E53935] hover:bg-red-50"
                        aria-label="Delete address"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => handleSetDefault(addr)}
                      className="text-xs font-bold text-[#E53935] inline-flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      {params?.selectForCheckout
                        ? 'Deliver Here'
                        : addr.is_default
                        ? 'Default Address'
                        : 'Set as Default'}
                    </button>
                    {addr.city && (
                      <span className="text-[11px] text-neutral-400">
                        {addr.city} {addr.pincode ? `• ${addr.pincode}` : ''}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
