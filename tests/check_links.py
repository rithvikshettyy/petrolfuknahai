from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import re

root = Path(__file__).resolve().parents[1] / 'dist'
class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(); self.path = path; self.ids = set(); self.refs = []
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if 'id' in attrs:
            assert attrs['id'] not in self.ids, f'Duplicate ID {attrs["id"]}: {self.path.name}'
            self.ids.add(attrs['id'])
        for key in ('href', 'src'):
            if key in attrs: self.refs.append(attrs[key])

pages = {}
for path in root.glob('*.html'):
    page = Page(path); page.feed(path.read_text(encoding='utf-8')); pages[path] = page
checks = 0
for path, page in pages.items():
    for ref in page.refs:
        url = urlsplit(ref)
        if url.scheme or url.netloc: continue
        dest = (path.parent / url.path).resolve() if url.path else path
        assert dest.exists(), f'Missing local target: {path.name}: {ref}'
        if url.fragment and dest in pages:
            assert url.fragment in pages[dest].ids, f'Missing anchor: {path.name}: {ref}'
        checks += 1
for ref in re.findall(r"url\(['\"]?([^)'\"]+)", (root/'style.css').read_text(encoding='utf-8')):
    if not urlsplit(ref).scheme: assert (root/ref).exists(), f'Missing CSS asset: {ref}'
print(f'PASS: {len(pages)} HTML pages, {checks} local references, CSS fallback assets and unique IDs.')
