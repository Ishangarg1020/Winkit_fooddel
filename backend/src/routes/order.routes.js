const express = require("express");
const router = express.Router();
const orderController = require("../controllers/order.controller");
const authMiddleware = require("../middleware/auth.middleware");
const { adminOnly, customerOnly } = require("../middleware/role.middleware");

// ============ CUSTOMER ROUTES ============

// Customer - Create order
router.post(
  "/",
  authMiddleware,
  customerOnly,
  orderController.createOrder
);

// Customer - Get their orders
router.get(
  "/my-orders",
  authMiddleware,
  customerOnly,
  orderController.getMyOrders
);

// Customer - Get single order details
router.get(
  "/:orderId",
  authMiddleware,
  orderController.getOrderById
);

// Customer - Cancel order
router.patch(
  "/:orderId/cancel",
  authMiddleware,
  customerOnly,
  orderController.cancelOrder
);

// ============ ADMIN ROUTES ============

// Admin - Get all orders
router.get(
  "/admin/all-orders",
  authMiddleware,
  adminOnly,
  orderController.getAllOrders
);

// Admin - Update order status
router.patch(
  "/:orderId/status",
  authMiddleware,
  adminOnly,
  orderController.updateOrderStatus
);

// Admin - Assign order
router.patch(
  "/:orderId/assign",
  authMiddleware,
  adminOnly,
  orderController.assignOrder
);

// Admin - Get analytics
router.get(
  "/admin/analytics",
  authMiddleware,
  adminOnly,
  orderController.getOrderAnalytics
);

// Admin - Delete order
router.delete(
  "/:orderId",
  authMiddleware,
  adminOnly,
  orderController.deleteOrder
);

module.exports = router;
