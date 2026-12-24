const RestController = require("../RestController");

class GalleryResultController extends RestController {
    constructor() {
        super('GalleryResult');
        this.resource = "GalleryResult";
    }
}

module.exports = GalleryResultController;
