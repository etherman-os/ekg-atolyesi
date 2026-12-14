"""Rebuild both teaching interfaces locally, preserving the original screenshots."""
import hashlib
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile
from pathlib import Path

SOL = '64bb0e93f742dd782c33b68f4ce87b8e4143fc80'
prefix = sys.argv[1].rstrip('/') if len(sys.argv) > 1 else ''
if not re.fullmatch('(/[a-zA-Z0-9_-]+)*', prefix):
    sys.exit('Use a relative mount such as /demo')
out = Path('test-results/comparison')
if out.exists():
    shutil.rmtree(out)
root = out / prefix.lstrip('/')
gallery = root / 'karsilastir'


def build(source, dest, base, store):
    subprocess.run(['node', 'scripts/build.mjs'], cwd=source, check=True)
    shutil.copytree(source/'dist', dest)
    for name in ['404.html', 'robots.txt', 'sitemap.xml', 'llms.txt', 'missing.js']:
        (dest/name).unlink(missing_ok=True)
    for file in dest.rglob('index.html'):
        s = file.read_text()
        s = re.sub(r'  <(?:link rel="(?:canonical|alternate)"|meta property="og:|script type="application/ld).*?\n', '', s)
        s = s.replace('<head>', '<head><meta name="robots" content="noindex,nofollow,noarchive"><meta name="referrer" content="no-referrer">')
        s = re.sub(r'(src="|href="|":")/', r'\1'+base+'/', s)
        file.write_text(s)
    for file in [dest/'language.js', *(dest/'assets').rglob('*.js')]:
        s = file.read_text().replace('ekg-language', store+'-language-v1').replace('ekg-cases-v1', store+'-cases-v1')
        if file.name in ('language.js', 'i18n.js'):
            s = s.replace("=== 'tr' ? '/' : '/' +", "=== 'tr' ? '"+base+"/' : '"+base+"/' +")
            s = s.replace("url.pathname !== '/", "url.pathname !== '"+base+"/").replace("url.pathname = '/' +", "url.pathname = '"+base+"/' +")
            # A comparison frame inherits the language explicitly chosen in the gallery.
            s = s.replace("let preference;", "if (self !== top && !requested) return;\n  let preference;")
        if file.name == 'heart.js':
            s = s.replace("'/models/heart.glb'", "'"+base+"/models/heart.glb'")
        file.write_text(s)


build(Path('.'), root, prefix, 'atlas')
shutil.copytree('compare', gallery, ignore=shutil.ignore_patterns('.*', 'README.md'))
with tempfile.TemporaryDirectory() as work:
    archive = Path(work)/'sol.tar'
    subprocess.run(['git', 'archive', '-o', str(archive), SOL, 'public', 'scripts/build.mjs'], check=True)
    subprocess.run(['tar', '-xf', str(archive), '-C', work], check=True)
    build(Path(work), gallery/'sol', prefix+'/karsilastir/sol', 'solcompare')

with zipfile.ZipFile(gallery/'sol-astra-ekg.zip', 'w') as bundle:
    for file in sorted(Path('compare').glob('*.png')) + [gallery/'sol/models/ATTRIBUTION.md']:
        bundle.writestr(zipfile.ZipInfo(file.name), file.read_bytes())
    note = Path('compare/README.md').read_text().split('## Mac')[0]
    bundle.writestr(zipfile.ZipInfo('EKG-Atolyesi.txt'), note.encode())

manifest = ''.join(hashlib.sha256(f.read_bytes()).hexdigest()+'  '+f.relative_to(root).as_posix()+'\n'
                   for f in sorted(root.rglob('*')) if f.is_file())
(out.parent/'comparison.sha256').write_text(manifest)
print(len(manifest.splitlines()), 'files', hashlib.sha256(manifest.encode()).hexdigest())
