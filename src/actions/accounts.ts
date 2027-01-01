"use server"
import type {  } from "../types/brand";

import "server-only"

import { createUser } from "@/services/users";
import { getHashedPassword } from "@/database/queries/users";
import { AccountCreationResult, AccountCreationFailure, AccountCreationSuccess } from "@/types/accounts";
import { startNewSession } from "@/lib/sessionCookie";

export async function createAccount(email: string, password: string) 
 : Promise<AccountCreationResult>{
  if (await getHashedPassword(email) !== null)
    return{
      success: false,
      error: "Cannot Create Account"
    } as AccountCreationFailure;

  const result = await createUser(email, password);
  if (!result)
    return{
      success: false,
      error: "Cannot Create Account"
    } as AccountCreationFailure;

  const userID = result;
  await startNewSession(userID);
  return {
    success: true,
    userID
  }
}