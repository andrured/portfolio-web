---
name: writeup-format
description: Reglas de publicabilidad, sanitización y plantillas (write-up completo y página "qué demostré") para documentación pública en el repo writeups. Úsalo al crear o editar cualquier archivo en ../writeups.
---

# Formato de write-ups públicos

## Entrada esperada (nota cruda en `../notes-private/inbox/`)
La genera el skill **documentar-lab** en Claude. Frontmatter:
```yaml
title: "…"
platform: htb | htb-academy | cwl | goad | own-lab | thm | portswigger | other
source: machine | challenge | module | cert-lab | cert-exam | lab
status: retired | active | n/a
cert: "…"            # solo si source es cert-lab o cert-exam
date: YYYY-MM-DD
difficulty: easy | medium | hard | insane | n/a
mitre: [T…]
tools: […]
```

## Tabla de publicabilidad
| Caso | Resultado |
|---|---|
| `platform: htb`, `source: machine|challenge`, `status: retired` | Write-up **completo** (sanitizado) |
| `platform: htb`, `status: active` | **No se publica.** Avisar y esperar al retiro |
| `platform: htb-academy` | Solo **cheat-sheet por técnica** con comandos genéricos propios. Sin respuestas, sin texto ni imágenes del módulo, sin nombres de ejercicios |
| `source: cert-lab` o `cert-exam` (CRTA, Certified AD Red Team Specialist, TELECORE.AD…) | Solo página **"qué demostré"**. Sin flujo, hostnames, usuarios, flags, credenciales ni comandos del entorno |
| `platform: goad` u `own-lab` | Write-up **completo** (sanitizado) |
| `thm`, `portswigger`, `other` | Completo solo si los términos de la plataforma lo permiten; si hay duda, **preguntar** |

## Sanitización (obligatoria siempre)
- Flags → `[REDACTED]`. Hashes (NT, NetNTLM, Kerberos) → primeros 8 caracteres + `…`.
- Contraseñas → `[REDACTED]`, salvo las *por defecto y públicas* de GOAD cuando aporten a la explicación.
- IPs solo de rangos privados de lab. Nada de IPs públicas, usuarios de la plataforma, VPN ni rankings.
- Capturas: recorta o tapa los datos anteriores. Van en `./img/`, en PNG o WebP de menos de 400 KB.
- Nunca inventes comandos ni salidas. Si falta algo en la nota, pregunta.

## Estructura del repo
```
writeups/
  README.md                         # índice (tabla) — lo mantiene writeup-editor
  <categoria>/<slug>/README.md      # EN (principal)
  <categoria>/<slug>/README.es.md   # ES
  <categoria>/<slug>/img/
```
Categorías: `active-directory`, `web`, `linux`, `windows`, `cloud`, `cheatsheets`, `certs`.

## Frontmatter público (GitHub lo muestra como tabla)
```yaml
---
title: "…"
type: writeup | cheatsheet | cert-summary
platform: …
status: retired | n/a
difficulty: …
date: YYYY-MM
mitre: [T…]
tools: […]
lang: en            # es en README.es.md
---
```

## Plantilla — write-up completo
````markdown
# <Título>
> 🇪🇸 [Versión en español](README.es.md)

## TL;DR
- 3 bullets: punto de entrada → escalada clave → impacto final.

## Attack chain
```mermaid
flowchart LR
  A[Recon] --> B[Initial access · T…] --> C[Privilege escalation · T…] --> D[Domain compromise · T…]
```

## Walkthrough
### 1. Reconnaissance
What was found, the sanitized command, and **why it matters**.
### 2. … (one section per stage; each one names its ATT&CK technique)

## Detection & mitigation
| Technique | Detection (Event IDs / telemetry) | Mitigation |
|---|---|---|

## Lessons learned
## Tools
## References
````

## Plantilla — "qué demostré" (certificaciones, HTB Academy)
````markdown
# <Certificación o tema> — What I demonstrated
> 🇪🇸 [Versión en español](README.es.md)

**Issuer:** … · **Date:** YYYY-MM · **Verify:** <url>

## What it assesses
Una descripción general, al nivel del temario público oficial.

## Techniques demonstrated
| Technique | ATT&CK | How it's detected | Hardening |
|---|---|---|---|

## Tooling
## Related public write-ups
Enlaces a las reproducciones en GOAD o en labs propios.
````

## Estilo
- Inglés claro y directo en `README.md` y el mismo contenido en `README.es.md`.
- Cada etapa explica el **por qué**, no solo el comando. La sección *Detection & mitigation* es obligatoria: es lo que vende el perfil AppSec/DevSecOps.
- Al terminar, corre `node ../writeups/scripts/content-gate.mjs` y déjalo en verde.
