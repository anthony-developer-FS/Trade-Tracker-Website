/**
 * The one place the contact form hands its message to our servers.
 *
 * This is a STUB: it talks to nothing yet. When the endpoint exists (a Supabase
 * Edge Function, our own API, a form service), replace the body of
 * submitContact and keep the payload and return shapes, so the page needs no
 * changes. Sending, spam checks and storage belong on the server, not here.
 *
 * Resolves to { status: 'ok' } when the server accepted the message, or
 * { status: 'not_connected' } from this stub. Throws an Error with a message
 * the user can read when the server refuses.
 */

export interface ContactPayload {
  name: string;
  email: string;
  topic: string;
  broker: string | null;
  account_email: string | null;
  message: string;
  consent: boolean;
}

export type SubmitResult = { status: 'ok'; id?: string } | { status: 'not_connected' };

export async function submitContact(_payload: ContactPayload): Promise<SubmitResult> {
  return { status: 'not_connected' };
}
