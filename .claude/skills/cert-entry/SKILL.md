---
name: cert-entry
description: Agrega o actualiza una certificación en el portafolio (tarjeta con badge, enlace de verificación y página "qué demostré" en el repo writeups). Úsalo cuando Andrés obtenga o quiera mostrar una certificación.
argument-hint: <nombre de la certificación o URL de verificación>
---

# Agregar certificación

Entrada: $ARGUMENTS

## 1. Datos necesarios (pregunta los que falten, no los inventes)

- Nombre oficial completo y emisor (por ejemplo, CyberWarFare Labs).
- Fecha de obtención (YYYY-MM).
- URL pública de verificación (`links.verify`). El ID de credencial solo se muestra si la página pública de verificación ya lo muestra.
- Badge o certificado: Andrés lo deja en `public/certs/<id>.(png|svg|pdf)`. Si es PDF, genera un PNG de la primera página para la tarjeta. En `entries.yaml` la ruta va **relativa y sin `/` inicial** (`certs/<id>.png`), porque el sitio vive bajo `/es/` y `/en/` y la resuelve el `<base href>`; el PDF no se referencia como preview.

## 2. Página "qué demostré"

- Debe existir en `../writeups/certs/<id>/README.md` (EN) y `README.es.md` (ES).
- Si no existe, pide al agente `writeup-editor` que la cree a partir de la nota en `../notes-private/inbox/` usando la plantilla "qué demostré" del skill `writeup-format`.
- Regla fija: **cero contenido del examen o del lab** (flujo, hostnames, usuarios, flags, credenciales, comandos del entorno). Solo técnicas, mapeo ATT&CK, detección y herramientas.

## 3. Entrada en `entries.yaml`

```yaml
- id: <kebab-case>
  type: cert
  category: security
  featured: true
  date: 'YYYY-MM'
  issuer: '<emisor oficial>' # OBLIGATORIO en type: cert (≤ 60 caracteres), p. ej. CyberWarFare Labs; se muestra en la fila de metadata
  title: { es: '<nombre oficial>', en: '<nombre oficial>' }
  summary: { es: 'Qué evalúa en una línea', en: 'What it assesses in one line' } # el emisor ya va en `issuer`
  preview: { image: 'certs/<id>.png' } # relativo, SIN "/" inicial (png | svg | webp | avif)
  links: { verify: 'https://…', docs: 'https://github.com/<usuario>/writeups/tree/main/certs/<id>' }
  tags: [herramientas o áreas]
  mitre: [técnicas demostradas]
```

## 4. Validar

`npm run validate:entries` en verde y muéstrame la tarjeta resultante (screenshot con el MCP `playwright` si el dev server está corriendo). No hagas commit.
