const Order = require("../models/order.model");
const User = require("../models/user.model");
const FoodItem = require("../models/fooditem.model");

// ============ CUSTOMER ENDPOINTS ============

// Create a new order (Customer)
exports.createOrder = async (req, res) => {
  try {
    const { items, deliveryAddress, paymentMethod, notes } = req.body;
    const customerId = req.user.id;

    // Validate items
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Order must contain at least one item"
      });
    }

    // Validate delivery address
    if (!deliveryAddress || !deliveryAddress.street || !deliveryAddress.city) {
      return res.status(400).json({
        success: false,
        message: "Valid delivery address is required"
      });
    }

    // Calculate total and fetch food item details
    let totalAmount = 0;
    const processedItems = [];

    for (const item of items) {
      const foodItem = await FoodItem.findById(item.foodItemId);
      if (!foodItem) {
        return res.status(404).json({
          success: false,
          message: `Food item ${item.foodItemId} not found`
        });
      }

      const subtotal = foodItem.price * item.quantity;
      totalAmount += subtotal;

      processedItems.push({
        foodItemId: item.foodItemId,
        name: foodItem.name,
        price: foodItem.price,
        quantity: item.quantity,
        subtotal: subtotal
      });
    }

    // Create order
    const order = new Order({
      customerId,
      items: processedItems,
      totalAmount,
      deliveryAddress,
      paymentMethod: paymentMethod || "cash",
      notes
    });

    await order.save();
    await order.populate("customerId", "name email phone");
    await order.populate("items.foodItemId");

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      data: order
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({
      success: false,
      message: "Error creating order",
      error: error.message
    });
  }
};

// Get customer's orders
exports.getMyOrders = async (req, res) => {
  try {
    const customerId = req.user.id;

    const orders = await Order.find({ customerId })
      .populate("customerId", "name email phone")
      .populate("items.foodItemId")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: orders
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message
    });
  }
};

// Get single order details
exports.getOrderById = async (req, res) => {
  try {
    const { orderId } = req.params;
    const customerId = req.user.id;

    const order = await Order.findById(orderId)
      .populate("customerId", "name email phone address")
      .populate("items.foodItemId")
      .populate("assignedTo", "name email phone");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    // Customer can only see their own orders
    if (order.customerId._id.toString() !== customerId && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view this order"
      });
    }

    res.json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error("Error fetching order:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching order",
      error: error.message
    });
  }
};

// Cancel order (Customer - only if pending)
exports.cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const customerId = req.user.id;

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    // Customer can only cancel their own orders
    if (order.customerId.toString() !== customerId) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to cancel this order"
      });
    }

    // Can only cancel pending orders
    if (order.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel order with status: ${order.status}`
      });
    }

    order.status = "cancelled";
    await order.save();

    res.json({
      success: true,
      message: "Order cancelled successfully",
      data: order
    });
  } catch (error) {
    console.error("Error cancelling order:", error);
    res.status(500).json({
      success: false,
      message: "Error cancelling order",
      error: error.message
    });
  }
};

// ============ ADMIN ENDPOINTS ============

// Get all orders (Admin)
exports.getAllOrders = async (req, res) => {
  try {
    const { status, sortBy = "createdAt" } = req.query;

    const query = status ? { status } : {};

    const orders = await Order.find(query)
      .populate("customerId", "name email phone address")
      .populate("items.foodItemId")
      .populate("assignedTo", "name email")
      .sort({ [sortBy]: -1 });

    res.json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error("Error fetching orders:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching orders",
      error: error.message
    });
  }
};

// Update order status (Admin)
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, estimatedDeliveryTime } = req.body;

    const validStatuses = ["pending", "confirmed", "preparing", "ready", "on_the_way", "delivered", "cancelled"];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Must be one of: ${validStatuses.join(", ")}`
      });
    }

    const order = await Order.findByIdAndUpdate(
      orderId,
      {
        status,
        ...(estimatedDeliveryTime && { estimatedDeliveryTime }),
        assignedTo: req.user.id
      },
      { new: true, runValidators: true }
    )
      .populate("customerId", "name email phone")
      .populate("items.foodItemId")
      .populate("assignedTo", "name email");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    res.json({
      success: true,
      message: "Order status updated successfully",
      data: order
    });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({
      success: false,
      message: "Error updating order status",
      error: error.message
    });
  }
};

// Assign order to admin (Admin)
exports.assignOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const adminId = req.user.id;

    const order = await Order.findByIdAndUpdate(
      orderId,
      { assignedTo: adminId },
      { new: true, runValidators: true }
    )
      .populate("customerId", "name email phone")
      .populate("items.foodItemId")
      .populate("assignedTo", "name email");

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    res.json({
      success: true,
      message: "Order assigned successfully",
      data: order
    });
  } catch (error) {
    console.error("Error assigning order:", error);
    res.status(500).json({
      success: false,
      message: "Error assigning order",
      error: error.message
    });
  }
};

// Get order analytics (Admin)
exports.getOrderAnalytics = async (req, res) => {
  try {
    const totalOrders = await Order.countDocuments();
    const pendingOrders = await Order.countDocuments({ status: "pending" });
    const completedOrders = await Order.countDocuments({ status: "delivered" });
    const cancelledOrders = await Order.countDocuments({ status: "cancelled" });

    const totalRevenue = await Order.aggregate([
      { $group: { _id: null, total: { $sum: "$totalAmount" } } }
    ]);

    const revenueByStatus = await Order.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 }, revenue: { $sum: "$totalAmount" } } }
    ]);

    res.json({
      success: true,
      data: {
        totalOrders,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        revenueByStatus
      }
    });
  } catch (error) {
    console.error("Error fetching analytics:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching analytics",
      error: error.message
    });
  }
};

// Delete order (Admin only)
exports.deleteOrder = async (req, res) => {
  try {
    const { orderId } = req.params;

    const order = await Order.findByIdAndDelete(orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Order not found"
      });
    }

    res.json({
      success: true,
      message: "Order deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting order:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting order",
      error: error.message
    });
  }
};
