const adminModel = require("../models/adminModel");

// Retrieve sales order summary
const getSaleOrderSummary = async (req, res) => {
    try {
        const {
            startDate,
            endDate,
            productType,
            gender,
            status,
            sortBy
        } = req.query;

        const result = await adminModel.getSaleOrderSummary({
            startDate: startDate || null,
            endDate: endDate || null,
            productType: productType || null,
            gender: gender || null,
            status: status || null,
            sortBy: sortBy || "order_date"
        });

        return res.status(200).json({
            success: true,
            data: result.rows,
            summary: result.summary
        });

    } catch (error) {
        console.error("Error retrieving sales order summary:", error);

        // Handle database validation errors
        if (
            ["P0001", "22007", "22008", "22P02"]
                .includes(error.code)
        ) {
            return res.status(400).json({
                success: false,
                message: error.message
            });
        }

        // Handle unexpected server errors
        return res.status(500).json({
            success: false,
            message: "Failed to retrieve sales order summary."
        });
    }
};

module.exports = {
    getSaleOrderSummary
};