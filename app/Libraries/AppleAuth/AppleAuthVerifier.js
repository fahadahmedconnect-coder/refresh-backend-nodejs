const jwt = require('jsonwebtoken');
const jwksClient = require('jwks-rsa');

// Apple's JWKS endpoint for public keys
const client = jwksClient({
    jwksUri: 'https://appleid.apple.com/auth/keys',
    cache: true,
    cacheMaxAge: 86400000, // 24 hours
    rateLimit: true,
    jwksRequestsPerMinute: 10
});

/**
 * Get Apple's signing key by key ID
 * @param {string} kid - Key ID from JWT header
 * @returns {Promise<string>} Public key
 */
const getAppleSigningKey = (kid) => {
    return new Promise((resolve, reject) => {
        client.getSigningKey(kid, (err, key) => {
            if (err) {
                console.error('Error fetching Apple signing key:', err);
                return reject(new Error('Failed to fetch Apple signing key'));
            }
            const publicKey = key.getPublicKey();
            resolve(publicKey);
        });
    });
};

/**
 * Verify Apple identity token and extract user data
 * @param {string} identityToken - JWT token from Apple Sign In
 * @param {string} bundleId - Your app's bundle ID (optional, for audience validation)
 * @returns {Promise<Object>} Verified user data
 */
const verifyAppleToken = async (identityToken, bundleId = null) => {
    console.log('[AppleAuth] Starting token verification...');

    if (!identityToken) {
        console.log('[AppleAuth] Error: No identity token provided');
        throw new Error('Identity token is required');
    }

    console.log('[AppleAuth] Token received, length:', identityToken.length);

    // Decode token to get header (without verification)
    const decoded = jwt.decode(identityToken, { complete: true });

    if (!decoded || !decoded.header || !decoded.payload) {
        console.log('[AppleAuth] Error: Invalid token format');
        throw new Error('Invalid token format');
    }

    console.log('[AppleAuth] Token decoded successfully');
    console.log('[AppleAuth] Header:', JSON.stringify(decoded.header));
    console.log('[AppleAuth] Payload claims:', {
        sub: decoded.payload.sub,
        email: decoded.payload.email || '(not provided)',
        email_verified: decoded.payload.email_verified,
        is_private_email: decoded.payload.is_private_email,
        iss: decoded.payload.iss,
        aud: decoded.payload.aud,
        iat: decoded.payload.iat,
        exp: decoded.payload.exp
    });

    // Get the key ID from token header
    const kid = decoded.header.kid;
    if (!kid) {
        console.log('[AppleAuth] Error: Token missing key ID (kid)');
        throw new Error('Token missing key ID');
    }

    console.log('[AppleAuth] Fetching Apple public key for kid:', kid);

    // Fetch Apple's public key
    const publicKey = await getAppleSigningKey(kid);
    console.log('[AppleAuth] Public key fetched successfully');

    // Verify options
    const verifyOptions = {
        algorithms: ['RS256'],
        issuer: 'https://appleid.apple.com'
    };

    // Add audience validation if bundle ID provided
    if (bundleId) {
        verifyOptions.audience = bundleId;
        console.log('[AppleAuth] Validating audience against bundle ID:', bundleId);
    }

    // Verify the token
    let payload;
    try {
        console.log('[AppleAuth] Verifying token signature...');
        payload = jwt.verify(identityToken, publicKey, verifyOptions);
        console.log('[AppleAuth] Token signature verified successfully');
    } catch (err) {
        console.log('[AppleAuth] Verification failed:', err.name, '-', err.message);
        if (err.name === 'TokenExpiredError') {
            throw new Error('Apple token has expired');
        }
        if (err.name === 'JsonWebTokenError') {
            throw new Error('Invalid Apple token signature');
        }
        throw new Error('Apple token verification failed: ' + err.message);
    }

    // Extract and return user data
    const result = {
        platform_id: payload.sub,
        email: payload.email || null,
        email_verified: payload.email_verified === 'true' || payload.email_verified === true,
        is_private_email: payload.is_private_email === 'true' || payload.is_private_email === true,
        issued_at: payload.iat,
        expires_at: payload.exp
    };

    console.log('[AppleAuth] Verification complete. Extracted data:', {
        platform_id: result.platform_id,
        email: result.email || '(none)',
        email_verified: result.email_verified,
        is_private_email: result.is_private_email
    });

    return result;
};

/**
 * Decode Apple token without verification (for debugging)
 * @param {string} identityToken - JWT token from Apple Sign In
 * @returns {Object} Decoded token data
 */
const decodeAppleToken = (identityToken) => {
    const decoded = jwt.decode(identityToken, { complete: true });
    return decoded;
};

module.exports = {
    verifyAppleToken,
    decodeAppleToken
};
