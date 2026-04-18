import { useState } from "react";
import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { Geolocation } from "@capacitor/geolocation";
import { watermarkImageSrc } from "../utils/imageWatermark";

export const useCamera = () => {
  const [photo, setPhoto] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const takePhoto = async () => {
    try {
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
      });
      setPhoto(image.webPath);
    } catch (error) {
      console.error("Error al tomar foto", error);
    }
  };

  const takeWatermarkedPhoto = async () => {
    setBusy(true);
    try {
      let lat = 0;
      let lng = 0;
      try {
        const p = await Geolocation.getCurrentPosition({ enableHighAccuracy: true });
        lat = p.coords.latitude;
        lng = p.coords.longitude;
      } catch {
        /* sin GPS se estampa 0,0 */
      }
      const image = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.Uri,
        source: CameraSource.Camera,
      });
      const path = image.webPath;
      if (!path) return;
      const dataUrl = await watermarkImageSrc(path, {
        lat,
        lng,
        when: new Date(),
      });
      setPhoto(dataUrl);
    } catch (error) {
      console.error("Foto con marca de agua", error);
    } finally {
      setBusy(false);
    }
  };

  return { photo, takePhoto, takeWatermarkedPhoto, busy };
};
