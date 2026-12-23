/**
 * @file errorMapper.js
 * @description Maps API errors to frontend i18n translation keys.
 * Known backend messages are matched first; otherwise the HTTP status decides.
 * @module user/utils/errorMapper
 * @author Nico Paez
 */

/**
 * Maps an API error to an i18n key.
 *
 * @param {Error|string} errorOrMessage - An ApiError (preferred) or a raw backend message.
 * @returns {string} The corresponding i18n key path relative to the namespace.
 */
export const mapBackendErrorToKey = (errorOrMessage) => {
    const message =
        typeof errorOrMessage === "string"
            ? errorOrMessage
            : errorOrMessage?.message;
    const status = errorOrMessage?.status;

    switch ((message || "").trim()) {
        // --- Login Errors ---
        case "Invalid credentials, could not log you in.":
        case "Could not log you in, please check your credentials.":
            return "backendErrors.invalidCredentials";

        case "Logging in failed, please try again later.":
            return "backendErrors.serverError";

        // --- Register Errors ---
        case "Invalid inputs passed, please check your data.":
            return "backendErrors.invalidInputs";

        case "User exists already, please login instead.":
            return "backendErrors.userExists";

        case "Registering user failed, please try again later.":
            return "backendErrors.registerFailed";

        default:
            break;
    }

    // --- Fallback by HTTP status ---
    if (status === 0) return "backendErrors.network";
    if (status === 429) return "backendErrors.tooManyRequests";
    if (status === 422) return "backendErrors.invalidInputs";
    if (status >= 500) return "backendErrors.serverError";

    return "backendErrors.unknown";
};