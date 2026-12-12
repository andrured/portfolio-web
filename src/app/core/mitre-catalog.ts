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
  T1046: 'Network Service Discovery',
  T1059: 'Command and Scripting Interpreter',
  'T1059.001': 'Command and Scripting Interpreter: PowerShell',
  T1068: 'Exploitation for Privilege Escalation',
  T1078: 'Valid Accounts',
  T1087: 'Account Discovery',
  'T1087.002': 'Account Discovery: Domain Account',
  T1110: 'Brute Force',
  'T1110.003': 'Brute Force: Password Spraying',
  T1133: 'External Remote Services',
  T1190: 'Exploit Public-Facing Application',
  T1203: 'Exploitation for Client Execution',
  T1210: 'Exploitation of Remote Services',
  T1482: 'Domain Trust Discovery',
  T1484: 'Domain or Tenant Policy Modification',
  T1550: 'Use Alternate Authentication Material',
  'T1550.002': 'Use Alternate Authentication Material: Pass the Hash',
  'T1550.003': 'Use Alternate Authentication Material: Pass the Ticket',
  T1552: 'Unsecured Credentials',
  T1557: 'Adversary-in-the-Middle',
  'T1557.001': 'Adversary-in-the-Middle: LLMNR/NBT-NS Poisoning and SMB Relay',
  T1558: 'Steal or Forge Kerberos Tickets',
  'T1558.001': 'Steal or Forge Kerberos Tickets: Golden Ticket',
  'T1558.002': 'Steal or Forge Kerberos Tickets: Silver Ticket',
  'T1558.003': 'Steal or Forge Kerberos Tickets: Kerberoasting',
  'T1558.004': 'Steal or Forge Kerberos Tickets: AS-REP Roasting',
  T1566: 'Phishing',
  T1595: 'Active Scanning',
  T1649: 'Steal or Forge Authentication Certificates',
};

/** Nombre de la técnica, o `undefined` si el ID no está en el catálogo. */
export function mitreName(id: string): string | undefined {
  return MITRE_CATALOG[id];
}
