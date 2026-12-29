/**
 * Fast client-side image quality check (<5ms, zero libraries).
 * Detects overly dark, overexposed, or blurry photos before spending an API call.
 */
export const checkImageQuality = (file) => {
  return new Promise((resolve) => {
    const empty = { isTooDark: false, isTooBright: false, isBlurry: false, brightness: 128, sharpness: 100, warning: null };
    if (!file || !file.type?.startsWith('image/')) {
      resolve(empty);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(empty);
          return;
        }

        ctx.drawImage(img, 0, 0, size, size);
        const { data } = ctx.getImageData(0, 0, size, size);
        URL.revokeObjectURL(objectUrl);

        // Compute grayscale luminance array & average brightness
        const gray = new Float32Array(size * size);
        let sumLuma = 0;
        for (let i = 0, p = 0; i < data.length; i += 4, p++) {
          const l = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          gray[p] = l;
          sumLuma += l;
        }
        const brightness = Math.round(sumLuma / gray.length);

        // Compute variance of 4-neighbor Laplacian as a blur/sharpness metric
        let lapSum = 0;
        let lapSqSum = 0;
        let count = 0;
        for (let y = 1; y < size - 1; y++) {
          for (let x = 1; x < size - 1; x++) {
            const idx = y * size + x;
            const lap = -4 * gray[idx] + gray[idx - 1] + gray[idx + 1] + gray[idx - size] + gray[idx + size];
            lapSum += lap;
            lapSqSum += lap * lap;
            count++;
          }
        }
        const meanLap = lapSum / count;
        const sharpness = Math.round(lapSqSum / count - meanLap * meanLap);

        const isTooDark = brightness < 45;
        const isTooBright = brightness > 225;
        const isBlurry = sharpness < 55;

        const issues = [];
        if (isTooDark) issues.push('too dark');
        if (isTooBright) issues.push('overexposed / too bright');
        if (isBlurry) issues.push('blurry or out of focus');

        const warning =
          issues.length > 0
            ? `Photo looks ${issues.join(' and ')}. For best accuracy, retake a sharp close-up in natural daylight.`
            : null;

        resolve({ isTooDark, isTooBright, isBlurry, brightness, sharpness, warning });
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(empty);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(empty);
    };

    img.src = objectUrl;
  });
};

/**
 * Compresses and resizes crop leaf photos before uploading.
 * Keeps max dimension at 1024px (sharp enough for lesions, veins, and pests)
 * while reducing typical 4-8 MB phone photos down to ~120-250 KB for fast upload & AI analysis.
 */
export const compressLeafImage = (file, { maxDimension = 1024, quality = 0.82 } = {}) => {
  return new Promise((resolve) => {
    if (!file || !file.type?.startsWith('image/')) {
      resolve(file);
      return;
    }

    // Already tiny JPEG/WebP — skip canvas overhead
    if (file.size <= 220 * 1024 && (file.type === 'image/jpeg' || file.type === 'image/webp')) {
      resolve(file);
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(objectUrl);
          resolve(file);
          return;
        }

        // White background prevents transparent PNG regions from turning black
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            URL.revokeObjectURL(objectUrl);
            if (!blob || blob.size >= file.size) {
              resolve(file);
              return;
            }
            const cleanName = (file.name || 'crop-leaf.jpg').replace(/\.[^.]+$/, '') + '.jpg';
            resolve(new File([blob], cleanName, { type: 'image/jpeg', lastModified: Date.now() }));
          },
          'image/jpeg',
          quality
        );
      } catch {
        URL.revokeObjectURL(objectUrl);
        resolve(file);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };

    img.src = objectUrl;
  });
};
