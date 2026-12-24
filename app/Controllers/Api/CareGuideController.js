const RestController = require("../RestController");

class CareGuideController extends RestController {
    constructor() {
        super('CareGuide');
        this.resource = "CareGuide";
    }
}

module.exports = CareGuideController;
