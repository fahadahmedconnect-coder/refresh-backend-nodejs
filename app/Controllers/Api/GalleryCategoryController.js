const RestController = require("../RestController");

class GalleryCategoryController extends RestController {
    constructor() {
        super('GalleryCategory');
        this.resource = "GalleryCategory";
    }
}

module.exports = GalleryCategoryController;
