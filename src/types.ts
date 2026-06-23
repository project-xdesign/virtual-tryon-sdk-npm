/**
 * Configuration options for the VTONClient.
 */
export interface VTONClientConfig {
  /**
   * The API Key starting with `smd_live_...`
   * Required for protected operations like try-on generation and image uploads.
   */
  apiKey?: string;

  /**
   * The base URL for the backend API.
   * Defaults to production: `https://apisdk.snapmydesign.com/api/v1`
   */
  baseUrl?: string;
}

/**
 * Model execution names.
 */
export type VTONModelName = 'fast' | 'medium' | 'quality';

/**
 * Request payload to trigger a virtual try-on generation.
 */
export interface VTONRequest {
  /**
   * The model speed/quality tier.
   * Options: "fast", "medium", "quality"
   */
  model_name: VTONModelName;

  /**
   * List of 1 to 4 clothes image URLs.
   */
  inputClothesImageUrls: string[];

  /**
   * List of up to 4 reference model image URLs.
   */
  inputPersonImageUrls?: string[];

  /**
   * Description instruction (e.g. "Replace the shirt with...")
   * If left blank, the backend generates one automatically.
   */
  prompt?: string;

  /**
   * User ID associated with the API key owner.
   * Note: The backend will overwrite this with the authenticated API key's owner.
   */
  userId?: string;

  /**
   * Model version. Defaults to 1.1. Options: 1.0, 1.1.
   */
  version?: number;

  /**
   * Optional internal product SKU/ID (e.g., "SKU_1234").
   */
  productId?: string;

  /**
   * Optional end-consumer ID of the client platform (e.g. Myntra consumer ID).
   */
  externalUserId?: string;

  /**
   * Optional client-defined metadata (arbitrary key-value pairs).
   */
  metadata?: Record<string, any>;
}

/**
 * Response payload returned from a virtual try-on generation.
 */
export interface VTONResponse {
  success: boolean;
  outputImageUrls: string[];
  generationId: string;
  inputClothesImageUrls: string[];
  inputPersonImageUrls: string[];
  userId: string;
  statusCode: number;
  creditCost: number;
  modelName: VTONModelName;
  message: string;
  version: number;
  prompt?: string;
  productId?: string;
  externalUserId?: string;
  metadata?: Record<string, any>;
  startTimestamp?: number;
  endTimestamp?: number;
  apiKeyLabel?: string;
}

/**
 * An item in the uploaded assets response.
 */
export interface UploadedAsset {
  id: string;
  url: string;
}

/**
 * Response returned from VTON image uploads.
 */
export interface UploadResponse {
  success: boolean;
  uploaded: UploadedAsset[];
  statusCode: number;
  message: string;
}

/**
 * Parameters for fetching VTON generation history.
 */
export interface VTONHistoryParams {
  /**
   * The user ID whose history is retrieved.
   */
  userId: string;

  /**
   * Number of records to return (1-100). Default is 20.
   */
  limit?: number;

  /**
   * Filter generations started on or after this UNIX timestamp (in seconds).
   */
  startTimestamp?: number;

  /**
   * Filter generations ended on or before this UNIX timestamp (in seconds).
   */
  endTimestamp?: number;

  /**
   * Filter generations by API key label used.
   */
  apiKeyLabel?: string;

  /**
   * Filter generations by the client's end-consumer ID.
   */
  externalUserId?: string;

  /**
   * Filter generations by catalog product SKU/ID.
   */
  productId?: string;
}

/**
 * Represents a historical generation record.
 */
export interface VTONHistoryRecord {
  referenceId: string;
  generationId: string;
  userId: string;
  creditCost: number;
  numberOfImages: number;
  outputImageUrls: string[];
  inputClothesImageUrls: string[];
  inputPersonImageUrls: string[];
  prompt: string;
  platform: string;
  version: number;
  modelName: string;
  backendModelName: string;
  apiKeyLabel: string;
  startTimestamp: number;
  endTimestamp: number;
  timestamp: {
    _seconds: number;
    _nanoseconds: number;
  };
  productId?: string;
  externalUserId?: string;
  metadata?: Record<string, any>;
}

/**
 * Paginated response containing VTON generation history.
 */
export interface VTONHistoryResponse {
  success: boolean;
  data: VTONHistoryRecord[];
  nextCursor?: string;
  limit: number;
  totalCount: number;
}

/**
 * Health check response.
 */
export interface HealthCheckResponse {
  status: number;
  message: string;
  mode: string;
  data: any[];
}

/**
 * Request payload for creating an API key.
 */
export interface ApiKeyCreateRequest {
  userId: string;
  label: string;
}

/**
 * Response payload returned when an API key is created.
 */
export interface ApiKeyCreatedResponse {
  keyId: string;
  userId: string;
  apiKey: string;
  label: string;
  createdAt: string;
  message: string;
}

/**
 * Metadata summary of an API key.
 */
export interface ApiKeySummary {
  keyId: string;
  userId: string;
  keyPrefix: string;
  apiKey: string;
  label: string;
  createdAt: string;
  revoked: boolean;
}

/**
 * Request payload for user registration.
 */
export interface UserRegistrationRequest {
  emailId: string;
  name: string;
  profileUrl?: string;
  timestamp?: string;
  userId: string;
  companyName?: string;
  phoneNumber?: string;
}

/**
 * User account details returned in responses.
 */
export interface UserDetails {
  emailId: string;
  name: string;
  profileUrl: string;
  timestamp: string;
  userId: string;
  companyName: string;
  phoneNumber: string;
  registrationDate: string;
  lastSignIn: string;
  accountType: string;
}

/**
 * Response payload from registering a user.
 */
export interface UserRegisterResponse {
  success: boolean;
  message: string;
  user: UserDetails;
  statusCode: number;
}

/**
 * User credit balance details.
 */
export interface UserCredits {
  user: {
    userId: string;
  };
  credits: number;
}

/**
 * Response containing user credits details.
 */
export interface UserCreditsResponse {
  success: boolean;
  message: string;
  credits: UserCredits;
  statusCode: number;
}

/**
 * Profile and credits metadata for a user.
 */
export interface UserProfileDetails {
  userId: string;
  emailId: string;
  name: string;
  profileUrl: string;
  companyName: string;
  phoneNumber: string;
  registrationDate: string;
  credits: number;
  accountType: string;
  lastSignIn: string;
}

/**
 * Response containing detailed user profile information.
 */
export interface ProfileDetailsResponse {
  success: boolean;
  message: string;
  statusCode: number;
  data: UserProfileDetails;
}

/**
 * Request payload to update user profile.
 */
export interface UpdateProfileRequest {
  name?: string;
  companyName?: string;
  phoneNumber?: string;
}

/**
 * Response from updating profile.
 */
export interface UpdateProfileResponse {
  success: boolean;
  message: string;
  statusCode: number;
  data: {
    userId: string;
    name: string;
    companyName: string;
    phoneNumber: string;
    updatedAt: string;
  };
}

/**
 * Response from deleting user account.
 */
export interface DeleteAccountResponse {
  success: boolean;
  message: string;
  statusCode: number;
  data: {
    userId: string;
    deletedAt: string;
    deletedCollections: string[];
  };
}

/**
 * Timestamp representation returned in database responses.
 */
export interface DBTimestamp {
  seconds: number;
  nanoseconds: number;
}

/**
 * Response containing subscription status.
 */
export interface SubscriptionResponse {
  endingTimestamp: DBTimestamp | null;
  subscriptionId: string | null;
  transactionId: string | null;
  transactionTimestamp: DBTimestamp | null;
  type: string;
  userId: string;
  message: string;
  statusCode: number;
  subscriptionCode: number;
  previous_type: string | null;
  previous_subscriptionCode: number | null;
}
