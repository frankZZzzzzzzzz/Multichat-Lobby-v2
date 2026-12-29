export function sessionCookieNameFromUserID(userID: number){
  return `session_${userID}`
}
export function userIDFromSessionCookieName(sessionCookieName: string){
  return Number(sessionCookieName.slice("session_".length));
}