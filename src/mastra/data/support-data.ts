// Same sample data as my Python support agents: six tickets, four articles.
// Kept in code for now. A database comes later.

export interface Ticket {
  id: string;
  title: string;
  status: string;
  priority: string;
  requester: string;
  created: string;
  summary: string;
}

export interface Article {
  name: string;
  title: string;
  body: string;
}

export const tickets: Ticket[] = [
  {
    id: 'INC-1042',
    title: 'VPN drops when roaming between access points',
    status: 'Open',
    priority: 'High',
    requester: 'amina.k@company.example',
    created: '2026-11-20',
    summary:
      'User loses VPN every time the laptop switches Wi-Fi access point; re-authentication with MFA is required each time.',
  },
  {
    id: 'INC-1043',
    title: 'Printer offline in meeting room 2',
    status: 'Resolved',
    priority: 'Low',
    requester: 'jonas.p@company.example',
    created: '2026-11-19',
    summary:
      'Printer showed offline in the queue; fixed by clearing a stuck job and power-cycling the printer.',
  },
  {
    id: 'INC-1044',
    title: 'Password reset loop on the HR portal',
    status: 'In Progress',
    priority: 'Medium',
    requester: 'sara.m@company.example',
    created: '2026-11-21',
    summary:
      'Reset link expires immediately after it is sent; suspected clock skew on the mail relay.',
  },
  {
    id: 'INC-1045',
    title: 'New starter laptop not in Intune',
    status: 'Open',
    priority: 'Urgent',
    requester: 'hr-ops@company.example',
    created: '2026-11-23',
    summary:
      'Device enrolled but no policies applied; user starts Monday and needs Outlook and VPN on day one.',
  },
  {
    id: 'INC-1046',
    title: 'Teams crashes on screen share',
    status: 'Open',
    priority: 'Medium',
    requester: 'liam.d@company.example',
    created: '2026-11-22',
    summary:
      'Teams closes when sharing a second monitor; happens on Windows 11 24H2 only.',
  },
  {
    id: 'INC-1047',
    title: 'Warehouse Wi-Fi dead zone near dock 3',
    status: 'In Progress',
    priority: 'High',
    requester: 'ops-lead@company.example',
    created: '2026-11-18',
    summary:
      'Handheld scanners lose connection at dock 3; likely a coverage gap after the racking was moved.',
  },
];

export const articles: Article[] = [
  {
    name: 'vpn',
    title: 'VPN keeps dropping',
    body: [
      'If the VPN disconnects when moving between Wi-Fi access points, restart the VPN client first, then re-authenticate with MFA.',
      'If it still drops, check the client version: versions older than 5.4 have a known roaming bug. Update the client, then reconnect.',
      'If the problem continues after the update, raise a ticket with the time of the drop and the access point name, so the network team can check the logs.',
    ].join('\n\n'),
  },
  {
    name: 'printer',
    title: 'Printer shows offline',
    body: [
      'Open the print queue and clear any stuck jobs first. Then power-cycle the printer: switch it off, wait 30 seconds, switch it back on.',
      'If the printer still shows offline, check the network cable or Wi-Fi connection on the printer display. A printer that lost its IP address needs a restart to pick one up again.',
      'If none of this helps, note the printer name and location and raise a ticket.',
    ].join('\n\n'),
  },
  {
    name: 'password-reset',
    title: 'Password reset link expired',
    body: [
      'Reset links are valid for 30 minutes. If the link says it has expired, request a fresh one and use it straight away.',
      'Do not request several links in a row: only the newest link works, and the older ones stop working the moment a new one is sent.',
      'If a fresh link expires immediately, the mailbox may be applying a security filter that follows the link before you do. In that case raise a ticket and IT will reset the password for you.',
    ].join('\n\n'),
  },
  {
    name: 'wifi',
    title: 'Wi-Fi dead zones',
    body: [
      'If a device loses Wi-Fi in one area but works elsewhere, the area may be outside access point coverage. Move a few metres and check whether the signal returns.',
      'Report dead zones with the exact location (building, floor, room or dock number) and the time it happened, so the network team can check coverage and access point placement.',
      'Do not set up personal hotspots as a workaround for a dead zone: they interfere with the office Wi-Fi and make the problem harder to diagnose.',
    ].join('\n\n'),
  },
];
