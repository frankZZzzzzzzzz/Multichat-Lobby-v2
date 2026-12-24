"use client"
import { Dispatch, MouseEventHandler, SetStateAction, useContext, useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { AuthContext } from "@/components/Providers/AuthProvider";

import styles from "./page.module.css"

export default function ChatPage(){
  const [currentLobby, setCurrentLobby] = useState<number | null>(null);
  return(
  <div className={styles.page}>
    <LobbyList setCurrentLobby={setCurrentLobby}/>
    <LobbySection currentLobby={currentLobby} />
  </div>
  );
}

function LobbyList( { setCurrentLobby } : { setCurrentLobby:  Dispatch<SetStateAction<number | null>> }){
  const auth = useContext(AuthContext);
  const userID = auth?.userID;

  const { data: allLobbyIDs, isLoading, error } = useQuery<number[]>({
    queryKey: ["user", userID],
    queryFn: () => {
      return ([]);
    },
    refetchOnMount: "always"
  })
  
  return (
    <div className={styles.chat_list}>
      <h1 className={styles.lobby_header}>
        Lobbies:
      </h1>
      {
        isLoading ?
        "Loading..." 
        :
        error ?
        "Unexpected Error Occurred"
        :
        allLobbyIDs!.length === 0 ?
        "No Current Lobbies" 
        :
        allLobbyIDs!.map( (lobbyID) => {
          return <LobbyItem 
            key={lobbyID} 
            lobbyID={lobbyID} 
            onClick={()=>setCurrentLobby(lobbyID)}
          />
        })
      }
    </div>
  );
}
function LobbyItem ( { lobbyID , onClick} : { lobbyID : number, onClick: MouseEventHandler<HTMLButtonElement>}){
  return (
    <button className={styles.lobby_item} onClick={onClick}>
      {lobbyID}
    </button>
  );
}
function LobbySection( { currentLobby } : { currentLobby: number | null}){
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  return (
    <div className={styles.lobby_section}>
      <div className={styles.lobby_interactive}>
        <LobbyHeader 
          onClick={()=>setSettingsOpen(!settingsOpen)}
        />
        <LobbyMessages />
        <LobbyInput
          placeholder={currentLobby ? 
              "Type Here and press Enter to Send Message" : 
              "No Lobby Selected"}
        />
      </div>
      {settingsOpen && <LobbySettings currentLobby={currentLobby}/>}
    </div>
  )
}
function LobbyHeader( { onClick } : { onClick: ()=>void }){
  return (
    <div>
      <button onClick={onClick}>
        Settings
      </button>
    </div>
  )
}
function LobbyMessages(){
  return(
    <>
      messages will go here
    </>
  )
}
function LobbyInput( { placeholder } : { placeholder: string } ){
  return(
    <div className={styles.input_container}>
      <textarea
        disabled={false}
        className={styles.lobby_input}
        placeholder={placeholder}
      />
    </div>
  )
}
function LobbySettings( { currentLobby } : { currentLobby : number | null }){
  return(
  <div className={styles.lobby_settings}>
    { !currentLobby ?
      "No Lobby Selected" :
      "No Available Settings So far"
    }
  </div>
  )
}