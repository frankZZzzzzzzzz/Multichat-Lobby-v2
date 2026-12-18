import "server-only"
import Database from "../db"

export function addSessionToken(userID: number, hashedToken: string){
  const statement = Database.prepare(`
    INSERT INTO sessions (user_id, token)
    VALUES (?, ?)
  `);

  statement.run(userID, hashedToken);
}
export function invalidateSessionToken(hashedSessionToken: string){
  const statement = Database.prepare(`
    DELETE FROM sessions
    WHERE token = ?
  `);

  statement.run(hashedSessionToken);
}
export function sessionExists(hashedSessionToken: string){
  const statement = Database.prepare<unknown[], { id: number, user_id: number, token: string}>(`
    SELECT * FROM sessions
    WHERE token = ?
  `);

  const sessionInfo = statement.get(hashedSessionToken);
  
  if (!sessionInfo)
    return (null);

  //TODO: check session still valid

  return (sessionInfo.user_id);
}