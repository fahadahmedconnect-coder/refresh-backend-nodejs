const axios = require('axios');
const { settings } = require('../Database');

/**
 * Format phone number to 10-digit format
 * Accepts: +15551234567, 15551234567, 5551234567, (555) 123-4567, 555-123-4567
 * Returns: 5551234567 (10-digit format)
 */
function formatPhoneNumber(phone) {
    if (!phone) return '';

    // Remove all non-digit characters
    let digits = phone.replace(/\D/g, '');

    // If starts with 1 and has 11 digits, remove the leading 1 (US country code)
    if (digits.startsWith('1') && digits.length === 11) {
        digits = digits.substring(1);
    }

    // Return 10-digit format
    return digits;
}

/**
 * Format postal code to 5-digit or 5+4 format
 * Accepts: 33101, 331014567, 33101-4567
 * Returns: 33101 or 33101-4567
 */
function formatPostalCode(postalCode) {
    if (!postalCode) return '';

    // Remove all non-digit characters
    let digits = String(postalCode).replace(/\D/g, '');

    // If 9 digits, format as 5+4
    if (digits.length === 9) {
        return `${digits.substring(0, 5)}-${digits.substring(5)}`;
    }

    // Return first 5 digits
    return digits.substring(0, 5);
}

class PharmetikaService {
    constructor() {
        this.baseUrl = process.env.PHARMETIKA_BASE_URL || 'https://partner-api.pharmetika.com';
        this.clientId = null;
        this.clientSecret = null;
        this.accessToken = null;
        this.tokenExpiresAt = null;
    }

    /**
     * Initialize credentials from database or environment
     */
    async initCredentials() {
        // Try database first, fallback to env
        const dbClientId = await this.getSetting('pharmetika_client_id');
        const dbClientSecret = await this.getSetting('pharmetika_client_secret');

        this.clientId = dbClientId || process.env.PHARMETIKA_CLIENT_ID;
        this.clientSecret = dbClientSecret || process.env.PHARMETIKA_CLIENT_SECRET;

        if (!this.clientId || !this.clientSecret) {
            throw new Error('Pharmetika credentials not configured');
        }
    }

    /**
     * Get setting from database
     */
    async getSetting(key) {
        try {
            const setting = await settings.findOne({ where: { key }, raw: true });
            return setting?.value || null;
        } catch (error) {
            return null;
        }
    }

    /**
     * Save setting to database
     */
    async saveSetting(key, value) {
        try {
            const [setting, created] = await settings.findOrCreate({
                where: { key },
                defaults: { key, value }
            });
            if (!created) {
                await settings.update({ value }, { where: { key } });
            }
        } catch (error) {
            console.error(`[PHARMETIKA] Error saving setting ${key}:`, error.message);
        }
    }

    /**
     * Get valid access token (refresh if expired)
     */
    async getAccessToken() {
        // Check cached token
        const cachedToken = await this.getSetting('pharmetika_access_token');
        const cachedExpiry = await this.getSetting('pharmetika_token_expires_at');

        if (cachedToken && cachedExpiry) {
            const expiresAt = new Date(cachedExpiry);
            const now = new Date();
            // Refresh 5 minutes before expiry
            if (expiresAt > new Date(now.getTime() + 5 * 60 * 1000)) {
                return cachedToken;
            }
        }

        // Refresh token
        return await this.refreshAccessToken();
    }

    /**
     * Refresh access token from Pharmetika
     */
    async refreshAccessToken() {
        await this.initCredentials();

        try {
            console.log('[PHARMETIKA] Refreshing access token...');

            const response = await axios.post(`${this.baseUrl}/api/auth/token`, {
                client_id: this.clientId,
                client_secret: this.clientSecret,
                scopes: []
            });

            const { access_token, expires_in } = response.data;

            // Calculate expiry time
            const expiresAt = new Date(Date.now() + (expires_in * 1000));

            // Save to database
            await this.saveSetting('pharmetika_access_token', access_token);
            await this.saveSetting('pharmetika_token_expires_at', expiresAt.toISOString());

            console.log('[PHARMETIKA] Access token refreshed, expires at:', expiresAt);

            return access_token;
        } catch (error) {
            console.error('[PHARMETIKA] Token refresh failed:', error.response?.data || error.message);
            throw new Error('Failed to refresh Pharmetika access token');
        }
    }

    /**
     * Make authenticated API request
     */
    async request(method, endpoint, data = null) {
        const token = await this.getAccessToken();

        try {
            const config = {
                method,
                url: `${this.baseUrl}${endpoint}`,
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                }
            };

            if (data) {
                config.data = data;
            }

            const response = await axios(config);
            return response.data;
        } catch (error) {
            console.error(`[PHARMETIKA] API Error (${method} ${endpoint}):`, error.response?.data || error.message);
            throw error;
        }
    }

    /**
     * Get brands and pharmacies
     */
    async getBrands() {
        return await this.request('GET', '/api/v9/partner_platform/brands');
    }

    /**
     * Get formulary (medications) for a pharmacy
     */
    async getFormulary(pharmacyId) {
        return await this.request('GET', `/api/v9/partner_platform/pharmacy/${pharmacyId}/formulary`);
    }

    /**
     * Get shipping methods for a pharmacy
     */
    async getShippingMethods(pharmacyId) {
        return await this.request('GET', `/api/v9/partner_platform/pharmacy/${pharmacyId}/shipping_method`);
    }

    /**
     * Validate order before submission
     */
    async validateOrder(orderPayload) {
        return await this.request('POST', '/api/v9/partner_platform/medication_order/validate', orderPayload);
    }

    /**
     * Submit order to Pharmetika
     */
    async submitOrder(orderPayload) {
        return await this.request('POST', '/api/v9/partner_platform/medication_order/submit', orderPayload);
    }

    /**
     * Cancel prescription
     */
    async cancelPrescription(prescriptionEntryIdentifier, reason) {
        return await this.request(
            'POST',
            `/api/v9/partner_platform/medication_order/entry/prescription_entry_identifier/${prescriptionEntryIdentifier}/cancel/prescription`,
            { reason }
        );
    }

    /**
     * Cancel fill
     */
    async cancelFill(prescriptionEntryIdentifier, reason) {
        return await this.request(
            'POST',
            `/api/v9/partner_platform/medication_order/entry/prescription_entry_identifier/${prescriptionEntryIdentifier}/cancel/fill`,
            { reason }
        );
    }

    /**
     * Generate UUIDv7 (timestamp-based)
     */
    generateUUIDv7() {
        const timestamp = Date.now();
        const timestampHex = timestamp.toString(16).padStart(12, '0');

        const randomBytes = [];
        for (let i = 0; i < 10; i++) {
            randomBytes.push(Math.floor(Math.random() * 256));
        }

        const uuid = [
            timestampHex.slice(0, 8),
            timestampHex.slice(8, 12),
            '7' + randomBytes.slice(0, 2).map(b => b.toString(16).padStart(2, '0')).join('').slice(1),
            ((randomBytes[2] & 0x3f) | 0x80).toString(16).padStart(2, '0') + randomBytes[3].toString(16).padStart(2, '0'),
            randomBytes.slice(4).map(b => b.toString(16).padStart(2, '0')).join('')
        ].join('-');

        return uuid;
    }

    /**
     * Build order payload for Pharmetika from our order data
     */
    async buildOrderPayload(order, orderItems, patient, provider, location, shippingMethod) {
        const medicationOrderGroupIdentifier = this.generateUUIDv7();
        const externalOrderId = `MY-REFRESH-${order.id}-${Date.now()}`;

        // Build medication order entries
        const medicationOrder = orderItems.map(item => {
            const entryIdentifier = this.generateUUIDv7();
            // Store this identifier in order_item for webhook matching
            item.medication_order_entry_identifier = entryIdentifier;

            return {
                electronic_prescription_order_number: `ORD-${order.id}-${item.id}`,
                medication_order_entry_identifier: entryIdentifier,
                instructions_for_use: item.sig || item.medication?.instruction || 'Take as directed',
                medication: {
                    description: item.medication?.name,
                    product_identification: {
                        pharmacy_product_identifier: item.medication?.pharmacy_product_identifier
                    }
                },
                prn_indicator: false,
                quantity: {
                    days_supply: item.days_supply || 30,
                    unit_of_measure: item.medication?.unit_of_measure || 'Each',
                    value: item.quantity
                },
                reason_for_therapy: item.medication?.require_reason_for_compounding ? {
                    context: 'Weight Management',
                    diagnosis_ICD10_code: 'E66.9'
                } : undefined,
                fills_authorized: order.total_refills + 1 || 1,
                dispense_upon_acceptance: true,
                refill_automatically_when_due_until_out_of_refills: false,
                substitution_permitted: true
            };
        });

        // Build allergies - convert comma-separated string to Pharmetika format
        let allergies;
        if (patient.no_known_allergies || !patient.allergies || patient.allergies.trim() === '') {
            allergies = { no_known_allergies_indicator: true };
        } else {
            // Convert "Penicillin,Sulfa" to [{description: "Penicillin"}, {description: "Sulfa"}]
            const allergyList = patient.allergies
                .split(',')
                .map(a => a.trim())
                .filter(a => a.length > 0)
                .map(allergy => ({ description: allergy }));
            allergies = {
                no_known_allergies_indicator: false,
                list: allergyList
            };
        }

        // Build diagnoses - default to no known diagnoses
        // Diagnosis is handled at medication level via reason_for_therapy for GLP-1
        const diagnoses = {
            no_known_diagnoses_indicator: true
        };

        // Build clinical observations
        const clinicalObservations = {
            no_changes_indicator: false,
            list: []
        };

        if (patient.height_cm) {
            clinicalObservations.list.push({
                value: String(patient.height_cm),
                vital_sign: '8302-2',
                UCUM_version: '2.2',
                LOINC_version: '2.81',
                unit_of_measure: 'cm',
                date_observed: new Date().toISOString().split('T')[0],
                display: `Height ${patient.height_cm} cm`
            });
        }

        if (patient.weight_kg) {
            clinicalObservations.list.push({
                value: String(patient.weight_kg),
                vital_sign: '29463-7',
                UCUM_version: '2.2',
                LOINC_version: '2.81',
                unit_of_measure: 'kg',
                date_observed: new Date().toISOString().split('T')[0],
                display: `Weight ${patient.weight_kg} kg`
            });
        }

        // Build destination address
        let destinationAddress;
        if (order.delivery_type === 'clinic') {
            // Ship to provider's clinic/location
            destinationAddress = {
                name: location.name,
                send_to_primary_address: false,
                line_1: location.address || '',
                city: location.city || '',
                state: (location.state || '').toUpperCase().substring(0, 2),
                postal_code: formatPostalCode(location.postal_code),
                country: 'US'
            };
        } else {
            // delivery_type = 'patient' - Ship to patient's address (provide full address)
            destinationAddress = {
                name: `${patient.firstname} ${patient.lastname}`,
                send_to_primary_address: false,
                line_1: patient.address_line_1 || '',
                city: patient.city || '',
                state: (patient.state || '').toUpperCase().substring(0, 2),
                postal_code: formatPostalCode(patient.postal_code),
                country: 'US'
            };
        }

        return {
            brand_identifier: location.brand_identifier,
            allergies,
            diagnoses,
            clinical_observations: clinicalObservations,
            destination_address: destinationAddress,
            medication_order: medicationOrder,
            order_details: {
                date_written: new Date().toISOString(),
                external_order_id: externalOrderId,
                medication_order_group_identifier: medicationOrderGroupIdentifier
            },
            patient: {
                address: {
                    line_1: patient.address_line_1 || '',
                    city: patient.city || '',
                    state: (patient.state || '').toUpperCase().substring(0, 2),
                    postal_code: formatPostalCode(patient.postal_code),
                    country: patient.country || 'US'
                },
                contact_information: {
                    email: patient.email,
                    phone_primary: formatPhoneNumber(patient.mobile_no)
                },
                date_of_birth: patient.dob,
                gender: patient.gender,
                name: {
                    family: patient.lastname,
                    given: [patient.firstname]
                },
                identification: {
                    medical_record_id: String(patient.id),
                    // Include existing Pharmetika patient ID if available (for returning patients)
                    ...(patient.pharmetika_patient_id && { patient_id: patient.pharmetika_patient_id }),
                    ...(patient.pharmetika_patient_link_id && { patient_link_id: patient.pharmetika_patient_link_id })
                }
            },
            prescriber: {
                identification: {
                    NPI: provider.npi_number,
                    external_prescriber_id: String(provider.id),
                    // Include existing Pharmetika prescriber ID if available (for returning providers)
                    ...(provider.pharmetika_prescriber_id && { prescriber_id: provider.pharmetika_prescriber_id }),
                    ...(provider.pharmetika_prescriber_link_id && { prescriber_link_id: provider.pharmetika_prescriber_link_id })
                },
                credential: provider.credential || 'MD',
                name: {
                    family: provider.lastname,
                    given: [provider.firstname]
                },
                contact_information: {
                    email: provider.email,
                    phone_primary: formatPhoneNumber(provider.mobile_no)
                }
            },
            shipping_method: {
                identifier: shippingMethod.identifier
            },
            pharmacy: {
                name: location.name,
                ncpdp_id: location.ncpdp_id,
                pharmetika_pharmacy_id: location.pharmetika_pharmacy_id
            }
        };
    }
}

// Export singleton instance
module.exports = new PharmetikaService();
