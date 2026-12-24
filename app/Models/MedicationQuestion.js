const _ = require("lodash");
const RestModel = require("./RestModel");

class MedicationQuestion extends RestModel {

    constructor() {
        super("medication_questions");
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
        return ["question", "options", "input_type", "is_required", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "question", "options", "input_type", "is_required", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "createdAt", "updatedAt", "deletedAt"];
    }
    searchColumns() {
        return ["question"];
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

module.exports = MedicationQuestion;
