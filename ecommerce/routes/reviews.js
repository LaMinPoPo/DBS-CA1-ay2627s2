
const express = require("express");
const router = express.Router();

const reviewController = require("../controllers/reviewController");
const { verifyToken } = require("../middleware/auth");

// Create a review
router.post("/create", verifyToken, reviewController.createReview);

// Retrieve all reviews belonging to the authenticated member
router.get("/retrieve/all", verifyToken, reviewController.getReviews);

// Update a review
router.put("/update/:id", verifyToken, reviewController.updateReview);

// Delete a review
router.delete("/delete/:id", verifyToken, reviewController.deleteReview);

module.exports = router;
