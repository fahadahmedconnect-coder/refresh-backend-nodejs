const _ = require("lodash");
const {v4: uuidv4} = require("uuid");
const RestModel = require("./RestModel");

class Setting extends RestModel {
    constructor() {
        super("settings");
    }

    getFields() {
        return ["title", "phone", "email", "gst", "platform_fee", "conversion_rate", "referral_points", "scan_points", "scan_qr_value", "app_store_url", "play_store_url", "referral_link", "booking_url"];
    }

    showColumns() {
        return ["id", "title", "phone", "email", "gst", "platform_fee", "conversion_rate", "referral_points", "scan_points", "scan_qr_value", "app_store_url", "play_store_url", "referral_link", "booking_url"];
    }

    exceptUpdateField() {
        return ["id", "createdAt"];
    }


    async beforeCreateHook(request, params) {
        params.createdAt = new Date()
    }

    async getLastRecord() {
        const result = await this.getModel().findOne({
            order: [['createdAt', 'DESC']],
        });
        return result ? result.toJSON() : null;
    }
}

module.exports = Setting;
