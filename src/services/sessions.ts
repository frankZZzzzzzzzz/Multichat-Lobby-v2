import type { UserID } from "../types/brand";
import "server-only"

import { createHash, randomBytes } from "node:crypto";
import { addSessionToken, invalidateSessionToken, sessionExists } from "@/database/queries/sessions";
import { getEmail } from "@/database/queries/users";

function hashSession(SessionToken: string){
  return createHash('sha256').update(SessionToken).digest("base64url");
}
export function createSession(userID: UserID){
  const token = randomBytes(32).toString('base64url');
  const hashedToken = createHash('sha256').update(token).digest("base64url");

  addSessionToken(userID, hashedToken);

  return token;
}

export function destroySession(SessionToken: string){
  const hashedToken = createHash('sha256').update(SessionToken).digest("base64url");
  invalidateSessionToken(hashedToken);
}

//DB stores the hashed Session Token
export function validateSessionToken(SessionToken: string){
  const userID = sessionExists(hashSession(SessionToken));

  return (userID ?? null);
}

export function getSessionUserInfo(SessionToken: string){
  const userID = validateSessionToken(SessionToken);

  if (!userID)
      return (null);

  const email = getEmail(userID);
  if (email === null)
    return null;

  return ({ userID, email })
}