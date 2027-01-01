import type { UserID, LobbyID, MessageID } from "./brand";
import { Message } from "./lobby"

export type ClientSendType = {
  requestID: string,
  userID: UserID,
  request: ClientRequestType
}
export type ClientRequestType = 
{ type: "new_message" } & ClientNewMessageQuery | 
{ type: "request_next_messages" } & ClientRequestNextMessagesQuery |
{ type: "request_prev_messages" } & ClientRequestPrevMessagesQuery | 
{ type: "request_recent_messages" } | 
{ type: "edit_message" } & ClientEditMessageQuery | 
{ type: "delete_message" } & ClientDeleteMessageQuery |
{ type: "set_active_lobby" } & ClientSetActiveLobbyQuery;

export type ClientNewMessageQuery = {
  text: string,
}
export type ClientRequestNextMessagesQuery = {
  messageID: MessageID,
}
export type ClientRequestPrevMessagesQuery = {
  messageID: MessageID,
}
export type ClientEditMessageQuery = {
  messageID: MessageID,
  text: string
}
export type ClientDeleteMessageQuery = {
  messageID: MessageID
}
export type ClientSetActiveLobbyQuery = {
  lobbyID: LobbyID
}

export type ServerSendType = RequestResponse | BroadCastType;
export type RequestResponse = ClientSendType & ({
  type: "request_response"
  result: "success"
  data: Message[]
} | {
  type: "request_response"
  result: "failure"
  data: null
})
export type BroadCastType = 
{ type: "new_message", data: Message } | 
{ type: "altered_message", data: Message } | 
{ type: "deleted_message", data: Message };
