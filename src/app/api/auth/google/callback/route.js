import { NextResponse } from "next/server";
import { getBackendOrigin } from "@/lib/config/api.config";

export async function GET(req) {
  const backendUrl = getBackendOrigin();
  const frontendUrl = process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3001';
  
  // Forward all query params to backend
  const url = new URL(req.url);
  const queryString = url.search;
  
  // Redirect to backend callback
  const backendCallbackUrl = `${backendUrl}/api/v1/auth/google/callback${queryString}`;
  
  console.log("Forwarding to:", backendCallbackUrl);
  
  // Just redirect - let backend handle everything
  return NextResponse.redirect(backendCallbackUrl);
}