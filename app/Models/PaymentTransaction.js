const RestModel = require("./RestModel");
const {users, orders, locations} = require("../Database");

class PaymentTransaction extends RestModel {

    constructor() {
        super("payment_transactions");
    }

    softdelete() {
        return false;
    }

    includeShow() {
        return [
            {
                model: users,
                as: "payment_user",
                required: false,
                paranoid: false,
                attributes: ["id", "name", "firstname", "lastname", "email"]
            },
            {
                model: orders,
                as: "payment_order",
                required: false,
                attributes: ["id", "order_number", "total_amount", "status"]
            },
            {
                model: locations,
                as: "payment_location",
                required: false,
                attributes: ["id", "name"]
            }
        ];
    }

    includeIndex() {
        return this.includeShow();
    }

    getFields() {
        return [
            "order_id", "user_id", "location_id",
            "payrix_txn_id", "payrix_merchant_id",
            "amount", "currency", "status",
            "card_last_four", "card_brand",
            "payrix_response", "error_message", "ip_address"
        ];
    }

    showColumns() {
        return [
            "id", "order_id", "user_id", "location_id",
            "payrix_txn_id", "payrix_merchant_id",
            "amount", "currency", "status",
            "card_last_four", "card_brand",
            "error_message", "ip_address",
            "createdAt", "updatedAt"
        ];
    }

    searchColumns() {
        return ["payrix_txn_id", "card_last_four"];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();

        if (request.query.order_id) {
            query.where = {
                ...query.where,
                order_id: request.query.order_id
            };
        }
        if (request.query.user_id) {
            query.where = {
                ...query.where,
                user_id: request.query.user_id
            };
        }
        if (request.query.status) {
            query.where = {
                ...query.where,
                status: request.query.status
            };
        }
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    /**
     * Create a payment transaction log
     */
    async createTransaction(data) {
        return await this.orm.create(data);
    }

    /**
     * Update transaction status
     */
    async updateTransaction(id, data) {
        return await this.orm.update(data, { where: { id } });
    }

    /**
     * Find transaction by Payrix transaction ID
     */
    async findByPayrixTxnId(payrixTxnId) {
        return await this.orm.findOne({
            where: { payrix_txn_id: payrixTxnId },
            include: this.includeShow()
        });
    }

    /**
     * Get transactions for an order
     */
    async getOrderTransactions(orderId) {
        return await this.orm.findAll({
            where: { order_id: orderId },
            include: this.includeShow(),
            order: [['createdAt', 'DESC']]
        });
    }
}

module.exports = PaymentTransaction;
