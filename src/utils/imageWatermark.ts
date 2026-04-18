export async function watermarkImageSrc(
  imageSrc: string,
  meta: { lat: number; lng: number; when: Date }
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas unsupported"));
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const fontPx = Math.max(14, Math.floor(canvas.width * 0.032));
      ctx.font = `${fontPx}px system-ui, sans-serif`;
      const lines = [
        `${meta.lat.toFixed(6)}, ${meta.lng.toFixed(6)}`,
        meta.when.toLocaleString(),
      ];
      const pad = Math.max(8, Math.floor(fontPx * 0.5));
      const lh = fontPx * 1.35;
      const boxH = lines.length * lh + pad * 2;
      ctx.fillStyle = "rgba(0,0,0,0.62)";
      ctx.fillRect(0, canvas.height - boxH, canvas.width, boxH);
      ctx.fillStyle = "#ffffff";
      lines.forEach((line, i) => {
        ctx.fillText(line, pad, canvas.height - boxH + pad + (i + 1) * lh - 4);
      });
      resolve(canvas.toDataURL("image/jpeg", 0.9));
    };
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = imageSrc;
  });
}
