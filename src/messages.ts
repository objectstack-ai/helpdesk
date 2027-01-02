// Refusals that several hooks and buttons share. Each has its Chinese where it is declared (src/translations/).
export const TICKET_CLOSED = { message: 'The ticket is closed. Nothing on it can be changed.', status: 409 };
export const TICKET_BUSY = { message: 'Others are changing this ticket at this moment. Reload it, and try again if your change is not there.', status: 409 };
export const NOBODY_HAS_TICKET = { message: 'Nobody has the ticket. Claim it first.', status: 409 };
export const ONLY_LEAD_CLOSES_AS_SOLVED = { message: 'Only a team lead can close a ticket as solved.', status: 403 };
