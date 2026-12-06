import Database from "./db"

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