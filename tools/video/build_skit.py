import subprocess,sys
from PIL import Image,ImageDraw,ImageFont
B='/usr/share/fonts/truetype/google-fonts/Poppins-Bold.ttf'; R='/usr/share/fonts/truetype/google-fonts/Poppins-Medium.ttf'
import os
if not os.path.exists(R): R='/usr/share/fonts/truetype/google-fonts/Poppins-Regular.ttf'
H={'s1a':'When the barista looks exactly like you',
 's4':'When you meet your lookalike in the lift',
 's14':'Ever met someone who looks just like you?',
 's5':"POV: you're dating your lookalike",
 's16':'When your dad sees who you matched with',
 's7b':'“Nobody looks like me.”',
 's6':'50 years married. Still mistaken for siblings.',
 's9b':'When you and your date look this alike',
 's12':'When even the photographer is confused','s15':'I asked who looks most like me…','s2':'When your friend finds your lookalike','s10':'Even the dogs match',
 's3':'Meeting the mum','s11':'Someone out there looks exactly like you','s8':'Two strangers. Same face.','s17':'My date looks exactly like me','s13':'Is this a date or a family reunion?'}
W,HH,BAND=1080,1920,190
pill=Image.open('/home/claude/url/pill.png').convert('RGBA')
def fit(d,t,path,size,maxw):
    while size>20:
        f=ImageFont.truetype(path,size)
        if d.textlength(t,font=f)<=maxw: return f
        size-=2
    return f
def overlay(k):
    im=Image.new('RGBA',(W,HH),(0,0,0,0)); d=ImageDraw.Draw(im)
    d.rectangle([0,0,W,BAND],fill=(16,8,24,235)); d.rectangle([0,HH-BAND,W,HH],fill=(16,8,24,235))
    f=fit(d,H[k],B,54,1020); d.text((W/2,52),H[k],font=f,fill='white',anchor='mm')
    f2=ImageFont.truetype(R,30)
    d.text((W/2,112),'DoppelCrush is the dating app that matches you',font=f2,fill=(255,170,205),anchor='mm')
    d.text((W/2,152),'with people who look like you.',font=f2,fill=(255,170,205),anchor='mm')
    im.alpha_composite(pill,((W-pill.width)//2,HH-BAND+22))
    f3=ImageFont.truetype(R,26); d.text((W/2,HH-36),'AI-generated sketch  •  18+ only',font=f3,fill=(190,180,200),anchor='mm')
    im.save(f'ov/{k}.png')
END='/home/claude/doppelcrush-media/videos/couples-look-alike-23-r.mp4'
def build(k):
    overlay(k)
    fc=("[0:v]scale=1080:1920,fps=30,setsar=1[v0];[1:v]format=rgba[o];[v0][o]overlay=0:0,format=yuv420p[a];"
        "[2:v]fps=30,scale=1080:1920,setsar=1,format=yuv420p[e];[a][e]concat=n=2:v=1:a=0[v];"
        "[0:a]aresample=48000,apad=whole_dur=11.6[au]")
    cmd=['ffmpeg','-v','error','-y','-i',f'raw/{k}.mp4','-i',f'ov/{k}.png','-sseof','-3.6','-i',END,'-filter_complex',fc,'-map','[v]','-map','[au]','-c:v','libx264','-crf','19','-preset','veryfast','-c:a','aac','-b:a','160k','-t','11.6','-movflags','+faststart',f'out/skit-{k}.mp4']
    subprocess.run(cmd,check=True)
for k in sys.argv[1:]: build(k); print('built',k)
