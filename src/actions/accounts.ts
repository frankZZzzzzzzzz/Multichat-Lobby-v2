import { createUser } from "@/services/users";
import { startNewUserSession } from "@/actions/auth";
import { getHashedPassword } from "@/database/queries";
import { AccountCreationResult, AccountCreationFailure, AccountCreationSuccess } from "@/types/accounts";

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

  const userID = result as number;
  await startNewUserSession(userID as number);
  return {
    success: true,
    userID
  }
}