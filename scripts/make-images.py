"""Generates favicon, PWA icons and the social share image into public/. Run: python3 scripts/make-images.py"""
from PIL import Image, ImageDraw, ImageFont
GOLD=(201,164,92);BG=(11,18,16);LT=(230,216,184);DK=(77,107,92)
F='/usr/share/fonts/truetype/dejavu/'
def font(n,s):return ImageFont.truetype(F+n,s)
def icon(size,pad=0.0):
    im=Image.new('RGB',(size,size),BG);d=ImageDraw.Draw(im)
    m=int(size*(0.08+pad));d.ellipse([m,m,size-m,size-m],outline=GOLD,width=max(2,size//40))
    f=font('DejaVuSans.ttf',int(size*(0.56-pad)));d.text((size/2,size*0.52),'\u265a',font=f,fill=GOLD,anchor='mm')
    return im
icon(512,0.1).save('public/icon-512.png');icon(192,0.1).save('public/icon-192.png');icon(180).save('public/apple-touch-icon.png')
icon(64).save('public/favicon.ico',sizes=[(16,16),(32,32),(48,48),(64,64)])
W,H=1200,630;im=Image.new('RGB',(W,H),BG);d=ImageDraw.Draw(im)
for y in range(H):
    t=y/H;d.line([(0,y),(W,y)],fill=(int(11+8*t),int(18+14*t),int(16+10*t)))
bx,by,sq=700,75,60
for r in range(8):
    for c in range(8):d.rectangle([bx+c*sq,by+r*sq,bx+(c+1)*sq-1,by+(r+1)*sq-1],fill=LT if (r+c)%2==0 else DK)
d.rectangle([bx-4,by-4,bx+8*sq+3,by+8*sq+3],outline=GOLD,width=4)
pf=font('DejaVuSans.ttf',50)
for (r,c,g,col) in [(1,2,'\u265e',(20,17,13)),(2,5,'\u265b',(20,17,13)),(5,3,'\u2659',(255,250,240)),(6,6,'\u2654',(255,250,240)),(0,0,'\u265c',(20,17,13)),(7,1,'\u2656',(255,250,240))]:
    d.text((bx+c*sq+sq/2,by+r*sq+sq/2+2),g,font=pf,fill=col,anchor='mm')
d.text((70,200),'Chess Royale',font=font('DejaVuSerif-Bold.ttf',84),fill=GOLD,anchor='lm')
d.text((74,290),'Free chess with an AI coach,',font=font('DejaVuSans.ttf',34),fill=(239,230,208),anchor='lm')
d.text((74,336),'puzzles and offline play.',font=font('DejaVuSans.ttf',34),fill=(239,230,208),anchor='lm')
d.text((74,520),'Built by Nikhil Chary Sriramoju',font=font('DejaVuSans.ttf',26),fill=(160,150,128),anchor='lm')
im.save('public/og-image.png',optimize=True)
