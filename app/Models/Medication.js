const _ = require("lodash");
const RestModel = require("./RestModel");
const {ROLES} = require("../config/enum");
const {Op} = require("sequelize");

class Medication extends RestModel {

    constructor() {
        super("medications");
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
        return [
            "location_id", "name", "price", "description", "image_url", "instruction", "status",
            "pharmacy_product_identifier", "unit_of_measure", "unit_of_measure_code",
            "requires_cold_pack", "require_reason_for_compounding", "is_synced_from_pharmetika",
            "updatedAt", "deletedAt"
        ];
    }

    showColumns() {
        return [
            "id", "location_id", "name", "price", "description", "image_url", "instruction", "status",
            "pharmacy_product_identifier", "unit_of_measure", "unit_of_measure_code",
            "requires_cold_pack", "require_reason_for_compounding", "is_synced_from_pharmetika",
            "createdAt", "updatedAt", "deletedAt"
        ];
    }

    exceptUpdateField() {
        return ["id", "createdAt", "updatedAt", "deletedAt"];
    }

    searchColumns() {
        return ["name", "description"];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        if (request.user.user_type != ROLES.ADMIN) {
            // Show medications where location_id is NULL (global) OR matches user's location
            query.where = {
                ...query.where,
                status: 1,
                [Op.or]: [
                    {location_id: null},
                    {location_id: request.user.location_id}
                ]
            };
        }
        if (request.query.status) {
            query.where = {...query.where, status: request.query.status};
        }
        if (request.query.location_id) {
            let location_ids = JSON.parse(request.query.location_id);
            location_ids = Array.isArray(location_ids) ? location_ids : [location_ids];

            // Include NULL (global) medications along with filtered locations
            query.where = {
                ...query.where,
                [Op.or]: [
                    {location_id: null},
                    {location_id: {[Op.in]: location_ids}}
                ]
            }
        }

        query.order = [['name', 'ASC']];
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

module.exports = Medication;
