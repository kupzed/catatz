"use server";

import { createClient } from "@/configs/supabase/server";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/types/general";
import { cookies, headers } from "next/headers";
import { UAParser } from "ua-parser-js";
import { getActionLocale } from "@/i18n/get-locale";
import { getDictionary } from "@/i18n/get-dictionary";
import {
  getSessionCutoffIso,
  SESSION_HEARTBEAT_INTERVAL_MS,
} from "@/lib/session-policy";

const DEVICE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

function setDeviceCookie(
  cookieStore: Awaited<ReturnType<typeof cookies>>,
  deviceId: string,
) {
  cookieStore.set("device_id", deviceId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DEVICE_COOKIE_MAX_AGE_SECONDS,
  });
}

export async function createSessionRecord(userId: string): Promise<void> {
  const supabase = await createClient();
  const cookieStore = await cookies();
  const headersList = await headers();

  // Try to keep existing device_id or create a new one
  let deviceId = cookieStore.get("device_id")?.value;
  if (!deviceId) {
    deviceId = crypto.randomUUID();
    setDeviceCookie(cookieStore, deviceId);
  }

  const userAgent = headersList.get("user-agent") || "";
  const parser = new UAParser(userAgent);
  const browser = parser.getBrowser();
  const os = parser.getOS();
  const device = parser.getDevice();

  let deviceName = "Unknown Device";
  if (device.vendor && device.model) {
    deviceName = `${device.vendor} ${device.model}`;
  } else if (os.name) {
    deviceName = `${os.name} Device`;
  }

  // Get IP address if available
  const ipAddress = headersList.get("x-forwarded-for") || headersList.get("x-real-ip") || "";

  const sessionMetadata = {
    last_active_at: new Date().toISOString(),
    user_agent: userAgent,
    browser: browser.name ? `${browser.name} ${browser.version || ""}`.trim() : "Unknown",
    os: os.name ? `${os.name} ${os.version || ""}`.trim() : "Unknown",
    device_name: deviceName,
    ip_address: ipAddress,
  };

  // One row per (user_id, device_id). Prefer an active row, then the most recent one.
  const { data: existingSession } = await supabase
    .from("user_sessions")
    .select("id")
    .eq("user_id", userId)
    .eq("device_id", deviceId)
    .order("revoked_at", { ascending: true, nullsFirst: true })
    .order("last_active_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existingSession) {
    await supabase
      .from("user_sessions")
      .update({
        ...sessionMetadata,
        revoked_at: null,
      })
      .eq("id", existingSession.id)
      .eq("user_id", userId);
    return;
  }

  const { error: insertError } = await supabase
    .from("user_sessions")
    .insert({
      user_id: userId,
      device_id: deviceId,
      ...sessionMetadata,
    });

  // Handle race condition / unique constraint on (user_id, device_id)
  if (insertError?.code === "23505") {
    await supabase
      .from("user_sessions")
      .update({
        ...sessionMetadata,
        revoked_at: null,
      })
      .eq("user_id", userId)
      .eq("device_id", deviceId);
  }
}

export type SessionData = {
  id: string;
  user_id: string;
  device_id: string;
  device_name: string | null;
  browser: string | null;
  os: string | null;
  ip_address: string | null;
  location: string | null;
  last_active_at: string;
  created_at: string;
};

export async function getActiveSessions(): Promise<ActionResult<{ sessions: SessionData[], current_device_id: string | null }>> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const locale = await getActionLocale(supabase, user?.id);
  const dict = await getDictionary(locale);

  if (!user) {
    return { success: false, error: dict.errors.unauthorized };
  }

  const cookieStore = await cookies();
  const currentDeviceId = cookieStore.get("device_id")?.value || null;
  const cutoffIso = getSessionCutoffIso();

  const { data, error } = await supabase
    .from("user_sessions")
    .select("*")
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .gte("last_active_at", cutoffIso)
    .order("last_active_at", { ascending: false });

  if (error) {
    return { success: false, error: error.message };
  }

  return { success: true, data: { sessions: data, current_device_id: currentDeviceId } };
}

export async function revokeSession(sessionId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const locale = await getActionLocale(supabase, user?.id);
  const dict = await getDictionary(locale);

  if (!user) {
    return { success: false, error: dict.errors.unauthorized };
  }

  const { error } = await supabase
    .from("user_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("user_id", user.id);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/settings", "layout");
  return { success: true, message: dict.actions.session.sessionTerminated };
}

export async function revokeAllOtherSessions(): Promise<ActionResult> {
  const supabase = await createClient();
  const cookieStore = await cookies();
  const deviceId = cookieStore.get("device_id")?.value;
  
  const { data: { user } } = await supabase.auth.getUser();
  const locale = await getActionLocale(supabase, user?.id);
  const dict = await getDictionary(locale);

  if (!user) {
    return { success: false, error: dict.errors.unauthorized };
  }

  if (!deviceId) {
    return { success: false, error: dict.actions.session.currentDeviceNotIdentified };
  }

  const { error } = await supabase
    .from("user_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .is("revoked_at", null)
    .neq("device_id", deviceId);

  if (error) {
    return { success: false, error: error.message };
  }

  revalidatePath("/settings", "layout");
  return { success: true, message: dict.actions.session.allOtherSessionsTerminated };
}

export async function pingSessionActivity(): Promise<void> {
  const supabase = await createClient();
  const cookieStore = await cookies();
  const deviceId = cookieStore.get("device_id")?.value;
  
  if (!deviceId) return;
  
  // We only update if last_active_at is older than 5 minutes to avoid DB spam.
  // This is better done checking a cookie timestamp.
  const lastPing = cookieStore.get("last_ping")?.value;
  const now = Date.now();
  const lastPingTime = lastPing ? Number.parseInt(lastPing, 10) : Number.NaN;

  if (
    Number.isFinite(lastPingTime) &&
    now - lastPingTime < SESSION_HEARTBEAT_INTERVAL_MS
  ) {
    return; // Less than 5 minutes ago
  }
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;
  
  // Update DB
  const { data: updatedRows, error } = await supabase
    .from("user_sessions")
    .update({ last_active_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("device_id", deviceId)
    .is("revoked_at", null)
    .select("id");
    
  if (!error && updatedRows && updatedRows.length > 0) {
    cookieStore.set("last_ping", now.toString(), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24, // 1 day
    });
  }
}
