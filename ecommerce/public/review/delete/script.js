// Implement the code to delete a review and its associated comments

// Initialise the review deletion page after the HTML document has loaded.
document.addEventListener("DOMContentLoaded", () => {
    // Retrieve the JWT token to check whether the member is authenticated.
    const token = localStorage.getItem("token");

    // Redirect unauthenticated members to the login page.
    if (!token) {
        window.location.href = "/auth/login";
        return;
    }

    // Display the currently logged-in member's username in the navbar.
    const username = localStorage.getItem("username") || "User";
    document.getElementById("navUsername").textContent = username;

    // Retrieve the selected review and display its existing information.
    loadReview();

    // Register the form submission event to handle review deletion.
    document.getElementById("deleteReviewForm")
        .addEventListener("submit", deleteReview);
});


// Retrieve review ID from URL
// Extract the selected review ID from the URL query parameters.
// This identifies which review the member intends to delete.
function getReviewId() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id");
}


// Display read-only star rating
// Represent the existing numerical rating using filled and empty stars
// without allowing the member to modify the rating.
function displayStarRating(rating) {
    // Map each numerical rating to its corresponding description.
    const ratingLabels = {
        1: "Very Poor",
        2: "Poor",
        3: "Average",
        4: "Good",
        5: "Excellent"
    };

    // Generate filled stars according to the existing rating
    // and empty stars for the remaining rating positions.
    document.getElementById("ratingStars").textContent =
        "★".repeat(rating) + "☆".repeat(5 - rating);

    // Display the numerical rating together with its descriptive label.
    document.getElementById("ratingText").textContent =
        `${rating}/5 - ${ratingLabels[rating]}`;
}


// Retrieve existing review information
// Retrieve the authenticated member's reviews and identify the
// selected review before allowing the deletion operation.
async function loadReview() {
    // Retrieve the authentication token, selected review ID
    // and deletion submission button.
    const token = localStorage.getItem("token");
    const reviewId = getReviewId();
    const submitBtn = document.getElementById("submitBtn");

    // Prevent deletion until the selected review has been retrieved.
    submitBtn.disabled = true;

    // Handle cases where no review ID is provided in the URL.
    if (!reviewId) {
        showMessage("No review ID was provided.", "error");
        return;
    }

    try {
        // Reuse the existing review retrieval API to obtain all reviews
        // belonging to the authenticated member.
        // This avoids creating an additional single-review endpoint.
        //
        // The backend calls the PostgreSQL get_reviews function
        // to retrieve reviews associated with the authenticated member.
        const res = await fetch("/api/review/retrieve/all", {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        // Redirect the member to the login page if authentication
        // or authorisation fails.
        if (res.status === 401 || res.status === 403) {
            logout();
            return;
        }

        // Parse the JSON response containing review records
        // or error information returned by the API.
        const data = await res.json();

        // Display unsuccessful API responses and database validation errors.
        if (!res.ok || !data.success) {
            showMessage(
                data.message || "Unable to retrieve reviews.",
                "error"
            );
            return;
        }

        // Find the selected review
        // Search the authenticated member's retrieved reviews
        // for a review ID matching the URL parameter.
        // Convert the retrieved ID to a string for consistent comparison.
        const review = data.reviews.find(
            item => String(item.reviewId) === reviewId
        );

        // Reject the operation if the selected review cannot be found
        // among the authenticated member's reviews.
        //
        // This frontend check improves usability but does not replace
        // the ownership validation performed by the database function.
        if (!review) {
            showMessage(
                "Review does not exist or does not belong to you.",
                "error"
            );
            return;
        }

        // Populate read-only review information
        // Display the existing review details so the member can confirm
        // which review will be permanently deleted.
        document.getElementById("reviewId").value =
            review.reviewId;

        document.getElementById("productName").value =
            review.productName;

        document.getElementById("reviewText").value =
            review.reviewText;

        // Display the existing rating using the read-only star interface.
        displayStarRating(Number(review.rating));

        // Enable deletion after successful retrieval
        // Allow submission only after the selected review has been found
        // and its information has been displayed.
        submitBtn.disabled = false;

    } catch (err) {
        // Handle unexpected errors during review retrieval,
        // such as network failures.
        console.error("Error retrieving review:", err);
        showMessage("Cannot connect to server.", "error");
    }
}


// Delete selected review
// Submit an authenticated deletion request for the selected review.
async function deleteReview(event) {
    // Prevent the default form submission from reloading the page.
    event.preventDefault();

    // Retrieve the JWT token, selected review ID and submission button.
    const token = localStorage.getItem("token");
    const reviewId = getReviewId();
    const submitBtn = document.getElementById("submitBtn");

    // Prevent deletion when the button is disabled,
    // including while another deletion request is being processed.
    if (submitBtn.disabled) {
        return;
    }

    // Disable the submission button to prevent repeated deletion requests
    // and inform the member that the operation is in progress.
    submitBtn.disabled = true;
    submitBtn.textContent = "Deleting...";

    // Track whether the review has been successfully deleted.
    // This determines whether the submission button should be re-enabled.
    let reviewDeleted = false;

    try {
        // Send an authenticated DELETE request containing the review ID
        // in the API endpoint URL.
        // Encode the review ID before inserting it into the URL.
        //
        // The backend obtains the authenticated member's identity
        // from the JWT rather than accepting a member ID from the client.
        //
        // The PostgreSQL delete_review function validates review existence
        // and ownership before allowing the deletion.
        // Associated comments and nested replies are automatically
        // removed through the database's ON DELETE CASCADE constraints.
        const res = await fetch(
            `/api/review/delete/${encodeURIComponent(reviewId)}`,
            {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        // Redirect the member to the login page if authentication fails.
        if (res.status === 401) {
            logout();
            return;
        }

        // Parse the JSON response returned by the review deletion API.
        const data = await res.json();

        // Display unsuccessful API responses and database validation errors,
        // including review existence or ownership violations.
        if (!res.ok || !data.success) {
            showMessage(
                data.message || "Unable to delete review.",
                "error"
            );
            return;
        }

        // Mark the deletion as successful to prevent the submission
        // button from being re-enabled before page redirection.
        reviewDeleted = true;

        // Display confirmation that the review has been deleted successfully.
        showMessage(
            data.message || "Review deleted successfully.",
            "success"
        );

        // Redirect the member to the My Reviews page after one second.
        // The delay allows the member to read the success message
        // before returning to the updated review list.
        setTimeout(() => {
            window.location.href = "/review/retrieve/all";
        }, 1000);

    } catch (err) {
        // Handle unexpected errors during review deletion,
        // such as network failures.
        console.error("Error deleting review:", err);
        showMessage("Cannot connect to server.", "error");

    } finally {
        // Re-enable the deletion button only if the operation
        // has not completed successfully, allowing the member to retry.
        // Keep the button disabled after successful deletion
        // to prevent repeated requests while awaiting redirection.
        if (!reviewDeleted) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Delete Review";
        }
    }
}


// Display success or error messages
// Provide a reusable function for displaying feedback
// throughout the review deletion page.
function showMessage(message, type) {
    const msgEl = document.getElementById("message");

    // Use textContent to display feedback safely without interpreting
    // the message as executable HTML or JavaScript.
    msgEl.textContent = message;

    // Apply the appropriate CSS class according to the message type.
    // Replacing the class name also removes the initial hidden class.
    msgEl.className = `message ${type}`;
}


// Logout
function logout() {
    // Remove authentication and member information from localStorage.
    localStorage.removeItem("token");
    localStorage.removeItem("memberId");
    localStorage.removeItem("username");
    localStorage.removeItem("role");

    // Redirect the member to the login page after clearing session information.
    window.location.href = "/auth/login";
}