const _ = require("lodash");
const RestModel = require("./RestModel");
const {ROLES} = require("../config/enum");

class Service extends RestModel {

    constructor() {
        super("services");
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

    searchColumns() {
        return ["title"];
    }

    /**
     * The attributes that are mass assignable.
     *
     * @var array
     */
    getFields() {
        return ["location_id", "title", "image_url", "cta_link", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "location_id", "title", "image_url", "cta_link", "createdAt", "updatedAt", "deletedAt"];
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
        // if (request.query.location_id) {
        //     query.where = {
        //         ...query.where,
        //         location_id: request.query.location_id
        //     }
        // }
        // if (request.user.user_type != ROLES.ADMIN) {
        //     query.where = {
        //         ...query.where,
        //         location_id: request.user.location_id
        //     }
        // }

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

module.exports = Service;
