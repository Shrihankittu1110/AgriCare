import crypto from 'crypto';
import fs from 'fs';
import axios from 'axios';
import { config, isCloudinaryConfigured } from '../../config/env.js';

const signParams = (params, apiSecret) => {
  const sorted = Object.keys(params)
    .filter((k) => params[k] !== undefined && params[k] !== null && params[k] !== '')
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join('&');

  return crypto.createHash('sha1').update(`${sorted}${apiSecret}`).digest('hex');
};

export const uploadImageToCloudinary = async (filePath, mimeType = 'image/jpeg') => {
  if (!isCloudinaryConfigured()) {
    return null;
  }

  const { cloudName, apiKey, apiSecret, folder } = config.cloudinary;
  const timestamp = Math.floor(Date.now() / 1000);
  const signPayload = { folder, timestamp };
  const signature = signParams(signPayload, apiSecret);

  const imageBytes = fs.readFileSync(filePath);
  const dataUri = `data:${mimeType};base64,${imageBytes.toString('base64')}`;

  const form = new URLSearchParams();
  form.append('file', dataUri);
  form.append('api_key', apiKey);
  form.append('timestamp', String(timestamp));
  form.append('folder', folder);
  form.append('signature', signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`;
  const res = await axios.post(endpoint, form.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    timeout: 20000,
  });

  return {
    secureUrl: res.data.secure_url,
    publicId: res.data.public_id,
  };
};

export const deleteImageFromCloudinary = async (publicId) => {
  if (!isCloudinaryConfigured() || !publicId) {
    return false;
  }

  try {
    const { cloudName, apiKey, apiSecret } = config.cloudinary;
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = signParams({ public_id: publicId, timestamp }, apiSecret);

    const form = new URLSearchParams();
    form.append('public_id', publicId);
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('signature', signature);

    const endpoint = `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`;
    await axios.post(endpoint, form.toString(), {
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      timeout: 10000,
    });
    return true;
  } catch (err) {
    console.warn('[Cloudinary] Failed to delete remote image:', err.response?.data || err.message);
    return false;
  }
};
