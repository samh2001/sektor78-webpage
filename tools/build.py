"""Baut alles in EINE Datei: dist/sektor78.html Mit --live: index.html fuer GitHub Pages."""
import base64,json,pathlib,re,sys
LIVE='--live' in sys.argv
R=pathlib.Path(__file__).resolve().parent.parent; A=R/'assets'; S=R/'src'
b=lambda p:base64.b64encode((A/p).read_bytes()).decode()
icons=json.loads((A/'icons.json').read_text())
assets={'logo':json.loads((A/'logo.json').read_text()),'glyphs':json.loads((A/'glyphs.json').read_text()),'hand':b('hand.bin'),'icons':icons,
 'img':{p.stem:'data:image/webp;base64,'+b(p.name) for p in sorted(A.glob('*.webp'))}}
fonts=f"@font-face{{font-family:Sektor;src:url(data:font/woff2;base64,{b('sektor.woff2')}) format('woff2');font-display:block}}@font-face{{font-family:SektorS;src:url(data:font/woff2;base64,{b('sektor-s.woff2')}) format('woff2');font-display:block}}@font-face{{font-family:Saira;font-weight:400 700;font-stretch:75% 100%;src:url(data:font/woff2;base64,{b('saira.woff2')}) format('woff2')}}"
h=(S/'index.html').read_text()
safe=lambda js:re.sub(r'</(script)',r'<\\/\1',js,flags=re.I)
for k,v in {'/*FONTS*/':fonts,'/*CSS*/':(S/'style.css').read_text(),'/*THREE*/':safe((S/'vendor-three.js').read_text()),'/*ASSETS*/null':json.dumps(assets,separators=(',',':')),
 '/*DATA*/':safe((S/'data.js').read_text()),'/*STAGE*/':safe((S/'stage.js').read_text()),'/*SHOP3D*/':safe((S/'shop3d.js').read_text()),'/*APP*/':safe((S/'app.js').read_text())}.items():
    assert h.count(k)==1,k; h=h.replace(k,v)
(R/'dist').mkdir(exist_ok=True); o=R/'index.html' if LIVE else R/'dist'/'sektor78.html'; o.write_text(h); print(o,round(o.stat().st_size/1e6,2),'MB')
