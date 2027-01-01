"use server"
import type { UserID, Email } from "../types/brand";

import "server-only"

import { cookies } from 'next/headers';

import { verifyCredentials } from '@/services/users';
import { destroySession, getSessionUserInfo, validateSessionToken } from '@/services/sessions';
import { AuthContextType, AuthenticationFailure, AuthenticationSuccess } from "@/types/authentication";
import { startNewSession } from "@/lib/sessionCookie";


export async function login(email: string, password: string){
  const userID = await verifyCredentials(email, password)
  if (!userID)
    return { error: "Invalid Credentials", success: false } as AuthenticationFailure;

  return (await startNewSession(userID));
}
export async function logoutSession(userID: UserID){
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

export async function validateSession(userID: UserID)
  : Promise<AuthContextType["userID"]>{
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get(`session_${userID}`);

  if (sessionCookie){
    const userID = validateSessionToken(sessionCookie.value);
    if (userID)
      return userID;

    cookieStore.delete(`session_${userID}`);
  }
  return (null);
}
export async function validateRandomAvailableSession(){
  const cookieStore = await cookies();
  const allSessions = cookieStore.getAll().filter(({ name }) => name.startsWith("session_"));

  const session = allSessions.at(0);
  if (!session)
    return (null);

  const userID = validateSessionToken(session.value);
  if (!userID)
    return (null);

  return (userID);
}

export async function getAllSessions(){
  const cookieStore = await cookies();
  const allSessions = cookieStore.getAll().filter(({ name }) => name.startsWith("session_"));

  const allActiveSessionInfo: { userID: UserID, email: Email }[] = [];

  allSessions.forEach((session) => {
    const userInfo = getSessionUserInfo(session.value);

    if (userInfo)
      allActiveSessionInfo.push(userInfo);
    else
      cookieStore.delete(session.name);
  })

  return (allActiveSessionInfo);
}