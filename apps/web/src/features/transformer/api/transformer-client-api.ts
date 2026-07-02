/**
 * Browser-side transformer API. Used for:
 *  - polling GET /transformations/:id while a run is running
 *  - the file upload endpoint (needs the file bytes in the request body)
 */
import { env } from "@/lib/env";
import { unwrapBaseResponse } from "@/lib/api/base-response";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { FileUploadResponse, Transformation } from "../types";

async function authHeaders(extra: Record<string, string> = {}): Promise<Headers> {
  const supabase = createSupabaseBrowserClient();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const headers = new Headers(extra);
  if (session) headers.set("authorization", `Bearer ${session.access_token}`);
  return headers;
}

export async function getTransformationClientApi(id: string): Promise<Transformation> {
  const headers = await authHeaders({ accept: "application/json" });
  const res = await fetch(`${env.API_URL}/transformations/${id}`, { headers });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : `${res.status}`;
    throw new Error(message);
  }
  return unwrapBaseResponse<Transformation>(body, `/transformations/${id}`);
}

/**
 * Upload a file for text extraction. Body is raw octet-stream — the
 * API's fastify multipart-free upload pattern (same as meetings audio).
 */
export async function uploadFileClientApi(file: File): Promise<FileUploadResponse> {
  const headers = await authHeaders({
    "content-type": "application/octet-stream",
    "x-file-name": file.name,
    "x-file-content-type": file.type || "application/octet-stream",
  });
  const buffer = await file.arrayBuffer();
  const res = await fetch(`${env.API_URL}/transformations/upload`, {
    method: "POST",
    headers,
    body: buffer,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      body && typeof body === "object" && "message" in body && typeof body.message === "string"
        ? body.message
        : `${res.status}`;
    throw new Error(message);
  }
  return unwrapBaseResponse<FileUploadResponse>(body, `/transformations/upload`);
}
