import json,subprocess,sys,textwrap
from PIL import Image,ImageDraw,ImageFont
B='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'
caps=json.load(open('caps.json'))
F=ImageFont.truetype(B,60)
def png(text,path):
    im=Image.new('RGBA',(1080,1920),(0,0,0,0));d=ImageDraw.Draw(im)
    lines=textwrap.wrap(text,30); lh=78; y0=1560-lh*len(lines)
    for i,l in enumerate(lines):
        d.text((540,y0+i*lh),l,font=F,fill='white',anchor='ma',stroke_width=6,stroke_fill=(0,0,0))
    im.save(path)
def build(k):
    ins=['-i',f'out/skit-{k}.mp4'];fc='[0:v]null[v0]';n=0
    for i,(t,a,b) in enumerate(caps[k]):
        p=f'ov/cap_{k}_{i}.png';png(t,p);ins+=['-i',p]
        fc+=f';[v{i}][{i+1}:v]overlay=0:0:enable=\'between(t,{a},{b})\'[v{i+1}]';n=i+1
    subprocess.run(['ffmpeg','-v','error','-y',*ins,'-filter_complex',fc,'-map',f'[v{n}]','-map','0:a','-c:v','libx264','-crf','19','-preset','veryfast','-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',f'out/skit-{k}-c.mp4'],check=True)
for k in sys.argv[1:]: build(k); print('ok',k,flush=True)
