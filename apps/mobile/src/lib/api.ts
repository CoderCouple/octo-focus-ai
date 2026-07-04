import { createApiClient } from "@octofocus/api-client";
import { env } from "../env";
import { getBearerToken } from "./supabase";

/**
 * Shared API client for every mobile call. Envelope handling +
 * error shape are inherited from @octofocus/api-client (the web app
 * uses the same package). The bearer source is the mobile Supabase
 * session — swapped in fresh on every request.
 */
export const api = createApiClient({
  baseUrl: env.API_URL,
  getBearerToken,
});
