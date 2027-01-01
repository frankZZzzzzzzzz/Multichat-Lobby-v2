import type { UserID, LobbyID, MemberRole } from "../../types/brand";
import "server-only"

import { Statement } from "better-sqlite3";
import Database from "../db"
import type { LobbySummary, Member } from "@/types/lobby";

let insertLobbyStatement: Statement<[],LobbyID> | undefined;
let deleteLobbyStatement: Statement | undefined;
let insertLobbyMemberStatement: Statement | undefined;
let deleteLobbyMemberStatement: Statement | undefined;
let getMemberRoleStatement: Statement<[LobbyID, UserID], { role: MemberRole }> | undefined;
let renameLobbyStatement: Statement<[string, LobbyID], LobbySummary> | undefined;
let updateMemberRoleStatement: Statement | undefined;
let selectLobbyListStatement: Statement<[UserID], LobbySummary> | undefined;
let selectMemberListStatement: Statement | undefined;

export function insertNewLobby(){
  const statement = insertLobbyStatement ??= Database.prepare<[], LobbyID>(`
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
export function insertLobbyMember(lobbyID: LobbyID, userID: UserID, role: string | null = null){
  const statement = insertLobbyMemberStatement ??= Database.prepare(`
    INSERT INTO lobby_members (lobby_id, user_id, role)
    VALUES (?, ?, ?);
  `);

  return statement.run(lobbyID, userID, role ?? "member").changes === 1;
}
export function deleteLobbyMember(lobbyID: LobbyID, userID: UserID){
  const statement = deleteLobbyMemberStatement ??= Database.prepare(`
    DELETE FROM lobby_members
    WHERE 
      lobby_id = ? AND
      user_id = ?;
  `);

  return statement.run(lobbyID, userID).changes === 1;
}
export function getMemberRole(lobbyID: LobbyID, userID: UserID){
  const statement = getMemberRoleStatement ??= Database.prepare(`
    SELECT role FROM lobby_members
    WHERE
      lobby_id = ? AND
      user_id = ?;
  `);

  return statement.get(lobbyID, userID)?.role ?? null;
}
export function updateMemberRole(lobbyID: LobbyID, userID: UserID, newRole: string){
  const statement = updateMemberRoleStatement ??= Database.prepare(`
    UPDATE lobby_members
    SET role = ?
    WHERE 
      lobby_id = ? AND
      user_id = ?
  `);

  statement.run(newRole, lobbyID, userID);
}
export function selectLobbyList(userID: UserID){
  const statement = selectLobbyListStatement ??= Database.prepare<[UserID], LobbySummary>(`
    SELECT lobbies.id AS lobbyID, lobbies.name AS name
    FROM lobby_members
    JOIN lobbies ON lobbies.id = lobby_members.lobby_id
    WHERE lobby_members.user_id = ?
    ORDER BY lobbies.id DESC;
  `);
  return statement.all(userID);
}
export function selectMembersList(lobbyID: LobbyID){
  const statement = selectMemberListStatement ??= Database.prepare(`
    SELECT user_id as userID, role FROM lobby_members
    WHERE lobby_id = ?
    ORDER BY userID DESC
  `)
  return statement.all(lobbyID) as Member[]
}
export function updateLobbyName(lobbyID: LobbyID, name: string){
  const statement = renameLobbyStatement ??= Database.prepare<[string, LobbyID], LobbySummary>(`
    UPDATE lobbies SET name = ? WHERE id = ?
    RETURNING id AS lobbyID, name;
  `);
  return statement.get(name, lobbyID) ?? null;
}
