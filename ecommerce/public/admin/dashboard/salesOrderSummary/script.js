// Basic instructions are provided to guide students.
// Students are required to implement any additional code deem necessary
// for their app to work.

// Store the latest retrieved sales records for CSV export.
// This ensures the exported data corresponds to the retrieved sales summary.
let currentSalesRows = [];

document.addEventListener("DOMContentLoaded", () => {
  const token = localStorage.getItem("token");
  const role = localStorage.getItem("role");

  // Redirect non-admins away
  if (!token || parseInt(role) !== 1) {
    window.location.href = "/auth/login";
    return;
  }

  const username = localStorage.getItem("username") || "Admin";
  document.getElementById("navUsername").textContent = username;

  // Set default date range: last 6 months to today
  const today = new Date();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(today.getMonth() - 6);

  document.getElementById("endDate").value = formatDate(today);
  document.getElementById("startDate").value = formatDate(sixMonthsAgo);
});

function formatDate(date) {
  return date.toISOString().split("T")[0];
}

// =============================================================
// TODO: Implement this function to load the sales order summary
// This function should:
// 1. Read the filter values from the form
// 2. Send a GET request to the API endpoint with the filters
// 3. Display the results in the table 
// 4. Update the stat cards with the summary data
// =============================================================

// Retrieve filtered and sorted sales records from the administrator API.
// Display the retrieved records and update the dashboard statistics.
async function loadSummary() {
    const messageEl = document.getElementById("message");

    // Retrieve the JWT token required for authenticated API requests.
    const token = localStorage.getItem("token");

    // Redirect unauthenticated users to the login page.
    if (!token) {
        logout();
        return;
    }

    // Construct URL query parameters for the selected filters and sorting option.
    const params = new URLSearchParams();

    // Retrieve the current filter and sorting values from the dashboard form.
    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const productType = document.getElementById("productCategory").value;
    const gender = document.getElementById("genderFilter").value;
    const status = document.getElementById("statusFilter").value;
    const sortBy = document.getElementById("sortBy").value;

    // Include only non-empty filter values in the API request.
    // Omitted filters are treated as NULL by the backend and database function.
    // This allows multiple filtering criteria to be applied simultaneously.
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);
    if (productType) params.append("productType", productType);
    if (gender) params.append("gender", gender);
    if (status) params.append("status", status);
    if (sortBy) params.append("sortBy", sortBy);

    try {
        // Display a loading message while waiting for the API response.
        showMessage(messageEl, "Loading sales order summary...", "info");

        // Send an authenticated GET request to the administrator API.
        // Include the selected filters and sorting option in the request URL.
        // The backend calls the PostgreSQL function to perform joins, filtering,
        // grouping, aggregation and sorting at the database level.
        const response = await fetch(
            `/api/admin/dashboard/salesOrderSummary?${params}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        // Handle authentication and authorisation failures.
        // HTTP 401 indicates an authentication failure.
        // HTTP 403 indicates that the user does not have administrator access.
        if (response.status === 401 || response.status === 403) {
            logout();
            return;
        }

        // Parse the JSON response containing sales records or error information.
        const result = await response.json();

        // Handle unsuccessful API responses and database validation errors.
        // Clear previously retrieved records to prevent stale data from being exported.
        // Reset the dashboard and display the error message returned by the backend.
        if (!response.ok || !result.success) {
            currentSalesRows = [];
            clearTable();

            showMessage(
                messageEl,
                result.message || "Failed to retrieve sales order summary.",
                "error"
            );

            return;
        }

        // Store the successfully retrieved sales records for CSV export.
        currentSalesRows = result.data;

        // Display the filtered and sorted sales records in the table.
        // Update the stat cards using the aggregated statistics returned by PostgreSQL.
        renderTable(result.data);
        updateStatCards(result.summary);

        // Inform the administrator that the retrieval was successful
        // and display the number of returned sales records.
        showMessage(
            messageEl,
            `Successfully retrieved ${result.data.length} records.`,
            "success"
        );

    } catch (error) {
        // Handle unexpected errors such as network failures.
        // Log the error, clear previously retrieved records
        // and display a user-friendly error message.
        console.error("Error loading sales order summary:", error);

        currentSalesRows = [];
        clearTable();

        showMessage(
            messageEl,
            "Unable to retrieve sales order summary.",
            "error"
        );
    }
}

// =============================================================
// TODO: Implement this function to render the table
// This function should:
// 1. Accept an array of rows as a parameter
// 2. Loop through the rows and generate HTML table rows
// 3. Dispaly the rows in the table body
// =============================================================

// Dynamically generate the sales summary table using records from the API.
// Each row represents a grouped product within a sales order.
function renderTable(rows) {
    // Retrieve the table, table body and result count elements for updating.
    const table = document.getElementById("summaryTable");
    const tableBody = document.getElementById("summaryTableBody");
    const resultCount = document.getElementById("resultCount");

    // Remove previous results
    tableBody.replaceChildren();

    // Display the number of returned records
    resultCount.textContent = `${rows.length} records found`;

    // Handle empty results
    if (rows.length === 0) {
        table.style.display = "none";
        return;
    }

    // Iterate through the retrieved sales records.
    // Create one HTML table row for each grouped sales record.
    rows.forEach(row => {
        const tr = document.createElement("tr");

        // Prepare the sales record values in the same order as the table columns.
        // Format the order timestamp into a readable date and time.
        // Display monetary values with a dollar sign and two decimal places.
        const values = [
            row.orderId,
            row.orderDatetime.replace("T", " ").slice(0, 19),
            row.customerName,
            row.gender,
            row.productName,
            row.productType,
            row.quantity,
            `$${Number(row.unitPrice).toFixed(2)}`,
            `$${Number(row.totalAmount).toFixed(2)}`
        ];

        // Create a table cell for each value.
        // Use textContent instead of innerHTML to prevent retrieved values
        // from being interpreted as executable HTML or JavaScript.
        // Replace NULL or undefined values with an empty string.
        values.forEach(value => {
            const td = document.createElement("td");
            td.textContent = value ?? "";
            tr.appendChild(td);
        });

        // Display order status using existing CSS
        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");

        statusBadge.classList.add("status-badge");

        // Apply the appropriate existing CSS class based on the order status.
        // This visually distinguishes completed, packing and cancelled orders.
        if (row.status === "COMPLETED") {
            statusBadge.classList.add("status-completed");
        } else if (row.status === "PACKING") {
            statusBadge.classList.add("status-packing");
        } else if (row.status === "CANCELLED") {
            statusBadge.classList.add("status-cancelled");
        }

        statusBadge.textContent = row.status ?? "";

        // Insert the status badge into the final column of the table row.
        statusCell.appendChild(statusBadge);
        tr.appendChild(statusCell);

        // Append the completed table row to the table body.
        tableBody.appendChild(tr);
    });

    // Make the table visible after the sales records have been rendered.
    table.style.display = "table";
}

// =============================================================
// TODO: Implement this function to update the stat cards
// This function should:
// 1. Accept an array of rows as a parameter
// 2. Calculate the total orders, total revenue, total customers
//    and average order value 
// 3. Display the values in the stat cards
// =============================================================

// Update the dashboard stat cards using the summary object from the API.
// All statistics are calculated by the PostgreSQL function rather than
// recalculated in JavaScript, ensuring consistency with the filtered records.
function updateStatCards(summary) {
    // Display the number of distinct sales orders matching the filters.
    document.getElementById("statTotalOrders").textContent =
        summary.totalOrders;

    // Display the total revenue calculated from completed sales orders only.
    // Format the monetary value to two decimal places.
    document.getElementById("statTotalRevenue").textContent =
        `$${Number(summary.totalRevenue).toFixed(2)}`;

    // Display the number of distinct customers matching the selected filters.
    document.getElementById("statTotalCustomers").textContent =
        summary.totalCustomers;

    // Display the average completed order value calculated by PostgreSQL.
    // Format the monetary value to two decimal places.
    document.getElementById("statAvgOrder").textContent =
        `$${Number(summary.avgOrderValue).toFixed(2)}`;
}

function clearTable() {
  const tbody = document.getElementById("summaryTableBody");
  const countEl = document.getElementById("resultCount");
  countEl.textContent = "No data loaded";
  tbody.innerHTML = `
    <tr>
      <td colspan="10" class="table-placeholder">
        <div class="placeholder-content">
          <div class="placeholder-icon">📊</div>
          <p>Use the filters above and click <strong>Search</strong> to load data.</p>
        </div>
      </td>
    </tr>`;

  // Reset stat cards
  ["statTotalOrders", "statTotalRevenue", "statTotalCustomers", "statAvgOrder"]
    .forEach((id) => {
      document.getElementById(id).textContent = "–";
    });
}

function resetFilters() {
  const today = new Date();
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(today.getMonth() - 6);

  document.getElementById("startDate").value = formatDate(sixMonthsAgo);
  document.getElementById("endDate").value = formatDate(today);
  document.getElementById("productCategory").value = "";
  document.getElementById("sortBy").value = "order_date";
  document.getElementById("genderFilter").value = "";
  document.getElementById("statusFilter").value = "";

  clearTable();
  document.getElementById("message").className = "message hidden";
}

// =============================================================
// TODO: Implement this function to export the table as CSV
// This function should:
// 1. Read the table rows from the HTML table
// 2. Convert the rows to CSV format
// 3. Trigger a file download
// =============================================================

// Export the retrieved sales summary records into a downloadable CSV file.
// Use the stored API results to preserve the selected filtering and sorting.
// The exported file can be opened using spreadsheet applications.
function exportCSV() {
    const messageEl = document.getElementById("message");
    const tableBody = document.getElementById("summaryTableBody");

    // Prevent exporting empty or cleared results
    if (
        currentSalesRows.length === 0 ||
        tableBody.rows.length === 0
    ) {
        showMessage(
            messageEl,
            "No sales records available to export.",
            "error"
        );
        return;
    }

    // Define the CSV column headers in the same order as the dashboard table.
    const headers = [
        "Order ID",
        "Order Date",
        "Customer",
        "Gender",
        "Product",
        "Category",
        "Quantity",
        "Unit Price",
        "Total Amount",
        "Status"
    ];

    // Escape CSV values safely
    function escapeCSV(value) {
        // Convert each value into a string.
        // Replace NULL or undefined values with an empty string.
        let text = String(value ?? "");

        // Prevent spreadsheet formula injection
        // Prefix potentially dangerous spreadsheet formulas with an apostrophe
        // so that they are treated as text rather than executable formulas.
        if (/^[\s]*[=+\-@]/.test(text) ||
            /^[\t\r\n]/.test(text)) {
            text = "'" + text;
        }

        // Escape embedded double quotation marks by doubling them.
        // Enclose each value in double quotation marks to preserve
        // values containing commas, quotation marks or line breaks.
        return `"${text.replace(/"/g, '""')}"`;
    }

    // Convert the stored sales records into arrays of CSV column values.
    // Preserve the ordering of the retrieved records.
    // Format timestamps and monetary values consistently with the dashboard.
    const csvRows = currentSalesRows.map(row => [
        row.orderId,
        row.orderDatetime.replace("T", " ").slice(0, 19),
        row.customerName,
        row.gender,
        row.productName,
        row.productType,
        row.quantity,
        Number(row.unitPrice).toFixed(2),
        Number(row.totalAmount).toFixed(2),
        row.status
    ]);

    // Combine the column headers and sales records into CSV content.
    // Escape each value and separate columns using commas.
    // Separate individual rows using CRLF line endings.
    const csvContent = [
        headers.map(escapeCSV).join(","),
        ...csvRows.map(row => row.map(escapeCSV).join(","))
    ].join("\r\n");

    // Create a Blob containing the CSV content using UTF-8 encoding.
    // Include a UTF-8 Byte Order Mark (BOM) to improve compatibility
    // with spreadsheet applications such as Microsoft Excel.
    const blob = new Blob(
        ["\uFEFF", csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    // Generate a temporary object URL for the CSV file.
    // Create an anchor element to trigger the browser download.
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    // Assign the generated file URL and a descriptive filename
    // containing the current date.
    link.href = url;
    link.download = `sales_order_summary_${formatDate(new Date())}.csv`;

    // Temporarily insert the download link into the document.
    // Trigger the download programmatically and remove the link afterward.
    document.body.appendChild(link);
    link.click();
    link.remove();

    // Release the temporary object URL after initiating the download
    // to avoid retaining unnecessary browser memory.
    setTimeout(() => URL.revokeObjectURL(url), 1000);

    // Inform the administrator that the CSV export has been generated.
    showMessage(
        messageEl,
        "CSV export generated successfully.",
        "success"
    );
}

function showMessage(el, msg, type) {
  el.textContent = msg;
  el.className = `message ${type}`;
}

function logout() {
  localStorage.clear();
  window.location.href = "/auth/login";
}