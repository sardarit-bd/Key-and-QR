/**
 * Checkout Validation Utilities
 * Reusable validation functions for checkout
 */

// Email validation
export const isValidEmail = (email) => {
    if (!email) return { valid: false, error: 'Email is required' };
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return { valid: false, error: 'Please enter a valid email address' };
    }
    return { valid: true, error: null };
};

// Phone validation (optional)
export const isValidPhone = (phone) => {
    if (!phone) return { valid: true, error: null };
    const phoneRegex = /^[\d\s\-+()]{7,20}$/;
    if (!phoneRegex.test(phone)) {
        return { valid: false, error: 'Please enter a valid phone number' };
    }
    return { valid: true, error: null };
};

// Name validation
export const isValidName = (name) => {
    if (!name || name.trim().length < 2) {
        return { valid: false, error: 'Full name is required (minimum 2 characters)' };
    }
    return { valid: true, error: null };
};

// Address validation
export const isValidAddress = (address) => {
    if (!address || address.trim().length < 5) {
        return { valid: false, error: 'Address is required (minimum 5 characters)' };
    }
    return { valid: true, error: null };
};

// City validation
export const isValidCity = (city) => {
    if (!city || city.trim().length < 2) {
        return { valid: false, error: 'City is required' };
    }
    return { valid: true, error: null };
};

// State validation
export const isValidState = (state) => {
    if (!state || state.trim().length < 2) {
        return { valid: false, error: 'State is required' };
    }
    return { valid: true, error: null };
};

// Postal code validation (required)
export const isValidPostalCode = (postalCode) => {
    if (!postalCode || postalCode.trim().length < 3) {
        return { valid: false, error: 'ZIP Code is required' };
    }
    return { valid: true, error: null };
};

// Country validation — Domestic shipping restricted to USA only
const ALLOWED_US_COUNTRIES = new Set(['US', 'USA', 'UNITED STATES', 'UNITED STATES OF AMERICA']);
export const isValidCountry = (country) => {
    if (!country || typeof country !== 'string' || country.trim() === '') {
        return { valid: false, error: 'United States (USA) shipping is required' };
    }
    if (!ALLOWED_US_COUNTRIES.has(country.trim().toUpperCase())) {
        return { valid: false, error: 'Domestic shipping is currently available within the United States (USA) only' };
    }
    return { valid: true, error: null };
};

// Gift message validation (required for gift orders; From remains optional)
export const isValidGiftMessage = (message, required = false) => {
    if (!message || !message.trim()) {
        if (required) {
            return { valid: false, error: 'Gift message is required for gift orders' };
        }
        return { valid: true, error: null };
    }
    if (message.length > 500) {
        return { valid: false, error: 'Gift message cannot exceed 500 characters' };
    }
    return { valid: true, error: null };
};

// Complete checkout form validation
export const validateCheckoutForm = (formData, checkoutItems = []) => {
    const errors = {};

    // Email is collected directly by Stripe Hosted Checkout when not already known
    if (formData.email && formData.email.trim()) {
        const emailValidation = isValidEmail(formData.email);
        if (!emailValidation.valid) errors.email = emailValidation.error;
    }

    const nameValidation = isValidName(formData.fullName);
    if (!nameValidation.valid) errors.fullName = nameValidation.error;

    const addressValidation = isValidAddress(formData.address);
    if (!addressValidation.valid) errors.address = addressValidation.error;

    const cityValidation = isValidCity(formData.city);
    if (!cityValidation.valid) errors.city = cityValidation.error;

    const stateValidation = isValidState(formData.state);
    if (!stateValidation.valid) errors.state = stateValidation.error;

    const countryValidation = isValidCountry(formData.country);
    if (!countryValidation.valid) errors.country = countryValidation.error;

    const phoneValidation = isValidPhone(formData.phone);
    if (!phoneValidation.valid) errors.phone = phoneValidation.error;

    const postalValidation = isValidPostalCode(formData.postalCode);
    if (!postalValidation.valid) errors.postalCode = postalValidation.error;

    const giftItems = Array.isArray(checkoutItems)
        ? checkoutItems.filter((item) => item?.purchaseType === 'gift')
        : [];

    if (giftItems.length > 0) {
        for (const item of giftItems) {
            const qty = Math.max(1, Number(item.qty || item.quantity || 1));
            if (item.giftOption === 'different' && qty > 1) {
                const msgs = Array.isArray(item.giftMessages) ? item.giftMessages : [];
                if (msgs.length < qty) {
                    errors.giftMessage = 'Gift message is required for every gift unit';
                    break;
                }
                for (let i = 0; i < qty; i++) {
                    const unitValidation = isValidGiftMessage(msgs[i]?.message, true);
                    if (!unitValidation.valid) {
                        errors.giftMessage = unitValidation.error;
                        break;
                    }
                }
                if (errors.giftMessage) break;
            } else {
                const sharedValidation = isValidGiftMessage(
                    item.giftMessage || formData.giftMessage,
                    true
                );
                if (!sharedValidation.valid) {
                    errors.giftMessage = sharedValidation.error;
                    break;
                }
            }
        }
    } else if (formData.purchaseType === 'gift') {
        const giftValidation = isValidGiftMessage(formData.giftMessage, true);
        if (!giftValidation.valid) errors.giftMessage = giftValidation.error;
    }

    return {
        valid: Object.keys(errors).length === 0,
        errors,
    };
};