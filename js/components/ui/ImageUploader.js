// ─── Drag & Drop Image Uploader Component ─────────────────────────────────────
// Features file validation, multiple uploads, progress tracking, and ImageKit integration

import { uploadToImageKit, validateImageFile, ikThumb } from '../../config/imagekit.js';
import { Toast } from './Toast.js';

export class ImageUploader {
  static render() {
    return `
      <div class="border-2 border-dashed border-gray-200 dark:border-white/10 hover:border-turf-500 dark:hover:border-turf-500 rounded-2xl p-5 text-center cursor-pointer transition-colors relative flex flex-col items-center justify-center gap-2 bg-gray-50 dark:bg-navy-dark/10 min-h-[120px]">
        <input type="file" id="image-uploader-file-input" class="absolute inset-0 opacity-0 cursor-pointer" accept="image/jpeg,image/png,image/webp" />
        <div class="flex flex-col items-center gap-1.5 text-gray-400 dark:text-gray-500 hover:text-turf-500 transition-colors">
          <i data-lucide="image-plus" class="w-6 h-6 stroke-[1.5] text-turf-500"></i>
          <span class="text-xs font-bold leading-tight text-gray-700 dark:text-gray-300">Drag & Drop or Click to Upload</span>
          <span class="text-[9px] leading-tight text-gray-400">JPG, PNG or WebP up to 5MB</span>
        </div>
      </div>
    `;
  }

  static attachEvents(container, callback) {
    const input = container.querySelector('#image-uploader-file-input');
    if (!input) return;
    input.addEventListener('change', (e) => {
      if (e.target.files && e.target.files.length > 0) {
        callback(Array.from(e.target.files));
      }
    });
    
    // Drag-and-drop actions
    container.addEventListener('dragover', (e) => {
      e.preventDefault();
      container.classList.add('border-turf-500', 'bg-turf-50/10');
    });
    
    container.addEventListener('dragleave', () => {
      container.classList.remove('border-turf-500', 'bg-turf-50/10');
    });
    
    container.addEventListener('drop', (e) => {
      e.preventDefault();
      container.classList.remove('border-turf-500', 'bg-turf-50/10');
      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        callback(Array.from(e.dataTransfer.files));
      }
    });
  }

  /**
   * Initialize uploader on a container
   * @param {Object} options
   * @param {string|HTMLElement} options.container - Container element or selector
   * @param {Array<string>} [options.initialImages=[]] - Pre-loaded image URLs
   * @param {number} [options.maxImages=5] - Limit of files
   * @param {string} [options.folder="uploads"] - ImageKit folder path
   * @param {Function} [options.onChange] - Callback with array of URLs: (urls) => void
   */
  constructor({ container, initialImages = [], maxImages = 5, folder = 'uploads', onChange }) {
    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    if (!this.container) return;

    this.images = [...initialImages];
    this.maxImages = maxImages;
    this.folder = folder;
    this.onChange = onChange;
    this.uploadingCount = 0;
    this.id = `uploader-${Date.now()}`;

    this.init();
  }

  init() {
    this.render();
    this.attachEvents();
  }

  render() {
    const isFull = this.images.length >= this.maxImages;

    this.container.innerHTML = `
      <div class="space-y-4" id="${this.id}">
        <!-- Preview Grid -->
        <div class="grid grid-cols-3 sm:grid-cols-4 gap-3" id="${this.id}-previews">
          ${this.images.map((url, index) => `
            <div class="relative aspect-square rounded-xl overflow-hidden bg-gray-100 dark:bg-navy-light group border border-gray-100 dark:border-white/5 shadow-sm">
              <img src="${ikThumb(url, 150)}" alt="Preview ${index}" class="w-full h-full object-cover" />
              <button 
                type="button"
                class="absolute top-1.5 right-1.5 p-1.5 rounded-full bg-black/60 hover:bg-black/80 text-white transition-colors btn-press"
                data-action="delete"
                data-index="${index}"
                aria-label="Delete image"
              >
                <i data-lucide="trash-2" class="w-3.5 h-3.5"></i>
              </button>
            </div>
          `).join('')}
          
          <!-- Upload Box / Zone -->
          <div 
            class="aspect-square rounded-xl border-2 border-dashed border-gray-200 dark:border-white/10 hover:border-turf-500 dark:hover:border-turf-500 flex flex-col items-center justify-center p-3 text-center cursor-pointer transition-all duration-200 select-none group relative bg-gray-50 dark:bg-navy-dark/10
              ${isFull ? 'hidden' : 'flex'}"
            id="${this.id}-dropzone"
          >
            <input 
              type="file" 
              multiple 
              accept="image/jpeg,image/png,image/webp" 
              class="absolute inset-0 opacity-0 cursor-pointer" 
              id="${this.id}-input"
              ${isFull ? 'disabled' : ''}
            />
            <div class="flex flex-col items-center gap-1.5 text-gray-400 dark:text-gray-500 group-hover:text-turf-500 transition-colors">
              <i data-lucide="image-plus" class="w-6 h-6 stroke-[1.5]"></i>
              <span class="text-xs font-bold leading-tight">Add Photo</span>
              <span class="text-[9px] leading-tight text-gray-400 dark:text-gray-500">${this.images.length}/${this.maxImages} files</span>
            </div>
          </div>
        </div>

        <!-- Upload Progress Queue -->
        <div class="space-y-2 hidden" id="${this.id}-progress-queue"></div>
      </div>
    `;

    if (window.lucide) {
      lucide.createIcons({ nodes: [this.container] });
    }
  }

  attachEvents() {
    const dropzone = this.container.querySelector(`#${this.id}-dropzone`);
    const fileInput = this.container.querySelector(`#${this.id}-input`);
    const previewGrid = this.container.querySelector(`#${this.id}-previews`);

    if (!dropzone || !fileInput) return;

    // Click to choose file is handled natively by the input overlaying the box
    fileInput.addEventListener('change', (e) => {
      this.handleFiles(e.target.files);
      // Reset input value to allow uploading same file twice
      fileInput.value = '';
    });

    // Drag-and-drop animations
    ['dragenter', 'dragover'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropzone.classList.add('border-turf-500', 'bg-turf-50/10');
      }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      dropzone.addEventListener(eventName, (e) => {
        e.preventDefault();
        dropzone.classList.remove('border-turf-500', 'bg-turf-50/10');
      }, false);
    });

    dropzone.addEventListener('drop', (e) => {
      const dt = e.dataTransfer;
      this.handleFiles(dt.files);
    });

    // Previews click delegation (Delete action)
    previewGrid?.addEventListener('click', (e) => {
      const deleteBtn = e.target.closest('[data-action="delete"]');
      if (deleteBtn) {
        const index = parseInt(deleteBtn.getAttribute('data-index'), 10);
        this.deleteImage(index);
      }
    });
  }

  async handleFiles(files) {
    if (!files || files.length === 0) return;

    const remainingSlots = this.maxImages - this.images.length;
    const filesToUpload = Array.from(files).slice(0, remainingSlots);

    if (files.length > remainingSlots) {
      Toast.show({
        message: `Limit exceeded. Only ${remainingSlots} images can be added.`,
        type: 'warning'
      });
    }

    if (filesToUpload.length === 0) return;

    const progressQueue = this.container.querySelector(`#${this.id}-progress-queue`);
    progressQueue?.classList.remove('hidden');

    for (const file of filesToUpload) {
      const validation = validateImageFile(file);
      if (!validation.valid) {
        Toast.show({ message: `${file.name}: ${validation.error}`, type: 'error' });
        continue;
      }

      await this.uploadFile(file, progressQueue);
    }

    if (this.uploadingCount === 0) {
      progressQueue?.classList.add('hidden');
    }
  }

  async uploadFile(file, queueElement) {
    const fileId = `file-${Math.random().toString(36).substring(2, 9)}`;
    this.uploadingCount++;

    // Add progress item to DOM
    const item = document.createElement('div');
    item.id = fileId;
    item.className = 'flex items-center gap-3 px-3 py-2 bg-gray-50 dark:bg-navy-light/40 rounded-xl border border-gray-100 dark:border-white/5';
    item.innerHTML = `
      <div class="w-8 h-8 rounded-lg overflow-hidden bg-gray-100 dark:bg-navy flex-shrink-0">
        <div class="w-full h-full bg-turf-500 flex items-center justify-center text-white text-xs font-bold animate-pulse">IK</div>
      </div>
      <div class="flex-1 min-w-0">
        <p class="text-xs font-semibold text-gray-700 dark:text-gray-300 truncate">${file.name}</p>
        <!-- Progress Bar Background -->
        <div class="w-full h-1.5 bg-gray-200 dark:bg-navy rounded-full mt-1 overflow-hidden">
          <div class="w-0 h-full bg-turf-500 rounded-full transition-all duration-150" id="${fileId}-bar"></div>
        </div>
      </div>
      <div class="text-[10px] font-bold text-gray-400 dark:text-gray-500" id="${fileId}-percent">0%</div>
    `;

    queueElement.appendChild(item);

    try {
      const result = await uploadToImageKit(file, this.folder, (percent) => {
        const bar = item.querySelector(`#${fileId}-bar`);
        const text = item.querySelector(`#${fileId}-percent`);
        if (bar) bar.style.width = `${percent}%`;
        if (text) text.textContent = `${percent}%`;
      });

      this.images.push(result.url);
      Toast.show({ message: 'Photo uploaded successfully!', type: 'success' });
      
      if (this.onChange) this.onChange(this.images);
      
    } catch (err) {
      console.error('[Uploader] upload error:', err);
      Toast.show({ message: `Upload failed: ${file.name}`, type: 'error' });
    } finally {
      this.uploadingCount--;
      item.remove();
      this.render();
      this.attachEvents();
    }
  }

  deleteImage(index) {
    this.images.splice(index, 1);
    if (this.onChange) this.onChange(this.images);
    this.render();
    this.attachEvents();
  }

  getImages() {
    return this.images;
  }
}

window.ImageUploader = ImageUploader;

export default ImageUploader;
