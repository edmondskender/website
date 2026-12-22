---
title: Gitea → GitLab-Migrationstool
org: Inova Semiconductors
period: '2025'
summary: Eine Python-CLI, die die vollständige Issue-Historie einschließlich Kommentaren und Anhängen idempotent von Gitea nach GitLab migriert.
tags: [Python, REST-APIs, CLI]
filter: software
featured: false
order: 1
---

GitLabs eigener Import überspringt Kommentare und Anhänge. Diese CLI schließt die Lücke über die REST-APIs von Gitea und GitLab: Eine Duplikaterkennung ermöglicht einen sicheren Neustart der Migration, und ein Upload-Cache verhindert das erneute Senden derselben Dateien.
