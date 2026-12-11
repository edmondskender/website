---
title: Gitea → GitLab Migration Tool
org: Inova Semiconductors
period: '2025'
summary: A Python CLI that migrates the full issue history, including comments and attachments, from Gitea to GitLab, idempotently.
tags: [Python, REST APIs, CLI]
filter: software
featured: false
order: 1
---

GitLab's native import skipped comments and attachments. This CLI closes the gap via the Gitea and GitLab REST APIs, with duplicate detection so a migration can be safely restarted, and upload caching to avoid re-sending the same files.
