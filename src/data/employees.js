// Hosts run the event and do not play.
export const HOSTS = ['Sampad Kabiraj', 'Kunal Banerjee'];

// The 27 players (9 teams of 3), pre-entered by the host.
export const DEFAULT_EMPLOYEE_NAMES = [
  'Sayan Mukherjee', 'Akash Ghosh', 'Amit Kumar', 'Ananya Banerjee', 'Anirban Saha',
  'Ankan Ghosh', 'Ankita Singha', 'Aryan Reddy', 'Ayush Kumar', 'Chandan Mondal',
  'Faiz Ahmad', 'Gourav Chatterjee', 'Kalyani Shaw', 'Koustab Mukherjee',
  'Mayank Rana', 'Mohsin Sk', 'Palak Kumari', 'Priya Rani', 'Rohan Banerjee',
  'Rohit Mondal', 'Sayan Dhar', 'Shantanu Ojha', 'Souvik Das',
  'Sumit Laha', 'Suraj Kumar', 'Swagatalakshmi Ghosh', 'Shiva Sachan',
];

export const DEFAULT_EMPLOYEES = DEFAULT_EMPLOYEE_NAMES.map((name, i) => ({ id: `emp${i + 1}`, name }));

// Special grouping for team selection (see lib/teamPick.js for the rules).
export const GROUP = { akash: 'Akash Ghosh', priya: 'Priya Rani' };
