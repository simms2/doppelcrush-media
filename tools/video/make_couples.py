"""Build a 22.5 s 'who's the closest match?' couples episode page.
usage: python3 make_couples.py spec.json out.html
spec: title1, title2, rows[{a,b,name,score}], quip, foot  (a/b = crop names in celeb/)
Faces are on screen from the first frame; doppelcrush.com pill shows until the end card.
"""
import json, sys
spec = json.load(open(sys.argv[1]))
rows = spec["rows"]
best = max(r["score"] for r in rows)
winners = [i for i, r in enumerate(rows) if r["score"] == best]
tie = len(winners) > 1
TIMES = [13.2, 14.8, 16.4]   # score reveals: after the halfway point so YouTube covers show '?'
WIN, DIM, OUT, END = 17.3, 17.8, 21.6, 22.0
TOPS = [470, 775, 1080]
css = open("base.css").read()
b = ['<!DOCTYPE html><html><head><meta charset="utf-8"><style>', css, '</style></head><body><div class="stage">',
     '<div class="blob b1"></div><div class="blob b2"></div>',
     f'<div class="main" style="animation:out .4s ease-in {OUT}s both">',
     f'<div class="title">{spec["title1"]}<br><span>{spec["title2"]}</span></div>',
     '<div class="pick" style="animation:pop .45s cubic-bezier(.2,1.4,.4,1) 0.9s both">Pick 1, 2 or 3</div>',
     f'<div class="bar" style="animation:vis .2s 1.1s both,gone .2s {TIMES[0]-0.3:.2f}s forwards"><i style="animation:shrink 11.6s linear 1.2s both"></i></div>']
for i, (r, top, t) in enumerate(zip(rows, TOPS, TIMES)):
    win = i in winners
    dim = "" if win else f"animation:dim .5s ease-out {DIM}s forwards"
    b.append(f'<div class="rowwrap" style="{dim}"><div class="row" style="top:{top}px">')
    if win:
        label = "Too close to call" if tie else "Most alike"
        b.append(f'<div class="glow" style="animation:vis .4s ease-out {WIN}s both"></div>'
                 f'<div class="win" style="animation:pop .5s cubic-bezier(.2,1.5,.4,1) {WIN+0.3:.2f}s both">{label}</div>')
    b.append(f'<div class="num">{i+1}</div><img class="ph ph1" src="celeb/{r["a"]}.jpg"><img class="ph ph2" src="celeb/{r["b"]}.jpg">'
             f'<div class="info"><div class="nm">{r["name"]}</div><div class="sc"><div class="qm" style="animation:gone .2s {t:.2f}s forwards">?</div>'
             f'<div class="v" style="animation:pop .5s cubic-bezier(.2,1.6,.4,1) {t:.2f}s both">{r["score"]}%</div></div></div></div></div>')
b.append(f'<div class="quip" style="animation:pop .5s cubic-bezier(.2,1.4,.4,1) {WIN+0.5:.2f}s both">{spec["quip"]}</div>')
b.append(f'<div class="foot">{spec["foot"]}</div>')
b.append('<div class="urlpill">doppelcrush.com</div></div>')
b.append(f'<div class="end" style="animation:endin .6s cubic-bezier(.2,1.3,.4,1) {END}s both"><img class="logo" src="logo512.png">'
         '<div class="brand">DoppelCrush</div><div class="tag">Find the person who<br><span>looks most like you.</span></div>'
         '<div class="url">doppelcrush.com</div><div class="small">Free. 18+ only.</div></div>')
b.append('</div></body></html>')
open(sys.argv[2], "w").write("".join(b))
