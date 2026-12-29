import { getMemberRole } from "@/database/queries/lobbies";
import { getDBMessage, insertDBMessage, updateDBMessage, deleteDBMessage } from "@/database/queries/messages";

export function addMessage(lobbyID: number, userID: number, text: string){
  if (!getMemberRole(lobbyID, userID))
    return null;
  
  return insertDBMessage(lobbyID, userID, text);
}
export function editMessage(lobbyID: number, userID: number, messageID: number, newText: string){
  if (!getDBMessage(userID, lobbyID, messageID))
    return null;

  return updateDBMessage(messageID, newText);
}
export function deleteMessage(lobbyID: number, userID: number, messageID: number){
  if (!getDBMessage(userID, lobbyID, messageID))
    return null;

  return deleteDBMessage(messageID);
}