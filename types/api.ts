export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
}

export interface ApiErrorDetail {
  message: string;
  code?: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

// The logged-in user as returned by GET /api/auth/session (fields the UI reads).
// Who is signed in, for the Navbar (Steam is the only sign-in).
export interface SessionUser {
  steamId: string;
  personaName: string;
  avatar?: string;
}

// A row of the MongoDB "users" collection, as shown on the /admin/users page.
export interface StoredUser {
  steamId: string;
  personaName?: string;
  avatar?: string;
  profileUrl?: string;
  hasAuthCode?: boolean;
  lastLogin?: Date;
}
