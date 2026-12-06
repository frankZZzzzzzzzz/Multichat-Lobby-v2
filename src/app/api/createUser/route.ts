"use server"

import { createAccount } from "@/actions/accounts";
import { AccountCreationFailure, AccountCreationResult, AccountCreationSuccess } from "@/types/accounts"

export async function POST(request: Request){
  const data = await request.json();
  const { email, password } = data;

  const result = await createAccount(email, password);
    if ("error" in result)
      return Response.json({ error: result.error, success: false } as AccountCreationFailure, { status: 401 });
  
    return Response.json({ userID: result.userID, success: true } as AccountCreationSuccess, { status: 200 });
}