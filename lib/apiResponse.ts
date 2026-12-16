import { NextResponse } from 'next/server';
import { ApiResponse } from '@/types/api';
import { ZodError } from 'zod';

// `headers` is optional, e.g. Cache-Control for per-user answers.
export function successResponse<T>(data: T, status = 200, headers?: HeadersInit) {
  return NextResponse.json<ApiResponse<T>>(
    { success: true, data },
    { status, headers }
  );
}

export function errorResponse(message: string, status = 400, code = 'BAD_REQUEST', details?: unknown) {
  return NextResponse.json<ApiResponse<never>>(
    {
      success: false,
      error: { message, code, details },
    },
    { status }
  );
}

// The only text visitors see for unexpected errors. The real error goes to the server log
// instead, because err.message can contain internal details (database hosts, URLs, paths).
export const GENERIC_SERVER_ERROR = 'Something went wrong. Please try again.';

// For a route's catch block: logs the real error under `logLabel` and returns a safe answer.
//   } catch (err) { return handleApiError(err, "Friends Error"); }
export function handleApiError(err: unknown, logLabel: string) {
  console.error(`[${logLabel}]`, err);

  if (err instanceof ZodError) {
    return errorResponse('Invalid request.', 400, 'VALIDATION_ERROR', err.issues);
  }
  return errorResponse(GENERIC_SERVER_ERROR, 500, 'INTERNAL_SERVER_ERROR');
}
