# @product-platform/file-validation

Dependency-free, browser-local header screening with TypeScript declarations. Explicit format allowlist: PNG, JPEG, WebP, GIF, PDF. Defaults: 16 files, 16 MiB each, 32 MiB aggregate; configurable within hard 64-file and 64 MiB bounds. All count/size checks precede reads. Each input reads at most 32 bytes. Nonempty declared MIME must match detected format except generic application/octet-stream. Names and extensions are not trusted or returned; no uploads, decoding, rendering or storage.

`screenFiles(files, { allowed: ['png','jpeg'], maxFiles: 12 })` accepts an array of same-realm Blob/File instances, returns frozen metadata, or rejects the entire batch with a typed error code/index. Callers must retain original File objects and decide policy per tool.

**Not full validation or malware detection.** Valid-looking headers may belong to truncated, malicious or oversized decoded content. Consumers must enforce decoded pixel/page/resource limits, actual parser success, semantic validation and safe rendering; SVG, ZIP/DOCX and text/JSON need separate dedicated policies. No file conversion or product integration yet. Browser-local processing is not a claim of security by itself.
