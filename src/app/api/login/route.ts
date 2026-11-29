"use server"

import { login } from "@/actions/auth";

import { AuthenticationFailure, AuthenticationSuccess } from "@/types/authentication";

export async function POST(request: Request) 
  : Promise<Response>{
  const data = await request.json();
  const { email, password } = data;
  

  const result = await login(email, password);
  if ("error" in result)
    return Response.json({ error: result.error, success: false } as AuthenticationFailure, { status: 401 });

  return Response.json({ userID: result.userID, success: true } as AuthenticationSuccess, { status: 200 });
}