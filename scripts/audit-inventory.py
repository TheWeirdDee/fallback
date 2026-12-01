"""Read-only project inventory; excludes dependencies, runtime state and generated output."""
from pathlib import Path
import hashlib, json, collections, os

root = Path(__file__).resolve().parent.parent
excluded = {'.git', '.data', 'node_modules', '.next', 'out', 'dist', 'test-results', 'playwright-report', '__pycache__'}
files = []
duplicates = collections.defaultdict(list)
paths = []
for directory, dirs, names in os.walk(root):
    dirs[:] = [d for d in dirs if d not in excluded]
    paths.extend(Path(directory) / name for name in names)
for p in sorted(paths):
    rel = p.relative_to(root)
    if rel.as_posix() == 'evidence/audit-inventory-2026-12-01.json':
        continue  # this generated index cannot contain a hash of itself
    if any(part in excluded for part in rel.parts) or not p.is_file():
        continue
    if p.name.startswith('.env') and p.name != '.env.example':
        continue
    if p.suffix in {'.log', '.tsbuildinfo', '.zip'}:
        continue
    data = p.read_bytes()
    digest = hashlib.sha256(data).hexdigest()
    try:
        lines = len(data.decode('utf-8-sig').splitlines())
    except UnicodeDecodeError:
        lines = None
    files.append({'path': rel.as_posix(), 'bytes': len(data), 'lines': lines, 'sha256': digest})
    if p.suffix in {'.md', '.ts', '.tsx', '.mjs', '.css', '.json'} and 'evidence' not in rel.parts:
        duplicates[digest].append(rel.as_posix())
result = {'note': 'Inventory and byte-level duplicate check; not a claim of semantic line-by-line review.', 'files': files, 'duplicate_groups': [v for v in duplicates.values() if len(v)>1]}
out = root / 'evidence/audit-inventory-2026-12-01.json'
out.write_text(json.dumps(result, indent=2), encoding='utf-8')
print(json.dumps({'files':len(files),'text_lines':sum(f['lines'] or 0 for f in files),'duplicate_groups':result['duplicate_groups']},indent=2))
