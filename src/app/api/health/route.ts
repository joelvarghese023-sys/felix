import { NextResponse } from "next/server";
import { isStorageConfigured, isSupabaseConfigured, getServerEnv } from "@/lib/env";

export async function GET() {
  const env = getServerEnv();
  return NextResponse.json(
    {
      status: "ok",
      service: "musicbyfelix",
      timestamp: new Date().toISOString(),
      capabilities: {
        database: isSupabaseConfigured(),
        storage: isStorageConfigured(),
        storageProvider: env.storageProvider,
        emailNotifications: Boolean(env.resendApiKey && env.enquiryNotificationTo),
        googleOAuth: env.googleOAuthEnabled,
      },
    },
    { status: 200 }
  );
}
