
const { validateAll } = require("../../Helper");
const RestController = require("../RestController");

class PointTierController extends RestController {
  constructor() {
    super('PointTier');
    this.resource = "PointTier";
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
          "title": "required",
          "description": "required",
          "icon_url": "required",
          "minimum_points": "required",
          "maximum_points": "required"
        }
        validator = await validateAll(this.request.body, rules)
        break;
      case "update":
        rules = {
          "title": "required",
          "description": "required",
          "icon_url": "required",
          "minimum_points": "required",
          "maximum_points": "required"
        }
        validator = await validateAll(this.request.body, rules);
        break;
    }
    return validator;
  }

  async getPointTierDetails({ request, response }) {
    try {
      this.request = request;
      this.response = response;
      this.__is_paginate = false;
      this.__collection = false;
      const result = await this.modal.getPointTierDetails(request.user.total_points);
      return this.sendResponse(200, "Detail retrieved successfully", result);
    } catch (err) {
      console.log(err)
      return this.sendError(err.message, {}, 400);
    }
  }

}
module.exports = PointTierController;