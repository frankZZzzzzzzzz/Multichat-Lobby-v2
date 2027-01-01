import type { UserID, LobbyID, MessageID } from "./brand";
import type { Message } from "./lobby"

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
export type RequestType = ClientRequestType["type"];

export type RequestResultData = {
  new_message: Message,
  edit_message: Message,
  delete_message: null,
  set_active_lobby: null,
  request_next_messages: Message[],
  request_prev_messages: Message[],
  request_recent_messages: Message[]
};

export type RequestResponse<K extends RequestType = RequestType> = {
  [P in K]: {
    type: "request_response",
    requestID: string,
    requestType: P
  } & (
    | { result: "success", data: RequestResultData[P] }
    | { result: "failure", data: null }
  )
}[K];
export type BroadCastType = 
{ type: "new_message", data: Message } | 
{ type: "altered_message", data: Message } | 
{ type: "deleted_message", data: Message };
