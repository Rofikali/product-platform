# WEB-04 — Browser file screening boundary

New original dependency-free ESM package with TS declarations. First profile screens PNG/JPEG/WebP/GIF/PDF headers only, explicit allowlist and count/byte caps before any reading; at most 32 bytes per input. Strict declared MIME matching (empty or generic octet-stream permitted); filename never determines format. Returns immutable metadata or typed batch rejection with index, not raw input or filename. No file uploads, persistence, network calls or native compiler.

Unit fixtures intentionally include incomplete but recognizable headers; they establish signature screening only, not valid decodable images/PDF. Browser test uses native File objects and confirms denial paths. Consumers must use actual decoder/parser checks, decoded pixel/page budgets, bounded execution and safe rendering. No SVG, ZIP/DOCX, text/JSON acceptance in this profile. No claim of malware detection or full validation. Proposed default caps must be evaluated per product workload. No changes to original sources or production releases.

Next: register new packages in an independent real pnpm workspace and dependency-aware checks; add worker execution lifecycle before computational packages. Product migration remains separately gated by privacy and rights/security evidence.
