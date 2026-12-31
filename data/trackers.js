/*
  Pamoni member payment records, one entry per group (keyed by the group's slug).
  Sam updates these by hand for each Organizer.

  PRIVACY: every file on this site and in its GitHub repo is public. Never put
  members' phone numbers here. Use first names or initials only, and only names
  the Organizer has agreed to show.

  Never publish the Organizer key itself. Keep it in private storage outside the repository.
  All tracker records are downloaded by the browser; the hash only controls which view opens.

  To switch a group's payment tracker on, set trackerOn: true and add members.
  Until then, the group page looks exactly as it does today.

  mimi: {
    trackerOn: true,
    organizerKeyHash: "SHA-256 hash", // Hash of the private part of the Organizer link: ?group=mimi&o=KEY
    schedule: "monthly",        // "monthly", or leave out for daily or weekly plans
    months: 11,                 // number of payments in the cycle (monthly plans)
    current: 3,                 // payment number due now, counting from 1. Update each month.
    dueLabel: "March 2027",     // what members call the payment that is due now
    dueDate: "March 31, 2027",  // optional. Next due date, shown in reminders.
    week: 3,                    // optional. Week number for the weekly summary.
    updated: "March 12, 2027",  // optional. When these records were last updated.
    delivery: "Dec 2027",       // optional. When members receive their package.
    deliveryVerified: false,    // true only after Pamoni has confirmed a delivery for this cycle
    publicNames: false,         // true only if the Organizer agrees members can see each other's first names
    members: [
      // id: short code for the member's personal link (?group=mimi&m=ID). Keep it steady.
      // name: first name or initials.  package: must match a package name on the listing.
      // paid: how many payments this member has made.
      { id: "abc123", name: "First name", package: "Basic", paid: 2 }
    ]
  }
*/
window.PAMONI_TRACKERS = {
  mimi: {
    trackerOn: false,
    organizerKeyHash: "f8dcd5013df2ce1d72ecf980e30ba38db9d7ead0e729b8b86f3b64f07e21a1c2",
    schedule: "monthly",
    months: 11,
    current: null,
    dueLabel: "",
    dueDate: "",
    week: null,
    updated: "",
    delivery: "Dec 2027",
    deliveryVerified: false,
    publicNames: false,
    members: []
  }
};
