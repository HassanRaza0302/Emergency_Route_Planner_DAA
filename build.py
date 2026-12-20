"""Build a single offline page with no external requests."""
from pathlib import Path
import json
root = Path(__file__).resolve().parent
page = (root / 'template.html').read_text(encoding='utf8')
for tag, name in [('CSS','style.css'),('ENGINE','engine.js'),('MAP','map.js'),('UI','app.js'),('DATA','city.txt')]:
    content = (root / name).read_text(encoding='utf8')
    if tag == 'DATA':
        content = json.dumps(content).replace('<',r'\u003c')
    page = page.replace('__'+tag+'__', content)
(root / 'EmergencyRoutePlanner.html').write_text(page, encoding='utf8')
