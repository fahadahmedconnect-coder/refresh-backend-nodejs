const {validateAll} = require("../../Helper");
const RestController = require("../RestController");
const UserActivity = require("../../Models/UserActivity");
const {ACTIVITY_TYPES} = require("../../config/enum");

class SupportQueryController extends RestController {
    constructor() {
        super('SupportQuery');
        this.resource = "SupportQuery";
        this.request;
        this.response;
        this.params = {};
    }

    /**
     * This function is used for validate restfull request
     * @param $action
     * @param string $slug
     * @return validator response
     */
    async validation(action, slug = '') {
        let validator = [];
        let rules;
        switch (action) {
            case "store":
                rules = {
                    "name": "required",
                    "email": "required",
                    "message": "required"
                }
                validator = await validateAll(this.request.body, rules)
                break;
            case "update":
                rules = {}
                validator = await validateAll(this.request.body, rules);
                break;
        }
        return validator;
    }

    /**
     * This function loads before response send to client
     * @param {object} record
     * @param {adonis request object} this.request
     * @param {adonis response object} this.response
     */
    async afterStoreLoadModel(record) {
        /* log activity if user is authenticated */
        if (this.request.user?.id) {
            await UserActivity.instance().logActivity(this.request, {
                user_id: this.request.user.id,
                location_id: this.request.user.location_id || null,
                activity_type: ACTIVITY_TYPES.SUPPORT_QUERY_SUBMITTED,
                reference_type: 'support_queries',
                reference_id: record.id,
                metadata: {
                    name: record.name,
                    email: record.email
                }
            });
        }
    }

}

module.exports = SupportQueryController;