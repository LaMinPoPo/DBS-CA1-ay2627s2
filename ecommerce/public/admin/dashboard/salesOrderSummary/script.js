// Basic instructions are provided to guide students.
// Students are required to implement any additional code deem necessary
// for their app to work.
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
async function loadSummary() {
    const messageEl = document.getElementById("message");

    const token = localStorage.getItem("token");

    if (!token) {
        logout();
        return;
    }

    const params = new URLSearchParams();

    const startDate = document.getElementById("startDate").value;
    const endDate = document.getElementById("endDate").value;
    const productType = document.getElementById("productCategory").value;
    const gender = document.getElementById("genderFilter").value;
    const status = document.getElementById("statusFilter").value;
    const sortBy = document.getElementById("sortBy").value;

    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);
    if (productType) params.append("productType", productType);
    if (gender) params.append("gender", gender);
    if (status) params.append("status", status);
    if (sortBy) params.append("sortBy", sortBy);

    try {
        showMessage(messageEl, "Loading sales order summary...", "info");

        const response = await fetch(
            `/api/admin/dashboard/salesOrderSummary?${params}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            }
        );

        if (response.status === 401 || response.status === 403) {
            logout();
            return;
        }

        const result = await response.json();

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

        currentSalesRows = result.data;

        renderTable(result.data);
        updateStatCards(result.summary);

        showMessage(
            messageEl,
            `Successfully retrieved ${result.data.length} records.`,
            "success"
        );

    } catch (error) {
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
function renderTable(rows) {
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

    rows.forEach(row => {
        const tr = document.createElement("tr");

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

        values.forEach(value => {
            const td = document.createElement("td");
            td.textContent = value ?? "";
            tr.appendChild(td);
        });

        // Display order status using existing CSS
        const statusCell = document.createElement("td");
        const statusBadge = document.createElement("span");

        statusBadge.classList.add("status-badge");

        if (row.status === "COMPLETED") {
            statusBadge.classList.add("status-completed");
        } else if (row.status === "PACKING") {
            statusBadge.classList.add("status-packing");
        } else if (row.status === "CANCELLED") {
            statusBadge.classList.add("status-cancelled");
        }

        statusBadge.textContent = row.status ?? "";

        statusCell.appendChild(statusBadge);
        tr.appendChild(statusCell);

        tableBody.appendChild(tr);
    });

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
function updateStatCards(summary) {
    document.getElementById("statTotalOrders").textContent =
        summary.totalOrders;

    document.getElementById("statTotalRevenue").textContent =
        `$${Number(summary.totalRevenue).toFixed(2)}`;

    document.getElementById("statTotalCustomers").textContent =
        summary.totalCustomers;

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
        let text = String(value ?? "");

        // Prevent spreadsheet formula injection
        if (/^[\s]*[=+\-@]/.test(text) ||
            /^[\t\r\n]/.test(text)) {
            text = "'" + text;
        }

        return `"${text.replace(/"/g, '""')}"`;
    }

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

    const csvContent = [
        headers.map(escapeCSV).join(","),
        ...csvRows.map(row => row.map(escapeCSV).join(","))
    ].join("\r\n");

    const blob = new Blob(
        ["\uFEFF", csvContent],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `sales_order_summary_${formatDate(new Date())}.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);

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