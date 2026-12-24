const RestController = require("../RestController");

class StreakController extends RestController {
    constructor() {
        super('Streak');
        this.resource = "Streak";
    }
}

module.exports = StreakController;
