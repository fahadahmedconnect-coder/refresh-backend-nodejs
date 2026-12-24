const _ = require("lodash");
const RestModel = require("./RestModel");
const { Op } = require("sequelize");
class PointTier extends RestModel {

    constructor() {
        super("point_tiers");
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
        return ["title", "description", "icon_url", "minimum_points", "maximum_points", "updatedAt", "deletedAt"];
    }

    showColumns() {
        return ["id", "title", "description", "icon_url", "minimum_points", "maximum_points", "createdAt", "updatedAt", "deletedAt"];
    }

    exceptUpdateField() {
        return ["id", "createdAt", "updatedAt", "deletedAt"];
    }
    searchColumns() {
        return ["title", "description"];
    }

    /**
     * Hook for manipulate query of index result
     * @param {current mongo query} query
     * @param {adonis request object} request
     * @param {object} slug
     */
    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        query.order = [["id", "ASC"]];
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

    async getPointTierDetails(total_points) {
        console.log("total_points:", total_points)
        let my_tier = await this.orm.findOne({
            where: {
                minimum_points: { [Op.lte]: total_points },  // minimum_points <= total_points
                maximum_points: { [Op.gte]: total_points },  // maximum_points >= total_points
                deletedAt: null,                                // active tiers only
            },
            raw: true,
            order: [['minimum_points', 'ASC']]
        });

        // If no matching tier found, assign the first tier as default
        if (!my_tier) {
            my_tier = await this.orm.findOne({
                where: {
                    deletedAt: null,
                },
                raw: true,
                order: [['minimum_points', 'ASC']]
            });
        }

        // Get next tier based on minimum_points
        const next_tier = await this.orm.findOne({
            where: {
                deletedAt: null,
                ...(my_tier ? {
                    minimum_points: {
                        [Op.gt]: my_tier.maximum_points
                    }
                } : {})
            },
            raw: true,
            order: [['minimum_points', 'ASC']]
        });

        return { total_points, my_tier, next_tier };
    }

}

module.exports = PointTier;
