import { useState, useEffect, useCallback } from 'react';
import { driverApi } from '@api/driverApi';
import { locationService } from '@services/locationService';
import { androidPermissionsService } from '@services/androidPermissionsService';
import { getDriverToken } from '@api/client';
import { getDriverSocket } from '@services/socket';
import { useDriverAuth } from './useDriverAuth';

export function useDriverLocation(activeOrder) {
  const { driver } = useDriverAuth();
  const [coords, setCoords] = useState({
    lat: driver?.current_lat ?? null,
    lng: driver?.current_lng ?? null,
  });
  const [gpsStatus, setGpsStatus] = useState('WAITING'); // WAITING | GPS_ACTIVE | PERMISSION_REQUIRED
  const [gpsError, setGpsError] = useState('');

  const pushLocation = useCallback(
    async (lat, lng, accuracy = null) => {
      if (lat === null || lng === null || lat === undefined || lng === undefined) return;
      const numLat = Number(lat);
      const numLng = Number(lng);
      setCoords({ lat: numLat, lng: numLng });
      setGpsStatus('GPS_ACTIVE');
      setGpsError('');

      if (!driver?.id) return;
      const sock = getDriverSocket();
      sock.emit('driver:gps_update', {
        driverId: driver.id,
        lat: numLat,
        lng: numLng,
        accuracy,
        orderId: activeOrder?.id || null,
        eta_minutes: activeOrder?.eta_minutes ?? null,
      });
      try {
        await driverApi.updateLocation({
          lat: numLat,
          lng: numLng,
          accuracy,
          orderId: activeOrder?.id || null,
        });
      } catch {
        // Offline or socket already pushed
      }
    },
    [driver?.id, activeOrder?.id, activeOrder?.eta_minutes]
  );

  const syncCurrentPosition = useCallback(async () => {
    try {
      const pos = await locationService.getCurrentPosition();
      await pushLocation(pos.lat, pos.lng, pos.accuracy);
      return pos;
    } catch (err) {
      setGpsStatus('PERMISSION_REQUIRED');
      setGpsError(err.message || 'Location permission required.');
      return null;
    }
  }, [pushLocation]);

  useEffect(() => {
    const shouldTrack = Boolean(driver?.id && (driver?.is_online || activeOrder?.id));
    if (!shouldTrack) {
      androidPermissionsService.setWebTrackingActive(false);
      androidPermissionsService.stopLocationService().catch(() => null);
      return;
    }

    androidPermissionsService.setWebTrackingActive(true);
    androidPermissionsService
      .startLocationService({
        driverId: driver.id,
        orderId: activeOrder?.id || 0,
        authToken: getDriverToken(),
        apiBaseUrl: `${window.location.origin}/api`,
      })
      .catch(() => null);

    const removeNative = androidPermissionsService.addNativeLocationListener((pos) => {
      if (pos?.lat !== undefined && pos?.lng !== undefined) {
        pushLocation(pos.lat, pos.lng, pos.accuracy);
      }
    });

    const watchId = locationService.watchPosition(
      (pos) => {
        pushLocation(pos.lat, pos.lng, pos.accuracy);
      },
      (err) => {
        setGpsStatus('PERMISSION_REQUIRED');
        setGpsError(err?.message || 'Unable to acquire device GPS signal.');
      }
    );

    return () => {
      removeNative();
      locationService.clearWatch(watchId);
      androidPermissionsService.setWebTrackingActive(false);
    };
  }, [driver?.id, driver?.is_online, activeOrder?.id, pushLocation]);

  return { coords, gpsStatus, gpsError, pushLocation, syncCurrentPosition };
}
