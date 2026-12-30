"use client"
import { Dispatch, memo, MouseEventHandler, SetStateAction, useContext, createContext, useEffect, useMemo, useRef, useState } from "react";
import { QueryClient, useQuery, useQueryClient } from "@tanstack/react-query";

import { AuthContext } from "@/components/Providers/AuthProvider";

import styles from "./page.module.css"
import { Message } from "@/types/lobby";
import { MessageStore, useErrors, useMessages } from "@/hooks/Messages";
import { createNewLobbyAction, getLobbyList } from "@/actions/lobbies";

const MessageStoreContext = createContext<MessageStore | null>(null);

export default function ChatPage(){
  const { userID } = useContext(AuthContext)!;

  const messageStore = useMemo(() => new MessageStore(), [userID]);
  console.log(messageStore.getLobbyMessages())

  useEffect(() => {
    if (!userID)
      return;
    messageStore.connect(userID);
    return () => messageStore.closeConnection();
  }, [messageStore, userID]);

  const [currentLobbyID, setCurrentLobbyID] = useState<number | null>(null);
  //const 
  return(
  <MessageStoreContext.Provider value={messageStore}>
    <div className={styles.page}>
      <LobbyList setCurrentLobbyID={setCurrentLobbyID}/>
      <LobbySection currentLobbyID={currentLobbyID} />
    </div>
  </MessageStoreContext.Provider>
  );
}

function LobbyList( { setCurrentLobbyID } : { setCurrentLobbyID:  Dispatch<SetStateAction<number | null>> }){
  const userID = useContext(AuthContext)!.userID!;
  const queryClient = useQueryClient();

  const { data: lobbyList = [], isLoading, error } = useQuery<number[]>({
    queryKey: ["lobbies", userID],
    queryFn: () => {
      if (userID)
        return getLobbyList(userID)
      else
        return [];
    },
    refetchOnMount: "always"
  })

  async function handleCreateLobbyButton(){
    try{
      const newLobbyID = await createNewLobbyAction(userID);
      if (!newLobbyID){
        alert("Unable to create new Lobby")
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["lobbies", userID]})
    } catch (e){
      alert("Unable to create new Lobby")
    }
  }
  
  return (
    <div className={styles.lobby_list}>
      <div className={styles.lobby_list_header}>
        <h1>Lobbies:</h1>
        <button 
          className={styles.lobby_list_add_button}
          onClick={handleCreateLobbyButton}
          >+</button>
      </div>
      {
        isLoading ?
        "Loading..." 
        :
        error ?
        "Unexpected Error Occurred"
        :
        lobbyList!.length === 0 ?
        "No Current Lobbies" 
        :
        lobbyList!.map( (lobbyID) => {
          return <LobbyItem 
            key={lobbyID} 
            lobbyID={lobbyID} 
            onClick={()=>setCurrentLobbyID(lobbyID)}
          />
        })
      }
    </div>
  );
}
function LobbyItem ( { lobbyID , onClick} : { lobbyID : number, onClick: MouseEventHandler<HTMLButtonElement>}){
  return (
    <button className={styles.lobby_list_item} onClick={onClick}>
      {lobbyID}
    </button>
  );
}
function LobbySection( { currentLobbyID } : { currentLobbyID: number | null}){
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  return (
    <div className={styles.lobby_section}>
      <div className={styles.lobby_interactive}>
        <LobbyHeader 
          onClick={()=>setSettingsOpen(!settingsOpen)}
        />
        <LobbyMessages currentLobbyID={currentLobbyID}/>
        <LobbyInput currentLobbyID={currentLobbyID}/>
      </div>
      {settingsOpen && <LobbySettings currentLobbyID={currentLobbyID}/>}
    </div>
  )
}
function LobbyHeader( { onClick } : { onClick: () => void }){
  return (
    <div className={styles.lobby_header}>
      <button onClick={onClick}>
        Settings
      </button>
    </div>
  )
}
function LobbyMessages( { currentLobbyID }: { currentLobbyID: number | null} ){
  const messageStore = useContext(MessageStoreContext)!;
  const messages = useMessages(messageStore);

  useEffect(() => {
    if (currentLobbyID !== null)
      messageStore.setActiveLobby(currentLobbyID);
  }, [messageStore, currentLobbyID])

  return(
    <div className={styles.lobby_messages}>
      {currentLobbyID && <PrevMessageButton />}
      {messages.map(message => <MessageItem key={message.messageID} message={message}/>)}
    </div>
  )
}
function PrevMessageButton(){
  const messageStore = useContext(MessageStoreContext);
  return (
    <button onClick={()=>messageStore!.loadPrevMesages()}>
      getPrev
    </button>
  )
}
const MessageItem = memo(function MessageItem( { message } : {message: Message}){
  return(
    <div className={styles.message_item}>
      <div className={styles.message_icon}>Icon</div>
      <div>
        <small>{message.userID}</small>
        <p>{message.text}</p>
      </div>
    </div>
  )
})
function LobbyInput( { currentLobbyID } : { currentLobbyID: number | null } ){
  const messageStore = useContext(MessageStoreContext);
  const textAreaRef = useRef<HTMLTextAreaElement>(null);

  const placeholder = currentLobbyID ? 
    "Type Here and press Enter to Send Message" : 
    "No Lobby Selected";


  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>){
    const textarea = e.target;

    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>){
    if (e.key != "Enter" || e.shiftKey || e.nativeEvent.isComposing)
      return;
    e.preventDefault();

    const text = e.currentTarget.value.trim();
    if (!text || currentLobbyID === null) 
      return;
    messageStore!.addMessage(text);
    e.currentTarget.value = "";
    e.currentTarget.style.height = "auto";
  }
  return(
    <div className={styles.input_container}>
      <textarea
        ref={textAreaRef}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        disabled={!currentLobbyID}
        className={styles.lobby_input}
        placeholder={placeholder}
      />
    </div>
  )
}
function LobbySettings( { currentLobbyID } : { currentLobbyID : number | null }){
  return(
  <div className={styles.lobby_settings}>
    { !currentLobbyID ?
      "No Lobby Selected" :
      "No Available Settings So far"
    }
  </div>
  )
}