const axios = require('axios');

/**
 * PayrixService - Handles all Payrix API interactions
 * Documentation: https://developer.payrix.com/docs/api
 */
class PayrixService {
    constructor(apiKey, merchantId) {
        this.apiKey = apiKey;
        this.merchantId = merchantId;
        this.baseUrl = process.env.PAYRIX_API_URL || 'https://api.payrix.com';
    }

    /**
     * Get headers for API requests
     */
    getHeaders() {
        return {
            'Content-Type': 'application/json',
            'APIKEY': this.apiKey
        };
    }

    /**
     * Create a token from card details
     */
    async createToken(cardData) {
        try {
            console.log(`[PAYRIX] Tokenizing card...`);
            console.log(`[PAYRIX] API URL: ${this.baseUrl}/tokens`);
            console.log(`[PAYRIX] Merchant ID: ${this.merchantId}`);

            const payload = {
                merchant: this.merchantId,  // Required by Payrix
                payment: {
                    number: cardData.number,
                    expiration: cardData.expiration,
                    cvv: cardData.cvv
                }
            };

            const response = await axios.post(
                `${this.baseUrl}/tokens`,
                payload,
                { headers: this.getHeaders() }
            );

            console.log(`[PAYRIX] Token Response:`, JSON.stringify(response.data, null, 2));

            // Handle different response formats
            let token = null;
            const data = response.data;

            // Format 1: response.data.response.data[0].token
            if (data?.response?.data?.[0]?.token) {
                token = data.response.data[0].token;
            }
            // Format 2: response.data.data[0].token
            else if (data?.data?.[0]?.token) {
                token = data.data[0].token;
            }
            // Format 3: response.data.token
            else if (data?.token) {
                token = data.token;
            }
            // Format 4: response.data.id (some APIs return id as token)
            else if (data?.response?.data?.[0]?.id) {
                token = data.response.data[0].id;
            }
            else if (data?.data?.[0]?.id) {
                token = data.data[0].id;
            }

            if (token) {
                console.log(`[PAYRIX] Token created: ${token.substring(0, 15)}...`);
                return {
                    success: true,
                    token: token,
                    data: data
                };
            } else {
                console.error(`[PAYRIX] No token found in response:`, data);
                return {
                    success: false,
                    error: "No token returned from Payrix",
                    details: data
                };
            }
        } catch (error) {
            console.error(`[PAYRIX] Token Error:`, error.response?.data || error.message);
            return this.handleError(error);
        }
    }

    /**
     * Charge a payment using a token
     * @param {string} token - Payment token
     * @param {number} amount - Amount in cents (e.g., 2999 for $29.99)
     * @param {object} options - Additional options
     */
    async chargeToken(token, amount, options = {}) {
        try {
            const payload = {
                merchant: this.merchantId,
                token: token,
                type: 1, // 1 = Sale
                origin: 2, // 2 = eCommerce
                total: amount, // Amount in cents
                ...options
            };

            console.log(`[PAYRIX] Charging token: ${token.substring(0, 15)}...`);
            console.log(`[PAYRIX] Merchant: ${this.merchantId}`);
            console.log(`[PAYRIX] Amount: ${amount} cents`);
            console.log(`[PAYRIX] API URL: ${this.baseUrl}/txns`);

            const response = await axios.post(
                `${this.baseUrl}/txns`,
                payload,
                { headers: this.getHeaders() }
            );

            console.log(`[PAYRIX] Charge Response:`, JSON.stringify(response.data, null, 2));

            // Handle different response formats
            let txnData = null;
            const data = response.data;

            if (data?.response?.data?.[0]) {
                txnData = data.response.data[0];
            } else if (data?.data?.[0]) {
                txnData = data.data[0];
            } else if (data?.id) {
                txnData = data;
            }

            if (txnData) {
                const isApproved = txnData.status === 1 || txnData.status === 'approved' || txnData.approved === true;

                console.log(`[PAYRIX] Transaction ID: ${txnData.id}, Status: ${txnData.status}, Approved: ${isApproved}`);

                return {
                    success: true,
                    transactionId: txnData.id,
                    status: txnData.status,
                    approved: isApproved,
                    cardLastFour: txnData.payment?.number?.slice(-4) || txnData.last4,
                    cardBrand: this.getCardBrand(txnData.payment?.method || txnData.type),
                    data: txnData
                };
            } else {
                console.error(`[PAYRIX] No transaction data in response:`, data);
                return {
                    success: false,
                    error: "No transaction data returned",
                    details: data
                };
            }
        } catch (error) {
            console.error(`[PAYRIX] Charge Error:`, error.response?.data || error.message);
            return this.handleError(error);
        }
    }

    /**
     * Create a sale transaction directly with card details (without tokenization)
     * Payrix status codes:
     * 0 = Pending, 1 = Approved, 2 = Declined, 3 = Voided, 4 = Refunded
     */
    async createDirectSale(cardData, amount, options = {}) {
        try {
            const payload = {
                merchant: this.merchantId,
                type: 1, // 1 = Sale
                origin: 2, // 2 = eCommerce
                total: amount,
                payment: {
                    number: cardData.number,
                    expiration: cardData.expiration,
                    cvv: cardData.cvv
                },
                ...options
            };

            console.log(`[PAYRIX] Direct sale for ${amount} cents`);
            console.log(`[PAYRIX] URL ${this.baseUrl}`);
            console.log(`[PAYRIX] Merchant: ${this.merchantId}`);
            console.log(`[PAYRIX] Payload:`, JSON.stringify({...payload, payment: {number: '****', expiration: payload.payment.expiration, cvv: '***'}}, null, 2));

            const response = await axios.post(
                `${this.baseUrl}/txns`,
                payload,
                { headers: this.getHeaders() }
            );

            console.log(`[PAYRIX] Direct Sale Response:`, JSON.stringify(response.data, null, 2));

            const data = response.data;

            // Check for errors first
            if (data?.response?.errors && data.response.errors.length > 0) {
                const error = data.response.errors[0];
                console.log(`[PAYRIX] Error in response:`, error);
                return {
                    success: false,
                    error: error.msg || error.message || "Transaction failed",
                    errorCode: error.errorCode || error.code,
                    details: data
                };
            }

            // Extract transaction data
            let txnData = null;
            if (data?.response?.data?.[0]) {
                txnData = data.response.data[0];
            } else if (data?.data?.[0]) {
                txnData = data.data[0];
            } else if (data?.id) {
                txnData = data;
            }

            if (txnData) {
                // Payrix status: 1 = Approved, 2 = Declined (can be string or number)
                const status = parseInt(txnData.status);
                const isApproved = status === 1 || txnData.approved;

                console.log(`[PAYRIX] Transaction ID: ${txnData.id}, Status: ${status}, Approved: ${isApproved}`);

                if (!isApproved) {
                    // Get decline reason
                    let declineReason = "Payment declined";
                    if (status === 2) declineReason = "Card declined by bank";
                    if (txnData.message) declineReason = txnData.message;
                    if (txnData.auth) declineReason = `Declined: ${txnData.auth}`;

                    return {
                        success: true,  // API call succeeded
                        approved: false, // But payment was declined
                        transactionId: txnData.id,
                        status: status,
                        error: declineReason,
                        cardLastFour: cardData.number.slice(-4),
                        data: txnData
                    };
                }

                return {
                    success: true,
                    approved: true,
                    transactionId: txnData.id,
                    status: status,
                    cardLastFour: cardData.number.slice(-4),
                    cardBrand: this.getCardBrand(txnData.payment?.method || txnData.brand),
                    data: txnData
                };
            } else {
                console.log(`[PAYRIX] No transaction data found in response`);
                return {
                    success: false,
                    error: "No transaction data returned",
                    details: data
                };
            }
        } catch (error) {
            console.error(`[PAYRIX] Direct Sale Error:`, error.response?.data || error.message);
            return this.handleError(error);
        }
    }

    /**
     * Get transaction details
     */
    async getTransaction(transactionId) {
        try {
            const response = await axios.get(
                `${this.baseUrl}/txns/${transactionId}`,
                { headers: this.getHeaders() }
            );

            const data = response.data;
            let txnData = data?.response?.data?.[0] || data?.data?.[0] || data;

            return {
                success: true,
                data: txnData
            };
        } catch (error) {
            return this.handleError(error);
        }
    }

    /**
     * Refund a transaction
     */
    async refundTransaction(transactionId, amount = null) {
        try {
            const payload = {
                merchant: this.merchantId,
                type: 4, // 4 = Refund
                origin: 2,
                txn: transactionId
            };

            if (amount) {
                payload.total = amount;
            }

            console.log(`[PAYRIX] Refunding transaction: ${transactionId}`);

            const response = await axios.post(
                `${this.baseUrl}/txns`,
                payload,
                { headers: this.getHeaders() }
            );

            const data = response.data;
            let txnData = data?.response?.data?.[0] || data?.data?.[0] || data;

            return {
                success: true,
                refundId: txnData.id,
                data: txnData
            };
        } catch (error) {
            return this.handleError(error);
        }
    }

    /**
     * Void a transaction (before settlement)
     */
    async voidTransaction(transactionId) {
        try {
            const payload = {
                merchant: this.merchantId,
                type: 5, // 5 = Void
                origin: 2,
                txn: transactionId
            };

            console.log(`[PAYRIX] Voiding transaction: ${transactionId}`);

            const response = await axios.post(
                `${this.baseUrl}/txns`,
                payload,
                { headers: this.getHeaders() }
            );

            const data = response.data;
            let txnData = data?.response?.data?.[0] || data?.data?.[0] || data;

            return {
                success: true,
                data: txnData
            };
        } catch (error) {
            return this.handleError(error);
        }
    }

    /**
     * Detect card method/type from card number (for Payrix payment.method field)
     * Payrix requires numeric codes:
     * 1 = Visa, 2 = Mastercard, 3 = Amex, 4 = Discover, 5 = Diners, 6 = JCB
     * @param {string} cardNumber - The card number
     * @returns {number} - Card method code
     */
    detectCardMethod(cardNumber) {
        if (!cardNumber) return 1; // Default to Visa

        const cleanNumber = cardNumber.replace(/\D/g, '');
        const firstDigit = cleanNumber.charAt(0);
        const firstTwo = cleanNumber.substring(0, 2);
        const firstFour = cleanNumber.substring(0, 4);

        // Visa: starts with 4 → code 1
        if (firstDigit === '4') return 1;

        // Mastercard: starts with 51-55 or 2221-2720 → code 2
        if (['51', '52', '53', '54', '55'].includes(firstTwo)) return 2;
        const firstFourNum = parseInt(firstFour);
        if (firstFourNum >= 2221 && firstFourNum <= 2720) return 2;

        // American Express: starts with 34 or 37 → code 3
        if (['34', '37'].includes(firstTwo)) return 3;

        // Discover: starts with 6011, 644-649, 65 → code 4
        if (firstFour === '6011' || firstTwo === '65') return 4;
        if (['644', '645', '646', '647', '648', '649'].includes(cleanNumber.substring(0, 3))) return 4;

        // Diners Club: starts with 300-305, 36, 38 → code 5
        if (firstTwo === '36' || firstTwo === '38') return 5;
        const firstThree = cleanNumber.substring(0, 3);
        if (['300', '301', '302', '303', '304', '305'].includes(firstThree)) return 5;

        // JCB: starts with 3528-3589 → code 6
        const firstFourJcb = parseInt(firstFour);
        if (firstFourJcb >= 3528 && firstFourJcb <= 3589) return 6;

        // Default to Visa
        return 1;
    }

    /**
     * Get card brand from payment method
     */
    getCardBrand(method) {
        const brands = {
            'VI': 'visa',
            'MC': 'mastercard',
            'AX': 'amex',
            'DI': 'discover',
            'JC': 'jcb',
            'visa': 'visa',
            'mastercard': 'mastercard',
            'amex': 'amex'
        };
        return brands[method] || method || 'unknown';
    }

    /**
     * Handle API errors
     */
    handleError(error) {
        console.error('[PAYRIX] API Error:', error.response?.data || error.message);

        let errorMessage = 'Payment processing failed';
        let errorCode = null;
        let details = null;

        if (error.response?.data) {
            details = error.response.data;

            // Try different error formats
            if (error.response.data?.response?.errors) {
                const errors = error.response.data.response.errors;
                if (Array.isArray(errors) && errors.length > 0) {
                    errorMessage = errors[0].msg || errors[0].message || errorMessage;
                    errorCode = errors[0].code;
                }
            } else if (error.response.data?.errors) {
                const errors = error.response.data.errors;
                if (Array.isArray(errors) && errors.length > 0) {
                    errorMessage = errors[0].msg || errors[0].message || errorMessage;
                    errorCode = errors[0].code;
                }
            } else if (error.response.data?.message) {
                errorMessage = error.response.data.message;
            } else if (error.response.data?.error) {
                errorMessage = error.response.data.error;
            }
        } else if (error.message) {
            errorMessage = error.message;
        }

        return {
            success: false,
            error: errorMessage,
            errorCode: errorCode,
            details: details
        };
    }

    /**
     * Validate webhook signature (if Payrix provides one)
     */
    validateWebhookSignature(payload, signature, secret) {
        const crypto = require('crypto');
        const expectedSignature = crypto
            .createHmac('sha256', secret)
            .update(JSON.stringify(payload))
            .digest('hex');
        return signature === expectedSignature;
    }
}

module.exports = PayrixService;
