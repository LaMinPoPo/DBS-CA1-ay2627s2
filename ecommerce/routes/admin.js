// Import Express and create a router for administrator-related endpoints.
const express = require("express");
const router = express.Router();

// Import the admin controller responsible for handling
// sales order summary requests.
const adminController = require("../controllers/adminController");

// Reuse the existing authentication and authorisation middleware
// to restrict access to authenticated administrators.
const { verifyToken, verifyAdmin } = require("../middleware/auth");

// Retrieve sales order summary (admin only)
// Define a GET endpoint for retrieving filtered, sorted
// and aggregated sales order information.
//
// Middleware is executed in the following order:
// 1. verifyToken validates the JWT and identifies the authenticated member.
// 2. verifyAdmin checks whether the authenticated member has the admin role.
// 3. getSaleOrderSummary processes the request only after both checks pass.
//
// The controller passes the requested filters and sorting option
// to the admin model, which calls the PostgreSQL
// get_sale_order_summary function.
router.get(
    "/dashboard/salesOrderSummary",
    verifyToken,
    verifyAdmin,
    adminController.getSaleOrderSummary
);

// Export the router so that it can be registered in app.js
// under the /api/admin route prefix.
module.exports = router;