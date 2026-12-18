import "server-only"

import { Statement } from "better-sqlite3";

import Database from "../db"

let addMessageStatement: Statement | undefined;
let editMessageStatement: Statement | undefined;
let deleteMessageStatement: Statement | undefined;

export function addMessage(lobbyID: number, userID: number, message: string){
  const statement = addMessageStatement ??= Database.prepare(`
    INSERT INTO messages (lobby_id, user_id, message)
    VALUES (?, ?, ?)
    RETURNING *;
  `);
  
  return statement.run(lobbyID, userID, message).changes == 1;
}
export function editMessage(messageID: number, updatedMessage: string){
  const statement = editMessageStatement ??= Database.prepare(`
    UPDATE messages
    SET message = ?
    WHERE id = ?
    RETURNING *;
  `);
  
  return statement.run(updatedMessage, messageID).changes == 1;
}
export function deleteMessage(messageID: number){
  const statement = deleteMessageStatement ??= Database.prepare(`
    DELETE FROM messages 
    WHERE id = ?
  `);
  
  return statement.run(messageID).changes == 1;
}