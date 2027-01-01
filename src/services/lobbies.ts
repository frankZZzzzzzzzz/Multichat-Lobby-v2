import type { UserID, LobbyID } from "../types/brand";
import { createTransaction } from "@/database/helpful";
import { deleteLobbyMember, getMemberRole, insertLobbyMember, insertNewLobby, selectMembersList, updateMemberRole, updateLobbyName } from "@/database/queries/lobbies"

export function removeLobbyMember(actorID: UserID, targetID: UserID, lobbyID: LobbyID){
  const remove = createTransaction(() => {
    if (actorID === targetID)
      throw new Error("Use leave lobby");

    if (getMemberRole(lobbyID, actorID) !== "owner")
      throw new Error("Only the lobby owner can kick members");

    if (!getMemberRole(lobbyID, targetID))
      throw new Error("Member not found");

    return deleteLobbyMember(lobbyID, targetID);
  });

  return remove();
}

function leaveLobby(){

}
function transferLobbyOwnership(actorID: UserID, targetID: UserID, lobbyID: LobbyID, newActorRole: string){
  if (getMemberRole(lobbyID, actorID) != "owner")
    throw new Error("Cannot Transfer Ownership");
  if (!getMemberRole(lobbyID, targetID))
    throw new Error("Cannot Transfer Ownership");

  updateMemberRole(lobbyID, targetID, "owner");
  updateMemberRole(lobbyID, actorID, newActorRole);
}
export function createNewLobby(userID: UserID){
  const createLobby = createTransaction((user_id: UserID) => {
    const newLobbyID = insertNewLobby();

    if (!newLobbyID)
      return null;

    insertLobbyMember(newLobbyID, userID, "owner");

    return (newLobbyID);
  })
  
  return (createLobby(userID));
}
export function getMemberList(lobbyID: LobbyID, userID: UserID){
  const getList = createTransaction((lobbyID: LobbyID, userID: UserID) => {
    if (!getMemberRole(lobbyID, userID))
      throw new Error("Cannot get list");

    return selectMembersList(lobbyID);
  })
  return getList(lobbyID, userID);
}
export function addMember(lobbyID: LobbyID, userID: UserID, inviteeID: UserID){
  if (!getMemberRole(lobbyID, userID))
    throw new Error("Cannot Add");

  if (getMemberRole(lobbyID, inviteeID) !== null)
    throw new Error("User already in Lobby");

  return insertLobbyMember(lobbyID, inviteeID);
}

export function renameLobby(lobbyID: LobbyID, userID: UserID, name: string){
  if (typeof name !== "string")
    throw new Error("Invalid lobby name");

  const trimmedName = name.trim();
  if (!trimmedName || trimmedName.length > 64)
    throw new Error("Lobby name must be between 1 and 64 characters");

  const rename = createTransaction((lobbyID: LobbyID, userID: UserID, name: string) => {
    if (getMemberRole(lobbyID, userID) !== "owner")
      throw new Error("Only the lobby owner can rename this lobby");

    const lobby = updateLobbyName(lobbyID, name);
    if (!lobby)
      throw new Error("Lobby not found");

    return lobby;
  });

  return rename(lobbyID, userID, trimmedName);
}
