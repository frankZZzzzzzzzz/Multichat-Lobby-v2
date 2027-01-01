import { brandCast, UserID, Email, PasswordHash } from "../../types/brand";
import "server-only"

import { Statement } from "better-sqlite3";

import Database from "../db"

let insertNewUserStatement: Statement | undefined;
let getUserIDStatement: Statement | undefined;
let getHashedPasswordStatement: Statement<unknown[], { userID: UserID, hashedPassword: PasswordHash }> | undefined;
let getEmailStatement: Statement<unknown[], { email: Email }> | undefined;

export function insertNewUser(email: string, hashedPassword: string){
  if (getHashedPassword(email) !== null)
    return (null);

  const statement = insertNewUserStatement ??= Database.prepare(`
    INSERT INTO users (email, password)
    VALUES (?, ?)
  `);

  return brandCast<UserID>(Number(statement.run(email, hashedPassword).lastInsertRowid));
}
export function getUserID(sessionToken: string){

  const statement = getUserIDStatement ??= Database.prepare<unknown[],{ userID: UserID }>(`
    SELECT user_id as userID FROM sessions
    WHERE token = ?
    `);
  const value = statement.get(sessionToken);
  
  return (value ?? null);
}
export function getHashedPassword(email: string){
  const statement = 
    getHashedPasswordStatement ??= 
      Database.prepare<unknown[], { userID: UserID, hashedPassword: PasswordHash }>(`
    SELECT id AS userID, password AS hashedPassword FROM users
    where email = ?
  `);

  const value = statement.get(email);
  return (value ?? null);
}
export function getEmail(userID: UserID){
  const statement = 
    getEmailStatement ??= 
      Database.prepare<unknown[], { email: Email }>(`
    SELECT email FROM users
    WHERE id = ?
  `)

  const email = statement.get(userID)?.email;
  return (email ?? null)
}