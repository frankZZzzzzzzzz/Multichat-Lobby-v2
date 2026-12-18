import "server-only"

import Database from "../db"

export function addMessage(lobbyID: number, userID: number, message: string){
  const statement = Database.prepare(`
    INSERT INTO messages (lobby_id, user_id, message)
    VALUES (?, ?, ?)
  `);

  statement.run(lobbyID, userID, message)
}
export function deleteMessage(messageID: number){
  const statement = Database.prepare(`
    DELETE FROM messages 
    WHERE id = ?
  `);

  statement.run(messageID);
}
export function editMessage(messageID: number, updatedMessage: string){
  const statement = Database.prepare(`
    UPDATE messages
    SET message = ?
    WHERE id = ?
  `);

  statement.run(updatedMessage, messageID);
}