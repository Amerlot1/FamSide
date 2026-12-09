# Security Policy

FamSide concerns highly sensitive family, child-welfare, health, education, and court information. Privacy and security are foundational requirements.

## Current status
FamSide is in early planning. Do not use this repository or a prototype as a secure production system for real case files unless relevant controls have been implemented, tested, and documented.

## Never publish sensitive case data
Do not put a child's or family's identifying details, actual case records, medical or school records, confidential/sealed documents, credentials, tokens, private keys, or details that could expose a family to harm in public issues, pull requests, tests, screenshots, or demos. Use synthetic data.

## Reporting a security issue
Do not publish exploitable vulnerabilities or sensitive details in a public issue. Use GitHub's private vulnerability reporting feature if enabled; otherwise contact the maintainers privately with the minimum information needed.

## Future design requirements
- Minimize collection of sensitive information.
- Isolate case workspaces and apply least-privilege access.
- Avoid logging document contents, secrets, or unnecessary personal information.
- Make export, retention, deletion, and backup behavior explicit.
- Treat uploaded files as untrusted input.
- Do not send case content to external AI services without clear, informed user control.
- Use synthetic data in development and automated testing.
- Review authentication, authorization, encryption, dependencies, and data-loss scenarios before production.
- Do not promise absolute security.

These are forward-looking requirements, not claims that current software implements them.
