import type { UserID } from "../../types/brand";
import "server-only"

import { Statement } from "better-sqlite3";

import Database from "../db"

let addSessionTokenStatement: Statement | undefined;
let invalidateSessionTokenStatement: Statement | undefined;
let sessionExistsStatement: Statement<unknown[], { id: number, user_id: UserID, token: string}> | undefined;

export function addSessionToken(userID: UserID, hashedToken: string){
  const statement = addSessionTokenStatement ??= Database.prepare(`
    INSERT INTO sessions (user_id, token)
    VALUES (?, ?)
  `); 

  statement.run(userID, hashedToken);
}
export function invalidateSessionToken(hashedSessionToken: string){
  const statement = invalidateSessionTokenStatement ??= Database.prepare(`
    DELETE FROM sessions
    WHERE token = ?
  `);

  statement.run(hashedSessionToken);
}
export function sessionExists(hashedSessionToken: string){
  const statement = 
    sessionExistsStatement ??=
      Database.prepare<unknown[], { id: number, user_id: UserID, token: string}>(`
    SELECT * FROM sessions
    WHERE token = ?
  `);

  const sessionInfo = statement.get(hashedSessionToken);
  
  if (!sessionInfo)
    return (null);

  //TODO: check session still valid

  return (sessionInfo.user_id);
}