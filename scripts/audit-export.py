"""Copy the explicitly inventoried project snapshot to the isolated remote checkout."""
from pathlib import Path
import json, shutil, subprocess, re

root = Path(__file__).resolve().parent.parent
target = root / '.data/audit-remote-20261201'
assert target.resolve().is_relative_to((root / '.data').resolve())
assert (target / '.git').is_dir()
inventory = json.loads((root / 'evidence/audit-inventory-2026-12-01.json').read_text(encoding='utf-8-sig'))
paths = [f['path'] for f in inventory['files']]
paths.append('evidence/audit-inventory-2026-12-01.json')
for name in sorted(set(paths)):
    src = root / name
    dst = target / name
    assert dst.resolve().is_relative_to(target.resolve())
    assert '.data' not in Path(name).parts
    if src.suffix in {'.ts', '.tsx', '.js', '.mjs', '.json', '.md', '.txt'}:
        text = src.read_text(encoding='utf-8-sig', errors='replace')
        # Never print possible credentials. Stop export for manual examination of a matching file.
        if re.search(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----\s+[A-Za-z0-9+/=\r\n]{80,}', text):
            raise RuntimeError('Possible private key material in ' + name)
        if re.search(r'"privateKey"\s*:\s*"0x[0-9a-fA-F]{64}"', text):
            raise RuntimeError('Possible wallet data in ' + name)
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, dst)
subprocess.run(['git', '-C', str(target), 'add', '--all'], check=True)
result = subprocess.run(['git', '-C', str(target), 'diff', '--cached', '--stat'], capture_output=True, text=True, check=True)
print(result.stdout.splitlines()[-1])
