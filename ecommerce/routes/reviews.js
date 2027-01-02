// Initialise the Express router for review operations.
const express = require("express");
const router = express.Router();

// Import the review controller and JWT authentication middleware.
const reviewController = require("../controllers/reviewController");
const { verifyToken } = require("../middleware/auth");

// Create a review
// Validate purchase eligibility and prevent duplicate reviews through create_review().
router.post("/create", verifyToken, reviewController.createReview);

// Retrieve all reviews belonging to the authenticated member
// Use get_reviews() to retrieve only the member's own reviews.
router.get("/retrieve/all", verifyToken, reviewController.getReviews);

// Update a review
// Validate ownership, rating and review text through update_review().
router.put("/update/:id", verifyToken, reviewController.updateReview);

// Delete a review
// Enforce ownership through delete_review() and cascade deletion of associated comments.
router.delete("/delete/:id", verifyToken, reviewController.deleteReview);

// Retrieve eligible purchases for review creation
// Use get_eligible_purchases() to retrieve completed purchases not yet reviewed.
router.get("/eligible-purchases", verifyToken, reviewController.getEligiblePurchases);

// Export the router for registration under /api/review in app.js.
module.exports = router;