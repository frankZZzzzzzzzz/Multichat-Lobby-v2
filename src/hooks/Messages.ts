import { useState, useSyncExternalStore } from "react";

import { Message } from "@/types/lobby";
import { ChatSocket } from "../lib/Messages/chatSocket";
import { BroadCastType, RequestResponse, ServerSendType } from "@/types/chatSocket";

export class Messages{
  private chatSocket: ChatSocket | undefined;

  private allMessages: Message[]; 
  private Listeners: Set<() => void> = new Set();

  private errorMessage: string;
  private errorListeners: Set<() => void> = new Set();

  private updateMessages(message: BroadCastType){
    switch(message.type){
      case "new_message": 
        this.updateOrInsert([{
          message: message.message,
          messageID: message.messageID,
          unixTimeStamp: message.unixTimeStamp,
          userID: message.userID
        }]); break;
      case "altered_message": 
        this.updateOrInsert([{
          message: message.message,
          messageID: message.messageID,
          unixTimeStamp: message.unixTimeStamp,
          userID: message.userID
        }]); break;
      case "deleted_message":
        this.allMessages = this.allMessages.filter( oldMessage => oldMessage.messageID !== message.messageID );
        this.alertMessageListeners();
        break;
    }
    this.updateOrInsert([message]);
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
    const map = new Map<number, Message>();

    for (const message of this.allMessages)
      map.set(message.messageID, message);
    for (const message of incomingMessages)
      map.set(message.messageID, message);

    this.allMessages = [...map.values()].sort(
      (a, b) => a.unixTimeStamp - b.unixTimeStamp
    )
    this.alertMessageListeners();
  }
  private request = async (send: Promise<ServerSendType>, errorText: string) =>{
    try{
      const response = await send as RequestResponse;
      if (response.result === "success") 
        return response.data;
    } catch(e){
    }
    this.setError(errorText);
  }

  constructor(userID: number){
    this.chatSocket = new ChatSocket(userID, (message)=>this.updateMessages(message));
    this.allMessages = [];
    this.errorMessage = "";
  }
  async setActiveLobby(lobbyID: number){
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
      this.chatSocket!.getNewestMessage(10),
      "Could not Load Messages"
    )
    if (!data)
      return;

    this.setError("");
    this.allMessages = data;
    this.allMessages.sort((a, b) => a.unixTimeStamp - b.unixTimeStamp);
    this.alertMessageListeners();
  }
  async editMessage(messageID: number, newMessage: string){
    const data = await this.request(
      this.chatSocket!.editMessageRequest(messageID, newMessage),
      "Could not Edit Message"
    )

    if (!data)
      return;

    this.updateOrInsert(data);
  }
  async deleteMessage(messageID: number){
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

    this.updateOrInsert(data);
  }
  async loadPrevMesages(amount: number){
    if (this.allMessages.length === 0)
      return this.loadLobbyMessages();

    const data = await this.request(
      this.chatSocket!.getPrevMessages(this.allMessages.at(0)!.messageID, amount),
      "Unable to Load Previous Messages"
    )
    if (!data)
      return;

    this.updateOrInsert(data);
  }
  async loadNextMesages(amount: number){
    if (this.allMessages.length === 0)
      return this.loadLobbyMessages();

    const data = await this.request(
      this.chatSocket!.getNextMessages(this.allMessages.at(-1)!.messageID, amount),
      "Unable to Load Next Messages"
    )
    if (!data)
      return;

    this.updateOrInsert(data);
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
}
export function useMessages(store: Messages){
  return useSyncExternalStore(
    store.subscribeToLobby,
    store.getLobbyMessages,
  );
}

export function useErrors(store: Messages){
  return useSyncExternalStore(
    store.subscribeToError,
    store.getErrorMessage
  )
}