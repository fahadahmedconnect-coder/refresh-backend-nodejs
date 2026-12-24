const _ = require("lodash")

const RestController = require("../../RestController");
const User = require("../../../Models/User");
const Transaction = require("../../../Models/Transaction");
const StreakService = require("../../../Services/StreakService");
const {sequelize, Op, locations} = require("../../../Database");
const {TRANSACTION_STATUS, TRANSACTION_TYPE, TRANSACTION_REFERENCE_TYPE} = require("../../../config/enum");

class SettingController extends RestController {

    constructor() {
        super('Setting')
        this.resource = 'Setting';
        this.request; //adonis request obj
        this.response; //adonis response obj
        this.params = {}; // this is used for get parameters from url
    }


    async index({request, response}) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            let record = await this.modal.getLastRecord();
            await this.sendResponse(
                200,
                'Retrieved data successfully!.',
                record
            );
            return;
        } catch (err) {
            console.log(err);
            return this.sendError(
                "Internal server error.Please try again later",
                {},
                500
            )
        }
    }

    async earnScanPoints({request, response}) {
        const transaction = await sequelize.transaction();
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;
            this.request.transaction = transaction;
            if (!request.body?.scanned_value) {
                throw new Error("Scanned value is required");
            }
            const location = await locations.findOne({
                where: {
                    scan_qr_value: request.body?.scanned_value
                },
                raw: true
            });

            if (!location) {
                throw new Error("Invalid Scanned value");
            }

            // Check 1: 24-hour cooldown for this location
            const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
            let recentScan = await Transaction.instance().getRecordByCondition(request, {
                user_id: request.user.id,
                reference_type: TRANSACTION_REFERENCE_TYPE.SCAN,
                reference_id: location.id,
                createdAt: {
                    [Op.gte]: last24Hours
                }
            });
            if (recentScan) {
                throw new Error("You can only scan once every 24 hours at this location");
            }

            // Check 2: Maximum 2 scans per month for this location
            const now = new Date();
            const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
            const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

            let monthlyScans = await Transaction.instance().getModel().count({
                where: {
                    user_id: request.user.id,
                    reference_type: TRANSACTION_REFERENCE_TYPE.SCAN,
                    reference_id: location.id,
                    createdAt: {
                        [Op.between]: [startOfMonth, endOfMonth]
                    }
                }
            });
            if (monthlyScans >= 2) {
                throw new Error("You've reached the maximum of 2 scans per month for this location");
            }

            /* credit points in user wallet */
            await User.instance().getModel().increment('total_points', {
                by: location.scan_points,
                where: {
                    id: request.user.id
                },
                transaction
            });
            /* add transaction */
            await Transaction.instance().createRecord(this.request, {
                user_id: request.user.id,
                reference_type: TRANSACTION_REFERENCE_TYPE.SCAN,
                reference_id: location.id,
                transaction_type: TRANSACTION_TYPE.CREDIT,
                previous_points: request.user.total_points,
                new_points: request.user.total_points + location.scan_points,
                transaction_points: location.scan_points,
                status: TRANSACTION_STATUS.SUCCESS,
                description: `Credit of points ${location.scan_points} through scan at ${location.name}`
            });
            await transaction.commit();

            // Update visit streaks (non-blocking)
            StreakService.instance().onActivity(request, request.user.id, 'visit').catch(err => {
                console.log('[STREAK] Visit streak update error:', err.message);
            });

            return this.sendResponse(
                200,
                'Points earned successfully!.',
                {}
            );
        } catch (err) {
            console.log(err);
            if (this.request.transaction) {
                await transaction.rollback();
            }
            return this.sendError(
                err.message,
                {},
                400
            )
        }
    }

}


module.exports = SettingController