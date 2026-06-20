// ─── Image Service ────────────────────────────────────────────────────────────
import { uploadToImageKit, ikUrl, ikThumb, ikCover, ikPlaceholder, validateImageFile } from '../config/imagekit.js';
import IMAGEKIT_CONFIG from '../config/imagekit.js';

export const imageService = {
  /** Upload an image, falling back to simulated upload if keys are not configured */
  async upload(file, folder = 'uploads', onProgress = null) {
    // Check if key is placeholder
    const isPlaceholder = !IMAGEKIT_CONFIG.publicKey || IMAGEKIT_CONFIG.publicKey.includes('YOUR_IMAGEKIT');

    if (isPlaceholder) {
      console.log('[ImageService] Custom keys not configured. Simulating image upload.');
      return this._simulateUpload(file, onProgress);
    }

    // Validate first
    const validation = validateImageFile(file);
    if (!validation.valid) throw new Error(validation.error);

    return uploadToImageKit(file, folder, onProgress);
  },

  /** Delete image (mocked/simulated delete) */
  async deleteImage(fileId) {
    console.log(`[ImageService] Deleted image ${fileId}`);
    return true;
  },

  /** Wrap transformations */
  getTransformedUrl(url, transforms = {}) {
    return ikUrl(url, transforms);
  },

  /** Shorthand for square thumbnails */
  getThumbnail(url, size = 200) {
    return ikThumb(url, size);
  },

  /** Shorthand for 16:9 covers */
  getCover(url, width = 400) {
    return ikCover(url, width);
  },

  /** Blurred preview helper */
  getPlaceholder(url) {
    return ikPlaceholder(url);
  },

  // ─── Private Helpers ────────────────────────────────────────────────────────

  async _simulateUpload(file, onProgress) {
    return new Promise((resolve, reject) => {
      let progress = 0;
      const interval = setInterval(() => {
        progress += 20;
        if (onProgress) onProgress(progress);
        
        if (progress >= 100) {
          clearInterval(interval);
          
          // Generate a premium Unsplash random sports/turf image as a placeholder url
          const mockImages = [
            'https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800&auto=format&fit=crop&q=80', // Football
            'https://images.unsplash.com/photo-1540747737956-37872a7e5821?w=800&auto=format&fit=crop&q=80', // Stadium
            'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800&auto=format&fit=crop&q=80', // Badminton
            'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&auto=format&fit=crop&q=80'  // General sports
          ];
          const chosen = mockImages[Math.floor(Math.random() * mockImages.length)];
          
          resolve({
            url: chosen,
            fileId: 'mock_' + Math.random().toString(36).substring(2, 12),
            name: file.name,
            thumbnailUrl: chosen,
            filePath: `/mock/${file.name}`,
            size: file.size
          });
        }
      }, 200);
    });
  }
};

export default imageService;
