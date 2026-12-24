const RestController = require("../RestController");
const UserActivity = require("../../Models/UserActivity");
const {ACTIVITY_TYPES} = require("../../config/enum");

class ReportController extends RestController {
    constructor() {
        super('UserActivity');
        this.resource = "UserActivity";
        this.request;
        this.response;
        this.params = {};
    }

    /**
     * Get activity report with aggregated counts
     * GET /api/admin/report/activities
     * Query params: start_date, end_date, location_id
     */
    async getActivityReport({request, response}) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            const report = await UserActivity.instance().getActivityReport(request);

            return this.sendResponse(200, "Activity report retrieved successfully", report);
        } catch (error) {
            console.error("Error getting activity report:", error);
            return this.sendError(error.message, {}, 400);
        }
    }

    /**
     * Get activities list with pagination
     * GET /api/admin/report/activities/list
     * Query params: start_date, end_date, location_id, activity_type, page, limit
     */
    async getActivitiesList({request, response}) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = true;
            this.__collection = true;

            const activities = await UserActivity.instance().getRecords(request);

            return this.sendResponse(200, "Activities retrieved successfully", activities);
        } catch (error) {
            console.error("Error getting activities list:", error);
            return this.sendError(error.message, {}, 400);
        }
    }

    /**
     * Get activities for a specific user with pagination
     * GET /api/admin/report/user-activities/:user_id
     */
    async getUserActivities({request, response}) {
        try {
            this.request = request;
            this.response = response;
            this.params = request.params;
            this.__is_paginate = true;
            this.__collection = true;

            const userId = this.params.user_id;
            if (!userId) {
                return this.sendError("User ID is required", {}, 400);
            }

            const activities = await UserActivity.instance().getUserActivities(request, userId);

            return this.sendResponse(200, "User activities retrieved successfully", activities);
        } catch (error) {
            console.error("Error getting user activities:", error);
            return this.sendError(error.message, {}, 400);
        }
    }

    /**
     * Export activity report as CSV
     * GET /api/admin/report/activities/export
     * Query params: start_date, end_date, location_id, activity_type, export_type (summary|details)
     */
    async exportActivities({request, response}) {
        try {
            this.request = request;
            this.response = response;

            const exportType = request.query.export_type || 'summary';

            if (exportType === 'summary') {
                return await this.exportSummaryCSV(request, response);
            } else {
                return await this.exportDetailsCSV(request, response);
            }
        } catch (error) {
            console.error("Error exporting activities:", error);
            return this.sendError(error.message, {}, 400);
        }
    }

    /**
     * Export summary report as CSV
     */
    async exportSummaryCSV(request, response) {
        const report = await UserActivity.instance().getActivityReport(request);

        // Build CSV for summary
        let csvContent = "Metric,Count\n";
        csvContent += `Total Orders,${report.summary.total_orders}\n`;
        csvContent += `Orders Paid,${report.summary.orders_paid}\n`;
        csvContent += `Orders Approved,${report.summary.orders_approved}\n`;
        csvContent += `Orders Cancelled,${report.summary.orders_cancelled}\n`;
        csvContent += `Medication Program Requests,${report.summary.med_program_requests}\n`;
        csvContent += `Medication Program Accepted,${report.summary.med_program_accepted}\n`;
        csvContent += `Medication Program Rejected,${report.summary.med_program_rejected}\n`;
        csvContent += `Referrals Submitted,${report.summary.referrals_submitted}\n`;
        csvContent += `Referrals Form Filled,${report.summary.referrals_form_filled}\n`;
        csvContent += `Referrals Booking Confirmed,${report.summary.referrals_booking_confirmed}\n`;
        csvContent += `Referrals Rewards Earned,${report.summary.referrals_rewards_earned}\n`;
        csvContent += `Redeem Requests,${report.summary.redeem_requests}\n`;
        csvContent += `Redeem Completed,${report.summary.redeem_completed}\n`;
        csvContent += `Support Queries,${report.summary.support_queries}\n`;
        csvContent += `New Users,${report.summary.new_users}\n`;
        csvContent += `User Logins,${report.summary.user_logins}\n`;

        // Add by location section
        if (report.by_location && report.by_location.length > 0) {
            csvContent += "\n\nBy Location\n";
            csvContent += "Location ID,Location Name,Orders,Orders Paid,Orders Approved,Orders Cancelled,Med Requests,Med Accepted,Med Rejected,Referrals,Redeem Requests,Support Queries,New Users\n";
            report.by_location.forEach(loc => {
                csvContent += `${loc.location_id},${this.escapeCSV(loc.location_name)},${loc.orders},${loc.orders_paid},${loc.orders_approved},${loc.orders_cancelled},${loc.med_requests},${loc.med_accepted},${loc.med_rejected},${loc.referrals},${loc.redeem_requests},${loc.support_queries},${loc.new_users}\n`;
            });
        }

        // Add by date section
        if (report.by_date && report.by_date.length > 0) {
            csvContent += "\n\nBy Date\n";
            csvContent += "Date,Orders,Orders Paid,Orders Approved,Med Requests,Referrals,Redeem Requests,Support Queries,New Users\n";
            report.by_date.forEach(date => {
                csvContent += `${date.date},${date.orders},${date.orders_paid},${date.orders_approved},${date.med_requests},${date.referrals},${date.redeem_requests},${date.support_queries},${date.new_users}\n`;
            });
        }

        const filename = `activity_report_summary_${new Date().toISOString().split('T')[0]}.csv`;

        response.setHeader('Content-Type', 'text/csv');
        response.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return response.send(csvContent);
    }

    /**
     * Export detailed activities as CSV
     */
    async exportDetailsCSV(request, response) {
        // Get all activities without pagination
        request.query.is_paginate = "false";
        const activities = await UserActivity.instance().getRecords(request);

        // Build CSV header
        let csvContent = "ID,User ID,User Name,User Email,Location ID,Location Name,Activity Type,Reference Type,Reference ID,Created At\n";

        // Add data rows
        activities.forEach(activity => {
            const userName = activity.activity_user ?
                `${activity.activity_user.firstname || ''} ${activity.activity_user.lastname || ''}`.trim() : '';
            const userEmail = activity.activity_user?.email || '';
            const locationName = activity.activity_location?.name || '';

            csvContent += `${activity.id},`;
            csvContent += `${activity.user_id},`;
            csvContent += `${this.escapeCSV(userName)},`;
            csvContent += `${this.escapeCSV(userEmail)},`;
            csvContent += `${activity.location_id || ''},`;
            csvContent += `${this.escapeCSV(locationName)},`;
            csvContent += `${activity.activity_type},`;
            csvContent += `${activity.reference_type || ''},`;
            csvContent += `${activity.reference_id || ''},`;
            csvContent += `${activity.createdAt}\n`;
        });

        const filename = `activity_report_details_${new Date().toISOString().split('T')[0]}.csv`;

        response.setHeader('Content-Type', 'text/csv');
        response.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        return response.send(csvContent);
    }

    /**
     * Escape CSV field value
     */
    escapeCSV(value) {
        if (value === null || value === undefined) {
            return '';
        }
        const stringValue = String(value);
        if (stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n')) {
            return `"${stringValue.replace(/"/g, '""')}"`;
        }
        return stringValue;
    }

    /**
     * Get activity types enum for reference
     * GET /api/admin/report/activity-types
     */
    async getActivityTypes({request, response}) {
        try {
            this.request = request;
            this.response = response;
            this.__is_paginate = false;
            this.__collection = false;

            return this.sendResponse(200, "Activity types retrieved successfully", ACTIVITY_TYPES);
        } catch (error) {
            console.error("Error getting activity types:", error);
            return this.sendError(error.message, {}, 400);
        }
    }
}

module.exports = ReportController;
