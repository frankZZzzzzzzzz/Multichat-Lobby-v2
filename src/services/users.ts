import "server-only"
import { verify, hash } from 'argon2';

import { getHashedPassword, insertNewUser } from '../database/queries/users';

export async function verifyCredentials(email: string, password: string){
  const user = getHashedPassword(email);
  //Check if email in database
  if (!user)
    return null;

  //Check if password matches the hash
  if (!(await verify(user.hashedPassword, password)))
    return null;

  return (user.userID);
}
export async function createUser(email:string, password: string){
  return insertNewUser(email, await hash(password));
}