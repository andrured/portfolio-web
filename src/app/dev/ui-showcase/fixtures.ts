import type { Entry } from '../../../content/entries.schema';

/** Datos falsos solo para `/dev/ui`. Nunca se importan fuera de `src/app/dev/`. */
export const FIXTURE_ENTRIES: readonly Entry[] = [
  {
    id: 'fixture-showcase-secure-api-gateway',
    type: 'project',
    category: 'security',
    featured: true,
    date: '2026-03',
    title: { es: 'Gateway de API con validación estricta', en: 'API gateway with strict validation' },
    summary: {
      es: 'Proxy con validación de esquemas, rate limiting y registro de auditoría para APIs internas.',
      en: 'Proxy with schema validation, rate limiting and audit logging for internal APIs.',
    },
    highlights: {
      es: [
        'Valida cada petición contra el esquema OpenAPI antes de llegar al servicio.',
        'Rate limiting por cliente y por ruta con ventanas deslizantes en Redis.',
        'Registro de auditoría inmutable con correlación de trazas.',
      ],
      en: [
        'Validates every request against the OpenAPI schema before it reaches the service.',
        'Per-client and per-route rate limiting with sliding windows in Redis.',
        'Immutable audit log with trace correlation.',
      ],
    },
    preview: {
      image: 'previews/fixture-showcase-secure-api-gateway.avif',
    },
    links: {
      demo: 'https://example.com/demo/gateway',
      repo: 'https://example.com/repo/gateway',
    },
    tags: ['Go', 'OpenAPI', 'Redis'],
  },
  {
    id: 'fixture-showcase-task-board',
    type: 'project',
    category: 'dev',
    featured: false,
    date: '2025-11',
    title: { es: 'Tablero de tareas offline-first', en: 'Offline-first task board' },
    summary: {
      es: 'Aplicación web con sincronización diferida y resolución de conflictos.',
      en: 'Web app with deferred sync and conflict resolution.',
    },
    preview: { image: 'previews/fixture-showcase-task-board.avif' },
    links: { repo: 'https://example.com/repo/task-board' },
    tags: ['Angular', 'TypeScript', 'IndexedDB'],
  },
  {
    id: 'fixture-showcase-kerberos-delegation',
    type: 'writeup',
    category: 'security',
    featured: false,
    date: '2026-01',
    title: { es: 'Delegación Kerberos en un dominio de laboratorio', en: 'Kerberos delegation in a lab domain' },
    summary: {
      es: 'Cadena de ataque sobre un AD de pruebas: enumeración, roasting y movimiento lateral.',
      en: 'Attack chain on a test AD: enumeration, roasting and lateral movement.',
    },
    preview: { image: 'previews/fixture-showcase-kerberos-delegation.avif' },
    links: { docs: 'https://example.com/docs/kerberos' },
    tags: ['Active Directory', 'Kerberos', 'BloodHound', 'Impacket', 'Rubeus', 'NetExec'],
    mitre: ['T1087.002', 'T1558.003', 'T1550.003', 'T1003.006', 'T9999.001'],
  },
  {
    id: 'fixture-showcase-web-lab',
    type: 'lab',
    category: 'security',
    featured: false,
    date: '2025-09',
    title: { es: 'Laboratorio de inyección y SSRF', en: 'Injection and SSRF lab' },
    summary: {
      es: 'Máquina retirada: de una inyección SQL a ejecución de comandos con elevación de privilegios.',
      en: 'Retired machine: from SQL injection to command execution with privilege escalation.',
    },
    preview: { image: 'previews/fixture-showcase-web-lab.avif' },
    links: { docs: 'https://example.com/docs/web-lab' },
    tags: ['SQLi', 'SSRF', 'Linux'],
    mitre: ['T1190', 'T1068'],
  },
  {
    id: 'fixture-showcase-cert',
    type: 'cert',
    category: 'security',
    featured: false,
    date: '2026-02',
    title: { es: 'Certificación de ejemplo', en: 'Sample certification' },
    summary: {
      es: 'Examen práctico de 24 horas sobre un entorno de Active Directory.',
      en: '24-hour hands-on exam on an Active Directory environment.',
    },
    preview: { image: 'certs/fixture-showcase-cert.png' },
    links: {
      verify: 'https://example.com/verify/abc',
      docs: 'https://example.com/docs/cert',
    },
    tags: ['Active Directory', 'Red Team'],
    mitre: ['T1558.003'],
  },
];
