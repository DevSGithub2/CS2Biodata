import type { ApiResponse } from "@/types/api";

// Browser-side counterpart of lib/apiResponse.ts: every API route answers
// { success: true, data } or { success: false, error: { message, code } }.
// fetchApi returns `data`, or throws ApiRequestError with the server's message,
// so components don't each have to unwrap and check the response themselves.

const FALLBACK_MESSAGE = "Something went wrong. Please try again.";

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

export async function fetchApi<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = (await res.json().catch(() => null)) as ApiResponse<T> | null;

  if (body?.success === true) return body.data;

  const message = body && body.success === false ? body.error.message : FALLBACK_MESSAGE;
  const code = body && body.success === false ? body.error.code : undefined;
  throw new ApiRequestError(message || FALLBACK_MESSAGE, res.status, code);
}
