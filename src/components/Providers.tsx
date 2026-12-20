"use client"

import { QueryClient, QueryClientProvider } from "@tanstack/react-query"

import AuthProvider from "./Providers/AuthProvider"

const queryClient = new QueryClient();

export default function( { children } : { children: React.ReactNode}){
  return(
    <AuthProvider>
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    </AuthProvider>
  )
}