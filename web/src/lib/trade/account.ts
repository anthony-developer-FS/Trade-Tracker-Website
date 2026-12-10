/** Rules for the Data and privacy section. */

/** The word the user must type before the delete button works. Exact, upper case. */
export const DELETE_WORD = 'DELETE';

export function canDelete(typed: string, password: string): boolean {
  return typed.trim() === DELETE_WORD && password.length > 0;
}
