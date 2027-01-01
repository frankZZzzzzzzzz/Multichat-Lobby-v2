import type { UserID, LobbyID, MessageID } from "../types/brand";
import { getMemberRole } from "@/database/queries/lobbies";
import { getDBMessage, insertDBMessage, updateDBMessage, deleteDBMessage } from "@/database/queries/messages";

export function addMessage(lobbyID: LobbyID, userID: UserID, text: string){
  if (!getMemberRole(lobbyID, userID))
    return null;
  
  return insertDBMessage(lobbyID, userID, text);
}
export function editMessage(lobbyID: LobbyID, userID: UserID, messageID: MessageID, newText: string){
  if (!getDBMessage(userID, lobbyID, messageID))
    return null;

  return updateDBMessage(messageID, newText);
}
export function deleteMessage(lobbyID: LobbyID, userID: UserID, messageID: MessageID){
  if (!getDBMessage(userID, lobbyID, messageID))
    return null;

  return deleteDBMessage(messageID);
}