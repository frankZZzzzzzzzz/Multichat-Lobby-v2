"use server"
import { selectLobbyList } from "@/database/queries/lobbies";
import { validateSession } from "./auth";
import { addMember, createNewLobby, getMemberList } from "@/services/lobbies";

export async function getLobbyList(userID: number){
  if (!await validateSession(userID))
    throw new Error("Not logged in");

  return selectLobbyList(userID);
}
export async function createNewLobbyAction(userID: number){
  if (!await validateSession(userID))
    throw new Error("Not logged in");

  const lobbyID = createNewLobby(userID);
  return (lobbyID);
}
export async function getMemberListAction(lobbyID: number, userID: number){
  if (!await validateSession(userID))
    throw new Error("Not logged in");

  return getMemberList(lobbyID, userID);
}
export async function addMemberAction(lobbyID: number, userID: number, inviteeID: number){
  if (!await validateSession(userID))
    throw new Error("Not logged in");

  if (addMember(lobbyID, userID, inviteeID))
    return ("User successfully added");
  return ("User could not be added");
}