// ─── Customer Review Page ────────────────────────────────────────────────────
import { RatingStars } from '../../components/ui/RatingStars.js';
import { ImageUploader } from '../../components/ui/ImageUploader.js';
import { Spinner } from '../ui/Spinner.js';
import { toast } from '../../components/ui/Toast.js';

import { reviewService } from '../../services/reviewService.js';
import { bookingService } from '../../services/bookingService.js';
import { imageService } from '../../services/imageService.js';
import { REVIEW_TAGS } from '../../config/constants.js';
import { store } from '../../store/store.js';

export const ReviewPage = {
  async render(container, params) {
    const bookingId = params.bookingId;
    let loading = true;
    let booking = null;

    let selectedRating = 5;
    let comment = '';
    let selectedTags = [];
    let uploadFiles = [];

    const loadBooking = async () => {
      loading = true;
      renderHtml();
      try {
        booking = await bookingService.getBookingById(bookingId);
        if (!booking) {
          toast.error('Booking order not found.');
          window.location.hash = '#/my-bookings';
          return;
        }
      } catch (err) {
        toast.error('Failed to load booking context.');
        console.error(err);
      } finally {
        loading = false;
        renderHtml();
      }
    };

    const submitReview = async () => {
      loading = true;
      renderHtml();

      try {
        const profile = store.get('userProfile');
        
        // Upload images first
        const uploadPromises = uploadFiles.map(file => imageService.upload(file, 'reviews'));
        const uploadResults = await Promise.all(uploadPromises);
        const imageUrls = uploadResults.map(res => res.url);

        // Submit review
        await reviewService.submitReview(booking.turfId, {
          userId: profile.uid,
          userName: profile.name,
          userAvatar: profile.avatar || '',
          rating: selectedRating,
          comment,
          tags: selectedTags,
          photos: imageUrls
        });

        // Mark booking review as submitted in booking draft if needed or simple toast
        await bookingService.markAsCompleted(bookingId); // Mark booking as completed if not done

        toast.success('Thank you! Review posted successfully.');
        window.location.hash = '#/my-bookings';
      } catch (err) {
        toast.error(err.message || 'Failed to submit review.');
        loading = false;
        renderHtml();
      }
    };

    const renderHtml = () => {
      if (loading && !booking) {
        container.innerHTML = Spinner.render({ overlay: false, text: 'Fetching match detail...' });
        return;
      }

      container.innerHTML = `
        <div class="space-y-6 pb-20 text-gray-900 dark:text-white max-w-sm mx-auto animate-fade-in">
          <!-- Header -->
          <div class="px-4 pt-3 flex items-center justify-between border-b border-gray-100 dark:border-white/5 pb-3">
            <button class="p-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-white/10 btn-press" onclick="window.history.back()">
              <i data-lucide="arrow-left" class="w-5 h-5 text-gray-600 dark:text-gray-300"></i>
            </button>
            <h2 class="text-sm font-extrabold">Write a Review</h2>
            <div class="w-10"></div>
          </div>

          <!-- Turf name badge info -->
          <div class="px-4">
            <div class="p-4 bg-gray-50 dark:bg-navy-light/30 border border-gray-100 dark:border-white/5 rounded-2xl flex items-center gap-3">
              <img src="${booking.coverImage || 'data:image/svg+xml,<rect width=%22100%22 height=%22100%22 fill=%22%231a1a2e%22/>'}" class="w-12 h-12 object-cover rounded-xl"/>
              <div>
                <h4 class="text-xs font-bold text-gray-500 uppercase">Rate your session at</h4>
                <h3 class="text-sm font-extrabold mt-0.5">${booking.turfName}</h3>
              </div>
            </div>
          </div>

          <!-- Stars Picker -->
          <div class="px-4 text-center space-y-2">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Tap Stars to Rate</label>
            <div class="flex justify-center" id="stars-input-container">
              ${RatingStars.render({ rating: selectedRating, interactive: true, size: 'lg' })}
            </div>
            <span class="text-xs font-extrabold text-amber-500 block pt-1" id="rating-description">Excellent Session!</span>
          </div>

          <!-- Tags Multi Select -->
          <div class="px-4 space-y-2.5">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">What stood out?</label>
            <div class="flex flex-wrap gap-2">
              ${REVIEW_TAGS.map(t => {
                const isSelected = selectedTags.includes(t.key);
                return `
                  <button class="px-3.5 py-1.5 rounded-xl border text-[10px] font-extrabold transition-all btn-press flex items-center gap-1.5
                    ${isSelected 
                      ? 'border-turf-500 bg-turf-500/10 text-turf-500' 
                      : 'border-gray-100 dark:border-white/5 bg-gray-50 dark:bg-navy-light/40 text-gray-600 dark:text-gray-400'}"
                    data-tag-pill="${t.key}">
                    <span>${t.emoji}</span>
                    <span>${t.label}</span>
                  </button>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Comment Textarea -->
          <div class="px-4 space-y-2">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Share your thoughts</label>
            <textarea id="review-comment" rows="4" placeholder="How was the pitch? Was the lighting good? Staff friendly?..." class="w-full px-3.5 py-3 bg-gray-50 dark:bg-navy border border-gray-100 dark:border-white/5 rounded-2xl text-xs text-gray-900 dark:text-white placeholder-gray-600 resize-none">${comment}</textarea>
          </div>

          <!-- Image Uploader -->
          <div class="px-4 space-y-2">
            <label class="text-[10px] font-bold uppercase tracking-wider text-gray-400">Upload Pitch Photos (Max 3)</label>
            <div id="review-photos-uploader"></div>
          </div>

          <!-- Submit CTA -->
          <div class="px-4 pt-4 border-t border-gray-100 dark:border-white/5">
            <button class="w-full py-4 bg-turf-500 hover:bg-turf-600 text-navy font-extrabold rounded-xl text-xs tracking-wider shadow-lg shadow-turf-500/10 btn-press flex items-center justify-center gap-2" id="btn-submit-review" ${loading ? 'disabled' : ''}>
              ${loading ? '<span class="w-4 h-4 border-2 border-navy border-t-transparent rounded-full animate-spin"></span> Posting...' : 'Post Review'}
            </button>
          </div>
        </div>
      `;

      if (window.lucide) window.lucide.createIcons();
      bindEvents();
    };

    const bindEvents = () => {
      // Stars Input Interactive Bindings
      const starContainer = document.getElementById('stars-input-container');
      if (starContainer) {
        RatingStars.attachEvents(starContainer, selectedRating, (newRating) => {
          selectedRating = newRating;
          
          const ratingDescriptions = {
            1: 'Terrible Surface',
            2: 'Below Average',
            3: 'Satisfactory Play',
            4: 'Very Good Pitch',
            5: 'Excellent Session!'
          };
          const desc = document.getElementById('rating-description');
          if (desc) desc.textContent = ratingDescriptions[newRating] || '';
        });
      }

      // Tag selections
      container.querySelectorAll('[data-tag-pill]').forEach(pill => {
        pill.onclick = () => {
          const tagKey = pill.getAttribute('data-tag-pill');
          if (selectedTags.includes(tagKey)) {
            selectedTags = selectedTags.filter(k => k !== tagKey);
          } else {
            selectedTags.push(tagKey);
          }
          renderHtml();
        };
      });

      // Comment input binding
      const commentArea = document.getElementById('review-comment');
      if (commentArea) {
        commentArea.oninput = (e) => comment = e.target.value;
      }

      // Setup Image Uploader
      const uploaderDiv = document.getElementById('review-photos-uploader');
      if (uploaderDiv && window.ImageUploader) {
        uploaderDiv.innerHTML = ImageUploader.render();
        ImageUploader.attachEvents(uploaderDiv, (files) => {
          uploadFiles = files.slice(0, 3);
        });
      }

      // Submit Review
      const submitBtn = document.getElementById('btn-submit-review');
      if (submitBtn) {
        submitBtn.onclick = submitReview;
      }
    };

    loadBooking();

    return () => {};
  }
};

export default ReviewPage.render;
