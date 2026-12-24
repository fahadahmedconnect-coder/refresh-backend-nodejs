const RestController = require("../RestController");

class CareCategoryController extends RestController {
    constructor() {
        super('CareCategory');
        this.resource = "CareCategory";
    }

    /**
     * Get category with guides count for listing
     */
    async afterIndexLoadModel(records, request) {
        const { care_guides } = require("../../Database");
        // Add guides_count to each category
        for (let record of records) {
            const totalCount = await care_guides.count({
                where: {
                    category_id: record.id,
                    is_active: true,
                    deletedAt: null
                }
            });
            record.guides_count = totalCount;
        }
        return records;
    }

    /**
     * Get category with guides count for single view
     */
    async afterShowLoadModel(record, request) {
        const { care_guides } = require("../../Database");
        if (record) {
            const totalCount = await care_guides.count({
                where: {
                    category_id: record.id,
                    is_active: true,
                    deletedAt: null
                }
            });
            record.guides_count = totalCount;
        }
        return record;
    }
}

module.exports = CareCategoryController;
