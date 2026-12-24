const _ = require("lodash");
const RestModel = require("./RestModel");
const {medications, orders} = require("../Database");

class OrderItem extends RestModel {

    constructor() {
        super("order_items");
    }

    softdelete() {
        return true;
    }

    includeShow() {
        return [];
    }

    includeIndex() {
        return [];
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    getFields() {
        return ["order_id", "medication_id", "rx_number", "lot_number", "sig", "price", "quantity", "date_prescribed", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "order_id", "medication_id", "rx_number", "lot_number", "sig", "price", "quantity", "date_prescribed", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "order_id", "createdAt", "updatedAt", "deletedAt"];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
    }

    async beforeCreateHook(request, params) {

    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }

    async bulkCreate(request, record) {
        const items = request.body.items;
        let total_amount = 0;
        for (const item of items) {
            const medication = await medications.findOne({where: {id: item.medication_id}, raw: true});
            if (!medication) {
                throw new Error("Medication not found");
            }
            const item_price = item?.price ? item?.price : medication.price;
            item.order_id = record.id;
            item.price = item_price;
            total_amount += item_price * item.quantity;
        }
        /* update total amount in order */
        await orders.update({total_amount: total_amount}, {where: {id: record.id}, transaction: request.transaction});
        return await this.orm.bulkCreate(items, {transaction: request.transaction});
    }

}

module.exports = OrderItem;
