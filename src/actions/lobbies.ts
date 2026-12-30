"use server"
import { selectLobbyList } from "@/database/queries/lobbies";
import { validateSession } from "./auth";
import { createNewLobby } from "@/services/lobbies";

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