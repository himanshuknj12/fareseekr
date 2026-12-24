# Draws the 1200x630 sharing image for every page. Run after adding or renaming a page: python3 tools/og.py (needs Pillow and the Inter font)
import glob,re,html,os
from PIL import Image,ImageDraw,ImageFont
F='/usr/share/fonts/opentype/inter/Inter-%s.otf'
f=lambda w,s:ImageFont.truetype(F%w,s)
BLUE,DEEP,SUN=(21,85,184),(15,63,140),(255,196,61)
def wrap(d,t,font,w):
    out=[];l=''
    for x in t.split():
        if d.textlength((l+' '+x).strip(),font=font)<=w:l=(l+' '+x).strip()
        else:out.append(l);l=x
    return out+[l]
def draw(title,kind,path):
    im=Image.new('RGB',(1200,630),BLUE);d=ImageDraw.Draw(im)
    d.rectangle((0,520,1200,630),fill=DEEP);d.rectangle((80,84,160,94),fill=SUN)
    d.text((80,118),kind,font=f('SemiBold',30),fill=(210,226,255))
    for s in (76,68,60,52):
        ft=f('ExtraBold',s);L=wrap(d,title,ft,1040)
        if len(L)*s*1.16<=325:break
    y=176
    for l in L:d.text((80,y),l,font=ft,fill='white');y+=int(s*1.16)
    lf=f('ExtraBold',42);d.text((80,550),'FareSeekr',font=lf,fill='white');d.text((80+d.textlength('FareSeekr',font=lf),550),'.com',font=lf,fill=SUN)
    t='US hotels and rental cars';tf=f('Medium',28);d.text((1120-d.textlength(t,font=tf),560),t,font=tf,fill=(210,226,255))
    im.quantize(32,dither=0).save(path)
for g in glob.glob('src/og/*.png'):os.remove(g)
for p in glob.glob('dist/**/index.html',recursive=True):
    s=open(p).read();r=os.path.dirname(p)[5:]
    h=html.unescape(re.sub('<[^>]+>','',re.search(r'<h1[^>]*>(.*?)</h1>',s,re.S)[1])).strip()
    k='Hotel guide' if re.search(r'"articleSection":"Hotels"',s) else 'Car rental guide' if '"articleSection"' in s else 'Compare by full stay price' if r.startswith('hotels/') else 'Compare by seats, bags and fuel use' if r.startswith('car-rentals/') else 'Independent travel booking service'
    draw(h,k,'src/og/'+(r.replace('/','-') or 'home')+'.png')
