const _ = require("lodash");
const RestModel = require("./RestModel");
const { Op } = require("sequelize");

class Workflow extends RestModel {

    constructor() {
        super("workflows");
    }

    softdelete() {
        return true;
    }

    includeShow() {
        const { workflow_steps, locations } = require('../Database');
        return [
            {
                model: workflow_steps,
                as: 'steps'
            },
            {
                model: locations,
                as: 'location',
                attributes: ['id', 'name']
            }
        ];
    }

    includeIndex() {
        const { workflow_steps, locations } = require('../Database');
        return [
            {
                model: workflow_steps,
                as: 'steps'
            },
            {
                model: locations,
                as: 'location',
                attributes: ['id', 'name']
            }
        ];
    }

    getFields() {
        return [
            'name', 'description', 'location_id', 'is_active',
            'createdAt', 'updatedAt', 'deletedAt'
        ];
    }

    showColumns() {
        return [
            'id', 'name', 'description', 'location_id', 'is_active',
            'createdAt', 'updatedAt', 'deletedAt'
        ];
    }

    exceptUpdateField() {
        return ['id', 'createdAt', 'updatedAt', 'deletedAt'];
    }

    searchColumns() {
        return ['name', 'description'];
    }

    async indexQueryHook(query, request, slug = {}) {
        query.include = this.includeIndex();
        query.order = [
            ['createdAt', 'DESC'],
            [{ model: require('../Database').workflow_steps, as: 'steps' }, 'step_order', 'ASC']
        ];

        // Filter by location if provided
        if (request.query.location_id) {
            query.where = {
                ...query.where,
                [Op.or]: [
                    { location_id: request.query.location_id },
                    { location_id: null }
                ]
            };
        }

        // Filter by active status
        if (request.query.is_active !== undefined) {
            query.where = {
                ...query.where,
                is_active: request.query.is_active === 'true'
            };
        }
    }

    async singleQueryHook(query, request, id) {
        query.include = this.includeShow();
        query.order = [
            [{ model: require('../Database').workflow_steps, as: 'steps' }, 'step_order', 'ASC']
        ];
    }

    async beforeCreateHook(request, params) {
        // Set default values
        if (params.is_active === undefined) {
            params.is_active = true;
        }
    }

    async beforeEditHook(request, params, slug) {
        let exceptUpdateField = this.exceptUpdateField();
        exceptUpdateField.filter(exceptField => {
            delete params[exceptField];
        });
    }
}

module.exports = Workflow;
