"""Bake backgrounds and albedo maps. Requires numpy, Pillow and opencv-python."""
import numpy as np
import cv2
from PIL import Image,ImageDraw,ImageFilter
import math,random
from pathlib import Path
dst=Path(__file__).parent.parent/'public'
rng=np.random.default_rng(8309)
def noise(x,y,scale=1,stretch=1):
    sx,sy=math.ceil(6*scale)+4,math.ceil(4*scale*stretch)+4
    z=rng.standard_normal((min(sy,2048),min(sx,2048)),dtype=np.float32)
    return cv2.remap(z,x*scale,y*(scale*stretch),cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)
def fb(x,y,freq,n,g=.56,s=1):
    return sum(noise(x,y,freq*(2.04**i),s)*g**i for i in range(n))
def sat(t):return np.clip(t,0,1)
def gauss(t):return np.exp(-t*t)
def sky(w=4096,h=2048):
    y,x=np.mgrid[h:0:-1,0:w].astype('f')*np.float32(np.pi/w)
    x-=np.pi*.5; y-=np.pi*.25
    a=fb(x,y,3,8,.55)
    b=fb(x,y,3,8,.52)
    u=x+.052*a; v=y+.045*b
    c=fb(u,v,6,8,.58,1.35)
    d=fb(u,v,10,7,.6,1.45)
    lines=fb(u,v,30,6,.65,1.75)
    dust=fb(u+.018*c,v+.012*d,8,8,.58,2.)
    bend=-.096+.455*x*x-.029*np.cos(7*x)
    yy=y-bend
    r=yy+.051*a+.033*c
    r2=y+.093-.31*x-.055*np.sin(6*x)+.048*b+.017*d
    stream=gauss(r/.108)
    stream2=gauss(r2/.092)
    field=gauss((y-.02)/.48)
    purple=gauss((yy-.023+.055*b+.018*c)/.255)*(.54+.21*d+.13*a+.06*lines)+.4*stream
    blue=gauss((yy-.1+.08*c)/.22)*(.35+.16*b+.15*c+.06*lines)
    pink=(stream*.85+gauss((r+.012)/.045)*.45+stream2*.5)*sat(.46+.21*c+.24*d+.07*lines+.12*dust)*(.82-.24*np.sin(x*4))
    warm=gauss((r2+.004*c)/.058)*(.85+.29*lines+.2*a+.17*dust)*(.67+.36*np.cos(x*6+1))
    warm+=gauss((r+.02)/.04)*(.32+.28*dust+.13*lines)*(.76+.35*np.sin(8*x+2))
    # Curls of unlit dust and fine scattering
    shadow=(.22+.78*sat(.65+.32*dust+.16*lines+.1*c))*(.68+.32*sat(.9+.4*d+.2*c))
    veils=gauss((y+.06-.055*b)/.37)*(.6+.25*c+.09*lines)
    sun=gauss((x+.195)/.19)*gauss((y+.059)/.109)
    strand=(.24+.76*gauss((x+.14)/.49))*gauss((r2-.022)/.021)*sat(.42+.26*lines+.23*dust)
    rgb=[]
    for i in range(3):
        z=([4,6,22][i]+field*[5,7,18][i]+[9,16,46][i]*np.maximum(veils,0))
        z+=([54,29,92][i]*np.maximum(purple,0)+[22,41,108][i]*np.maximum(blue,0))*shadow
        z+=([196,39,96][i]*pink+[181,94,45][i]*np.maximum(warm,0)+[247,170,85][i]*strand)*shadow
        z+=sun*[170,93,50][i]*(.52+.65*shadow)
        z+=rng.standard_normal(x.shape,dtype=np.float32)*1.45
        rgb.append(np.clip(z,0,255).astype('uint8'))
    pic=Image.fromarray(np.dstack(rgb))
    # Vary temperature and size between old and young star populations.
    points=Image.new('RGB',(w,h))
    glow=Image.new('RGB',(w,h))
    p=ImageDraw.Draw(points); g=ImageDraw.Draw(glow)
    random.seed(742)
    for k in range(w*h//125):
        a=random.randrange(w); b=random.randrange(h)
        if k%2 and abs(b-h*.55)>h*random.random()*.38: continue
        light=random.random()**4*112+17
        color=random.choice([(1,.71,.5),(.6,.8,1),(.6,.57,1),(1,.9,.78),(1,1,1)])
        val=random.random()
        if val<.11:light*=1.64
        col=tuple(min(255,int(e*light)) for e in color)
        p.point((a,b),col)
        if val<.085:
            p.point([(a,b+1),(a+1,b),(a+1,b+1)],tuple(int(e*.69) for e in col))
        if val<.011:
            p.ellipse((a-1,b-1,a+1,b+1),col)
            g.ellipse((a-3,b-3,a+3,b+3),col)
    star=cv2.add(np.array(points),np.array(glow.filter(ImageFilter.GaussianBlur(4))))
    pic=Image.fromarray(cv2.add(np.array(pic),star))
    pic.save(dst/'angkasa.webp',quality=93)
def seamless(img):
    n=112
    left=img[:,:n].copy()
    right=img[:,-n:][:,::-1].copy()
    weight=np.linspace(0,.5,n)[None,:]+.5
    if img.ndim==3:weight=weight[:,:,None]
    img[:,:n]=weight*left+(1-weight)*right
    img[:,-n:]=(weight*right+(1-weight)*left)[:,::-1]
    return Image.fromarray(img)
def world(w=3072,h=1536):
    y,x=np.mgrid[0:h,0:w].astype('f')/h
    # Turbulent cloud systems and island chains
    a=fb(x,y,5,8,.52)
    b=fb(x,y,5,8,.52)
    u=x+.038*a; v=y+.017*b
    c=fb(u,v,9,8,.57,1.12)
    d=fb(u,v,9,8,.58,1.33)
    u=x+.017*c+.033*b+.011*d; v=y+.016*d+.018*a+.007*c
    f=fb(u,v,15,8,.58,1.8)
    hills=fb(x+.013*f,y+.014*c,26,7,.59)
    waves=fb(u,v,70,5,.64,2.)
    zone=fb(x,y,5,6,.59)
    clouds=sat((f+.36*d+.2*b+.12*waves-.68)*.74)
    clouds=sat(clouds**1.25+.23*sat((f-.32+hills*.35)*2.5)+.16*sat((f+.55)*.7))
    level=zone+.39*hills+.17*waves+.24*f
    islands=sat((level-.86)*5)
    coast=gauss((level-.83)/.23)
    shallow=sat((level+.74)*.6)*.56+.46*sat(.5+.34*b+.35*d+.23*f+.08*waves)
    rgb=[]
    for i in range(3):
        sea=[5,38,82][i]+shallow*[9,141,112][i]+[80,50,38][i]*coast
        land=[10,107,107][i]+[34,34,22][i]*hills+[9,11,10][i]*waves+sat((level-1.52)*1.5)*[133,87,36][i]
        z=sea*(1-islands)+islands*land
        z=z*(1-clouds)+clouds*[207,244,230][i]
        rgb.append(np.clip(z,0,255).astype('uint8'))
    img=np.dstack(rgb)
    seamless(img).save(dst/'selat.webp',quality=91)
    gold=sat(((coast+.8*gauss((level-1.4)/.2))*(.35+.45*waves+.52*hills+rng.random(x.shape))-.6)*1.6)
    gold+=.65*sat((waves-1.2)*1.32)*sat((b+.3))
    seamless((sat(gold)*255).astype('uint8')).resize((2048,1024),Image.Resampling.LANCZOS).save(dst/'ports.webp',quality=85)
    ice=fb(x,y,8,9,.63)
    cracks=np.exp(-np.abs(hills+.53*f)*6)
    cream=sat(.55+ice*.25+.084*waves+.1*c-.2*cracks+.25*gauss((v-.48)/.06))
    seamless((cream*255).astype('uint8')).resize((2048,1024),Image.Resampling.LANCZOS).save(dst/'ais.webp',quality=90)
if __name__=='__main__':
    sky()
    world()
