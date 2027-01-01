import { createTransaction } from "@/database/helpful";
import { deleteLobbyMember, getMemberRole, insertLobbyMember, insertNewLobby, selectMembersList, updateMemberRole } from "@/database/queries/lobbies"

function removeLobbyMember(actorID: number, targetID: number, lobbyID: number){
  if (actorID === targetID)
    throw new Error("Use leave lobby")

  const actorRole = getMemberRole(lobbyID, actorID);
  const targetRole = getMemberRole(lobbyID, targetID);

  if (!actorRole || !targetRole)
    throw new Error("Cannot Perform Action");

  //TODO: must check if actor Role is higher than target

  deleteLobbyMember(lobbyID, targetID);
}
function leaveLobby(){

}
function transferLobbyOwnership(actorID: number, targetID: number, lobbyID: number, newActorRole: string){
  if (getMemberRole(lobbyID, actorID) != "owner")
    throw new Error("Cannot Transfer Ownership");
  if (!getMemberRole(lobbyID, targetID))
    throw new Error("Cannot Transfer Ownership");

  updateMemberRole(lobbyID, targetID, "owner");
  updateMemberRole(lobbyID, actorID, newActorRole);
}
export function createNewLobby(userID: number){
  const createLobby = createTransaction((user_id: number) => {
    const newLobbyID = insertNewLobby();

    if (!newLobbyID)
      return null;

    insertLobbyMember(newLobbyID, userID, "owner");

    return (newLobbyID);
  })
  
  return (createLobby(userID));
}
export function getMemberList(lobbyID: number, userID: number){
  const getList = createTransaction((lobbyID: number, userID: number) => {
    if (!getMemberRole(lobbyID, userID))
      throw new Error("Cannot get list");

    return selectMembersList(lobbyID);
  })
  return getList(lobbyID, userID);
}
export function addMember(lobbyID: number, userID: number, inviteeID: number){
  if (!getMemberRole(lobbyID, userID))
    throw new Error("Cannot Add");

  if (getMemberRole(lobbyID, inviteeID) !== null)
    throw new Error("User already in Lobby");

  return insertLobbyMember(lobbyID, inviteeID);
}