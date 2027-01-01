import db from "./db"

export function createTransaction<A extends unknown[], R>(Fn: (...args: A ) => R){
  return db.transaction(Fn);
}