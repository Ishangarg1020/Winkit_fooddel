const roleMiddleware = (requiredRoles = []) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated"
      });
    }

    const userRole = req.user.role || "customer";

    if (requiredRoles.length > 0 && !requiredRoles.includes(userRole)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Required role(s): ${requiredRoles.join(", ")}`
      });
    }

    next();
  };
};

const adminOnly = roleMiddleware(["admin"]);
const customerOnly = roleMiddleware(["customer"]);
const adminOrCustomer = roleMiddleware(["admin", "customer"]);

module.exports = {
  roleMiddleware,
  adminOnly,
  customerOnly,
  adminOrCustomer
};
