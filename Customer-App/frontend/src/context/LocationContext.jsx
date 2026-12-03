import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const LocationContext = createContext(null);

const DEFAULT_FALLBACK = {
  id: null,
  label: 'Indiranagar',
  full_address: '100 Feet Road, Indiranagar, Bengaluru',
  city: 'Bengaluru',
  pincode: '560038',
  lat: 12.9784,
  lng: 77.6408,
};

export function LocationProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(() => {
    try {
      const saved = localStorage.getItem('cb_selected_location');
      return saved ? JSON.parse(saved) : DEFAULT_FALLBACK;
    } catch {
      return DEFAULT_FALLBACK;
    }
  });
  const [loadingAddresses, setLoadingAddresses] = useState(false);

  const refreshAddresses = useCallback(async () => {
    if (!isAuthenticated) {
      setAddresses([]);
      return;
    }
    setLoadingAddresses(true);
    try {
      const res = await api.listAddresses();
      setAddresses(res.addresses || []);
      const def = (res.addresses || []).find((a) => a.is_default) || (res.addresses || [])[0];
      if (def) {
        setSelectedAddress(def);
        localStorage.setItem('cb_selected_location', JSON.stringify(def));
      }
    } catch {
      // Keep fallback
    } finally {
      setLoadingAddresses(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    refreshAddresses();
  }, [refreshAddresses]);

  const selectAddress = (address) => {
    setSelectedAddress(address);
    localStorage.setItem('cb_selected_location', JSON.stringify(address));
    localStorage.setItem('cb_location_configured', 'true');
  };

  const requestGpsLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported by your browser.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const detected = {
            id: selectedAddress?.id || null,
            label: 'Current GPS',
            full_address: `Indiranagar, Bengaluru (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`,
            city: 'Bengaluru',
            pincode: '560038',
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          };
          selectAddress(detected);
          resolve(detected);
        },
        (err) => {
          reject(new Error(err.message || 'Location permission denied.'));
        },
        { enableHighAccuracy: true, timeout: 7000 }
      );
    });
  };

  return (
    <LocationContext.Provider
      value={{
        addresses,
        selectedAddress,
        loadingAddresses,
        refreshAddresses,
        selectAddress,
        requestGpsLocation,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocation must be used inside LocationProvider');
  return ctx;
}

