// ============================================================
//  COMMAND LIST
//  To add a command, copy one line, paste it at the end of the list
//  and change the three values:
//
//    { name: '/example', description: 'What it does', permission: 'Manage Server' },
//
//  - name:        the command name shown on the page
//  - description: the smaller text under the name
//  - permission:  the permission needed (it also becomes a dropdown option)
//
//  To remove a command, delete its line. Keep the comma at the end.
// ============================================================

// Controls the order of the dropdown. A permission that is not listed here
// still works, it just appears after these.
window.PERMISSIONS = [
  'Manage Server',
  'Manage Roles',
  'Developer Access',
  'Manage Webhooks',
  'Manage Members',
  'Manage Assets',
  'Manage Channels'
];

window.COMMANDS = [
  // Manage Server
  { name: '/honeypot', description: 'Configure the honeypot', permission: 'Manage Server' },
  { name: '/embed-insert',     description: 'Create a embed via JSON',                permission: 'Manage Server' },

  { name: '/premium',     description: 'Grant a server premium',                permission: 'Developer Access' },
  { name: '/revoke-premium',     description: 'Take premium from a server',                permission: 'Developer Access' },

];
