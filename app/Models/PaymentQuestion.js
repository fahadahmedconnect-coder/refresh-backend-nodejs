const _ = require("lodash");
const RestModel = require("./RestModel");

class PaymentQuestion extends RestModel {

    constructor() {
        super("payment_questions");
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
        return ["question", "options", "allow_multiple", "has_text_input", "is_text_area", "max_length", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "question", "options", "allow_multiple", "has_text_input", "is_text_area", "max_length", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "createdAt", "updatedAt", "deletedAt"];
    }

    searchColumns() {
        return ["question", "options"];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        query.order = [['id', 'ASC']];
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

}

module.exports = PaymentQuestion;
  