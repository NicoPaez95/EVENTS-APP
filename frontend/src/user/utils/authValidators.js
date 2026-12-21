/**
 * @file authValidators.js
 * @description Auth Validation Utilities.
 * Pure functions enforcing business rules for user identity inputs. They are decoupled
 * from the UI and return i18n keys (not final text), so the calling feature decides the language.
 * Password limits mirror the backend route validation (8-72 characters on register).
 * @module Utils/AuthValidators
 * @author Nico Paez
 */

/**
 * Minimum password length accepted on registration. Mirrors the backend rule.
 * @constant {number}
 */
export const PASSWORD_MIN_LENGTH = 8;

/**
 * Maximum password length. bcrypt only uses the first 72 bytes.
 * @constant {number}
 */
export const PASSWORD_MAX_LENGTH = 72;

/**
 * Basic email shape check (the backend runs the strict validation).
 * @constant {RegExp}
 */
const EMAIL_PATTERN = /^\S+@\S+\.\S+$/;

/**
 * @typedef {object} ValidationError
 * @property {string} key - i18n key resolved in the "events" namespace.
 * @property {object} [values] - Interpolation values for the translation (e.g. { min: 8 }).
 */

/**
 * Validates an email value.
 *
 * @param {string} email - Raw email typed by the user.
 * @returns {ValidationError|null} An error descriptor, or null when valid.
 */
const checkEmail = (email) => {
    const value = typeof email === "string" ? email.trim() : "";
    if (!value) return { key: "validation.email.required" };
    if (!EMAIL_PATTERN.test(value)) return { key: "validation.email.invalid" };
    return null;
};

/**
 * Validates login credentials. Only presence and maximum length are checked:
 * enforcing a minimum here would lock out accounts created under older rules.
 *
 * @function validateLogin
 * @param {object} values - The form state containing email and password.
 * @param {string} values.email - User provided email.
 * @param {string} values.password - User provided password.
 * @returns {Object<string, ValidationError>} Errors keyed by field name. Empty object if valid.
 */
export const validateLogin = (values) => {
    const errors = {};

    const emailError = checkEmail(values.email);
    if (emailError) errors.email = emailError;

    if (!values.password) {
        errors.password = { key: "validation.password.required" };
    } else if (values.password.length > PASSWORD_MAX_LENGTH) {
        errors.password = {
            key: "validation.password.tooLong",
            values: { max: PASSWORD_MAX_LENGTH },
        };
    }

    return errors;
};

/**
 * Validates registration data. Applies the full password policy (8-72 characters).
 *
 * @function validateRegister
 * @param {object} values - The form state including name, email, and password.
 * @param {string} values.name - User's full name.
 * @param {string} values.email - User provided email.
 * @param {string} values.password - User provided password.
 * @returns {Object<string, ValidationError>} Combined errors for all registration fields.
 */
export const validateRegister = (values) => {
    const errors = {};

    if (!values.name || !values.name.trim()) {
        errors.name = { key: "validation.name.required" };
    }

    const emailError = checkEmail(values.email);
    if (emailError) errors.email = emailError;

    if (!values.password) {
        errors.password = { key: "validation.password.required" };
    } else if (values.password.length < PASSWORD_MIN_LENGTH) {
        errors.password = {
            key: "validation.password.tooShort",
            values: { min: PASSWORD_MIN_LENGTH },
        };
    } else if (values.password.length > PASSWORD_MAX_LENGTH) {
        errors.password = {
            key: "validation.password.tooLong",
            values: { max: PASSWORD_MAX_LENGTH },
        };
    }

    return errors;
};

/**
 * Resolves validation error descriptors into translated strings.
 *
 * @function translateValidationErrors
 * @param {Object<string, ValidationError>} errors - Output of a validator.
 * @param {function(string, object=): string} t - i18next translate function.
 * @returns {Object<string, string>} Errors keyed by field name, with translated messages.
 */
export const translateValidationErrors = (errors, t) =>
    Object.fromEntries(
        Object.entries(errors).map(([field, { key, values }]) => [
            field,
            t(key, values),
        ])
    );