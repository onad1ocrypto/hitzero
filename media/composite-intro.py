#!/usr/bin/env python3
"""Composite and encode the local Three.js cutscene; no network services."""
import argparse
import json
import math
import os
import subprocess
import sys
import wave
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('--output')
ap.add_argument('--samples')
ap.add_argument('--audio')
arg = ap.parse_args()
F1='/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
F2='/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
F3='/usr/share/fonts/truetype/artifacts/playfair-display/PlayfairDisplay_700Bold.ttf'
if not os.path.isfile(F3):F3='/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
font={}
def ff(size,src=F1):
    k=(size,src)
    if k not in font:font[k]=ImageFont.truetype(src,size)
    return font[k]

CREAM=(255,239,200,255)
ALMOND=(244,228,190,255)
GOLD=(246,207,133,255)
MUTED=(216,224,208,255)
GREEN=(196,250,218,255)
ink=(18,28,25,252)
panel=(23,38,33,241)
thin=(225,194,132,185)
W,H=864,486
shade={}
for k in range(5):
    scrim=Image.new('RGBA',(W,H));px=scrim.load()
    for y in range(H):
        for x in range(W):
            v=1-min(1,math.hypot((x-W*.52)/(W*.65),(y-H*.47)/(H*.64)))
            vig=round((1-v)**2*66)
            if k in (0,4):
                side=max(0,1-x/(W*.67))
                den=min(1,.21+max(0,min(1,(H-y-50)/290))*.36)
                vig=round(245*(side**1.64)*den+vig)
            px[x,y]=(11,21,19,min(190,vig))
    shade[k]=scrim

def glyph(d,xy,text,n=14,color=CREAM,anchor='lt',src=F1):
    d.text(xy,text,font=ff(n,src),fill=color,anchor=anchor)
def wrap(d,txt,width,size,src=F2):
    lines=[];s=''
    for w in txt.split():
        new=(s+' '+w).strip()
        if s and d.textlength(new,font=ff(size,src))>width:
            lines.append(s);s=w
        else:s=new
    if s:lines.append(s)
    return lines

def badge(d,xy,text,color,stroke,bg=None):
    x,y=xy
    if not (18<x<W-18 and 22<y<H-22):return
    size=15 if len(text)>6 else 21
    span=d.textlength(text,font=ff(size))+22
    y=max(46,min(H-61,y))
    d.rounded_rectangle((x-span*.5,y-16,x+span*.5,y+15),7,fill=bg or panel,outline=stroke,width=2)
    glyph(d,(x,y-1),text,size,color,'mm')

def compose(frame,m):
    k=m['index'];absolute=m['absolute'];cue=m['cue'];scene=Image.frombytes('RGB',(W,H),frame).convert('RGBA')
    winter=Image.new('RGBA',(W,H))
    wfx=ImageDraw.Draw(winter)
    for x,y,r,a in m.get('lamps',[]):
        wfx.ellipse((x-r,y-r,x+r,y+r),fill=(255,197,112,round(255*a)))
    for x,y,r,a in m.get('snow',[]):
        wfx.ellipse((x-r,y-r,x+r,y+r),fill=(236,246,255,round(231*a)))
    scene.alpha_composite(winter)
    scene.alpha_composite(shade[k]);vfx=Image.new('RGBA',(W,H));d=ImageDraw.Draw(vfx)
    for b in m['bolts']:
        x,y=b['head'];x0,y0=b['tail'];val=b['n'];col={1:(191,254,222,255),5:(255,229,173,255),10:(201,219,255,255)}[val]
        if -25<x<W+25 and -25<y<H+25:
            d.line((x0,y0,x,y),fill=(*col[:3],93),width=11);d.line((x0,y0,x,y),fill=col,width=4)
            d.ellipse((x-10,y-10,x+10,y+10),fill=(28,44,37,246),outline=col,width=2)
            glyph(d,(x,y),str(val),12,col,'mm')
    for impact in m['impact']:
        x,y=impact['at'];u=impact['age']/.6
        if not (0<x<W and 0<y<H):continue
        r=8+44*u;color=(255,228,139,int(255*(1-u)))
        d.ellipse((x-r,y-r*.62,x+r,y+r*.62),outline=color,width=2)
        for j in range(6):
            az=(j+u*.25)*math.tau/6;xx=x+math.sin(az)*r;yy=y+math.cos(az)*r*.65
            d.polygon(((xx-3,yy),(xx,yy+4),(xx+3,yy),(xx,yy-4)),fill=color)
    if m.get('marker'):
        x,y=m['marker'];badge(d,(x,y+18),'!  ROOT',CREAM,(255,207,128,255),(81,43,31,247))
    if m.get('safeMarker'):
        x,y=m['safeMarker'];badge(d,(x,y+5),'↑  SAFE',GREEN,(225,252,153,255))
    if k in (1,2,3):
        for e in m['records']:
            color,edge=(CREAM,(255,179,151,255)) if e['kind']=='red' else ((225,248,255,255),(175,230,247,255))
            num=('+%d'%e['n']) if e['n']>0 else ('−%d'%abs(e['n']))
            badge(d,e['xy'],num,color,edge,(96,49,43,250) if e['kind']=='red' else (30,69,88,250))
        if m['beat']:
            d.rounded_rectangle((W-251,74,W-46,119),9,fill=(20,34,30,245),outline=thin,width=2)
            glyph(d,(W-149,96),m['beat'],27,GREEN,'mm')
    if k in (0,4):
        x=51;sy=158 if k==0 else 170
        glyph(d,(x,sy-37),cue['tag'].upper(),17,GOLD)
        d.line((x,sy-9,x+78,sy-9),fill=thin,width=2)
        words=['Tavi’s way','home'] if k==0 else ['Bring Tavi','home']
        for j,t in enumerate(words):glyph(d,(x,sy+j*57),t,53,CREAM,'lt',F3)
        lines=wrap(d,cue['caption'],312,22)
        for i,l in enumerate(lines):glyph(d,(x,sy+132+i*26),l,22,ALMOND,'lt',F2)
    else:
        x=34;y=36;width=373
        d.rounded_rectangle((x,y,x+width,y+150),11,fill=(18,32,29,246),outline=thin,width=2)
        glyph(d,(x+16,y+12),cue['tag'].upper(),13,GOLD)
        glyph(d,(x+16,y+34),cue['title'],29,CREAM,'lt',F3)
        lines=wrap(d,cue['caption'],width-34,19)
        for i,l in enumerate(lines):glyph(d,(x+16,y+73+i*22),l,19,ALMOND,'lt',F2)
        if k==1:
            for i,s in enumerate(('L','C','R')):
                bx=W-177+i*40;by=H-67;sel=i==m['position']
                d.rounded_rectangle((bx,by,bx+34,by+28),5,fill=(234,210,144,245) if sel else panel,outline=thin,width=2)
                glyph(d,(bx+17,by+14),s,15,ink if sel else CREAM,'mm')
        if k==2:
            for i,s in enumerate(('±1','±5','±10')):
                bx=W-245+i*65;by=H-68
                d.rounded_rectangle((bx,by,bx+57,by+29),5,fill=panel,outline=thin,width=2)
                glyph(d,(bx+28,by+14),s,15,CREAM,'mm')
    # A shallow cinematic matte; all text and route markers stay clear of it.
    d.rectangle((0,0,W,11),fill=(12,17,17,255));d.rectangle((0,H-12,W,H),fill=(12,17,17,255))
    scene.alpha_composite(vfx)
    first=min(1,absolute/.30)
    last=min(1,(26-absolute)/.42)
    if min(first,last)<1:scene=Image.blend(Image.new('RGBA',(W,H),(11,18,18,255)),scene,max(0,min(first,last)))
    return scene.convert('RGB')

pipe=None;frames=0
if arg.samples:Path(arg.samples).mkdir(parents=True,exist_ok=True)
if arg.output:
    cmd=['ffmpeg','-hide_banner','-loglevel','warning','-y','-f','rawvideo','-pix_fmt','rgb24','-s','864x486','-r','24','-i','-']
    if arg.audio:cmd+=['-i',arg.audio,'-map','0:v:0','-map','1:a:0','-c:a','aac','-b:a','64k']
    cmd+=['-c:v','libx264','-preset','fast','-crf','24','-maxrate','650k','-bufsize','1200k','-pix_fmt','yuv420p','-movflags','+faststart','-t','26',arg.output]
    pipe=subprocess.Popen(cmd,stdin=subprocess.PIPE)
inp=sys.stdin.buffer
while True:
    line=inp.readline()
    if not line:break
    meta=json.loads(line)
    raw=inp.read(meta['width']*meta['height']*3)
    if len(raw)!=W*H*3:raise RuntimeError('Incomplete video frame')
    img=compose(raw,meta)
    if arg.samples:img.save(f"{arg.samples}/still-{meta['frame']:04}.webp",quality=89)
    if pipe:pipe.stdin.write(img.tobytes())
    frames+=1
if pipe:
    pipe.stdin.close()
    if pipe.wait()!=0:raise RuntimeError('FFmpeg video encode failed')
    if frames!=624:raise RuntimeError(f'Expected 624 frames, got {frames}')
print(f'Composited {frames} frames',file=sys.stderr)

