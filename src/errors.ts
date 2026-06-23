/**
 * Base error class for all VTON SDK errors.
 */
export class VTONError extends Error {
  public readonly statusCode?: number;
  public readonly responseBody?: any;

  constructor(message: string, statusCode?: number, responseBody?: any) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.responseBody = responseBody;

    // Restore prototype chain
    Object.setPrototypeOf(this, new.target.prototype);

    if (Error.captureStackTrace) {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

/**
 * Thrown when the provided X-API-Key is missing, incorrect, or revoked.
 * Corresponds to HTTP 401.
 */
export class InvalidAPIKeyError extends VTONError {
  constructor(message: string = 'Missing, incorrect, or revoked X-API-Key header.', responseBody?: any) {
    super(message, 401, responseBody);
  }
}

/**
 * Thrown when the authenticated API Key's owner does not match the userId in the request.
 * Corresponds to HTTP 403.
 */
export class UnauthorizedError extends VTONError {
  constructor(message: string = 'User ID specified in request does not match the key owner.', responseBody?: any) {
    super(message, 403, responseBody);
  }
}

/**
 * Thrown when the specified userId does not exist in the database.
 * Corresponds to HTTP 404.
 */
export class UserNotFoundError extends VTONError {
  constructor(message: string = 'Specified userId does not exist in the database.', responseBody?: any) {
    super(message, 404, responseBody);
  }
}

/**
 * Thrown when an API Key reference query failed to find any record.
 * Corresponds to HTTP 404.
 */
export class APIKeyNotFoundError extends VTONError {
  constructor(message: string = 'API Key reference query failed to find any record.', responseBody?: any) {
    super(message, 404, responseBody);
  }
}

/**
 * Thrown when the user's credit balance is lower than the model credit cost.
 * Corresponds to HTTP 501.
 */
export class InsufficientCreditsError extends VTONError {
  constructor(message: string = 'Credit balance is lower than the model credit cost.', responseBody?: any) {
    super(message, 501, responseBody);
  }
}

/**
 * Thrown when the API returns a server error (e.g. 500 status codes).
 */
export class VTONServerError extends VTONError {
  constructor(message: string = 'Internal server error from VTON services.', statusCode: number = 500, responseBody?: any) {
    super(message, statusCode, responseBody);
  }
}

/**
 * Helper function to map HTTP responses or errors to custom VTON exceptions.
 */
export function handleApiError(statusCode: number, detailMessage: string, rawBody: any): VTONError {
  switch (statusCode) {
    case 401:
      return new InvalidAPIKeyError(detailMessage, rawBody);
    case 403:
      return new UnauthorizedError(detailMessage, rawBody);
    case 404:
      // Differentiate between user not found and API key not found based on message detail if available
      if (detailMessage.toLowerCase().includes('key')) {
        return new APIKeyNotFoundError(detailMessage, rawBody);
      }
      return new UserNotFoundError(detailMessage, rawBody);
    case 501:
      return new InsufficientCreditsError(detailMessage, rawBody);
    default:
      if (statusCode >= 500) {
        return new VTONServerError(detailMessage, statusCode, rawBody);
      }
      return new VTONError(detailMessage, statusCode, rawBody);
  }
}
