// Client-safe: the page imports this, so it must not pull in server-only code.
export type Approval = {
  hour_start: string;
  terms_hash: string;
  owed_micros: string;
  expires_at: string;
};

/** What the client owner signs: exactly this hour, terms and owed amount, for a few minutes. */
export const approvalMessage = (a: Approval) =>
  `Bathom cap approval\nHour: ${a.hour_start}\nTerms: ${a.terms_hash}\nOwed micros: ${a.owed_micros}\nExpires: ${a.expires_at}`;
