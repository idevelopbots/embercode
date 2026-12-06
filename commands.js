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
  'Manage Webhooks',
  'Manage Members',
  'Manage Assets',
  'Manage Channels'
];

window.COMMANDS = [
  // Manage Server
  { name: '/settings', description: 'View and change bot settings for this server', permission: 'Manage Server' },
  { name: '/prefix',   description: 'Set a custom prefix',                           permission: 'Manage Server' },
  { name: '/logs',     description: 'Choose where bot logs are sent',                permission: 'Manage Server' },

  // Manage Roles
  { name: '/role add',    description: 'Give a role to a member',     permission: 'Manage Roles' },
  { name: '/role remove', description: 'Remove a role from a member', permission: 'Manage Roles' },
  { name: '/role create', description: 'Create a new role',           permission: 'Manage Roles' },

  // Manage Webhooks
  { name: '/webhook create', description: 'Create a webhook in a channel', permission: 'Manage Webhooks' },
  { name: '/webhook list',   description: 'List all server webhooks',      permission: 'Manage Webhooks' },
  { name: '/webhook delete', description: 'Delete a webhook',              permission: 'Manage Webhooks' },

  // Manage Members
  { name: '/kick',    description: 'Remove a member from the server', permission: 'Manage Members' },
  { name: '/ban',     description: 'Ban a member from the server',    permission: 'Manage Members' },
  { name: '/timeout', description: 'Temporarily mute a member',       permission: 'Manage Members' },

  // Manage Assets
  { name: '/emoji add',   description: 'Add a custom emoji',          permission: 'Manage Assets' },
  { name: '/sticker add', description: 'Add a custom sticker',        permission: 'Manage Assets' },
  { name: '/asset list',  description: 'List emojis and stickers',    permission: 'Manage Assets' },

  // Manage Channels
  { name: '/channel create', description: 'Create a new channel',          permission: 'Manage Channels' },
  { name: '/channel lock',   description: 'Lock a channel for everyone',   permission: 'Manage Channels' },
  { name: '/slowmode',       description: 'Set channel slowmode',          permission: 'Manage Channels' }
];
