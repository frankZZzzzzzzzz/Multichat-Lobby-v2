import type { UserID } from "../types/brand";
import "server-only"

import { cookies } from "next/headers";

import { createSession } from "@/services/sessions";
import { AuthenticationSuccess } from "@/types/authentication";

export function sessionCookieNameFromUserID(userID: UserID){
  return `session_${userID}`
}
export function userIDFromSessionCookieName(sessionCookieName: string){
  return Number(sessionCookieName.slice("session_".length));
}
export async function startNewSession(userID: UserID){
  const sessionToken = createSession(userID);
  await setCookie(sessionCookieNameFromUserID(userID), sessionToken);
  return { userID, success: true } as AuthenticationSuccess;
}
async function setCookie(key: string, token: string, expiresAt: Date | null = null){
  const cookieStore = await cookies();
  const Optionals: {
    httpOnly: boolean;
    secure: boolean;
    sameSite: "lax";
    path: string;
    maxAge?: number;
    expires?: Date;
  } = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  };

  if (expiresAt == null)
    Optionals.maxAge = 60*60*24;
  else
    Optionals.expires = expiresAt;
  
  cookieStore.set(key, token, Optionals);
}