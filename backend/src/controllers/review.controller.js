const Review = require('../models/review.model');
const Order = require('../models/order.model');
const { getIO, broadcastAll, emitToAdmins } = require('../config/socket');

// Add Review
exports.addReview = async (req, res) => {
    try {
        const { orderId, rating, comment, foodQuality, deliveryQuality, packaging } = req.body;

        // Validate order exists and belongs to customer
        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }

        if (order.customerId.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Not authorized to review this order' });
        }

        // Check if review already exists
        const existingReview = await Review.findOne({ orderId });
        if (existingReview) {
            return res.status(400).json({ message: 'Review already exists for this order' });
        }

        const review = new Review({
            orderId,
            customerId: req.user.id,
            customerName: req.user.name,
            rating,
            comment,
            foodQuality: foodQuality || rating,
            deliveryQuality: deliveryQuality || rating,
            packaging: packaging || rating
        });

        await review.save();

        // Broadcast to admins
        emitToAdmins('new_review', {
            reviewId: review._id,
            orderId,
            customerName: review.customerName,
            rating,
            comment
        });

        res.status(201).json({
            success: true,
            message: 'Review added successfully',
            data: review
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get Reviews for an Order
exports.getOrderReviews = async (req, res) => {
    try {
        const { orderId } = req.params;

        const reviews = await Review.find({ orderId })
            .populate('customerId', 'name profilePic');

        res.json({
            success: true,
            data: reviews
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get Customer's Reviews
exports.getMyReviews = async (req, res) => {
    try {
        const reviews = await Review.find({ customerId: req.user.id })
            .populate('orderId')
            .sort({ createdAt: -1 });

        res.json({
            success: true,
            data: reviews
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get All Reviews (Admin)
exports.getAllReviews = async (req, res) => {
    try {
        const { rating, page = 1, limit = 20 } = req.query;

        let query = {};
        if (rating) {
            query.rating = { $gte: parseInt(rating) };
        }

        const reviews = await Review.find(query)
            .populate('customerId', 'name profilePic')
            .populate('orderId', '_id totalAmount')
            .sort({ createdAt: -1 })
            .limit(limit * 1)
            .skip((page - 1) * limit);

        const total = await Review.countDocuments(query);

        res.json({
            success: true,
            data: reviews,
            pagination: {
                total,
                pages: Math.ceil(total / limit),
                currentPage: page
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Get Review Statistics (Admin)
exports.getReviewStats = async (req, res) => {
    try {
        const stats = await Review.aggregate([
            {
                $group: {
                    _id: null,
                    totalReviews: { $sum: 1 },
                    averageRating: { $avg: '$rating' },
                    averageFoodQuality: { $avg: '$foodQuality' },
                    averageDeliveryQuality: { $avg: '$deliveryQuality' },
                    averagePackaging: { $avg: '$packaging' },
                    ratingDistribution: {
                        $push: {
                            rating: '$rating',
                            count: 1
                        }
                    }
                }
            }
        ]);

        // Count by rating
        const ratingCounts = await Review.aggregate([
            {
                $group: {
                    _id: '$rating',
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { _id: 1 }
            }
        ]);

        res.json({
            success: true,
            data: {
                totalReviews: stats[0]?.totalReviews || 0,
                averageRating: (stats[0]?.averageRating || 0).toFixed(1),
                averageFoodQuality: (stats[0]?.averageFoodQuality || 0).toFixed(1),
                averageDeliveryQuality: (stats[0]?.averageDeliveryQuality || 0).toFixed(1),
                averagePackaging: (stats[0]?.averagePackaging || 0).toFixed(1),
                ratingCounts: ratingCounts.reduce((acc, item) => {
                    acc[item._id] = item.count;
                    return acc;
                }, {})
            }
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Delete Review (Admin only)
exports.deleteReview = async (req, res) => {
    try {
        const { reviewId } = req.params;

        const review = await Review.findByIdAndDelete(reviewId);
        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }

        res.json({
            success: true,
            message: 'Review deleted successfully'
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Update Review (Customer only)
exports.updateReview = async (req, res) => {
    try {
        const { reviewId } = req.params;
        const { rating, comment, foodQuality, deliveryQuality, packaging } = req.body;

        const review = await Review.findById(reviewId);
        if (!review) {
            return res.status(404).json({ message: 'Review not found' });
        }

        if (review.customerId.toString() !== req.user.id) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        review.rating = rating || review.rating;
        review.comment = comment || review.comment;
        review.foodQuality = foodQuality || review.foodQuality;
        review.deliveryQuality = deliveryQuality || review.deliveryQuality;
        review.packaging = packaging || review.packaging;
        review.updatedAt = Date.now();

        await review.save();

        res.json({
            success: true,
            message: 'Review updated successfully',
            data: review
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};
