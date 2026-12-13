"""Bake linear light masks for the night side and turbulent gas for the sky."""
from textures import dst, fb, gauss, sat, rng, seamless
import cv2
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
import random

def cities(w=3072, h=1536):
    y,x=np.mgrid[0:h,0:w].astype('f')/h
    a=fb(x,y,6,8,.6)
    b=fb(x,y,9,8,.6)
    u=x+.017*a
    v=y+.012*b
    ocean=fb(u,v,4,8,.53)+.22*b-.05
    belt=gauss(ocean/.25)
    lights=fb(u,v,21,6,.71)
    patches=fb(x,y,29,7,.76)
    hubs=sat(.17+.37*lights+.3*b)
    ports=sat((patches+.3*lights-.85)*.9)
    urban=(belt+.43*sat(ocean*4)*hubs)*ports
    grid=np.maximum(gauss(np.sin(x*590+y*190)/.27),gauss(np.sin(y*510-x*172)/.28))
    roads=gauss(fb(u,v,13,4,.3)/.055)
    lit=sat(urban*(.32+.5*grid+rng.random(x.shape,dtype='f')**7*2.8)+.62*roads*hubs*sat(ocean*3))
    coast=sat(.48+.24*ocean+.15*a)
    clouds=sat((fb(u+.01*b,v+.017*a,11,8,.58,2.2)-.15)*.51)
    seamless((np.dstack([lit,coast,clouds])*255).astype('uint8')).save(dst/'malam.webp',quality=94)

def emission(w=4096,h=2048):
    y,x=np.mgrid[h:0:-1,0:w].astype('f')*np.float32(np.pi/w)
    x-=np.pi*.5; y-=np.pi*.25
    # Swept dust lanes. Two scales of curl produce dense knots along the rim.
    a=fb(x,y,3.4,8,.55)
    b=fb(x,y,3,9,.56)
    u=x+.042*a; v=y+.034*b
    c=fb(u,v,8,8,.57,1.45)
    d=fb(u,v,12,7,.62,1.61)
    f=fb(u+.009*d,v+.014*c,11,8,.59,1.68)
    fil=fb(u+.012*c,v+.01*f,34,6,.72,1.81)
    density=.27+.21*d+.16*c+.13*f+.063*fil
    line=y+.148-.42*x-.065*np.sin(7*x+.2)
    arc=y+.156-.84*x*x+.06*np.sin(4*x)
    s=arc+.039*b+.029*c+.008*fil
    q=line+.035*a+.022*f+.003*fil
    field=gauss((s-.1)/.31)
    shell=gauss(s/.086)*.74+gauss((s-.032)/.03)*.55+gauss(q/.051)*.81
    warm=gauss((q+.01*d)/.056)*(.52+.37*fil+.34*d)+gauss((s+.014*d)/.045)*(.85+.4*d+.22*fil)
    dust=.23+.77*sat(.54+.25*f+.15*d+.06*fil)
    sun=gauss((x+.293)/.27)*gauss((y+.118)/.135)
    purple=gauss((s-.05)/.21)*sat(.36+.27*d+.18*a+.09*fil)+gauss(q/.177)*sat(density)
    blue=gauss((s-.18)/.217)*sat(.36+.28*b+.18*f+.13*fil)+gauss((q+.11)/.22)*sat(.31+.28*d+.07*fil)
    pink=shell*sat(density+.1*a+.04*fil)*(.74+.28*np.cos(x*7))
    # Thin star-forming filaments separate the glowing fronts from the dust.
    strand=(gauss((s+.013*d)/.015)+gauss((q+.012*d)/.018))*sat(.34+.32*fil+.23*d+.29*f)
    dark=1-.68*gauss((x-.069)/.34)*gauss((y+.209)/.19)
    rgb=[]
    for i in range(3):
        z=([4,7,22][i]+field*[7,10,27][i]+gauss((y-.1)/.49)*[4,11,19][i])*dark
        z+=([74,35,96][i]*purple+[17,65,136][i]*blue)*dust*dark
        z+=([204,46,90][i]*pink+[172,78,32][i]*np.maximum(warm,0)+[223,138,77][i]*strand)*dust*dark
        z+=sun*[165,75,23][i]*(.41+.72*dust)
        z+=gauss((x+.29)/.123)*gauss((y+.117)/.063)*[138,89,39][i]
        z+=rng.standard_normal(x.shape,dtype='f')*1.6
        rgb.append(np.clip(z,0,255).astype('uint8'))
    points=Image.new('RGB',(w,h))
    glow=Image.new('RGB',(w,h))
    p=ImageDraw.Draw(points); g=ImageDraw.Draw(glow)
    random.seed(42)
    for k in range(w*h//64):
        a=random.randrange(w); b=random.randrange(h)
        if k%2 and abs(b-h*.55)>h*random.random()*.38: continue
        light=random.random()**4*135+17
        color=random.choice([(1,.71,.5),(.6,.8,1),(.6,.57,1),(.95,.95,1),(1,1,1)])
        val=random.random()
        if val<.1:light*=1.66
        col=tuple(min(255,int(e*light)) for e in color)
        p.point((a,b),col)
        if val<.055:
            p.point([(a,b+1),(a+1,b),(a+1,b+1)],tuple(int(e*.69) for e in col))
        if val<.007:
            p.ellipse((a-1,b-1,a+1,b+1),col)
            g.ellipse((a-3,b-3,a+3,b+3),col)
    star=cv2.add(np.array(points),np.array(glow.filter(ImageFilter.GaussianBlur(4))))
    Image.fromarray(cv2.add(np.dstack(rgb),star)).save(dst/'angkasa.webp',quality=94)

def crater(w=2048,h=1024):
    values=np.zeros((h,w),np.float32)
    rand=np.random.default_rng(57)
    for i in range(8500):
        x,y=rand.integers(0,w),rand.integers(0,h)
        radius=int(2+rand.random()**6*(10 if i>550 else 56))
        a,b=np.ogrid[-radius:radius+1,-radius:radius+1]
        r=np.hypot(a,b)/radius
        depth=(gauss((r-.66)/.085)*.54-sat((.69-r)*6)*.64+.24*gauss(r/.16))*np.sqrt(radius/64)
        if y<radius or x<radius or x>=w-radius or y>=h-radius: continue
        values[y-radius:y+radius+1,x-radius:x+radius+1]+=depth
    seamless((sat(.5+values*.65)*255).astype('uint8')).save(dst/'kawah.webp',quality=98)

if __name__=='__main__':
    cities()
    emission()
    crater()
