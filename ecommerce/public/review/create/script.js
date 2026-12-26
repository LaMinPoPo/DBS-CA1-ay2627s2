// Create a review for an eligible completed purchase

document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");

  if (!token) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "User";
  document.getElementById("navUsername").textContent = username;

  loadEligiblePurchases();
  initializeStarRating();

  document
    .getElementById("createReviewForm")
    .addEventListener("submit", createReview);
});

// Retrieve eligible purchases
async function loadEligiblePurchases() {
  const token = localStorage.getItem("token");
  const purchaseSelect = document.getElementById("saleOrderItemId");
  const submitBtn = document.getElementById("submitBtn");

  submitBtn.disabled = true;

  try {
    const res = await fetch("/api/review/eligible-purchases", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    const data = await res.json();

    if (!res.ok || !data.success) {
      purchaseSelect.replaceChildren(
        new Option("Unable to load purchases", ""),
      );

      showMessage(data.message || "Unable to retrieve purchases.", "error");
      return;
    }

    purchaseSelect.replaceChildren();

    if (data.purchases.length === 0) {
      purchaseSelect.add(new Option("No eligible purchases available", ""));

      showMessage(
        "You have no completed purchases available for review.",
        "info",
      );

      return;
    }

    purchaseSelect.add(new Option("Select a completed purchase", ""));

    for (const purchase of data.purchases) {
      const orderDate = purchase.orderDatetime.slice(0, 10);

      const option = document.createElement("option");

      option.value = purchase.saleOrderItemId;

      option.textContent = `${purchase.productName} - Order #${purchase.saleOrderId} - ${orderDate} - Qty: ${purchase.quantity}`;

      purchaseSelect.appendChild(option);
    }

    submitBtn.disabled = false;
  } catch (err) {
    console.error("Error retrieving purchases:", err);

    purchaseSelect.replaceChildren(new Option("Unable to load purchases", ""));

    showMessage("Cannot connect to server.", "error");
  }
}

// Initialize clickable star rating
function initializeStarRating() {
  const stars = document.querySelectorAll('input[name="rating"]');

  const ratingText = document.getElementById("ratingText");

  const ratingLabels = {
    1: "Very Poor",
    2: "Poor",
    3: "Average",
    4: "Good",
    5: "Excellent",
  };

  stars.forEach((star) => {
    star.addEventListener("change", () => {
      const selectedRating = Number(star.value);

      // Highlight all stars up to the selected rating
      stars.forEach((item) => {
        const label = document.querySelector(`label[for="${item.id}"]`);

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
async function createReview(e) {
  e.preventDefault();

  const token = localStorage.getItem("token");
  const submitBtn = document.getElementById("submitBtn");

  const purchaseValue = document.getElementById("saleOrderItemId").value;

  const selectedStar = document.querySelector('input[name="rating"]:checked');

  const ratingValue = selectedStar ? selectedStar.value : "";

  const reviewText = document.getElementById("reviewText").value;

  const saleOrderItemId = purchaseValue === "" ? null : Number(purchaseValue);

  const rating = ratingValue === "" ? null : Number(ratingValue);

  submitBtn.disabled = true;
  submitBtn.textContent = "Submitting...";

  let reviewCreated = false;

  try {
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

    if (res.status === 401 || res.status === 403) {
      logout();
      return;
    }

    const data = await res.json();

    if (!res.ok || !data.success) {
      showMessage(data.message || "Unable to create review.", "error");
      return;
    }

    reviewCreated = true;

    showMessage(data.message || "Review created successfully.", "success");

    setTimeout(() => {
      window.location.href = "/review/retrieve/all";
    }, 1000);
  } catch (err) {
    console.error("Error creating review:", err);
    showMessage("Cannot connect to server.", "error");
  } finally {
    if (!reviewCreated) {
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit Review";
    }
  }
}

// Display messages
function showMessage(message, type) {
  const msgEl = document.getElementById("message");

  msgEl.textContent = message;
  msgEl.className = `message ${type}`;
}

// Log out the current member
function logout() {
  localStorage.removeItem("token");
  localStorage.removeItem("memberId");
  localStorage.removeItem("username");
  localStorage.removeItem("role");

  window.location.href = "/auth/login";
}
