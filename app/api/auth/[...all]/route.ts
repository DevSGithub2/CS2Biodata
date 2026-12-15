// Better Auth catch-all endpoint (/api/auth/*): forwards GET/POST requests to the Better Auth handler.
import { getAuth } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";

export const { GET, POST } = toNextJsHandler((request: Request) => getAuth().handler(request));
