import { useState, useSyncExternalStore } from "react";

import { Message } from "@/types/lobby";
import { ChatSocket } from "../lib/Messages/chatSocket";
import { RequestResponse } from "@/types/chatSocket";

export class Messages{
  private chatSocket: ChatSocket | undefined;

  private allMessages: Message[]; 
  private Listeners: Set<() => void> = new Set();

  private errorMessage: string;
  private errorListeners: Set<() => void> = new Set();

  private updateMessages(message: Message){
    this.allMessages = [...this.allMessages, message];
    this.allMessages.sort((a, b) => a.unixTimeStamp-b.unixTimeStamp);
    this.alertMessageListeners();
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

  constructor(userID: number){
    this.chatSocket = new ChatSocket(userID, (message)=>this.updateMessages(message));
    this.allMessages = [];
    this.errorMessage = "";
  }
  async setActiveLobby(lobbyID: number){
    if ((await this.chatSocket?.setActiveLobby(lobbyID))?.result !== "success"){
      this.setError("Could not Set Lobby");
      return;
    }
    this.loadLobbyMessages();
  }
  async loadLobbyMessages(){
    const response = await this.chatSocket?.getNewestMessage(10) as RequestResponse;
    if (response.result !== "success"){
      this.setError("Could not Load Messages");
      return;
    }
    
    if (this.errorMessage !== ""){
      this.setError("");
    }

    this.allMessages = response.data;
    this.allMessages.sort((a, b) => a.unixTimeStamp - b.unixTimeStamp);
    this.alertMessageListeners();
  }
  async editMessage(messageID: number, newMessage: string){
    const response = await this.chatSocket?.editMessageRequest(messageID, newMessage) as RequestResponse;
    if (response.result !== "success"){
      this.setError("Unable to edit message")
      return;
    }
    const EditedMessage = response.data;

    this.updateOrInsert(EditedMessage);
  }
  async deleteMessage(messageID: number){
    const response = await this.chatSocket?.deleteMessageRequest(messageID) as RequestResponse;
    if (response.result !== "success"){
      this.setError("Unable to Delete Message");
      return;
    }
    this.allMessages = this.allMessages.filter( message => message.messageID !== messageID);
    this.alertMessageListeners();
  }
  async addMessage(message: string){
    const response = await this.chatSocket?.createMessagesRequest(message) as RequestResponse;
    if (response.result !== "success"){
      this.setError("Unable to Create Message");
      return;
    }
    const newMessage = response.data;
    this.updateOrInsert(newMessage);
  }
  async loadPrevMesages(amount: number){
    if (this.allMessages.length === 0)
      this.loadLobbyMessages();

    const response = await this.chatSocket?.getPrevMessages(this.allMessages.at(0)!.messageID, 10) as RequestResponse;
    if (response.result !== "success"){
      this.setError("Unable to Load Previous Messages");
      return;
    }
    const newMessages = response.data;
    this.updateOrInsert(newMessages);
  }
  async loadNextMesages(amount: number){
    if (this.allMessages.length === 0)
      this.loadLobbyMessages();

    const response = await this.chatSocket?.getNextMessages(this.allMessages.at(-1)!.messageID, 10) as RequestResponse;
    if (response.result !== "success"){
      this.setError("Unable to Load Next Messages");
      return;
    }
    const newMessages = response.data;
    this.updateOrInsert(newMessages);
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
export function useMessages(store: Messages) {
  return useSyncExternalStore(
    store.subscribeToLobby,
    store.getLobbyMessages,
  );
}