from PIL import Image
import numpy as np, colorsys, sys
im=Image.open(sys.argv[1]).convert('RGBA'); a=np.array(im).astype(float)
H,W=a.shape[:2]; r,g,b,al=[a[...,i] for i in range(4)]
ys,xs=np.mgrid[0:H,0:W]
tealc=(b>r*1.15)|(g>r*1.3)
sphere=(al>8)&((xs-557)**2+(ys-150)**2<29**2)
star=(al>8)&~tealc&(xs<425)&~sphere&~((xs>372)&(ys>85)&(ys<168))&~((xs>385)&(ys>=168)&(b>r*0.85))
teal=(al>8)&~star&~sphere
node=((xs-600)**2+(ys-305)**2<40**2)
net=teal&(((xs>528)&(ys<290))|node|((ys<92)&(xs>418))|((xs>498)&(ys>176)&(ys<243)))
tri=teal&~net
# split network into top / bottom for snapping
net_top=net&(ys<160); net_bot=net&(ys>=160)
def save(m,n):
    o=a.copy(); o[...,3]=np.where(m,al,0); Image.fromarray(o.astype(np.uint8)).resize((W*2,H*2),Image.LANCZOS).save(n+'.png')
for m,n in [(star,'star'),(sphere,'sphere'),(tri,'tripod'),(net_top,'net_top'),(net_bot,'net_bot')]: save(m,n)
# preview sheet with tints
prev=np.zeros((H,W,3))+255
cols={'star':(255,0,0),'sphere':(255,0,255),'tripod':(0,160,0),'net_top':(0,0,255),'net_bot':(0,200,255)}
for m,n in [(star,'star'),(sphere,'sphere'),(tri,'tripod'),(net_top,'net_top'),(net_bot,'net_bot')]:
    prev[m]=cols[n]
Image.fromarray(prev.astype(np.uint8)).save('preview.png')
