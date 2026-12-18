import "server-only"
import Database from "../db"

export function insertNewUser(email: string, hashedPassword: string){
  if (getHashedPassword(email) !== null)
    return (null);

  const statement = Database.prepare(`
    INSERT INTO users (email, password)
    VALUES (?, ?)
  `);

  return statement.run(email, hashedPassword).lastInsertRowid;
}
export function getUserID(sessionToken: string){

  const statement = Database.prepare<unknown[],{ userID: number }>(`
    SELECT user_id as userID FROM sessions
    WHERE token = ?
    `);
  const value = statement.get(sessionToken);
  
  return (value ?? null);
}
export function getHashedPassword(email: string){
  const statement = Database.prepare<unknown[], { userID: number, hashedPassword: string }>(`
    SELECT id AS userID, password AS hashedPassword FROM users
    where email = ?
  `);

  const value = statement.get(email);
  return (value ?? null);
}