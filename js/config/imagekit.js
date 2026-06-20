// ─── ImageKit.io Configuration & Helpers ──────────────────────────────────────
// Replace these values with your ImageKit account details

const IMAGEKIT_CONFIG = {
  publicKey:   'public_x8uDMJT4JvZWLZcnkjU6ZPzlGAw=',
  privateKey:  'private_IYVir0LN50XYY5aoO5omtBD/gdE=',
  urlEndpoint: 'https://ik.imagekit.io/ajtjz9iiv',
  uploadUrl:   'https://upload.imagekit.io/api/v1/files/upload',
  // For authenticated uploads, you need a server-side auth endpoint
  // Set to null for unsigned/demo uploads
  authEndpoint: null,
};

/** Generate HMAC-SHA1 signature using Web Crypto API */
async function generateSignature(token, expire, privateKey) {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(privateKey);
  const msgData = encoder.encode(token + expire);

  const cryptoKey = await window.crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: { name: 'SHA-1' } },
    false,
    ['sign']
  );

  const signatureBuffer = await window.crypto.subtle.sign(
    'HMAC',
    cryptoKey,
    msgData
  );

  const hashArray = Array.from(new Uint8Array(signatureBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// ─── Upload to ImageKit ───────────────────────────────────────────────────────

/**
 * Upload a file to ImageKit
 * @param {File} file - The file to upload
 * @param {string} folder - Target folder (e.g., 'turfs/covers', 'users/avatars')
 * @param {Function} onProgress - Progress callback (0-100)
 * @returns {Promise<{url: string, fileId: string, name: string, thumbnailUrl: string}>}
 */
export async function uploadToImageKit(file, folder = 'uploads', onProgress = null) {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('fileName', `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`);
  formData.append('folder', `/turfmate/${folder}`);
  formData.append('publicKey', IMAGEKIT_CONFIG.publicKey);
  formData.append('useUniqueFileName', 'true');

  // If privateKey is configured, generate signature locally
  if (IMAGEKIT_CONFIG.privateKey) {
    try {
      const token = Math.random().toString(36).substring(2) + Date.now().toString(36);
      const expire = Math.floor(Date.now() / 1000) + 1800; // 30 mins from now
      const signature = await generateSignature(token, expire, IMAGEKIT_CONFIG.privateKey);
      
      formData.append('signature', signature);
      formData.append('expire', String(expire));
      formData.append('token', token);
    } catch (err) {
      console.error('[ImageKit] Local signature generation failed:', err);
    }
  } else if (IMAGEKIT_CONFIG.authEndpoint) {
    // If auth endpoint is configured, get auth params
    try {
      const authResp = await fetch(IMAGEKIT_CONFIG.authEndpoint);
      const authParams = await authResp.json();
      formData.append('signature', authParams.signature);
      formData.append('expire', authParams.expire);
      formData.append('token', authParams.token);
    } catch (err) {
      console.warn('[ImageKit] Auth endpoint failed, attempting unsigned upload:', err);
    }
  }

  // Use XMLHttpRequest for progress tracking
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();

    if (onProgress) {
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      });
    }

    xhr.addEventListener('load', () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const data = JSON.parse(xhr.responseText);
        resolve({
          url: data.url,
          fileId: data.fileId,
          name: data.name,
          thumbnailUrl: data.thumbnailUrl,
          filePath: data.filePath,
          size: data.size,
        });
      } else {
        reject(new Error(`Upload failed: ${xhr.status} ${xhr.statusText}`));
      }
    });

    xhr.addEventListener('error', () => reject(new Error('Upload network error')));
    xhr.addEventListener('abort', () => reject(new Error('Upload aborted')));

    xhr.open('POST', IMAGEKIT_CONFIG.uploadUrl);
    xhr.send(formData);
  });
}

// ─── URL Transformation Builder ───────────────────────────────────────────────

/**
 * Build an ImageKit transformation URL
 * @param {string} urlOrPath - Full ImageKit URL or just the path
 * @param {Object} transforms - Transformation parameters
 * @returns {string} Transformed URL
 *
 * Common transforms:
 *   w: width, h: height, ar: aspect ratio,
 *   q: quality (1-100), f: format (auto, webp, jpg, png),
 *   c: crop (maintain_ratio, force, at_least, at_max),
 *   fo: focus (auto, face, center, top, bottom, left, right),
 *   bl: blur (1-100), e: effect (grayscale, contrast, sharpen)
 */
export function ikUrl(urlOrPath, transforms = {}) {
  // If it's already a full URL, extract the path
  let baseUrl = IMAGEKIT_CONFIG.urlEndpoint;
  let path = urlOrPath;

  if (urlOrPath.startsWith('http')) {
    // Already a full ImageKit URL — insert transforms
    const url = new URL(urlOrPath);
    if (url.hostname.includes('imagekit.io') || url.hostname.includes('ik.imagekit.io')) {
      baseUrl = `${url.protocol}//${url.hostname}/${url.pathname.split('/')[1]}`;
      path = '/' + url.pathname.split('/').slice(2).join('/');
    } else {
      return urlOrPath; // Not an ImageKit URL, return as-is
    }
  }

  // Build transformation string
  const transformStr = Object.entries(transforms)
    .map(([k, v]) => `${k}-${v}`)
    .join(',');

  if (!transformStr) return `${baseUrl}${path}`;
  return `${baseUrl}/tr:${transformStr}${path}`;
}

/**
 * Generate a thumbnail URL
 * @param {string} url - ImageKit URL
 * @param {number} size - Thumbnail size (square)
 * @returns {string}
 */
export function ikThumb(url, size = 200) {
  return ikUrl(url, { w: size, h: size, c: 'at_least', fo: 'auto', f: 'auto', q: 80 });
}

/**
 * Generate a cover image URL (16:9 aspect ratio)
 * @param {string} url - ImageKit URL
 * @param {number} width - Desired width
 * @returns {string}
 */
export function ikCover(url, width = 400) {
  const height = Math.round(width * 9 / 16);
  return ikUrl(url, { w: width, h: height, c: 'maintain_ratio', fo: 'auto', f: 'auto', q: 80 });
}

/**
 * Generate a blurred placeholder (LQIP)
 * @param {string} url - ImageKit URL
 * @returns {string}
 */
export function ikPlaceholder(url) {
  return ikUrl(url, { w: 30, h: 20, bl: 30, q: 20, f: 'auto' });
}

// ─── Validation ───────────────────────────────────────────────────────────────

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * Validate a file for upload
 * @param {File} file
 * @returns {{ valid: boolean, error: string|null }}
 */
export function validateImageFile(file) {
  if (!file) return { valid: false, error: 'No file selected' };
  if (!ALLOWED_TYPES.includes(file.type)) {
    return { valid: false, error: 'Only JPG, PNG, and WebP images are allowed' };
  }
  if (file.size > MAX_SIZE_BYTES) {
    return { valid: false, error: `File too large. Maximum size is ${MAX_SIZE_BYTES / (1024 * 1024)}MB` };
  }
  return { valid: true, error: null };
}

export default IMAGEKIT_CONFIG;
