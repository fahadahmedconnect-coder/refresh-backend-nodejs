const _ = require("lodash");
const RestModel = require("./RestModel");
const {DEFAULT_SCAN_POINTS} = require("../config/constants");
const {v4: uuidv4} = require('uuid');

class Location extends RestModel {

    constructor() {
        super("locations");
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
            "name", "address", "city", "state", "postal_code",
            "scan_qr_value", "scan_points",
            "payrix_merchant_id", "payrix_api_key", "payrix_enabled",
            "pharmetika_pharmacy_id", "ncpdp_id", "brand_identifier",
            "updatedAt", "deletedAt"
        ];
    }

    showColumns() {
        return [
            "id", "name", "address", "city", "state", "postal_code",
            "scan_qr_value", "scan_points",
            "payrix_merchant_id", "payrix_api_key", "payrix_enabled",
            "pharmetika_pharmacy_id", "ncpdp_id", "brand_identifier",
            "createdAt", "updatedAt", "deletedAt"
        ];
    }

    exceptUpdateField() {
        return ["id", "createdAt", "updatedAt", "deletedAt"];
    }

    searchColumns() {
        return ["name", "address"];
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
        params.scan_qr_value = request.body?.scan_qr_value ? request.body?.scan_qr_value : uuidv4();
        params.scan_points = request.body?.scan_points ? request.body?.scan_points : DEFAULT_SCAN_POINTS;
    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }

}

module.exports = Location;
  