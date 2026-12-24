'use strict'


const _ = require('lodash');
const UserModel = require('../Models/User');
const jwt = require('jsonwebtoken');
const constants = require('../config/constants');


module.exports = async (request, response, next) => {
    //check authorization header
    let headers = request.headers;
    let authorization = headers.authorization;
    let jwt_data;

    if (_.isEmpty(authorization)) {
        let res = {
            code: 401,
            message: "Authorization header is required to access this request",
            data: {}
        }
        response.status(401).send(res);
        return;
    }
    authorization = authorization.replace('Bearer ', '');

    //decode base64 token
    authorization = Buffer.from(authorization, 'base64').toString('ascii')


    //get user by authorization header
    let user = await UserModel.instance().getUserByApiToken(authorization);

    console.log("Middleware user : ", user)
    if (_.isEmpty(user)) {
        let res = {
            code: 401,
            message: "Invalid authorization header",
            data: {}
        }
        response.status(401).send(res);
        return;
    }
    //verify jwt
    try {
        jwt_data = await jwt.verify(authorization, constants.JWT_SECRET)
    } catch (err) {
        let res = {
            code: 401,
            message: "Invalid authorization header",
            data: {}
        }
        response.status(401).send(res);
        return;
    }
    //check if at least one verification method is completed (email OR mobile)
    const emailVerificationRequired = constants.EMAIL_VERIFICATION == 1;
    const smsVerificationRequired = constants.SMS_VERIFICATION == 1;
    const isEmailVerified = user.is_email_verify;
    const isMobileVerified = user.is_mobile_verify;

    // If any verification is required, user needs at least ONE verified (email OR mobile)
    if (emailVerificationRequired || smsVerificationRequired) {
        if (!isEmailVerified && !isMobileVerified) {
            let res = {
                code: 401,
                message: "Verify your email or mobile no.",
                data: {}
            }
            response.status(401).send(res);
            return;
        }
    }

    //check account status is enable
    if (!user.is_activated) {
        let res = {
            code: 403,
            message: "You have been de-activated by Admin. Kindly contact the administrator",
            data: {}
        }
        response.status(403).send(res);
        return;
    }

    if (user.is_blocked) {
        let res = {
            code: 403,
            message: "You have been blocked by Admin. Kindly contact the administrator.",
            data: {}
        }
        response.status(403).send(res);
        return;
    }

    request.user = user
    request.authorization = authorization
    await next()
}

