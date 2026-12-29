const { query } = require("../config/database");

// Retrieve sales order summary
const getSaleOrderSummary = async ({
    startDate = null,
    endDate = null,
    productType = null,
    gender = null,
    status = null,
    sortBy = "order_date"
} = {}) => {

    const result = await query(
        `SELECT public.get_sale_order_summary(
            $1::DATE,
            $2::DATE,
            $3::VARCHAR,
            $4::BPCHAR,
            $5::VARCHAR,
            $6::VARCHAR
        ) AS summary_result`,
        [
            startDate,
            endDate,
            productType,
            gender,
            status,
            sortBy
        ]
    );

    return result.rows[0].summaryResult;
};

module.exports = {
    getSaleOrderSummary
};