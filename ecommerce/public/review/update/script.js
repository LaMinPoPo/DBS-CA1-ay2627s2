// Implement the review update functionality

// Initialise the review update page after the HTML document has loaded.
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

    // Initialise the interactive star rating and retrieve
    // the selected review's existing information.
    initializeStarRating();
    loadReview();

    // Register the form submission event to handle review updates.
    document.getElementById("updateReviewForm")
        .addEventListener("submit", updateReview);
});

// Retrieve review ID from URL
// Extract the selected review ID from the URL query parameters.
// This identifies which existing review the member intends to update.
function getReviewId() {
    const params = new URLSearchParams(window.location.search);
    return params.get("id");
}

// Initialize clickable star rating
// Register event listeners for the five rating radio buttons
// to update the star display whenever the selected rating changes.
function initializeStarRating() {
    // Retrieve all radio buttons belonging to the rating group.
    const stars = document.querySelectorAll('input[name="rating"]');

    // Attach a change event listener to each rating option.
    stars.forEach(star => {
        star.addEventListener("change", () => {
            // Convert the selected radio button value to a number
            // before updating the visual star rating.
            displayStarRating(Number(star.value));
        });
    });
}

// Display selected star rating
// Synchronise the selected radio button, highlighted stars
// and descriptive rating text with the supplied rating value.
//
// This function is used both when loading the existing review
// and when the member selects a different rating.
function displayStarRating(rating) {
    const stars = document.querySelectorAll('input[name="rating"]');

    // Map each numerical rating to its corresponding description.
    const ratingLabels = {
        1: "Very Poor",
        2: "Poor",
        3: "Average",
        4: "Good",
        5: "Excellent"
    };

    // Iterate through all five rating options to update their states.
    stars.forEach(star => {
        const starValue = Number(star.value);

        // Select only the radio button matching the supplied rating.
        star.checked = starValue === rating;

        // Retrieve the star label associated with the radio button.
        const label = document.querySelector(
            `label[for="${star.id}"]`
        );

        // Apply the selected CSS class to all stars whose values
        // are less than or equal to the selected rating.
        // Remove the class from stars above the selected rating.
        label.classList.toggle(
            "selected",
            starValue <= rating
        );
    });

    // Display the numerical rating together with its descriptive label.
    document.getElementById("ratingText").textContent =
        `${rating}/5 - ${ratingLabels[rating]}`;
}

// Retrieve existing review information
// Retrieve the authenticated member's reviews and identify
// the selected review before allowing any modifications.
async function loadReview() {
    // Retrieve the authentication token, selected review ID
    // and update submission button.
    const token = localStorage.getItem("token");
    const reviewId = getReviewId();
    const submitBtn = document.getElementById("submitBtn");

    // Prevent submission until the selected review has been retrieved.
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

        // Prevent normal form submission if the selected review
        // cannot be found among the authenticated member's reviews.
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

        // Populate existing review information
        // Display the original review ID and associated product name
        // in their read-only form fields.
        document.getElementById("reviewId").value =
            review.reviewId;

        document.getElementById("productName").value =
            review.productName;

        // Populate the editable textarea with the existing review text
        // so that the member can modify the original content.
        document.getElementById("reviewText").value =
            review.reviewText;

        // Display existing star rating
        // Initialise the selected radio button, highlighted stars
        // and descriptive rating text using the existing review rating.
        displayStarRating(Number(review.rating));

        // Enable submission only after the selected review
        // has been successfully retrieved and displayed.
        submitBtn.disabled = false;

    } catch (err) {
        // Handle unexpected errors during review retrieval,
        // such as network failures.
        console.error("Error retrieving review:", err);
        showMessage("Cannot connect to server.", "error");
    }
}

// Submit updated review
// Submit an authenticated update request containing
// the modified rating and review text.
async function updateReview(event) {
    // Prevent the default form submission from reloading the page.
    event.preventDefault();

    // Retrieve the JWT token, selected review ID and submission button.
    const token = localStorage.getItem("token");
    const reviewId = getReviewId();
    const submitBtn = document.getElementById("submitBtn");

    // Prevent submission when the button is disabled,
    // including while another update request is being processed.
    if (submitBtn.disabled) {
        return;
    }

    // Retrieve the currently selected rating radio button.
    const selectedStar = document.querySelector(
        'input[name="rating"]:checked'
    );

    // Convert the selected rating to a number.
    // Use null if no rating has been selected so that the backend
    // can handle the missing value through database validation.
    const rating = selectedStar
        ? Number(selectedStar.value)
        : null;

    // Retrieve the modified review text from the editable textarea.
    const reviewText =
        document.getElementById("reviewText").value;

    // Disable the submission button to prevent repeated update requests
    // and inform the member that the operation is in progress.
    submitBtn.disabled = true;
    submitBtn.textContent = "Updating...";

    // Track whether the review has been successfully updated.
    // This determines whether the submission button should be re-enabled.
    let reviewUpdated = false;

    try {
        // Send an authenticated PUT request containing the selected
        // review ID in the API endpoint URL.
        // Encode the review ID before inserting it into the URL.
        //
        // Submit only the modified rating and review text as JSON.
        // The original product and purchase associations remain unchanged.
        //
        // The backend obtains the authenticated member's identity
        // from the JWT rather than accepting a member ID from the client.
        //
        // The PostgreSQL update_review function validates review existence,
        // ownership, rating range and review text before saving changes.
        // The database also updates the review's last modified timestamp.
        const res = await fetch(
            `/api/review/update/${encodeURIComponent(reviewId)}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({
                    rating,
                    reviewText
                })
            }
        );

        // Redirect the member to the login page if authentication fails.
        if (res.status === 401) {
            logout();
            return;
        }

        // Parse the JSON response returned by the review update API.
        const data = await res.json();

        // Display unsuccessful API responses and database validation errors,
        // including invalid ratings, empty review text
        // or review ownership violations.
        if (!res.ok || !data.success) {
            showMessage(
                data.message || "Unable to update review.",
                "error"
            );
            return;
        }

        // Mark the update as successful to prevent the submission
        // button from being re-enabled before page redirection.
        reviewUpdated = true;

        // Display confirmation that the review has been updated successfully.
        showMessage(
            data.message || "Review updated successfully.",
            "success"
        );

        // Redirect the member to the My Reviews page after one second.
        // The delay allows the member to read the success message
        // before returning to the updated review list.
        setTimeout(() => {
            window.location.href = "/review/retrieve/all";
        }, 1000);

    } catch (err) {
        // Handle unexpected errors during review modification,
        // such as network failures.
        console.error("Error updating review:", err);
        showMessage("Cannot connect to server.", "error");

    } finally {
        // Re-enable the submission button only if the update operation
        // has not completed successfully, allowing the member to retry.
        // Keep the button disabled after a successful update
        // to prevent repeated requests while awaiting redirection.
        if (!reviewUpdated) {
            submitBtn.disabled = false;
            submitBtn.textContent = "Update Review";
        }
    }
}

// Display success or error messages
// Provide a reusable function for displaying feedback
// throughout the review update page.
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