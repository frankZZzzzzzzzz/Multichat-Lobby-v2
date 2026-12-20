import "server-only"

import { Statement } from "better-sqlite3";
import Database from "../db"

let insertLobbyStatement: Statement<[], { id: number }> | undefined;
let deleteLobbyStatement: Statement | undefined;
let insertLobbyMemberStatement: Statement | undefined;
let deleteLobbyMemberStatement: Statement | undefined;
let getMemberRoleStatement: Statement<[number, number], { role: string }> | undefined;
let updateMemberRoleStatement: Statement | undefined;

export function createNewLobby(userID: number){
  const createLobby = Database.transaction((user_id: number) => {
    const statement1 = insertLobbyStatement ??= Database.prepare(`
      INSERT INTO lobbies DEFAULT VALUES
      RETURNING id;
    `);
    const newLobbyID = statement1.get()

    if (!newLobbyID)
      return (null);

    const statement2 = insertLobbyMemberStatement ??= Database.prepare(`
      INSERT INTO lobby_members (lobby_id, user_id, role)
      VALUES (?, ?, ?);
    `);

    statement2.run(newLobbyID.id, user_id, "owner");
    return (newLobbyID);
  });

  return (createLobby(userID));
}
export function deleteLobby(lobbyID: number){
  const statement = deleteLobbyStatement ??= Database.prepare(`
    DELETE FROM lobbies
    WHERE id = lobbyID;
  `);

  statement.run();
}
export function insertLobbyMember(lobbyID: number, userID: number, role: string | null){
  const statement = insertLobbyMemberStatement ??= Database.prepare(`
    INSERT INTO lobby_members (lobby_id, user_id, role)
    VALUES (?, ?, ?);
  `);

  statement.run(lobbyID, userID, role ?? "member");
}
export function deleteLobbyMember(lobbyID: number, userID: number){
  const statement = deleteLobbyMemberStatement ??= Database.prepare(`
    DELETE FROM lobby_members
    WHERE 
      lobby_id = ? AND
      user_id = ?;
  `);

  statement.run(lobbyID, userID);
}
export function getMemberRole(lobbyID: number, userID: number){
  const statement = getMemberRoleStatement ??= Database.prepare(`
    SELECT role FROM lobby_members
    WHERE
      lobby_id = ? AND
      user_id = ?;
  `);

  return statement.get(lobbyID, userID)?.role;
}
export function updateMemberRole(lobbyID: number, userID: number, newRole: string){
  const statement = updateMemberRoleStatement ??= Database.prepare(`
    UPDATE lobby_members
    SET role = ?
    WHERE 
      lobby_id = ? AND
      user_id = ?
  `);

  statement.run(newRole, lobbyID, userID);
}