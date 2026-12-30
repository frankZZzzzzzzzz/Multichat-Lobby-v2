import "server-only"

import { Statement } from "better-sqlite3";

import Database from "../db"
import { Message } from "@/types/lobby";

let addMessageStatement: Statement | undefined;
let editMessageStatement: Statement | undefined;
let deleteMessageStatement: Statement | undefined;
let getMessageStatement: Statement | undefined
let getRecentMessagesStatement: Statement | undefined;
let getNextMessagesStatement: Statement | undefined;
let getPrevMessagesStatement: Statement | undefined; 

export function insertDBMessage(lobbyID: number, userID: number, message: string){
  const statement = addMessageStatement ??= Database.prepare(`
    INSERT INTO messages (lobby_id, user_id, message)
    VALUES (?, ?, ?)
    RETURNING user_id as userID, id as messageID, created_at as unixTimeStamp, message as text;
  `);
  console.log(`New Message (lobbyID:${lobbyID}, userID:${userID}): ${message}`)
  return statement.get(lobbyID, userID, message) as Message;
}
export function updateDBMessage(messageID: number, updatedMessage: string){
  const statement = editMessageStatement ??= Database.prepare(`
    UPDATE messages
    SET message = ?
    WHERE id = ?
    RETURNING user_id as userID, id as messageID, created_at as unixTimeStamp, message as text;
  `);
  
  return statement.get(updatedMessage, messageID) as Message;
}
export function deleteDBMessage(messageID: number){
  const statement = deleteMessageStatement ??= Database.prepare(`
    DELETE FROM messages 
    WHERE id = ?
    RETURNING user_id as userID, id as messageID, created_at as unixTimeStamp, message as text;
  `);
  
  return statement.get(messageID) as Message;
}
export function getDBMessage(userID: number, lobbyID: number, messageID: number){
  const statement = getMessageStatement ??= Database.prepare(`
    SELECT user_id as userID, id as messageID, created_at as unixTimeStamp, message as text
    FROM messages
    WHERE
      lobby_id = ? AND
      user_id = ? AND
      id = ?
  `);
  
  return statement.get(lobbyID, userID, messageID) as Message | undefined; 
}

export function getDBRecentMessages(lobbyID: number, amount: number){
  const statement = getRecentMessagesStatement ??= Database.prepare(`
    SELECT user_id as userID, id as messageID, created_at as unixTimeStamp, message as text
    FROM messages
    WHERE lobby_id = ?
    ORDER BY id DESC
    LIMIT ?
  `)

  return statement.all(lobbyID, amount) as Message[];
}

export function getDBNextMessages(lobbyID: number, lastMessageID: number, amount: number){
  const statement = getNextMessagesStatement ??= Database.prepare(`
    SELECT user_id as userID, id as messageID, created_at as unixTimeStamp, message as text
    FROM messages
    WHERE 
      lobby_id = ? AND
      id > ?
    ORDER BY id ASC
    LIMIT ?
  `);

  return statement.all(lobbyID, lastMessageID, amount) as Message[];
}

export function getDBPrevMessages(lobbyID: number, firstMessageID: number, amount: number){
  const statement = getPrevMessagesStatement ??= Database.prepare(`
    SELECT user_id as userID, id as messageID, created_at as unixTimeStamp, message as text
    FROM messages
    WHERE 
      lobby_id = ? AND
      id < ?
    ORDER BY id DESC
    LIMIT ?
  `);

  return statement.all(lobbyID, firstMessageID, amount) as Message[];
}