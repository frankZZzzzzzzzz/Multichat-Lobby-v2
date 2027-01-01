import type { UserID, LobbyID, MessageID } from "../types/brand";
import { useSyncExternalStore } from "react";

import { Message } from "@/types/lobby";
import { ChatSocket } from "../lib/chatSocket";
import { BroadCastType, RequestResponse, ServerSendType } from "@/types/chatSocket";

export class MessageStore {
  private chatSocket: ChatSocket | undefined;

  private allMessages: Message[]; 
  private Listeners: Set<() => void> = new Set();

  private errorMessage: string;
  private errorListeners: Set<() => void> = new Set();

  private updateMessages(message: BroadCastType){
    switch(message.type){
      case "new_message": 
      case "altered_message": {
        const newMessage = message.data;
        this.updateOrInsert([newMessage]);
        break;
      }
      case "deleted_message":
        const deletedMessage = message.data;
        this.allMessages = this.allMessages.filter( oldMessage => oldMessage.messageID !== deletedMessage.messageID );
        this.alertMessageListeners();
        break;
    }
  }
  private alertMessageListeners(){
    this.Listeners.forEach(l => l());
  }
  private alertErrorListeners(){
    this.errorListeners.forEach(l => l());
  }
  private setError(error: string){
    this.errorMessage = error;
    this.alertErrorListeners();
  }
  private updateOrInsert(incomingMessages: Message[]){
    const map = new Map<MessageID, Message>();

    for (const message of this.allMessages)
      map.set(message.messageID, message);
    for (const message of incomingMessages)
      map.set(message.messageID, message);

    this.allMessages = [...map.values()].sort(
      (a, b) => a.unixTimeStamp - b.unixTimeStamp
    )
    this.alertMessageListeners();
  }
  private request = async <R extends RequestResponse>(send: Promise<R>, errorText: string): Promise<Extract<R, { result: "success" }> | undefined> =>{
    try{
      const response = await send;
      if (response.result === "success") 
        return response as Extract<R, { result: "success" }>;
    } catch(e){ }
    this.setError(errorText);
  }

  constructor(){
    this.allMessages = [];
    this.errorMessage = "";
  }
  connect(userID: UserID){
    this.chatSocket = new ChatSocket(userID, (message)=>this.updateMessages(message));
  }
  async setActiveLobby(lobbyID: LobbyID){
    const data = await this.request(
      this.chatSocket!.setActiveLobby(lobbyID),
      "Could not Set Lobby"
    )

    if (!data)
      return;

    await this.loadLobbyMessages();
  }
  async loadLobbyMessages(){
    const data = await this.request(
      this.chatSocket!.getRecentMessage(),
      "Could not Load Messages"
    )
    if (!data)
      return;

    this.setError("");
    this.allMessages = data.data;
    this.allMessages.sort((a, b) => a.unixTimeStamp - b.unixTimeStamp);
    this.alertMessageListeners();
  }
  async editMessage(messageID: MessageID, newMessage: string){
    const data = await this.request(
      this.chatSocket!.editMessageRequest(messageID, newMessage),
      "Could not Edit Message"
    )

    if (!data)
      return;

    this.updateOrInsert([data.data]);
  }
  async deleteMessage(messageID: MessageID){
    const data = await this.request(
      this.chatSocket!.deleteMessageRequest(messageID),
      "Unable to Delete Message"
    )
    if (!data)
      return;

    this.allMessages = this.allMessages.filter( message => message.messageID !== messageID );
    this.alertMessageListeners();
  }
  async addMessage(message: string){
    const data = await this.request(
      this.chatSocket!.createMessagesRequest(message),
      "Unable to Create Message"
    )
    if (!data)
      return;

    this.updateOrInsert([data.data]);
  }
  async loadPrevMesages(){
    if (this.allMessages.length === 0)
      return this.loadLobbyMessages();

    const data = await this.request(
      this.chatSocket!.getPrevMessages(this.allMessages.at(0)!.messageID),
      "Unable to Load Previous Messages"
    )
    if (!data)
      return;

    this.updateOrInsert(data.data);
  }
  async loadNextMesages(){
    if (this.allMessages.length === 0)
      return this.loadLobbyMessages();

    const data = await this.request(
      this.chatSocket!.getNextMessages(this.allMessages.at(-1)!.messageID),
      "Unable to Load Next Messages"
    )
    if (!data)
      return;

    this.updateOrInsert(data.data);
  }
  getLobbyMessages = ()=>{
    return this.allMessages;
  }
  subscribeToLobby = (cb: () => void) => {
    this.Listeners.add(cb);
    return () => this.Listeners.delete(cb);
  }
  getErrorMessage = () => {
    return this.errorMessage;
  }
  subscribeToError = (cb: () => void) => {
    this.errorListeners.add(cb);
    return () => this.errorListeners.delete(cb);
  }
  closeConnection(){
    this.chatSocket?.close();
    this.chatSocket = undefined;
  }
}
export function useMessages(store: MessageStore){
  return useSyncExternalStore(
    store.subscribeToLobby,
    store.getLobbyMessages,
    store.getLobbyMessages
  );
}

export function useErrors(store: MessageStore){
  return useSyncExternalStore(
    store.subscribeToError,
    store.getErrorMessage,
    store.getErrorMessage
  )
}