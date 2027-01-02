// Create a review for an eligible completed purchase

// Initialise the review creation page after the HTML document has loaded.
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

  // Retrieve eligible purchases and initialise the interactive star rating.
  loadEligiblePurchases();
  initializeStarRating();

  // Register the form submission event to handle review creation.
  document
    .getElementById("createReviewForm")
    .addEventListener("submit", createReview);
});

// Retrieve eligible purchases
// Retrieve completed purchases belonging to the authenticated member
// that have not already been reviewed.
async function loadEligiblePurchases() {
  // Retrieve the authentication token and relevant form elements.
  const token = localStorage.getItem("token");
  const purchaseSelect = document.getElementById("saleOrderItemId");
  const submitBtn = document.getElementById("submitBtn");

  // Prevent review submission while eligible purchases are being retrieved.
  submitBtn.disabled = true;

  try {
    // Send an authenticated GET request to retrieve eligible purchases.
    // The backend calls the PostgreSQL get_eligible_purchases function
    // to determine which purchases are available for review.
    const res = await fetch("/api/review/eligible-purchases", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    // Redirect the member to the login page if authentication
    // or authorisation fails.
    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    // Parse the eligible purchase records or error information
    // returned by the API.
    const data = await res.json();

    // Handle unsuccessful API responses and database validation errors.
    if (!res.ok || !data.success) {
      purchaseSelect.replaceChildren(
        new Option("Unable to load purchases", ""),
      );

      showMessage(data.message || "Unable to retrieve purchases.", "error");
      return;
    }

    // Remove the existing loading placeholder from the dropdown.
    purchaseSelect.replaceChildren();

    // Handle members who have no eligible purchases available for review.
    // Keep the submission button disabled to prevent review creation.
    if (data.purchases.length === 0) {
      purchaseSelect.add(new Option("No eligible purchases available", ""));

      showMessage(
        "You have no completed purchases available for review.",
        "info",
      );

      return;
    }

    // Add a default placeholder prompting the member to select a purchase.
    purchaseSelect.add(new Option("Select a completed purchase", ""));

    // Populate the dropdown with the retrieved eligible purchases.
    for (const purchase of data.purchases) {
      // Extract the date portion of the order timestamp.
      const orderDate = purchase.orderDatetime.slice(0, 10);

      const option = document.createElement("option");

      // Use the unique sale order item ID rather than the product ID.
      // This allows members to review the same product again when
      // it has been purchased on a separate eligible occasion.
      option.value = purchase.saleOrderItemId;

      // Display the product name, order ID, order date and quantity
      // to help members distinguish between separate purchases.
      // Use textContent to prevent retrieved values from being
      // interpreted as executable HTML or JavaScript.
      option.textContent = `${purchase.productName} - Order #${purchase.saleOrderId} - ${orderDate} - Qty: ${purchase.quantity}`;

      purchaseSelect.appendChild(option);
    }

    // Enable review submission once eligible purchases are available.
    submitBtn.disabled = false;
  } catch (err) {
    // Handle unexpected errors such as network or server failures.
    console.error("Error retrieving purchases:", err);

    // Replace the dropdown contents with an appropriate error placeholder.
    purchaseSelect.replaceChildren(new Option("Unable to load purchases", ""));

    showMessage("Cannot connect to server.", "error");
  }
}

// Initialize clickable star rating
// Allow members to select a numerical rating through an interactive
// five-star interface and display the corresponding rating description.
function initializeStarRating() {
  // Retrieve all radio buttons belonging to the rating group.
  const stars = document.querySelectorAll('input[name="rating"]');

  // Retrieve the element used to display the selected rating description.
  const ratingText = document.getElementById("ratingText");

  // Map each numerical rating to a descriptive label.
  const ratingLabels = {
    1: "Very Poor",
    2: "Poor",
    3: "Average",
    4: "Good",
    5: "Excellent",
  };

  // Register a change event for each rating option.
  stars.forEach((star) => {
    star.addEventListener("change", () => {
      // Convert the selected radio button value into a numerical rating.
      const selectedRating = Number(star.value);

      // Highlight all stars up to the selected rating
      stars.forEach((item) => {
        // Locate the star label associated with the radio button.
        const label = document.querySelector(`label[for="${item.id}"]`);

        // Apply the selected CSS class to stars whose values are
        // less than or equal to the chosen rating.
        // Remove the class from stars above the selected rating.
        label.classList.toggle(
          "selected",
          Number(item.value) <= selectedRating,
        );
      });

      // Display the selected rating description
      ratingText.textContent = `${selectedRating}/5 - ${ratingLabels[selectedRating]}`;
    });
  });
}

// Submit a new review
// Collect the selected purchase, rating and review text,
// then submit the information to the review creation API.
async function createReview(e) {
  // Prevent the default form submission from reloading the page.
  e.preventDefault();

  // Retrieve the JWT token and submission button.
  const token = localStorage.getItem("token");
  const submitBtn = document.getElementById("submitBtn");

  // Retrieve the selected sale order item ID from the purchase dropdown.
  const purchaseValue = document.getElementById("saleOrderItemId").value;

  // Identify the currently selected rating radio button.
  const selectedStar = document.querySelector('input[name="rating"]:checked');

  // Use an empty string when no rating has been selected.
  const ratingValue = selectedStar ? selectedStar.value : "";

  // Retrieve the review text entered by the member.
  const reviewText = document.getElementById("reviewText").value;

  // Convert the selected purchase ID into a number.
  // Use null when no purchase has been selected so that missing
  // input can be handled by backend and database validation.
  const saleOrderItemId = purchaseValue === "" ? null : Number(purchaseValue);

  // Convert the selected rating into a number.
  // Use null when no rating has been selected.
  const rating = ratingValue === "" ? null : Number(ratingValue);

  // Disable the submission button to prevent repeated requests
  // while the review creation operation is being processed.
  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting...";

  // Track whether review creation has completed successfully.
  // This determines whether the submission button should be re-enabled.
  let reviewCreated = false;

  try {
    // Send an authenticated POST request to create a new review.
    // The authenticated member's identity is obtained from the JWT
    // by the backend rather than being supplied in the request body.
    //
    // The PostgreSQL create_review function enforces purchase ownership,
    // completed order status, duplicate review prevention, rating
    // validation and non-empty review content.
    const res = await fetch("/api/review/create", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        saleOrderItemId,
        rating,
        reviewText,
      }),
    });

    // Redirect the member to the login page if authentication
    // or authorisation fails.
    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    // Parse the JSON response returned by the review creation API.
    const data = await res.json();

    // Display unsuccessful API responses and database validation errors.
    // Preserve the entered form values so the member can correct
    // the invalid information and attempt submission again.
    if (!res.ok || !data.success) {
      showMessage(data.message || "Unable to create review.", "error");
      return;
    }

    // Mark the review as successfully created to prevent
    // the submission button from being re-enabled.
    reviewCreated = true;

    // Display confirmation that the review has been created successfully.
    showMessage(data.message || "Review created successfully.", "success");

    // Redirect the member to the My Reviews page after one second.
    // The delay allows the member to read the success message.
    setTimeout(() => {
      window.location.href = "/review/retrieve/all";
    }, 1000);
  } catch (err) {
    // Handle unexpected errors such as network or server failures.
    console.error("Error creating review:", err);
    showMessage("Cannot connect to server.", "error");
  } finally {
    // Re-enable the submission button only when review creation
    // has not completed successfully, allowing the member to retry.
    // Keep the button disabled after success to prevent duplicate
    // submissions while waiting for the page redirection.
    if (!reviewCreated) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit Review";
    }
  }
}

// Display messages
// Provide a reusable function for displaying informational,
// success and error messages throughout the review creation page.
function showMessage(message, type) {
  const msgEl = document.getElementById("message");

  // Use textContent to display feedback safely without interpreting
  // the message as executable HTML or JavaScript.
  msgEl.textContent = message;

  // Apply the appropriate CSS class according to the message type.
  // Replacing the class name also removes the initial hidden class.
  msgEl.className = `message ${type}`;
}

// Log out the current member
function logout() {
  // Remove authentication and member information from localStorage.
  localStorage.removeItem("token");
  localStorage.removeItem("memberId");
  localStorage.removeItem("username");
  localStorage.removeItem("role");

  // Redirect the member to the login page after clearing session information.
  window.location.href = "/auth/login";
}