const _ = require("lodash");
const RestModel = require("./RestModel");
const { Op } = require("sequelize");

class Faq extends RestModel {

    constructor() {
        super("faqs");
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
        return ["title", "content", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "title", "content", "createdAt", "updatedAt"];
    }

    /**
     * omit fields from update request
     */
    exceptUpdateField() {
        return ["id", "createdAt", "deletedAt"];
    }
    searchColumns() {
        return ["title", "content"];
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

}

module.exports = Faq;
