const _ = require("lodash");
const RestModel = require("./RestModel");

class Blog extends RestModel {

    constructor() {
        super("blogs");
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
        return ["title", "description", "image_url", "cta_link", "status", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "title", "description", "image_url", "cta_link", "status", "createdAt", "updatedAt", "deletedAt"];
    }

    searchColumns() {
        return ["title", "description"];
    }
    exceptUpdateField() {
        return ["id", "createdAt", "updatedAt", "deletedAt"];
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

module.exports = Blog;
