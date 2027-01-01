const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/review.controller');
const authMiddleware = require('../middleware/auth.middleware');
const { customerOnly, adminOnly } = require('../middleware/role.middleware');

// Customer Routes
router.post('/add', authMiddleware, customerOnly, reviewController.addReview);
router.get('/my-reviews', authMiddleware, customerOnly, reviewController.getMyReviews);
router.put('/:reviewId', authMiddleware, customerOnly, reviewController.updateReview);
router.get('/order/:orderId', reviewController.getOrderReviews);

// Admin Routes
router.get('/admin/all', authMiddleware, adminOnly, reviewController.getAllReviews);
router.get('/admin/stats', authMiddleware, adminOnly, reviewController.getReviewStats);
router.delete('/:reviewId', authMiddleware, adminOnly, reviewController.deleteReview);

module.exports = router;
