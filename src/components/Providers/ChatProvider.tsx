import { useContext, createContext } from "react";

import { ChatSocket } from "@/lib/Messages/chatSocket";
import { AuthContext } from "./AuthProvider";

export const ChatContext = createContext<>
export default function( { children } : { children: React.ReactNode } ){
  const auth = useContext(AuthContext);
  return (

  )
}