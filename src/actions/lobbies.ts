"use server"
import type { UserID, LobbyID } from "../types/brand";

import { selectLobbyList } from "@/database/queries/lobbies";
import { validateSession } from "./auth";
import { addMember, createNewLobby, getMemberList, renameLobby } from "@/services/lobbies";

export async function getLobbyList(userID: UserID){
  if (!await validateSession(userID))
    throw new Error("Not logged in");

  return selectLobbyList(userID);
}
export async function createNewLobbyAction(userID: UserID){
  if (!await validateSession(userID))
    throw new Error("Not logged in");

  const lobbyID = createNewLobby(userID);
  return (lobbyID);
}
export async function getMemberListAction(lobbyID: LobbyID, userID: UserID){
  if (!await validateSession(userID))
    throw new Error("Not logged in");

  return getMemberList(lobbyID, userID);
}
export async function addMemberAction(lobbyID: LobbyID, userID: UserID, inviteeID: UserID){
  if (!await validateSession(userID))
    throw new Error("Not logged in");

  if (addMember(lobbyID, userID, inviteeID))
    return ("User successfully added");
  return ("User could not be added");
}
export async function renameLobbyAction(lobbyID: LobbyID, userID: UserID, name: string){
  const validatedUserID = await validateSession(userID);
  if (!validatedUserID)
    throw new Error("Not logged in");

  return renameLobby(lobbyID, validatedUserID, name);
}
