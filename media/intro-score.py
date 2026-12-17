#!/usr/bin/env python3
"""Original, intentionally quiet instrumental soundtrack for Tavi's tutorial."""
import math
import random
import sys
import wave
from array import array
RATE=44100
DURATION=26
ta=math.tau
raw=array('f',[0.0])*(RATE*DURATION)
def sample_note(at, freq, seconds, amp, shape='bell',end=None):
    n=int(seconds*RATE);beg=int(at*RATE)
    for j in range(n):
        if beg+j>=len(raw):break
        t=j/RATE
        a=min(1,t/(.022 if shape=='bell' else .18))
        if shape=='bell':a*=math.exp(-t/max(.06,seconds*.30))
        else:a*=min(1,(seconds-t)/.24)*.73
        osc=math.sin(ta*freq*t)
        if shape=='bell':osc+=.22*math.sin(ta*freq*2.015*t)+.07*math.sin(ta*freq*3.01*t)
        if end:
            osc=math.sin(ta*(freq*t+(end-freq)*t*t/(2*max(.001,seconds))))
        raw[beg+j]+=amp*a*osc
def hz(n):return 440*2**((n-69)/12)
chords=[(50,57,62,65),(46,53,57,62),(48,55,60,64),(45,52,57,60)]
for bar in range(12):
    t=bar*2.24
    if t>=25.64:break
    chord=chords[bar%len(chords)]
    sample_note(t,hz(chord[0]),2.10,.095,'pad')
    sample_note(t+.04,hz(chord[1]),2.10,.034,'pad')
    scale=[chord[2],chord[3],chord[1]+12,chord[3],chord[2]+12,chord[1]]
    for i,tone in enumerate(scale):
        sample_note(t+.34*i+.16,hz(tone),.68,.068+.008*(i%3))
rng=random.Random(433)
for at in [5.46,5.78,6.18,6.51,7.1,7.42,8.05,8.36,18.39,18.70,19.08,19.43,19.92,20.25,20.56,21.03,22.7,23.0,23.33,23.74]:
    a=int(at*RATE);smooth=0.0
    for j in range(int(.138*RATE)):
        t=j/RATE;smooth=smooth*.96+rng.uniform(-1,1)*.04
        raw[a+j]+=smooth*.14*min(1,t/.012)*math.exp(-t/.032)
for at,low,hi in [(10.24,370,757),(11.39,439,770),(12.58,554,882),(13.15,632,1027),(13.25,803,1113),(23.40,537,753),(23.56,660,827),(23.77,784,988)]:
    sample_note(at,low,.31,.090,end=hi)
# Quiet original sleigh texture, tucked underneath the existing tutorial score.
for at in [1.14,1.42,1.68,5.10,5.40,5.66,9.10,9.38,16.96,17.24,17.49,22.68,22.95,23.23,24.15]:
    sample_note(at,1138+(int(at*10)%7)*57,.30,.018)
    sample_note(at+.023,1769+(int(at*10)%4)*92,.19,.009)
result=array('h')
for i,v in enumerate(raw):
    t=i/RATE;env=min(1.0,t/.27,(DURATION-t)/1.24)
    result.append(round(max(-1,min(1,v*max(0,env)))*32767))
with wave.open(sys.argv[1],'wb') as f:
    f.setnchannels(1);f.setsampwidth(2);f.setframerate(RATE);f.writeframes(result.tobytes())

