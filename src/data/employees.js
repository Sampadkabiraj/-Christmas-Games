// Hosts run the event and do not play.
export const HOSTS = ['Sampad Kabiraj'];

// Bump this whenever the default list below changes, so saved browsers pick it up.
export const ROSTER_VERSION = 3;

// No pre-entered players: the host adds everyone on the Players page
// (one at a time, or by bulk paste / .txt / .csv upload).
export const DEFAULT_EMPLOYEE_NAMES = [];

export const DEFAULT_EMPLOYEES = DEFAULT_EMPLOYEE_NAMES.map((name, i) => ({ id: `emp${i + 1}`, name }));

// These three always land in the same team (see lib/teamPick.js for the rules).
// Matched by name, ignoring capital letters and extra spaces.
export const GROUP = { akash: 'Akash Ghosh', priya: 'Priya Rani', ankita: 'Ankita Singha' };
