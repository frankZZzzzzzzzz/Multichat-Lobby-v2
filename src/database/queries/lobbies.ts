import "server-only"

import { Statement } from "better-sqlite3";
import Database from "../db"
import { Member } from "@/types/lobby";

let insertLobbyStatement: Statement<[],number> | undefined;
let deleteLobbyStatement: Statement | undefined;
let insertLobbyMemberStatement: Statement | undefined;
let deleteLobbyMemberStatement: Statement | undefined;
let getMemberRoleStatement: Statement<[number, number], { role: string }> | undefined;
let updateMemberRoleStatement: Statement | undefined;
let selectLobbyListStatement: Statement | undefined;
let selectMemberListStatement: Statement | undefined;

export function insertNewLobby(){
  const statement = insertLobbyStatement ??= Database.prepare<[], number>(`
    INSERT INTO lobbies DEFAULT VALUES
    RETURNING id;
  `).pluck();

  const newLobbyID = statement.get()
  return (newLobbyID)
}
export function deleteLobby(){
  const statement = deleteLobbyStatement ??= Database.prepare(`
    DELETE FROM lobbies
    WHERE id = lobbyID;
  `);

  statement.run();
}
export function insertLobbyMember(lobbyID: number, userID: number, role: string | null = null){
  const statement = insertLobbyMemberStatement ??= Database.prepare(`
    INSERT INTO lobby_members (lobby_id, user_id, role)
    VALUES (?, ?, ?);
  `);

  return statement.run(lobbyID, userID, role ?? "member").changes === 1;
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

  return statement.get(lobbyID, userID)?.role ?? null;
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
export function selectLobbyList(userID: number){
  const statement = selectLobbyListStatement ??= Database.prepare(`
    SELECT lobby_id as lobbyID FROM lobby_members
    WHERE user_id = ?
    ORDER BY lobby_id DESC;
  `).pluck();
  return statement.all(userID) as number[];
}
export function selectMembersList(lobbyID: number){
  const statement = selectMemberListStatement ??= Database.prepare(`
    SELECT user_id as userID, role FROM lobby_members
    WHERE lobby_id = ?
    ORDER BY userID DESC
  `)
  return statement.all(lobbyID) as Member[]
}