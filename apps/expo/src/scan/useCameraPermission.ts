/**
 * Camera permission for the QR scanner and the passport camera: asks once, then
 * reports. Vision Camera's hook updates when the app returns from Settings.
 */
import { useEffect, useState } from 'react';
import { useCameraPermission as useVisionCameraPermission } from 'react-native-vision-camera';

export type CameraPermissionState = 'pending' | 'granted' | 'denied';

/**
 * Module scope, not state: once asked without a grant, a later mount must not
 * ask again (R26). The OS would not show the prompt anyway; Settings is the way back.
 */
let asked = false;

export function useCameraPermission(): CameraPermissionState {
  const { hasPermission, requestPermission } = useVisionCameraPermission();
  const [refused, setRefused] = useState(asked);

  useEffect(() => {
    if (hasPermission || asked) return;
    asked = true;
    void requestPermission()
      .catch(() => false)
      .then((granted) => { if (!granted) setRefused(true); });
  }, [hasPermission, requestPermission]);

  return hasPermission ? 'granted' : refused ? 'denied' : 'pending';
}
