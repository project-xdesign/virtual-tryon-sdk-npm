import {
  VTONClientConfig,
  VTONRequest,
  VTONResponse,
  UploadResponse,
  VTONHistoryParams,
  VTONHistoryResponse,
  HealthCheckResponse,
  ApiKeyCreateRequest,
  ApiKeyCreatedResponse,
  ApiKeySummary,
  UserRegistrationRequest,
  UserRegisterResponse,
  UserCreditsResponse,
  ProfileDetailsResponse,
  UpdateProfileRequest,
  UpdateProfileResponse,
  DeleteAccountResponse,
  SubscriptionResponse,
} from './types';
import { handleApiError, InvalidAPIKeyError, VTONError } from './errors';
import { prepareUploadFiles, UploadFile } from './utils';

/**
 * Snapmydesign Virtual Try-On SDK client.
 * Provides programmatic access to VTON generation, uploading assets, history, and profile/key management.
 */
export class VTONClient {
  public apiKey: string;
  public baseUrl: string;

  constructor(config?: VTONClientConfig) {
    const envApiKey =
      typeof process !== 'undefined'
        ? process.env?.SMD_API_KEY || process.env?.VTON_API_KEY
        : undefined;

    this.apiKey = config?.apiKey || envApiKey || '';
    this.baseUrl = config?.baseUrl || 'https://apisdk.snapmydesign.com/api/v1';
  }

  /**
   * Helper request handler.
   */
  private async request<T>(
    path: string,
    options: {
      method: 'GET' | 'POST' | 'PUT' | 'DELETE';
      body?: any;
      headers?: Record<string, string>;
      useApiKey?: boolean;
    }
  ): Promise<T> {
    const url = `${this.baseUrl}${path}`;
    const headers: Record<string, string> = { ...options.headers };

    if (options.useApiKey !== false && this.apiKey) {
      headers['X-API-Key'] = this.apiKey;
    }

    const fetchOptions: RequestInit = {
      method: options.method,
      headers,
    };

    if (options.body) {
      if (options.body instanceof FormData) {
        fetchOptions.body = options.body;
      } else {
        headers['Content-Type'] = 'application/json';
        fetchOptions.body = JSON.stringify(options.body);
      }
    }

    let response: Response;
    try {
      response = await fetch(url, fetchOptions);
    } catch (error) {
      throw new VTONError(
        `Network error connecting to VTON API: ${(error as Error).message}`
      );
    }

    let rawBody: any;
    const contentType = response.headers.get('Content-Type') || '';
    if (contentType.includes('application/json')) {
      try {
        rawBody = await response.json();
      } catch {
        rawBody = null;
      }
    } else {
      try {
        rawBody = await response.text();
      } catch {
        rawBody = null;
      }
    }

    if (!response.ok) {
      let message = 'API Request Failed';
      if (rawBody && typeof rawBody === 'object') {
        message = rawBody.detail || rawBody.message || JSON.stringify(rawBody);
      } else if (typeof rawBody === 'string') {
        message = rawBody;
      }
      throw handleApiError(response.status, message, rawBody);
    }

    return rawBody as T;
  }

  /**
   * Health Check: Verify the availability of the VTON services.
   * Path: `GET /vton`
   */
  async healthCheck(): Promise<HealthCheckResponse> {
    return this.request<HealthCheckResponse>('/vton', {
      method: 'GET',
      useApiKey: false,
    });
  }

  /**
   * Upload VTON Images: Upload local/remote images (person or garments) to obtain URLs.
   * Path: `POST /vton/upload`
   * @param userId The user ID associated with the API key owner.
   * @param files Array of UploadFile items.
   * @param resolution Optional target resolution limit (default is 1000).
   */
  async uploadImages(
    userId: string,
    files: UploadFile[],
    resolution?: number
  ): Promise<UploadResponse> {
    if (!this.apiKey) {
      throw new InvalidAPIKeyError(
        'API Key must be provided in client config for image uploads.'
      );
    }

    const prepared = await prepareUploadFiles(files);
    const formData = new FormData();
    formData.append('userId', userId);

    if (resolution !== undefined) {
      formData.append('resolution', resolution.toString());
    }

    for (const item of prepared) {
      formData.append('files', item.blob, item.name);
    }

    return this.request<UploadResponse>('/vton/upload', {
      method: 'POST',
      body: formData,
    });
  }

  /**
   * Generate Try-On: Trigger virtual try-on generation.
   * Path: `POST /vton/generate`
   */
  async generateTryOn(request: VTONRequest): Promise<VTONResponse> {
    if (!this.apiKey) {
      throw new InvalidAPIKeyError(
        'API Key must be provided in client config for try-on generation.'
      );
    }

    const payload = {
      version: 1.1,
      ...request,
    };

    return this.request<VTONResponse>('/vton/generate', {
      method: 'POST',
      body: payload,
    });
  }

  /**
   * Get Historical Generations: Retrieve paginated list of try-on requests.
   * Path: `GET /history`
   */
  async getHistory(params: VTONHistoryParams): Promise<VTONHistoryResponse> {
    const query = new URLSearchParams();
    query.append('userId', params.userId);

    if (params.limit !== undefined) {
      query.append('limit', params.limit.toString());
    }
    if (params.startTimestamp !== undefined) {
      query.append('startTimestamp', params.startTimestamp.toString());
    }
    if (params.endTimestamp !== undefined) {
      query.append('endTimestamp', params.endTimestamp.toString());
    }
    if (params.apiKeyLabel !== undefined) {
      query.append('apiKeyLabel', params.apiKeyLabel);
    }
    if (params.externalUserId !== undefined) {
      query.append('externalUserId', params.externalUserId);
    }
    if (params.productId !== undefined) {
      query.append('productId', params.productId);
    }

    return this.request<VTONHistoryResponse>(`/history?${query.toString()}`, {
      method: 'GET',
    });
  }

  /**
   * Generate API Key: Create a new developer API key.
   * Path: `POST /apikey/generate`
   */
  async generateApiKey(
    userId: string,
    label: string
  ): Promise<ApiKeyCreatedResponse> {
    return this.request<ApiKeyCreatedResponse>('/apikey/generate', {
      method: 'POST',
      body: { userId, label },
    });
  }

  /**
   * List API Keys: Fetch summary details of all API keys.
   * Path: `GET /apikey`
   */
  async listApiKeys(userId: string): Promise<ApiKeySummary[]> {
    return this.request<ApiKeySummary[]>(
      `/apikey?userId=${encodeURIComponent(userId)}`,
      {
        method: 'GET',
      }
    );
  }

  /**
   * Revoke API Key: Permanently delete an API key.
   * Path: `DELETE /apikey/{key_id}`
   */
  async revokeApiKey(
    userId: string,
    keyId: string
  ): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>(
      `/apikey/${encodeURIComponent(keyId)}?userId=${encodeURIComponent(
        userId
      )}`,
      {
        method: 'DELETE',
      }
    );
  }

  /**
   * Register User: Add a new developer user profile to the SDK database.
   * Path: `POST /user/register`
   */
  async registerUser(
    user: UserRegistrationRequest
  ): Promise<UserRegisterResponse> {
    return this.request<UserRegisterResponse>('/user/register', {
      method: 'POST',
      body: user,
    });
  }

  /**
   * Check User Credits: Retrieve the remaining balance of credits.
   * Path: `POST /user/credits`
   */
  async getUserCredits(userId: string): Promise<UserCreditsResponse> {
    return this.request<UserCreditsResponse>('/user/credits', {
      method: 'POST',
      body: { userId },
    });
  }

  /**
   * Get Profile Details: Retrieve complete user details, tier, and credits.
   * Path: `POST /user/profile-details`
   */
  async getProfileDetails(userId: string): Promise<ProfileDetailsResponse> {
    return this.request<ProfileDetailsResponse>('/user/profile-details', {
      method: 'POST',
      body: { userId },
    });
  }

  /**
   * Update Profile Details: Update name, company name, and phone.
   * Path: `POST /user/profile`
   */
  async updateProfile(
    userId: string,
    profile: UpdateProfileRequest
  ): Promise<UpdateProfileResponse> {
    return this.request<UpdateProfileResponse>('/user/profile', {
      method: 'POST',
      body: { userId, ...profile },
    });
  }

  /**
   * Delete User Account: Permanent account wiping.
   * Path: `POST /user/delete-account`
   */
  async deleteAccount(userId: string): Promise<DeleteAccountResponse> {
    return this.request<DeleteAccountResponse>('/user/delete-account', {
      method: 'POST',
      body: { userId },
    });
  }

  /**
   * Get Subscription Status: Retrieve details of active recurring plan.
   * Path: `POST /subscription/status`
   */
  async getSubscriptionStatus(
    userId: string
  ): Promise<SubscriptionResponse> {
    return this.request<SubscriptionResponse>('/subscription/status', {
      method: 'POST',
      body: { userId },
    });
  }
}
