const W=1920,H=1080,main=document.getElementById('c').getContext('2d');
const off=new OffscreenCanvas(W,H),off2=off.getContext('2d');let c=off2;
const BG='hsl(220 8% 5%)',BG2='hsl(220 6% 9%)',CARD='hsl(220 5% 13%)',LINE='hsl(220 4% 30%)',EMB='hsl(19 100% 64%)',TXT='hsl(36 24% 97%)';
const emb=a=>`hsl(19 100% 64% / ${a})`,txt=a=>`hsl(36 24% 97% / ${a})`,lin=a=>`hsl(220 4% 30% / ${a})`;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),seg=(t,a,d)=>cl((t-a)/d),mix=(a,b,p)=>a+(b-a)*p;
const out=p=>1-Math.pow(1-p,4),io=p=>p<.5?8*p**4:1-Math.pow(-2*p+2,4)/2,io2=p=>p<.5?4*p**3:1-Math.pow(-2*p+2,3)/2;
const spring=p=>p<=0?0:p>=1?1:1-Math.exp(-6.5*p)*Math.cos(9*p)*(1-p*p*p*p);
const h2r=([h,S,L])=>{S/=100;L/=100;const k=n=>(n+h/30)%12,a=S*Math.min(L,1-L),f=n=>255*(L-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1)));return[f(0),f(8),f(4)]};
const mixc=(a,b,p)=>{const A=h2r(a),B=h2r(b);return`rgb(${A.map((v,i)=>mix(v,B[i],cl(p)).toFixed(1)).join(' ')})`};
// ---------- icons (paths from ProgramIcons.tsx)
const ci=(x,y,r,f)=>({d:`M${x-r} ${y}a${r} ${r} 0 1 1 ${2*r} 0a${r} ${r} 0 1 1 ${-2*r} 0`,f});
const P=(s,w)=>s.split('|').map(d=>({d,w}));
const IC={
karate:[ci(30,10,5),...P('M30 17v19|M30 22h22|M30 23l-9 5 5 5|M30 36l12 9 2 13|M30 36L18 47l-6 11'),...P('M25 36h10M33 36l3 7',2.5)],
taekwondo:[ci(15,16,5),...P('M19 21l10 14|M29 35l14-11 15-10|M29 35l-3 12 3 11|M21 24l-10 6|M22 24l10-3')],
boxing:[...P('M22 42V24a13 13 0 0113-13h4a11 11 0 0111 11v9a11 11 0 01-11 11H22z|M22 26h-3a6.5 6.5 0 000 13h3'),...P('M33 22h11',2.5),...P('M24 46h14a2 2 0 012 2v5a2 2 0 01-2 2h-14a2 2 0 01-2-2v-5a2 2 0 012-2z')],
kickboxing:[ci(24,11,5),...P('M25 18l3 18|M26 23l9-4v-7|M25 24l-8 3 2-9|M28 36l15-5-2 15|M28 36l-4 11 2 11'),ci(35,10,2.5,1),ci(19,16,2.5,1)],
grappling:[ci(19,15,5),ci(45,15,5),...P('M21 21l6 17|M43 21l-6 17|M22 24l19-2|M42 26l-17 3|M27 38L16 48l-3 10|M27 38l3 12-3 8|M37 38l11 10 3 10|M37 38l-3 12 3 8')],
mma:[...P('M22 6h20l16 16v20L42 58H22L6 42V22z|M23 27a3 3 0 013-3h14a3 3 0 013 3v9a7 7 0 01-7 7h-6a7 7 0 01-7-7z'),...P('M28 24v8M33 24v8M38 24v8|M23 33h-1a3 3 0 000 6h2',2.5)],
kalaripayattu:[ci(25,38,17),ci(25,38,5),...P('M25 21v4M25 51v4M8 38h4M38 38h4',2.5),...P('M38 26L58 6l-2 9-13 15|M34 22l8 8')],
clock:[ci(32,32,24),...P('M32 8v4M32 52v4M8 32h4M52 32h4',2.5)],
fees:[...P('M10 17h40a5 5 0 015 5v27a5 5 0 01-5 5H14a5 5 0 01-5-5V18a6 6 0 016-6h30v5|M55 30H43a5.5 5.5 0 000 11h12'),ci(43.5,35.5,1.6,1)],
bag:[...P('M9 25h46v24a5 5 0 01-5 5H14a5 5 0 01-5-5z|M22 25v-7a6 6 0 016-6h8a6 6 0 016 6v7|M9 36h46'),...P('M28 33h8v7h-8z',2.5)],
};
const NS='http://www.w3.org/2000/svg',pe=document.createElementNS(NS,'path');
for(const k in IC)IC[k].forEach(s=>{pe.setAttribute('d',s.d);s.len=pe.getTotalLength();s.p=new Path2D(s.d)});
function icon(k,x,y,size,p,col,wf=.8){const L=IC[k],n=L.length;c.save();c.translate(x-size/2,y-size/2);c.scale(size/64,size/64);c.lineCap='round';c.lineJoin='round';
 L.forEach((s,i)=>{const q=cl((p*(1+.5)-i/n*.9)/.6);if(q<=0)return;if(s.f){c.globalAlpha*=q;c.fillStyle=col;c.fill(s.p);c.globalAlpha/=q;return}
  c.strokeStyle=col;c.lineWidth=(s.w||3.5)*wf;c.setLineDash(q<1?[s.len*io2(q),999]:[]);c.stroke(s.p)});c.restore()}
// ---------- text
function font(f,s,w=600){c.font=f=='B'?`${s}px Bebas`:`${w} ${s}px Barlow`}
function tx(s,x,y,f,size,col,w=600,al='left'){font(f,size,w);c.textAlign=al;c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(s,x,y)}
// masked rise, letter by letter
function title(s,x,y,size,t,t0,col=TXT,st=.022){font('B',size);c.textAlign='left';c.textBaseline='alphabetic';c.fillStyle=col;
 if(t<t0)return;if(t>t0+.55+st*s.length){c.fillText(s,x,y);return}
 c.save();c.beginPath();c.rect(x-20,y-size*.76,3000,size*.82);c.clip();
 for(let i=0;i<s.length;i++){if(s[i]==' ')continue;const p=out(seg(t,t0+i*st,.55));if(p<=0)continue;
  const dx=c.measureText(s.slice(0,i+1)).width-c.measureText(s[i]).width;c.fillText(s[i],x+dx,y+(1-p)*size*.85)}c.restore()}
// ---------- polylines
function rounded(pts,r){const o=[pts[0]];for(let i=1;i<pts.length-1;i++){const[a,b,d]=[pts[i-1],pts[i],pts[i+1]];
 const l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(d[0]-b[0],d[1]-b[1]),q=Math.min(pts[i][2]||r,l1/2,l2/2);
 const A=[b[0]-(b[0]-a[0])/l1*q,b[1]-(b[1]-a[1])/l1*q],B=[b[0]+(d[0]-b[0])/l2*q,b[1]+(d[1]-b[1])/l2*q];
 for(let k=0;k<=24;k++){const u=k/24,v=1-u;o.push([v*v*A[0]+2*u*v*b[0]+u*u*B[0],v*v*A[1]+2*u*v*b[1]+u*u*B[1]])}}o.push(pts.at(-1));return o}
function mk(pts){const s=[0];for(let i=1;i<pts.length;i++)s.push(s[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));return{pts,s,L:s.at(-1)}}
function at(l,d){d=cl(d,0,l.L);let a=0,b=l.s.length-1;while(b-a>1){const m=a+b>>1;l.s[m]<=d?a=m:b=m}const q=(d-l.s[a])/(l.s[b]-l.s[a]||1);return[mix(l.pts[a][0],l.pts[b][0],q),mix(l.pts[a][1],l.pts[b][1],q)]}
function trace(l,a,b){a=cl(a,0,l.L);b=cl(b,0,l.L);if(b<=a)return false;c.beginPath();c.moveTo(...at(l,a));for(let i=0;i<l.s.length;i++)if(l.s[i]>a&&l.s[i]<b)c.lineTo(...l.pts[i]);c.lineTo(...at(l,b));return true}
const resample=(l,n)=>Array.from({length:n},(_,i)=>at(l,l.L*i/(n-1)));
function rr(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
// ---------- world
const S=[[0,0],[2300,0],[4600,-900],[6900,-300],[9200,-1000]];
const B=mk(rounded([[-500,900],[2300+667,900,26],[2300+667,700,26],[2300+1252,700,26],[2300+1252,500,26],[4390,500,170],[4390,-900+318,170],[6720,-582,170],[6720,-300+560,170],[6900+1062,260,60],[6900+1062,-300+858,60],[9010,558,170],[9010,-200,170],[11600,-200]],40));
function sAt(x,y){let b=0,bd=1e9;for(let d=0;d<B.L;d+=6){const q=at(B,d),e=Math.hypot(q[0]-x,q[1]-y);if(e<bd){bd=e;b=d}}return b}
const M={s1:sAt(-60,900),e1:sAt(2050,900),p1:sAt(2300+650,900),p2:sAt(2300+1236,700),p3:sAt(2300+1700,500),e2:sAt(4250,500),s3:sAt(4560,-582),e3:sAt(6560,-582),t4:sAt(6900+1040,260),b4:sAt(6900+1190,558),e4:sAt(8860,558),s5:sAt(9160,-200),e5:sAt(11300,-200)};
// head of the belt: [start,dur,from,to,ease]
const HK=[[2.25,1.15,M.s1-200,M.e1,io2],[5.72,.75,M.e1,M.s1+2300+360,io2],[6.47,.6,M.s1+2660,M.p1,out],[7.5,.62,M.p1,M.p2,io2],[8.95,.75,M.p2,M.p3,io2],[11.45,.95,M.p3,M.e3,io2],[17.45,1.05,M.e3,M.t4,io2],[21.5,.8,M.t4,M.b4,io2],[22.75,.55,M.b4,M.e4,io2],[23.6,1.25,M.e4,M.e5,io2]];
function head(t){let h=M.s1-200;for(const[a,d,f,g,e]of HK)if(t>=a)h=mix(f,g,e(seg(t,a,d)));return h}
const CK=[[5.58,.84],[11.58,.84],[17.58,.84],[23.68,.84]],BD=[0,6,12,18,24.1,30];
function cam(t){let x=0,y=0,tr=0;CK.forEach(([a,d],i)=>{const p=io(seg(t,a,d));if(p>0){x=mix(S[i][0],S[i+1][0],p);y=mix(S[i][1],S[i+1][1],p)}tr=Math.max(tr,Math.sin(Math.PI*p))});
 let zs=0,w=0;BD.slice(0,5).forEach((b,i)=>{const pr=(t-b)/(BD[i+1]-b);const wt=i==0?1-io(seg(t,CK[0][0],CK[0][1])):io(seg(t,CK[i-1][0],CK[i-1][1]))*(i<4?1-io(seg(t,CK[i][0],CK[i][1])):1);zs+=wt*cl(pr,-.1,1.1);w+=wt});
 const pr=zs/(w||1);return{x:x+(pr-.5)*14,y:y+(pr-.5)*-8,z:1+.022*pr-.1*tr}}
const near=(cm,i)=>Math.abs(cm.x-S[i][0])<2150&&Math.abs(cm.y-S[i][1])<1250;
// ---------- background
function rnd(i){const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function bg(t,cm){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.fillStyle=BG;c.fillRect(0,0,W,H);
 const gx=W*(.62+.12*Math.sin(t*.35)),gy=H*(.42+.1*Math.cos(t*.3));let g=c.createRadialGradient(gx,gy,0,gx,gy,1150);g.addColorStop(0,'hsl(220 6% 10.5%)');g.addColorStop(1,'hsl(220 8% 5% / 0)');c.fillStyle=g;c.fillRect(0,0,W,H);
 const px=.7,G=96,ox=-(((cm.x*px+t*7)%G)+G)%G,oy=-(((cm.y*px)%G)+G)%G,ix=Math.floor((cm.x*px+t*7)/G),iy=Math.floor(cm.y*px/G);
 c.lineWidth=1;for(let i=-1;i<22;i++){const x=ox+i*G;c.strokeStyle=lin((((i+ix)%4)+4)%4==0?.3:.15);c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke()}
 for(let i=-1;i<13;i++){const y=oy+i*G;c.strokeStyle=lin((((i+iy)%4)+4)%4==0?.3:.15);c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke()}
 // light running on the grid
 for(let k=0;k<7;k++){const per=3.1+rnd(k)*2,tt=t+rnd(k+9)*per,n=Math.floor(tt/per),u=(tt/per)%1,a=Math.sin(Math.PI*u)*.34,v=rnd(k*7+n*3)>.5,l=170;
  if(v){const x=ox+Math.floor(rnd(k+n*5)*20)*G,y=mix(-l,H+l,u);g=c.createLinearGradient(0,y-l,0,y);g.addColorStop(0,emb(0));g.addColorStop(1,emb(a));c.strokeStyle=g;c.beginPath();c.moveTo(x,y-l);c.lineTo(x,y)}
  else{const y=oy+Math.floor(rnd(k+n*5)*12)*G,x=mix(-l,W+l,u);g=c.createLinearGradient(x-l,0,x,0);g.addColorStop(0,emb(0));g.addColorStop(1,emb(a));c.strokeStyle=g;c.beginPath();c.moveTo(x-l,y);c.lineTo(x,y)}c.lineWidth=1.5;c.stroke()}}
const vig=new OffscreenCanvas(W,H);{const v=vig.getContext('2d'),g=v.createRadialGradient(W/2,H/2,520,W/2,H/2,1180);g.addColorStop(0,'rgba(8,9,10,0)');g.addColorStop(1,'rgba(8,9,10,.62)');v.fillStyle=g;v.fillRect(0,0,W,H)}
// ---------- belt
function beltStroke(w){c.lineJoin='round';c.strokeStyle=emb(.011);for(let k=12;k>0;k--){c.lineWidth=w*(1+k*.2);c.stroke()}c.strokeStyle='hsl(19 92% 60%)';c.lineWidth=w;c.stroke();c.strokeStyle='hsl(17 78% 44%)';c.lineWidth=w*.62;c.stroke();c.strokeStyle=EMB;c.lineWidth=w*.46;c.stroke()}
const beltW=t=>mix(22,36,io(seg(t,23.6,.9)));
function belt(t){const h=head(t),w=beltW(t);c.lineCap='butt';const a=Math.max(0,h-6200);if(!trace(B,a,h))return;beltStroke(w);
 const v=[[M.s1,M.e1,3.5,2.1],[M.s1+2300,M.p3,10,1.5],[M.s3-200,M.e3,13,1.8],[M.s3-200,M.e3,15.6,1.8],[M.s1+2300,M.p3,6.9,4],[sAt5,M.t4,18.9,1.6],[M.s5-100,M.e5-900,25.7,1.7],[M.s5-100,M.e5-900,28,2.1]];
 for(const[f,g,s,d]of v){const p=seg(t,s,d);if(p<=0||p>=1)continue;const q=mix(f,g,io2(p));c.lineCap='butt';for(let k=0;k<32;k++){const u=Math.sin(Math.PI*(k+.5)/32);if(trace(B,q-256+k*8,Math.min(q-256+k*8+8.6,h))){c.strokeStyle=`hsl(30 100% 86% / ${.5*u*u*Math.sin(Math.PI*p)})`;c.lineWidth=w*.94;c.stroke()}}}
 if(h<B.L-10){const q=at(B,h),g=c.createRadialGradient(...q,0,...q,90);g.addColorStop(0,emb(.35));g.addColorStop(1,emb(0));c.fillStyle=g;c.fillRect(q[0]-90,q[1]-90,180,180)}}
const sAt5=sAt(6860,260);
// ---------- crest
let crest={};function crestDraw(cx,cy,h,p,t,sw){if(p<=0)return;const w=h*1255/1337,s=mix(.8,1,out(p));const g=c.createRadialGradient(cx,cy,h*.2,cx,cy,h*.95);g.addColorStop(0,emb(.2*p));g.addColorStop(1,emb(0));c.fillStyle=g;c.fillRect(cx-h,cy-h,2*h,2*h);
 c.save();c.globalAlpha=cl(p*2.2);c.translate(cx,cy);c.scale(s,s);c.imageSmoothingQuality='high';
 const u=seg(t,sw,.95);crest.x.clearRect(0,0,crest.c.width,crest.c.height);crest.x.globalCompositeOperation='source-over';crest.x.drawImage(crest.b,0,0);
 if(u>0&&u<1){const k=crest.x,cw=crest.c.width,ch=crest.c.height,x=mix(-cw*.5,cw*1.5,io2(u)),gg=k.createLinearGradient(x-110,0,x+110,50);gg.addColorStop(0,'rgba(255,220,190,0)');gg.addColorStop(.5,'rgba(255,220,190,.42)');gg.addColorStop(1,'rgba(255,220,190,0)');k.globalCompositeOperation='source-atop';k.fillStyle=gg;k.fillRect(0,0,cw,ch)}
 c.drawImage(crest.c,-w/2,-h/2,w,h);c.restore()}
// ---------- scene 1
const ICO=['karate','taekwondo','boxing','kickboxing','mma','kalaripayattu'],NM=['Karate','Taekwondo','Boxing','Kickboxing','MMA','Kalaripayattu'];
const SC=[[1090,205,-.16],[1745,215,.14],[1430,330,.1],[1130,615,.12],[1480,670,-.1],[1770,590,-.14]];
const DP=[[[960,-60],[960,330],[1260,330],[1260,90],[1600,90],[1600,-60]],[[1980,90],[1880,90],[1880,340],[1600,340],[1600,480],[1300,480],[1300,760],[1130,760],[1130,1140]],[[940,470],[1230,470],[1230,200],[1560,200],[1560,430],[1980,430]],[[960,1140],[960,520],[1000,480],[1240,480],[1240,800],[1420,800]],[[1340,1140],[1340,560],[1620,560],[1620,800],[1980,800]],[[1700,1140],[1700,720],[1640,690],[1640,420],[1880,420],[1880,720],[1980,720]],[[1000,760],[1000,960],[1500,960],[1500,840],[1860,840],[1860,1140]]].map(p=>resample(mk(rounded(p,46)),150));
const MAIN=Array.from({length:150},(_,i)=>[mix(-80,2050,i/149),900]);
function s1(t){const a=S[0];
 DP.forEach((d,i)=>{const m=io(seg(t,1.72+i*.07,.95)),pts=d.map((q,k)=>[mix(q[0],MAIN[k][0],m),mix(q[1],MAIN[k][1],m)]),l=mk(pts);const dr=out(seg(t,-.95+i*.07,1.5));
  if(t<3.6&&trace(l,0,l.L*dr)){c.lineCap='round';c.strokeStyle=`hsl(220 4% ${mix(32,42,m)}% / ${mix(1,.35,m)})`;c.lineWidth=3;c.stroke();
   const pp=seg(t,.35+i*.15,1.35);if(pp>0&&pp<1&&trace(l,l.L*pp*.82-130,l.L*pp*.82)){c.strokeStyle=emb(.85*Math.sin(Math.PI*pp));c.lineWidth=3.5;c.stroke()}}
  [0.28,.66].forEach((u,j)=>{const q=at(l,l.L*u),o=(1-m)*dr;if(o>.02){c.beginPath();c.arc(...q,7,0,7);c.fillStyle=BG;c.fill();c.strokeStyle=`hsl(220 4% 40% / ${o})`;c.lineWidth=2.5;c.stroke()}})});
 const cp=seg(t,2.55,.85),ring=io2(seg(t,2.5,.9)),rf=1-seg(t,3.3,.5);
 if(ring>0&&rf>0){c.save();c.globalAlpha=rf;c.strokeStyle=EMB;c.lineWidth=3;c.beginPath();c.arc(1390,402,mix(330,312,ring),Math.PI/2,Math.PI/2+ring*Math.PI*2);c.stroke();c.restore()}
 crestDraw(1390,402,578,cp,t,4.05);
 ICO.forEach((k,i)=>{const s=SC[i],m=io(seg(t,1.85+i*.06,.95)),fl=(1-m),x=mix(s[0]+Math.sin(t*1.3+i*2)*12,1022+i*147,m),y=mix(s[1]+Math.cos(t*1.1+i)*12,798,m),sz=mix(168,104,m);
  const pulse=3.5+i*.2+.75,on=seg(t,pulse,.25),li=cl(on);c.save();c.translate(x,y);c.rotate(s[2]*fl*(1+.3*Math.sin(t+i)));
  const d=seg(t,-.6+i*.1,1);c.shadowColor=BG;icon(k,0,0,sz,d,li>0?mixc([30,20,78],[19,100,64],li):`hsl(${mix(220,30,m)} ${mix(4,20,m)}% ${mix(50,78,m)}%)`,mix(.72,.85,m));c.restore();
  const tk=out(seg(t,2.75+i*.08,.4));if(tk>0){c.beginPath();c.arc(1022+i*147,900,5*tk,0,7);c.fillStyle=BG;c.fill()}});
 ['FIND YOUR','STARTING','POINT.'].forEach((s,i)=>title(s,106,338+i*217,252,t,-.16+i*.14))}
const S1T=['Find your','starting','point.'];
// ---------- scene 2
const ST=[[6.3,'LEARN.','karate',900,1],[7.6,'PRACTICE.','grappling',700,4],[9.05,'PROGRESS.','taekwondo',500,6]];
function s2(t){ST.forEach(([t0,w,ic,py,n],i)=>{const x=100+i*585,bw=550,on=out(seg(t,t0,.45)),e=out(seg(t,5.75+i*.1,.6)),cx=x;
  c.save();c.globalAlpha=e;const gt=py+18;let g=c.createLinearGradient(0,gt,0,1150);g.addColorStop(0,CARD);g.addColorStop(1,'hsl(220 6% 8%)');c.fillStyle=g;c.fillRect(x,gt,bw,1300-gt);
  if(on>0){g=c.createLinearGradient(0,gt,0,gt+330);g.addColorStop(0,emb(.2*on));g.addColorStop(1,emb(0));c.fillStyle=g;c.fillRect(x,gt,bw,330)}
  c.strokeStyle=LINE;c.lineWidth=2;c.strokeRect(x,gt,bw,1400-gt);
  // classes build up one at a time
  for(let k=0;k<n;k++){const y=1000-k*78,tb=i==2?9.45+k*.27:t0+.25+k*.16,q=io2(seg(t,tb,.4));rr(x+34,y-22,bw-68,22,4);c.fillStyle='hsl(220 5% 19%)';c.fill();if(q>0){c.save();rr(x+34,y-22,(bw-68)*q,22,4);c.clip();c.fillStyle=emb(.95);c.fillRect(x+34,y-22,bw,22);c.fillStyle='hsl(17 78% 44%)';c.fillRect(x+34,y-17,bw,2);c.fillRect(x+34,y-7,bw,2);c.restore()}}
  c.restore();
  const col=mixc([220,4,36],[36,24,97],on);
  title(w,x,py-34,166,t,5.86+i*.09,col,.014);
  icon(ic,x+118,py-286+(1-on)*14,232,seg(t,t0-.1,.9),EMB,.82);
  if(seg(t,t0-.1,.9)<1){c.globalAlpha=e*(1-on);icon(ic,x+118,py-286+14,232,1,'hsl(220 4% 24%)',.82);c.globalAlpha=1}
 })}
// ---------- scene 3
function s3(t){title('CHOOSE YOUR PROGRAM.',100,250,234,t,11.86,TXT,.014);
 const scan=seg(t,16.15,1.0);
 // finder card
 const f=io(seg(t,13.3,.62));if(f>0){const X=mix(1500,890,f),wd=mix(0,930,f);c.save();c.globalAlpha=cl(f*1.5);rr(X,366,wd,614,20);c.fillStyle=CARD;c.fill();c.strokeStyle=t>16.1?EMB:LINE;c.lineWidth=t>16.1?3:2;c.stroke();c.clip();
  const rows=[['Age',13.78],['Interests',14.2],['Experience',15.05]];
  rows.forEach(([l,t0],i)=>{const y=366+102+i*205,e=out(seg(t,13.55+i*.08,.45)),on=out(seg(t,t0,.35));if(i){c.strokeStyle=LINE;c.lineWidth=2;c.beginPath();c.moveTo(X+44,y-102);c.lineTo(X+44+(wd-88)*e,y-102);c.stroke()}
   c.globalAlpha=e;tx(l,X+48+(1-e)*40,y+22,'b',68,mixc([220,4,58],[36,24,97],on),600);
   const cx=X+440,cw=442;
   if(i==0){const q=io2(seg(t,t0,.85))*.58;rr(cx,y-7,cw,14,7);c.fillStyle='hsl(220 5% 22%)';c.fill();for(let k=0;k<=8;k++){c.fillStyle=LINE;c.fillRect(cx+6+k*(cw-12)/8-1,y+26,2,14)}rr(cx,y-7,cw*q+12,14,7);c.fillStyle=EMB;c.fill();c.beginPath();c.arc(cx+14+cw*q,y,24,0,7);c.fillStyle=TXT;c.fill();c.beginPath();c.arc(cx+14+cw*q,y,11,0,7);c.fillStyle=EMB;c.fill()}
   if(i==1)['karate','boxing','kalaripayattu'].forEach((k,j)=>{const q=out(seg(t,t0+.08+j*.2,.35)),bx=cx+j*152,s=mix(.94,1,spring(seg(t,t0+.08+j*.2,.5)));c.save();c.translate(bx+69,y);c.scale(s,s);rr(-66,-66,132,132,16);c.fillStyle=q>0?mixc([220,5,18],[19,70,20],q):'hsl(220 5% 18%)';c.fill();c.strokeStyle=q>.01?mixc([220,4,30],[19,100,64],q):LINE;c.lineWidth=3;c.stroke();icon(k,0,0,92,e,q>.01?mixc([220,4,55],[19,100,64],q):'hsl(220 4% 55%)',.85);c.restore()});
   if(i==2)for(let j=0;j<4;j++){const q=out(seg(t,t0+.1+j*.19,.35)),h=40+j*30,bx=cx+j*114;rr(bx,y+66-h,98,h,8);c.fillStyle='hsl(220 5% 20%)';c.fill();if(j<3&&q>0){rr(bx,y+66-h*q,98,h*q,8);c.fillStyle=EMB;c.fill()}}
  });c.globalAlpha=1;
  if(scan>0&&scan<1){const y=mix(340,1010,io2(scan)),g=c.createLinearGradient(0,y-170,0,y);g.addColorStop(0,emb(0));g.addColorStop(1,emb(.24));c.fillStyle=g;c.fillRect(X,y-170,wd,170);c.fillStyle=EMB;c.fillRect(X,y-2,wd,4)}
  c.restore()}
 // programme cards
 ICO.forEach((k,i)=>{const e=out(seg(t,11.8+i*.07,.5)),m=io(seg(t,13.2+((i%3)*.03+(i/3|0)*.03),.62));const c0=i%3,r0=i/3|0,c1=[0,1,1,0,0,1][i],r1=[0,0,1,1,2,2][i];
  const x=mix(100+c0*580,100+c1*382,m),y=mix(366+r0*315,366+r1*210,m)+(1-e)*120,w=mix(560,362,m),h=mix(295,194,m);if(e<=0)return;
  const lit=Math.max(0,Math.sin(Math.PI*seg(t,12.35+i*.12,.5)))*.9+out(seg(t,16.35+i*.1,.35));
  c.save();c.globalAlpha=e;rr(x,y,w,h,18);c.fillStyle=CARD;c.fill();if(lit>0){const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,emb(.16*cl(lit)));g.addColorStop(1,emb(.02));c.fillStyle=g;c.fill()}c.strokeStyle=mixc([220,4,30],[19,100,64],cl(lit));c.lineWidth=2.5;c.stroke();
  const is=mix(150,92,m),pad=mix(34,24,m);icon(k,x+pad+is/2-4,y+mix(28,16,m)+is/2,is,seg(t,11.95+i*.07,.75),EMB,.85);
  tx(NM[i],x+pad,y+h-mix(34,24,m),'b',mix(66,49,m),TXT,600);c.restore()})}
// ---------- scene 4
function s4(t){title('SPEAK WITH',102,262,226,t,17.86);title('THE ACADEMY.',102,466,226,t,17.98);
 const L=[['Class timings',18.95,'clock'],['Fees',20.02,'fees'],['What to bring',20.58,'bag']];
 L.forEach(([s,t0,ic],i)=>{const y=612+i*130,e=out(seg(t,18.15+i*.1,.5)),on=out(seg(t,t0,.35));c.save();c.globalAlpha=e;c.translate((1-e)*-60,0);rr(100,y,870,112,16);c.fillStyle=CARD;c.fill();
  if(on>0){c.save();c.clip();const g=c.createLinearGradient(100,0,970,0);g.addColorStop(0,emb(.24));g.addColorStop(1,emb(.03));c.fillStyle=g;c.fillRect(100,y,870*on,112);c.restore();rr(100,y,870,112,16)}
  c.strokeStyle=mixc([220,4,30],[19,100,64],on);c.lineWidth=2.5;c.stroke();
  icon(ic,166,y+56,68,e,on>0?mixc([220,4,58],[19,100,64],on):'hsl(220 4% 58%)',.95);
  if(ic=='clock'){hands(166,y+56,68/64,t,on>0?EMB:'hsl(220 4% 58%)')}
  tx(s,232,y+77,'b',62,mixc([220,4,62],[36,24,97],on),600);
  const bx=902,by=y+56;c.beginPath();c.arc(bx,by,31,0,7);c.strokeStyle=mixc([220,4,36],[19,100,64],on);c.lineWidth=4;c.stroke();if(on>0){c.beginPath();c.arc(bx,by,31*spring(seg(t,t0,.55)),0,7);c.fillStyle=EMB;c.fill();check(bx,by,1,io2(seg(t,t0+.08,.3)),BG,7)}
  c.restore()});
 // right: speech bubble turns into the admission form
 const e=out(seg(t,18.05,.6)),m=io(seg(t,21.22,.55));if(e<=0)return;
 const X=mix(1180,1150,m),Y=mix(250,110,m),w=mix(600,670,m),h=mix(600,870,m);c.save();c.globalAlpha=e;c.translate((1-e)*90,0);
 const sub=seg(t,22.72,.4),sc=1-.018*Math.sin(Math.PI*seg(t,22.7,.3));c.translate(X+w/2,Y+h/2);c.scale(sc,sc);c.translate(-X-w/2,-Y-h/2);
 c.beginPath();const r=mix(56,24,m),ta=1-m,ty=Y+h*.62;c.moveTo(X+r,Y);c.arcTo(X+w,Y,X+w,Y+h,r);c.arcTo(X+w,Y+h,X,Y+h,r);c.arcTo(X,Y+h,X,Y,r);c.lineTo(X,ty+60*ta);c.lineTo(X-84*ta,ty+84*ta);c.lineTo(X,ty-20*ta);c.arcTo(X,Y,X+w,Y,r);c.closePath();
 c.fillStyle=CARD;c.fill();c.strokeStyle=sub>0?mixc([220,4,30],[19,100,64],sub):LINE;c.lineWidth=3;c.stroke();c.save();c.clip();
 const cx=X+w/2,cy=Y+h/2;
 // listening dots, then the topic being asked about
 const dots=seg(t,18.35,.3)*(1-seg(t,18.72,.22));if(dots>0)for(let j=0;j<3;j++){c.globalAlpha=e*dots;c.beginPath();c.arc(cx+(j-1)*84,cy-22*Math.max(0,Math.sin((t-18.3)*9-j*.9)),22,0,7);c.fillStyle=EMB;c.fill()}
 L.forEach(([s,t0,ic],i)=>{const a=seg(t,t0-.18,.7),z=io(seg(t,i<2?L[i+1][1]-.25:21.18,.34));if(a<=0||z>=1)return;c.globalAlpha=e*(1-z);const yy=cy-z*190;icon(ic,cx,yy,350,a,EMB,.72);if(ic=='clock'&&a>.3)hands(cx,yy,350/64,t,EMB,.72)});
 // form
 const fo=seg(t,21.5,.3);if(fo>0){c.globalAlpha=fo;tx('Admission request',X+48,Y+108,'b',66,TXT,700);
  c.fillStyle=EMB;c.fillRect(X+48,Y+140,574*out(seg(t,21.55,.5)),5);
  const F=[[.44,.0],[.72,.17],[.58,.34],[.84,.51]];F.forEach(([l,d],i)=>{const y=Y+182+i*122,q=io2(seg(t,21.72+d,.42)),a=out(seg(t,21.5+i*.06,.35));c.globalAlpha=a;rr(X+48,y,574,98,14);c.fillStyle='hsl(220 6% 9%)';c.fill();c.strokeStyle=q>0?mixc([220,4,30],[19,80,52],q):LINE;c.lineWidth=2.5;c.stroke();
   c.fillStyle='hsl(220 4% 34%)';rr(X+76,y+41,90+i%2*40,16,8);c.fill();if(q>0){c.fillStyle=txt(.92);rr(X+236,y+39,310*l*q+10,20,10);c.fill();if(q<1){c.fillStyle=EMB;c.fillRect(X+236+310*l*q+20,y+26,4,46)}}});
  c.globalAlpha=fo;const by=Y+694,bw=574,bh=124,bp=out(seg(t,22.62,.3));rr(X+48,by,bw,bh,18);c.fillStyle=mixc([220,5,20],[19,100,64],bp);c.fill();c.strokeStyle=EMB;c.lineWidth=3;c.stroke();
  const ar=seg(t,22.68,.4),ax=cx+io(ar)*380;c.save();rr(X+48,by,bw,bh,18);c.clip();c.strokeStyle=bp>.3?BG:EMB;c.lineWidth=9;c.lineCap=c.lineJoin='round';if(ar<1){c.beginPath();c.moveTo(ax-52,by+62);c.lineTo(ax+46,by+62);c.moveTo(ax+14,by+30);c.lineTo(ax+46,by+62);c.lineTo(ax+14,by+94);c.stroke()}c.restore();
  const ck=io2(seg(t,22.95,.32));if(ck>0)check(cx,by+62,2.1,ck,BG,5.4)}
 c.restore();c.restore();
 const rg=seg(t,22.95,.75);if(rg>0&&rg<1){c.save();c.globalAlpha=(1-rg)*.6;c.strokeStyle=EMB;c.lineWidth=3;const o=34*out(rg);rr(X-o,Y-o,w+2*o,h+2*o,24+o);c.stroke();c.restore()}}
function hands(x,y,k,t,col,wf=.95){c.save();c.translate(x,y);c.scale(k,k);c.strokeStyle=col;c.lineWidth=3.5*wf;c.lineCap='round';[[t*2.6,15],[t*.5+2,10]].forEach(([a,l])=>{c.beginPath();c.moveTo(0,0);c.lineTo(Math.sin(a)*l,-Math.cos(a)*l);c.stroke()});c.restore()}
function check(x,y,k,p,col,lw){if(p<=0)return;c.save();c.translate(x,y);c.scale(k,k);c.strokeStyle=col;c.lineWidth=lw;c.lineCap=c.lineJoin='round';const l=mk([[-14,1],[-4,11],[15,-10]]);trace(l,0,l.L*p);c.stroke();c.restore()}
// ---------- scene 5
function s5(t){const K=[480,800];crestDraw(480,402,588,seg(t,24.0,.75),t,26.5);
 title('EXPLORE',874,302,262,t,24.3);title('PROGRAMS.',874,532,262,t,24.42);
 const gl=seg(t,26.5,1);if(gl>0&&gl<1){c.save();font('B',262);const x=mix(780,2000,io2(gl)),g=c.createLinearGradient(x-170,0,x+170,60);g.addColorStop(0,emb(0));g.addColorStop(.5,emb(1));g.addColorStop(1,emb(0));c.fillStyle=g;c.textAlign='left';c.fillText('EXPLORE',874,302);c.fillText('PROGRAMS.',874,532);c.restore()}
 const n=out(seg(t,24.75,.55)),l=out(seg(t,25.0,.55));c.save();c.globalAlpha=n;tx('Ghatak Sports Academy India',874+(1-n)*50,650,'b',66,TXT,600);c.globalAlpha=l;tx('Lucknow',874+(1-l)*50,728,'b',66,EMB,600);c.restore();
 ICO.forEach((k,i)=>{const t0=26.45+i*.13,p=seg(t,t0,.8);icon(k,930+i*164,912+Math.sin(t*1.6-i*.7)*4*seg(t,27.4,1),112,p,EMB,.85)})}
function knot(t){const a=seg(t,24.75,1.3);if(a<=0)return;const w=36,sp=spring(a),K=[480,800];c.save();c.translate(...K);
 const sway=Math.sin((t-25)*1.7)*.025*seg(t,26,1);
 [-1,1].forEach(s=>{const ang=mix(1.5,.72,sp)+sway*s,len=188*out(seg(a,0,.5));c.save();c.rotate(-s*ang);c.beginPath();c.moveTo(0,0);c.lineTo(0,len);c.lineCap='butt';beltStroke(w);if(len>70){c.fillStyle='hsl(220 8% 8%)';c.fillRect(-w/2,len-30,w,12)}c.restore()});
 const kw=mix(190,100,sp),kh=mix(38,66,sp);c.transform(1,0,-.2,1,0,0);rr(-kw/2-5,-kh/2-5,kw+10,kh+10,16);c.fillStyle='hsl(220 8% 6%)';c.fill();rr(-kw/2,-kh/2,kw,kh,13);c.fillStyle=EMB;c.fill();c.strokeStyle='hsl(17 78% 44%)';c.lineWidth=3;rr(-kw/2+9,-kh/2+9,kw-18,kh-18,7);c.stroke();c.restore()}
// ---------- frame
function scene(t){const cm=cam(t);bg(t,cm);c.drawImage(vig,0,0);c.setTransform(cm.z,0,0,cm.z,W/2-(cm.x+W/2)*cm.z,H/2-(cm.y+H/2)*cm.z);
 const loc=(i,f)=>{if(!near(cm,i))return;c.save();c.translate(...S[i]);f(t);c.restore()};
 loc(1,s2);belt(t);loc(0,s1);loc(2,s3);loc(3,s4);loc(4,s5);loc(4,knot);
 c.setTransform(1,0,0,1,0,0)}
const nz=new OffscreenCanvas(W,H);{const k=nz.getContext('2d'),d=k.createImageData(W,H);let s=7;for(let i=0;i<d.data.length;i+=4){s=(s*1103515245+12345)&0x7fffffff;const v=(s>>16)&1;d.data[i]=d.data[i+1]=d.data[i+2]=v*255;d.data[i+3]=((s>>17)&3)}k.putImageData(d,0,0)}
const BL=[[2.2,3.5],[1.8,2.9]].concat(CK.map(([a,d])=>[a-.05,a+d+.1]),[[13.15,13.95],[21.2,21.8],[24.3,25.2]]);
window.draw=f=>{const t=f/30;const cmv=CK.some(([a,d])=>t>a-.03&&t<a+d+.03),b=BL.some(([a,d])=>t>a&&t<d),n=cmv?26:b?7:1;main.globalAlpha=1;
 for(let k=0;k<n;k++){scene(t+(n>1?(k/n-.5)*.5/30:0));main.globalAlpha=1/(k+1);main.drawImage(off,0,0)}main.globalAlpha=1;main.drawImage(nz,0,0)};
window.ready=(async()=>{await Promise.all(['100px Bebas','500 50px Barlow','600 50px Barlow','700 50px Barlow'].map(f=>document.fonts.load(f)));const im=new Image();im.src='logo.png';await im.decode();
 const b=new OffscreenCanvas(753,802),k=b.getContext('2d');k.imageSmoothingQuality='high';k.drawImage(im,0,0,753,802);crest.b=b;crest.c=new OffscreenCanvas(753,802);crest.x=crest.c.getContext('2d');
 c.font='250px Bebas';const w={};for(const[s,z]of[['FIND YOUR',252],['STARTING',252],['PROGRESS.',178],['PRACTICE.',178],['CHOOSE YOUR PROGRAM.',250],['THE ACADEMY.',252],['PROGRAMS.',284]]){c.font=z+'px Bebas';w[s]=c.measureText(s).width|0}
 for(const[s,z]of[['Kalaripayattu',49],['Experience',68],['Admission request',66],['Ghatak Sports Academy India',66]]){c.font='600 '+z+'px Barlow';w[s]=c.measureText(s).width|0}return w})();
