const RestController = require("../RestController");

class GalleryTreatmentController extends RestController {
    constructor() {
        super('GalleryTreatment');
        this.resource = "GalleryTreatment";
    }

    /**
     * Get treatment with results count and 5 results for listing
     */
    async afterIndexLoadModel(records, request) {
        const { gallery_results } = require("../../Database");
        // Add results_count and limited results to each treatment
        for (let record of records) {
            // Get total count
            const totalCount = await gallery_results.count({
                where: {
                    treatment_id: record.id,
                    is_active: true,
                    deletedAt: null
                }
            });

            // Get only 5 results for preview
            const results = await gallery_results.findAll({
                where: {
                    treatment_id: record.id,
                    is_active: true,
                    deletedAt: null
                },
                order: [
                    ['is_featured', 'DESC'],
                    ['sort_order', 'ASC']
                ],
                limit: 5
            });

            record.results = results.map(r => r.toJSON());
            record.results_count = totalCount;
        }
        return records;
    }

    /**
     * Get treatment with results for single view (limit 5 results)
     */
    async afterShowLoadModel(record, request) {
        const { gallery_results } = require("../../Database");
        if (record) {
            // Get total count
            const totalCount = await gallery_results.count({
                where: {
                    treatment_id: record.id,
                    is_active: true,
                    deletedAt: null
                }
            });

            // Get only 5 results for preview
            const results = await gallery_results.findAll({
                where: {
                    treatment_id: record.id,
                    is_active: true,
                    deletedAt: null
                },
                order: [
                    ['is_featured', 'DESC'],
                    ['sort_order', 'ASC']
                ],
                limit: 5
            });

            record.results = results.map(r => r.toJSON());
            record.results_count = totalCount;
        }
        return record;
    }
}

module.exports = GalleryTreatmentController;
