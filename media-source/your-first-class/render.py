"""Re-cut the "Your first class" presenter video from its four filmed clips.

Needs Python with Pillow, plus ffmpeg. Writes the finished web video to
public/assets/videos/your-first-class.mp4.
"""
import subprocess, tempfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
D=Path(__file__).resolve().parent; W=tempfile.mkdtemp(); R=D.parent/"academy-explainer"
OUT=D.parents[1]/"public/assets/videos/your-first-class.mp4"
FW,FH=1280,720
font=ImageFont.truetype(str(D/"Outfit.ttf"),36); font.set_variation_by_axes([500])
SAFE=1066
# (clip, in, out, [(start,end,text)]) times in source-clip seconds
SEG=[
 (1,0.834,6.53,[(0.834,1.72,"Your first class?"),(2.70,3.74,"You don't need a uniform."),(4.69,6.35,"A t-shirt and track pants are fine.")]),
 (2,0.41,5.25,[(0.53,1.33,"Call us first."),(1.66,2.58,"We'll book your slot,"),(3.09,5.07,"and every new student's trial is free.")]),
 (3,0.75,4.79,[(0.87,2.45,"Once you enrol, we'll guide you"),(2.45,4.61,"on your program's uniform, or gloves.")]),
 (4,0.43,4.79,[(0.55,1.51,"So come and try one."),(1.92,4.61,"Ghatak Sports Academy India, Lucknow.")]),
]
def cap(text,path):
    assert font.getlength(text)<=SAFE,(text,font.getlength(text))
    im=Image.new("RGBA",(FW,FH),(0,0,0,0)); sh=Image.new("RGBA",(FW,FH),(0,0,0,0))
    x=(FW-font.getlength(text))/2; y=FH-110
    ImageDraw.Draw(sh).text((x,y+2),text,font=font,fill=(0,0,0,210)); sh=sh.filter(ImageFilter.GaussianBlur(5))
    im=Image.alpha_composite(im,sh); im=Image.alpha_composite(im,sh)
    ImageDraw.Draw(im).text((x,y),text,font=font,fill=(255,255,255,255)); im.save(path)
segs=[]
for n,a,b,caps in SEG:
    dur=b-a
    base=["ffmpeg","-v","error","-y","-ss",f"{a}","-t",f"{dur}","-i",f"{D}/clip-{n}.mp4"]
    af=f"loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,afade=t=in:d=0.035,afade=t=out:st={dur-0.035}:d=0.035"
    enc=["-r","24","-c:v","libx264","-crf","16","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-ar","48000","-ac","2"]
    ins=[]; fc=f"[0:v]scale={FW}:{FH},setsar=1[v0]"; last="v0"
    for i,(s,e,t) in enumerate(caps):
        p=f"{W}/cap{n}_{i}.png"; cap(t,p); ins+=["-loop","1","-t",f"{dur}","-i",p]
        s2=s-a; e2=e-a+0.1
        fc+=f";[{i+1}:v]format=rgba,fade=t=in:st={s2}:d=0.2:alpha=1,fade=t=out:st={e2-0.2}:d=0.2:alpha=1[c{i}];[{last}][c{i}]overlay=enable='between(t,{s2},{e2})'[v{i+1}]"; last=f"v{i+1}"
    o=f"{W}/seg{n}.mp4"
    subprocess.run(base+ins+["-filter_complex",fc,"-map",f"[{last}]","-map","0:a","-af",af]+enc+[o],check=True); segs.append(o)
# end card
card=Image.new("RGB",(FW,FH),(26,26,26))
logo=Image.open(f"{R}/logo.png").convert("RGBA"); lh=250; logo=logo.resize((int(logo.width*lh/logo.height),lh),Image.LANCZOS)
card.paste(logo,((FW-logo.width)//2,120),logo)
d=ImageDraw.Draw(card)
f1=ImageFont.truetype(str(D/"Outfit.ttf"),58); f1.set_variation_by_axes([600])
f2=ImageFont.truetype(str(D/"Outfit.ttf"),38); f2.set_variation_by_axes([500])
t1="Book your free trial"; t2="+91 63941 35988"
d.text(((FW-f1.getlength(t1))/2,410),t1,font=f1,fill=(245,240,232))
pw=f2.getlength(t2)+72; px=(FW-pw)/2
d.rounded_rectangle((px,505,px+pw,505+70),35,fill=(232,93,58))
d.text((px+36,505+13),t2,font=f2,fill=(26,26,26))
card.save(f"{W}/card.png")
CD=3.0
card=f"{W}/card.mp4"
subprocess.run(["ffmpeg","-v","error","-y","-loop","1","-t",str(CD),"-i",f"{W}/card.png","-f","lavfi","-t",str(CD),"-i","anullsrc=r=48000:cl=stereo","-r","24","-c:v","libx264","-crf","16","-pix_fmt","yuv420p","-c:a","aac","-b:a","192k","-shortest",card],check=True)
ins=[]
for s in segs+[card]: ins+=["-i",s]
k=len(segs)+1
fc="".join(f"[{i}:v][{i}:a]" for i in range(k))+f"concat=n={k}:v=1:a=1[v][a]"
subprocess.run(["ffmpeg","-v","error","-y"]+ins+["-filter_complex",fc,"-map","[v]","-map","[a]","-c:v","libx264","-crf","22","-preset","slow","-pix_fmt","yuv420p","-c:a","aac","-b:a","128k","-movflags","+faststart",str(OUT)],check=True)
print("Saved",OUT)
