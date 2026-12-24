# Turn the Expo web export (dist) into a folder that works when hosted at any sub-path.
import os, re, shutil, sys
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
js_dir = os.path.join(src, '_expo/static/js/web')
os.makedirs(os.path.join(out, 'js'), exist_ok=True)
os.makedirs(os.path.join(out, 'fonts'), exist_ok=True)
names = {}
for i, f in enumerate(sorted(os.listdir(js_dir))):
    names[f] = re.sub(r'[^A-Za-z0-9_.-]', '', f.rsplit('-', 1)[0]) + f'-{i}.js'
fonts = {}
for root, _, files in os.walk(os.path.join(src, 'assets')):
    for f in files:
        kind = {'.ttf': 'fonts', '.mp3': 'audio', '.png': 'images'}.get(os.path.splitext(f)[1])
        if kind:
            # Fonts, sounds and pictures are loaded by address: copy them and point the code at the copy.
            ext = os.path.splitext(f)[1]
            # The two languages number their recordings alike, so those keep the language in the name.
            lang = next((l + '-' for l in ('en', 'ar') if root.endswith(os.path.join('voice', l))), '')
            os.makedirs(os.path.join(out, kind), exist_ok=True)
            rel = '/' + os.path.relpath(os.path.join(root, f), src)
            fonts[rel] = kind + '/' + lang + f.split('.')[0] + ext
            shutil.copy(os.path.join(root, f), os.path.join(out, fonts[rel]))
for f, n in names.items():
    s = open(os.path.join(js_dir, f), encoding='utf8').read()
    for g, m in names.items():
        s = s.replace('"/_expo/static/js/web/' + g + '"', 'window.__BASE+"js/' + m + '"')
    for rel, m in fonts.items():
        s = s.replace('"' + rel + '"', 'window.__BASE+"' + m + '"')
    assert '"/_expo/' not in s, f
    open(os.path.join(out, 'js', n), 'w', encoding='utf8').write(s)
html = open(os.path.join(src, 'index.html'), encoding='utf8').read()
scripts = re.findall(r'<script src="/_expo/static/js/web/([^"]+)" defer></script>', html)
html = re.sub(r'<script src="/_expo[^>]+></script>', '', html)
html = html.replace('<link rel="icon" href="/favicon.ico"/>', '').replace('httpEquiv="X-UA-Compatible" content="IE=edge"', 'name="claude:search" content="Preview of TorkiBricks, a brick game for children: island levels, a 3D building table, Brick Rain with pictures to follow, and a story mode. Playful rounded design in English and Arabic."')
shim = '''<script>
window.__BASE = location.href.replace(/[?#].*$/, '').replace(/[^/]*$/, '');
try { history.replaceState(null, '', '/'); } catch (e) { window.__NAV_FAIL = String(e); }
''' + ''.join(f"document.write('<script src=\"' + window.__BASE + 'js/{names[s]}\"><\\/script>');\n" for s in scripts) + '</script>\n'
html = html.replace('</body>', shim + '</body>')
open(os.path.join(out, 'index.html'), 'w', encoding='utf8').write(html)
print(len(names), 'js files,', len(fonts), 'fonts, sounds and pictures')
