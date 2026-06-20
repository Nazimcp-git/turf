// ─── Review & Rating Service ──────────────────────────────────────────────────
import { dbGet, dbSet, dbUpdate, dbPush, generateKey } from '../config/firebase.js';

export const reviewService = {
  /** Submit a review for a turf */
  async submitReview(turfId, { userId, userName, userAvatar = '', rating, comment, tags = [], photos = [] }) {
    const reviewId = generateKey(`reviews/${turfId}`);
    const review = {
      id: reviewId,
      userId,
      userName,
      userAvatar,
      rating: Number(rating),
      comment,
      tags,
      photos,
      helpfulCount: 0,
      createdAt: firebase.database.ServerValue.TIMESTAMP
    };

    await dbSet(`reviews/${turfId}/${reviewId}`, review);
    
    // Recalculate average rating & review count for the turf
    await this.recalculateTurfRating(turfId);

    return reviewId;
  },

  /** Fetch reviews for a specific turf */
  async getReviews(turfId) {
    const reviewsMap = await dbGet(`reviews/${turfId}`) || {};
    return Object.values(reviewsMap).sort((a, b) => b.createdAt - a.createdAt);
  },

  /** Owner: Reply to a review */
  async addOwnerReply(turfId, reviewId, replyText) {
    const path = `reviews/${turfId}/${reviewId}/reply`;
    return dbSet(path, {
      text: replyText,
      createdAt: firebase.database.ServerValue.TIMESTAMP
    });
  },

  /** Increment helpful count of a review */
  async markHelpful(turfId, reviewId) {
    const helpfulPath = `reviews/${turfId}/${reviewId}/helpfulCount`;
    const currentCount = await dbGet(helpfulPath) || 0;
    return dbSet(helpfulPath, currentCount + 1);
  },

  /** Recalculate rating and reviewCount in db and search index */
  async recalculateTurfRating(turfId) {
    const reviewsMap = await dbGet(`reviews/${turfId}`) || {};
    const reviewsList = Object.values(reviewsMap);
    
    const count = reviewsList.length;
    const sum = reviewsList.reduce((acc, r) => acc + (r.rating || 0), 0);
    const avgRating = count > 0 ? Number((sum / count).toFixed(1)) : 0;

    await dbUpdate(`turfs/${turfId}`, {
      rating: avgRating,
      reviewCount: count
    });

    await dbUpdate(`search_index/${turfId}`, {
      rating: avgRating,
      reviewCount: count
    });
  }
};

export default reviewService;
