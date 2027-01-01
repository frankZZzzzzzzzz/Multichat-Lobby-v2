import type { UserID, LobbyID, LobbyName, MessageID, UnixTimestamp, MemberRole, MessageText } from "./brand";
export type Message = {
  userID: UserID,
  messageID: MessageID,
  unixTimeStamp: UnixTimestamp,
  text: MessageText
}
export type Member = {
  userID: UserID,
  role: MemberRole
}
export type LobbySummary = {
  lobbyID: LobbyID,
  name: LobbyName | null
};
