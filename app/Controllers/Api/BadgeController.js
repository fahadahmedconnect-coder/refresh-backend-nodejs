const RestController = require("../RestController");

class BadgeController extends RestController {
    constructor() {
        super('Badge');
        this.resource = "Badge";
    }
}

module.exports = BadgeController;
