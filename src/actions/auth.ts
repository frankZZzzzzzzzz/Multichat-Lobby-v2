"use server"
import "server-only"

import { cookies } from 'next/headers';
import { ResponseCookie } from 'next/dist/compiled/@edge-runtime/cookies';

import { verifyCredentials } from '@/services/users';
import { createSession, destroySession, validateSessionToken } from '@/services/sessions';
import { AuthContextType, AuthenticationFailure, AuthenticationSuccess } from "@/types/authentication";


function sessionCookieName(userID: number){
  return `session_${userID}`
}
function sessionCookieUserID(sessionCookieName: string){
  return Number(sessionCookieName.slice("session_".length));
}
async function setCookie(key: string, token: string, expiresAt: Date | null = null){
  const cookieStore = await cookies();
  const Optionals = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
  } as ResponseCookie;

  if (expiresAt == null)
    Optionals.maxAge = 60*60*24;
  else
    Optionals.expires = expiresAt;
  
  cookieStore.set(key, token, Optionals);
}
export async function startNewUserSession(userID: number){
  const sessionToken = createSession(userID);
  await setCookie(sessionCookieName(userID), sessionToken);
  return { userID, success: true } as AuthenticationSuccess;
}
export async function login(email: string, password: string){
  const userID = await verifyCredentials(email, password)
  if (!userID)
    return { error: "Invalid Credentials", success: false } as AuthenticationFailure;

  return (await startNewUserSession(userID));
}

export async function logoutSession(userID: number){
  const cookieStore = await cookies();
  const name = `session_${userID}`;
  const sessionToken = cookieStore.get(name)?.value;

  if (sessionToken)
    destroySession(sessionToken);
  
  cookieStore.delete(name);
}

export async function logoutAllSession(){
  const cookieStore = await cookies();
  const allSessions = cookieStore.getAll().filter(({ name }) => name.startsWith("session_"));
  for (const session of allSessions){
    destroySession(session.value);
    cookieStore.delete(session.name);
  }
}

export async function hasValidSessions(){
  const cookieStore = await cookies();
  const allSessions = cookieStore.getAll().filter(({ name }) => name.startsWith("session_"));

  for (const session of allSessions)
    if (validateSessionToken(session.name))
      return (true);
}

export async function getRandomSession(){
  const cookieStore = await cookies();
  const session = cookieStore
    .getAll()
    .find(({ name }) => name.startsWith("session_"));

  return (session?.name ?? null);
}
export async function validateSession(userID: number)
  : Promise<AuthContextType["userID"]>{
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(`session_${userID}`);

  if (sessionCookie ){
    validateSessionToken(sessionCookie.value);
    return sessionCookieUserID(sessionCookie.name)
  }
  return (null);
}