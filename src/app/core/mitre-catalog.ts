/**
 * Catálogo mínimo ID → nombre de técnica de MITRE ATT&CK (Enterprise).
 * Los nombres son nombres propios del framework y se muestran en inglés en ambos idiomas.
 * Un ID que no esté aquí se muestra sin tooltip. Amplía el catálogo al usar técnicas nuevas.
 */
export const MITRE_CATALOG: Readonly<Record<string, string>> = {
  T1003: 'OS Credential Dumping',
  'T1003.001': 'OS Credential Dumping: LSASS Memory',
  'T1003.006': 'OS Credential Dumping: DCSync',
  T1021: 'Remote Services',
  'T1021.002': 'Remote Services: SMB/Windows Admin Shares',
  'T1021.006': 'Remote Services: Windows Remote Management',
  T1036: 'Masquerading',
  T1046: 'Network Service Discovery',
  T1059: 'Command and Scripting Interpreter',
  'T1059.001': 'Command and Scripting Interpreter: PowerShell',
  T1068: 'Exploitation for Privilege Escalation',
  T1069: 'Permission Groups Discovery',
  'T1069.002': 'Permission Groups Discovery: Domain Groups',
  T1071: 'Application Layer Protocol',
  'T1071.001': 'Application Layer Protocol: Web Protocols',
  T1078: 'Valid Accounts',
  T1087: 'Account Discovery',
  'T1087.002': 'Account Discovery: Domain Account',
  T1090: 'Proxy',
  'T1090.002': 'Proxy: External Proxy',
  T1105: 'Ingress Tool Transfer',
  T1110: 'Brute Force',
  'T1110.002': 'Brute Force: Password Cracking',
  'T1110.003': 'Brute Force: Password Spraying',
  T1114: 'Email Collection',
  'T1114.002': 'Email Collection: Remote Email Collection',
  T1133: 'External Remote Services',
  T1134: 'Access Token Manipulation',
  'T1134.001': 'Access Token Manipulation: Token Impersonation/Theft',
  T1190: 'Exploit Public-Facing Application',
  T1203: 'Exploitation for Client Execution',
  T1210: 'Exploitation of Remote Services',
  T1482: 'Domain Trust Discovery',
  T1484: 'Domain or Tenant Policy Modification',
  T1550: 'Use Alternate Authentication Material',
  'T1550.002': 'Use Alternate Authentication Material: Pass the Hash',
  'T1550.003': 'Use Alternate Authentication Material: Pass the Ticket',
  T1552: 'Unsecured Credentials',
  'T1552.001': 'Unsecured Credentials: Credentials In Files',
  'T1552.002': 'Unsecured Credentials: Credentials in Registry',
  T1557: 'Adversary-in-the-Middle',
  'T1557.001': 'Adversary-in-the-Middle: LLMNR/NBT-NS Poisoning and SMB Relay',
  T1558: 'Steal or Forge Kerberos Tickets',
  'T1558.001': 'Steal or Forge Kerberos Tickets: Golden Ticket',
  'T1558.002': 'Steal or Forge Kerberos Tickets: Silver Ticket',
  'T1558.003': 'Steal or Forge Kerberos Tickets: Kerberoasting',
  'T1558.004': 'Steal or Forge Kerberos Tickets: AS-REP Roasting',
  T1566: 'Phishing',
  T1590: 'Gather Victim Network Information',
  'T1590.002': 'Gather Victim Network Information: DNS',
  T1595: 'Active Scanning',
  T1649: 'Steal or Forge Authentication Certificates',
};

/** Nombre de la técnica, o `undefined` si el ID no está en el catálogo. */
export function mitreName(id: string): string | undefined {
  return MITRE_CATALOG[id];
}

/** Tácticas de ATT&CK Enterprise, en el orden de la matriz. Los nombres son propios del framework (en inglés). */
export const MITRE_TACTICS = [
  { id: 'reconnaissance', name: 'Reconnaissance' },
  { id: 'resource-development', name: 'Resource Development' },
  { id: 'initial-access', name: 'Initial Access' },
  { id: 'execution', name: 'Execution' },
  { id: 'persistence', name: 'Persistence' },
  { id: 'privilege-escalation', name: 'Privilege Escalation' },
  { id: 'defense-evasion', name: 'Defense Evasion' },
  { id: 'credential-access', name: 'Credential Access' },
  { id: 'discovery', name: 'Discovery' },
  { id: 'lateral-movement', name: 'Lateral Movement' },
  { id: 'collection', name: 'Collection' },
  { id: 'command-and-control', name: 'Command and Control' },
  { id: 'exfiltration', name: 'Exfiltration' },
  { id: 'impact', name: 'Impact' },
] as const;

export type MitreTacticId = (typeof MITRE_TACTICS)[number]['id'];

/**
 * Técnica (ID padre, sin sub-técnica) → tácticas a las que pertenece en ATT&CK Enterprise.
 * Debe mantenerse en sincronía con `MITRE_CATALOG`: una técnica sin mapeo no cuenta en la franja de cobertura.
 */
const TACTICS_BY_TECHNIQUE: Readonly<Record<string, readonly MitreTacticId[]>> = {
  T1003: ['credential-access'],
  T1021: ['lateral-movement'],
  T1036: ['defense-evasion'],
  T1046: ['discovery'],
  T1059: ['execution'],
  T1068: ['privilege-escalation'],
  T1069: ['discovery'],
  T1071: ['command-and-control'],
  T1078: ['initial-access', 'persistence', 'privilege-escalation', 'defense-evasion'],
  T1087: ['discovery'],
  T1090: ['command-and-control'],
  T1105: ['command-and-control'],
  T1110: ['credential-access'],
  T1114: ['collection'],
  T1133: ['initial-access', 'persistence'],
  T1134: ['defense-evasion', 'privilege-escalation'],
  T1190: ['initial-access'],
  T1203: ['execution'],
  T1210: ['lateral-movement'],
  T1482: ['discovery'],
  T1484: ['privilege-escalation', 'defense-evasion'],
  T1550: ['defense-evasion', 'lateral-movement'],
  T1552: ['credential-access'],
  T1557: ['credential-access', 'collection'],
  T1558: ['credential-access'],
  T1566: ['initial-access'],
  T1590: ['reconnaissance'],
  T1595: ['reconnaissance'],
  T1649: ['credential-access'],
};

/** Tácticas de una técnica o sub-técnica; vacío si no está mapeada. */
export function mitreTactics(id: string): readonly MitreTacticId[] {
  return TACTICS_BY_TECHNIQUE[id.split('.')[0]] ?? [];
}
