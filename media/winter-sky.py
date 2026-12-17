#!/usr/bin/env python3
"""Deterministic backdrop for the winter forest, no fetched image assets."""
import math
import random
import sys
from PIL import Image, ImageDraw, ImageFilter
W,H=1200,670
random.seed(1425)
im=Image.new('RGB',(W,H))
layer=ImageDraw.Draw(im)
for y in range(H):
    u=y/H
    a=(81,115,154);b=(209,221,234);c=(238,221,204)
    x=u/.70 if u<.70 else (u-.70)/.30
    a,b=(a,b) if u<.70 else (b,c)
    layer.line((0,y,W,y),fill=tuple(round(s+(t-s)*x) for s,t in zip(a,b)))
for level,cols in enumerate([(168,184,209),(137,161,191),(121,147,178),(103,128,162)]):
    y0=(.59+level*.081)*H
    slope=[]
    for x in range(0,W+10,8):
        v=5+level*5
        y=y0+math.sin(x/102+level*.9)*v+math.cos(x/218+level*1.67)*v*1.13
        slope.append((x,y))
    layer.polygon(slope+[(W,H),(0,H)], fill=cols)
    for x in range(-10,W+20,11-level):
        x+=random.randrange(-3,4);y=y0+math.sin(x/102+level*.9)*v+math.cos(x/218+level*1.67)*v*1.13
        tall=random.uniform(18,55)*(1+level*.22);le=random.uniform(.12,.25)*tall
        layer.polygon([(x,y-tall),(x-le*.37,y-tall*.59),(x-le*.2,y-tall*.65),(x-le*.66,y-tall*.27),(x-le*.50,y-tall*.32),(x-le,y+.8),(x+le,y+.8),(x+le*.50,y-tall*.32),(x+le*.66,y-tall*.27),(x+le*.2,y-tall*.65),(x+le*.37,y-tall*.59)],fill=cols)
mist=Image.new('RGBA',(W,H))
f=ImageDraw.Draw(mist)
for i in range(15):
    x=random.randrange(-W//3, W);y=random.randrange(H//4,H)
    f.ellipse((x,y,x+random.randrange(170,700),y+random.randrange(8,26)),fill=(244,236,234,random.randrange(12,30)))
im=Image.alpha_composite(im.convert('RGBA'),mist.filter(ImageFilter.GaussianBlur(17))).convert('RGB')
im.save(sys.argv[1],quality=81,method=6)
