#!/usr/bin/env python3
"""Build Chicken Invasion into one portable HTML file (no server, no install)."""
import base64, os, re, sys, io, json

ROOT = os.path.dirname(os.path.abspath(__file__))
HTML = os.path.join(ROOT, 'index.html')
OUT = os.path.join(ROOT, 'ChickenInvasion.html')

def b64(path):
    with open(path, 'rb') as f:
        return base64.b64encode(f.read()).decode('ascii')

def text(path):
    with open(path, 'r', encoding='utf-8-sig') as f:
        return f.read()

def js_string(s):
    return s.replace('\\', '\\\\').replace("'", "\\'").replace('\n', '\\n')

# ---- collect binary assets ----
models = {}
for fn in sorted(os.listdir(os.path.join(ROOT, 'assets', 'models'))):
    if fn.lower().endswith('.glb'):
        models[os.path.splitext(fn)[0]] = b64(os.path.join(ROOT, 'assets', 'models', fn))
sounds = {}
for fn in sorted(os.listdir(os.path.join(ROOT, 'assets', 'sounds'))):
    if fn.lower().endswith(('.wav', '.mp3', '.ogg')):
        sounds[fn] = b64(os.path.join(ROOT, 'assets', 'sounds', fn))
battle_tracks = {
    'battleA': b64(os.path.join(ROOT, 'assets', 'music', 'heavy-battle-1.ogg')),
    'battleB': b64(os.path.join(ROOT, 'assets', 'music', 'heavy-metal-2.ogg')),
    'boss': b64(os.path.join(ROOT, 'assets', 'music', 'heavy-boss-1.ogg')),
}

data_js = ['window.CI=window.CI||{};']
data_js.append('CI.ASSET_B64={')
data_js.append(','.join("%s:'%s'" % (json.dumps(k), v) for k, v in models.items()))
data_js.append('};')
data_js.append('CI.SOUND_B64={')
data_js.append(','.join("%s:'%s'" % (json.dumps(k), v) for k, v in sounds.items()))
data_js.append('};')
data_js.append('CI.BATTLE_SOURCES={')
data_js.append(','.join("%s:'data:audio/ogg;base64,%s'" % (json.dumps(k), v) for k, v in battle_tracks.items()))
data_js.append('};')
data_script = '\n'.join(data_js)

html = text(HTML)
css = text(os.path.join(ROOT, 'css', 'style.css'))
html = re.sub(r'<link rel="stylesheet" href="css/style.css">',
              '<style>\n' + css + '\n</style>', html, count=1)

script_re = re.compile(r'<script src="([^"]+)"></script>')
def repl(m):
    rel = m.group(1).replace('/', os.sep)
    if rel in ('js/audio.js', 'js\\audio.js'):
        return '<script>\n' + data_script + '\n</script>\n<script>\n' + text(os.path.join(ROOT, rel)) + '\n</script>'
    return '<script>\n' + text(os.path.join(ROOT, rel)) + '\n</script>'

html = script_re.sub(repl, html)

# safety: no local script/link references remain
left = re.findall(r'<script src="[^"]+"></script>', html)
if left:
    print('WARNING unresolved scripts:', left)

with open(OUT, 'w', encoding='utf-8', newline='') as f:
    f.write(html)

mb = os.path.getsize(OUT) / (1024*1024)
print('Built', OUT, f'{mb:.2f} MB')
print('models:', len(models), 'sounds:', len(sounds))
