// Vẽ sân khấu: dùng chung cho màn hình lớn và điện thoại.
// draw(S, t, me): me là mã nhân vật của chính người cầm máy (bỏ trống ở màn hình lớn)
function makeScene(cv){
const g=cv.getContext('2d'),A=new Map(),COL=['#d92b20','#1558d6'],INK='#23130a';let W=1600,H=900,redA=0,posA=0,S,me,phone=false,z=1;
const el=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()};
const poly=(c,...p)=>{g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.fill()};
const line=(c,w,...p)=>{g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()};
const txt=(s,x,y,z,c='#fff',o=INK)=>{g.font=`800 ${z}px Baloo,sans-serif`;g.textAlign='center';g.lineJoin='round';g.lineWidth=z/4;g.strokeStyle=o;g.strokeText(s,x,y);g.fillStyle=c;g.fillText(s,x,y)};
const at=(x,y,s,f,flip)=>{g.save();g.translate(x,y);g.scale(flip?-s:s,s);f();g.restore()};
function duck(c,t){const b=Math.sin(t)*3;el(0,14,34,7,'#ffffff55');g.translate(0,b);
  poly('#f6b800',-24,-6,-44,-20,-30,8);el(0,0,30,18,'#ffd93b');el(-4,-1,15,9,'#f6b800');el(22,-22,14,14,'#ffd93b');poly('#ef6a00',33,-27,50,-20,33,-15);el(26,-26,3,3.6,INK);
  poly(c,6,-31,22,-52,38,-33);}
function man(c,run,lean){g.rotate(lean||0);const s=Math.sin(run)*9;line(INK,7,-3,-18,-5+s,2);line(INK,7,3,-18,5-s,2);
  poly(c,-13,-14,-9,-44,9,-44,13,-14);el(0,-53,10,10,'#f2bd8d');poly('#f7e6b0',-23,-54,0,-76,23,-54);line('#b98a2e',2.5,-23,-54,23,-54);}
function hills(sky,far,near,y){g.fillStyle=sky;g.fillRect(0,0,W,H);el(W*.83,y*.45,H*.09,H*.09,'#fff3b8');g.fillStyle=far;for(const[a,b,r]of[[.1,.02,.2],[.36,.04,.28],[.63,.03,.24],[.93,.02,.26]]){g.beginPath();g.ellipse(W*a,y+H*b,W*r*.75,H*r*.8,0,0,7);g.fill()}g.fillStyle=near;g.fillRect(0,y,W,H-y)}
function bamboo(x,y,h){for(const d of[-14,0,15]){line('#2f7a2b',9,x+d,y,x+d*1.8,y-h);for(let i=1;i<6;i++){const yy=y-h*i/6,xx=x+d*(1+.8*i/6);line('#1d5a1c',10,xx-1,yy,xx+1,yy);el(xx+22,yy-8,22,5,'#3f9636');el(xx-22,yy-14,22,5,'#3f9636')}}}
function glide(p){let a=A.get(p[0]);if(!a){a={x:p[4],v:0};A.set(p[0],a)}const d=(p[4]-a.x)*.12;a.x+=d;a.v=Math.abs(d);return a}
const lanes=()=>S.ps.filter(p=>p[6]||p[4]>0);
function scene(t){
  const u=Math.min(W/1600,H/900);
  if(S.phase==='play'&&S.game==='duck'){
    hills('#7fd3ee','#5fae3d','#1897ad',H*.27);
    g.fillStyle='#4a9a34';g.fillRect(0,H*.265,W,H*.02);bamboo(W*.05,H*.28,H*.17);bamboo(W*.7,H*.28,H*.15);
    for(let i=0;i<26;i++){const y=H*(.32+.026*i);line('#ffffff30',3,(i*337+t*14)%(W+80)-60,y,(i*337+t*14)%(W+80),y)}
    const x0=W*.07,x1=W*.9,l=lanes(),n=l.length;
    for(let i=0;i<20;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'#fff':INK;g.fillRect(x1+j*16*u,H*.29+i*H*.0345,16*u,H*.0345)}
    const best=top(l);
    l.forEach((p,i)=>{const a=glide(p),f=n>1?i/(n-1):.5,y=H*(.35+.58*f),s=z*u*(n>50?.72:n>20?.95:1.3)*(.8+.4*f),x=x0+(x1-x0)*a.x+(p[5]?W*.05:0);a.y=y;a.s=s;a.X=x;if(p[0]!==me)at(x,y,s,()=>duck(COL[p[2]],t*5+i))});
    labels(l,best,58,u);self(l,t,58,a=>duck(COL[a[2]],t*5))}
  else if(S.phase==='play'&&S.game==='buff'){
    redA+=((S.red?1:0)-redA)*.2;
    hills(S.red?'#f2674a':'#9adcf0',S.red?'#8c4a24':'#5fae3d',S.red?'#d9a441':'#a9d25a',H*.3);bamboo(W*.04,H*.32,H*.2);
    const x0=W*.05,x1=W*.78;line('#fff',8*u,x1,H*.32,x1,H);
    at(W*.89,H*.62,u*1.55*(1+.05*redA*Math.sin(t*20)),()=>buffalo(t));
    const l=lanes(),n=l.length;
    l.forEach((p,i)=>{const a=glide(p),f=n>1?i/(n-1):.5,y=H*(.4+.55*f),s=z*u*(n>50?.75:n>20?1:1.35)*(.8+.35*f),x=x0+(x1-x0)*a.x-(p[5]?0:8*u);a.X=x;a.y=y;a.s=s;if(p[0]!==me)at(x,y,s,()=>man(COL[p[2]],a.v>.0004?t*16+i:0,p[7]&&S.red?1.35:0))});
    labels(l,top(l),82,u);self(l,t,82,p=>man(COL[p[2]],A.get(p[0]).v>.0004?t*16:0,p[7]&&S.red?1.35:0));
    txt(S.red?'TRÂU THỨC! ĐỨNG IM!':'Trâu ngủ… chạy đi!',W*.42,H*.2,(S.red?72:54)*u*(phone?1.5:1),S.red?'#fff':'#ffef9e')}
  else if((S.phase==='play'||S.phase==='intro')&&S.game==='tug'&&S.phase==='play'){
    posA+=((S.pos||0)-posA)*.12;hills('#8fdcf2','#5fae3d','#e9b44c',H*.5);bamboo(W*.04,H*.52,H*.3);bamboo(W*.95,H*.52,H*.33);
    g.fillStyle='#d69a33';g.fillRect(0,H*.78,W,H*.22);
    let mine;const c=W/2+posA*W*.2,y=H*.74,sh=Math.sin(t*22)*3*u;
    line('#fff',7*u,W*.3,y-10*u,W*.3,y+60*u);line('#fff',7*u,W*.7,y-10*u,W*.7,y+60*u);line(INK,5*u,W/2,y-10*u,W/2,y+60*u);
    for(const k of[0,1]){const l=S.ps.filter(p=>p[2]===k&&p[6]).sort((a,b)=>(b[0]===me)-(a[0]===me)),n=Math.min(l.length,13),d=k?1:-1,gap=W*.36/Math.max(n,7);
      for(let i=n-1;i>=0;i--){const x=c+d*(W*.075+i*gap)+sh*(i%2?1:-1);if(l[i][0]===me){mine=[x-d*W*.02,l[i],k];continue}at(x,y+(i%2?14:0)*u,u*1.9,()=>{man(COL[k],t*9+i,.34);line('#f2bd8d',7,4,-38,-20,-34)},k===0)}}
    line('#8a5a1e',12*u,c-W*.47,y-72*u,c+W*.47,y-72*u);line('#c08a3c',4*u,c-W*.47,y-74*u,c+W*.47,y-74*u);
    poly('#ffc928',c-16*u,y-66*u,c+16*u,y-66*u,c,y-10*u);
    [0,1].forEach(k=>txt(S.teams[k],W*(k?.76:.24),H*(phone?.2:.34),58*u*(phone?1.4:1),'#fff',COL[k]));
    if(mine){const[x,p,k]=mine,s=u*1.9;halo(x,y,s,t);at(x,y,s,()=>{man(COL[k],t*9,.34);line('#f2bd8d',7,4,-38,-20,-34)},k===0);tag(p,x,y-84*s,t)}}
  else if(phone&&S.phase==='play'&&(S.game==='quiz'||S.game==='major'))crowd(t,.3,.94,'#8fd14a');
  else if(S.phase==='play'&&S.game==='mole'){
    hills('#ffe08a','#d9a441','#e3b85a',H*.3);g.fillStyle='#d2a144';for(let i=0;i<9;i++)g.fillRect(0,H*(.36+.075*i),W,H*.008);
    const x0=W*.05,x1=W*.78,l=lanes(),n=l.length;rice(W*.9,H*.72,u*2.4);
    for(let i=0;i<7;i++){const v=60+i*17,x=W-((t*v*u*2+i*W/7)%(W*1.1)),y=H*(.38+.09*i);at(x,y,u*.55*(phone?1.6:1),()=>rat(t*12+i))}
    l.forEach((p,i)=>{const a=glide(p),f=n>1?i/(n-1):.5,y=H*(.42+.53*f),s=z*u*(n>50?.75:n>20?1:1.35)*(.8+.35*f);a.X=x0+(x1-x0)*a.x;a.y=y;a.s=s;if(p[0]!==me)at(a.X,y,s,()=>man(COL[p[2]],a.v>.0004?t*16+i:0,0))});
    labels(l,top(l),82,u);self(l,t,82,p=>man(COL[p[2]],A.get(p[0]).v>.0004?t*16:0,0))}
  else if(S.phase==='play'&&S.game==='boat')boats(t,u);
  else if(S.phase==='play'&&S.game==='pot'&&S.rd)pots(t,u);
  else if(S.phase==='play'&&S.game==='pole')poles(t,u);
  else if(S.phase==='play'&&S.game==='dragon'&&S.d)dragons(t,u);
  else if(S.phase==='play'&&S.game==='paint'&&S.pic)paints(t,u);
  else if(S.phase==='play'&&S.game==='con'){
    hills('#a7e0f2','#4f9a3d','#9fce5a',H*.34);bamboo(W*.04,H*.37,H*.2);at(W*.9,H*.93,u*(phone?1.7:1.5),()=>neu(t));
    const x0=W*.05,x1=W*.8,l=lanes(),n=l.length;
    l.forEach((p,i)=>{const a=glide(p),f=n>1?i/(n-1):.5,s=z*u*(n>50?.75:n>20?1:1.35)*(.8+.35*f);a.X=x0+(x1-x0)*a.x;a.s=s;a.y=H*(.44+.51*f)-(p[7]?Math.abs(Math.sin(t*9))*14*s:0);if(p[0]!==me)at(a.X,a.y,s,()=>man(COL[p[2]],p[7]?t*14:0,0))});
    labels(l,top(l),82,u);self(l,t,82,p=>man(COL[p[2]],p[7]?t*14:0,0))}
  else if(S.phase==='play'&&S.game==='sap'){
    let q=0,near=0;const N=S.notes||[],e=S.el||0;for(let i=0;i<N.length;i++){const d=Math.abs(N[i][0]-e);if(d<230)q=Math.max(q,1-d/230);if(N[i][0]<=e)near=i}
    hills('#ffb36b','#a8402c','#7a4a2a',H*.3);g.fillStyle='#8f5a34';g.fillRect(0,H*.36,W,H*.62);bamboo(W*.03,H*.33,H*.17);bamboo(W*.96,H*.33,H*.17);
    const x0=W*.06,x1=W*.93,gap=W*(.012+.022*q);for(let i=0;i<7;i++){const x=W*(.13+.123*i),c=i%2?'#d8b24a':'#e6c766';for(const s of[-1,1]){line('#4a2a12',11*u,x+s*gap,H*.385,x+s*gap,H*.965);line(c,8*u,x+s*gap,H*.38,x+s*gap,H*.96)}}
    const l=lanes(),n=l.length;l.forEach((p,i)=>{const a=glide(p),f=n>1?i/(n-1):.5,s=z*u*(n>50?.75:n>20?1:1.35)*(.8+.35*f);a.X=x0+(x1-x0)*a.x;a.s=s;a.y=H*(.44+.5*f)-(p[7]?0:q*26*s);if(p[0]!==me)at(a.X,a.y,s,()=>man(COL[p[2]],near*1.57+i,p[7]?1.1:0))});
    labels(l,top(l),82,u);self(l,t,82,p=>man(COL[p[2]],near*1.57,p[7]?1.1:0))}
  else if(S.phase==='play'&&S.game==='com'){
    hills('#ffcf7a','#6f9a3a','#c9a45a',H*.34);g.fillStyle='#b98f47';g.fillRect(0,H*.38,W,H*.6);bamboo(W*.04,H*.37,H*.2);at(W*.885,H*.62,u*(phone?2.3:2.2),dinh);
    const x0=W*.05,x1=W*.8,l=lanes(),n=l.length;
    l.forEach((p,i)=>{const a=glide(p),f=n>1?i/(n-1):.5,s=z*u*(n>50?.72:n>20?.95:1.3)*(.8+.35*f);a.X=x0+(x1-x0)*a.x;a.y=H*(.44+.51*f);a.s=s;if(p[0]!==me)at(a.X,a.y,s,()=>ganh(p,a,t,i))});
    labels(l,top(l),82,u);self(l,t,82,p=>ganh(p,A.get(p[0]),t,0))}
  else if(S.phase==='play'&&S.game==='cake'&&S.rd){const d=S.rd,show=d.st==='show',k=phone?1.7:1;
    g.fillStyle='#17265c';g.fillRect(0,0,W,H);for(let i=0;i<40;i++)el((i*211)%W,(i*97)%(H*.5),1.6*u+.6,1.6*u+.6,'#fff6c8');el(W*.86,H*(phone?.14:.27),H*.05,H*.05,'#fff3b8');
    g.fillStyle='#3b2a5e';g.fillRect(0,H*.6,W,H*.4);
    if(!show){at(W/2,H*(phone?.4:.46),u*(phone?2.2:1.8),()=>pot(t,d.st==='go'));txt((d.st==='go'?'Vớt ở giây thứ ':'Chuẩn bị: giây thứ ')+d.T,W/2,H*(phone?.17:.26),62*u*k,'#ffe08a');crowd(t,phone?.62:.64,.98,0)}
    else{const X=x=>W*(.05+.9*x),l=S.ps.filter(p=>p[6]),n=l.length;
      g.fillStyle='#ffe60033';g.fillRect(X(.44),H*.34,X(.56)-X(.44),H*.62);line('#ffe600',6*u,X(.5),H*.34,X(.5),H*.96);
      txt('Sớm quá',W*.17,H*.32,40*u*k,'#9ad4ff');txt('Đúng giây '+d.T,W/2,H*.32,44*u*k,'#ffe600');txt('Trễ quá',W*.83,H*.32,40*u*k,'#ffb199');
      l.forEach((p,i)=>{const a=glide(p),f=n>1?i/(n-1):.5,s=z*u*(n>50?.75:n>20?1:1.35)*(.8+.35*f);a.X=X(a.x);a.y=H*(.45+.5*f);a.s=s;if(p[0]!==me)at(a.X,a.y,s,()=>man(COL[p[2]],p[7]?t*12:0,0))});
      labels(l,new Set(l.filter(p=>p[7]).map(p=>p[0])),82,u);self(l,t,82,p=>man(COL[p[2]],p[7]?t*12:0,0))}}
  else if(S.phase==='play'&&S.game==='rps'&&S.rd){const d=S.rd,show=d.st==='show',cx=W*(phone?.36:.42),cy=H*(phone?.42:.46),cs=u*(phone?3.7:2.8);
    hills('#ffd98a','#c9562e','#e9b44c',H*.36);bamboo(W*.05,H*.4,H*.2);bamboo(W*.94,H*.4,H*.2);
    at(cx,cy,cs*(1+(show?0:.03*Math.sin(t*10))),()=>chief(t));
    const bx=W*(phone?.64:.58),by=cy-cs*42,r=cs*34;el(bx,by,r*1.08,r*1.08,INK);el(bx,by,r,r,'#fff');poly('#fff',bx-r*.8,by-r*.35,bx-r*1.45,by+r*.05,bx-r*.75,by+r*.35);
    at(bx,by,r/62,()=>sign(show?d.chief:Math.floor(t*7)%3));
    crowd(t,phone?.52:.54,.97,0)}
  else if(phone)card(t)
  else{ // nền sảnh
    g.fillStyle='#ffc928';g.fillRect(0,0,W,H);g.save();g.translate(W/2,H*1.1);for(let i=0;i<24;i++){g.rotate(Math.PI/12);poly(i%2?'#ffd34f':'#ffc928',0,0,-W*.13,-W*1.2,W*.13,-W*1.2)}g.restore();
    if(S.phase==='final')for(let i=0;i<120;i++){const x=(i*197+Math.sin(t+i)*30)%W,y=(i*131+t*(90+i%5*25))%H;g.fillStyle=[COL[0],COL[1],'#fff','#0a7a5c'][i%4];g.save();g.translate(x,y);g.rotate(t*2+i);g.fillRect(-7,-4,14,8);g.restore()}}
}
function buffalo(t){const r=redA,b=Math.sin(t*2)*3*(1-r);el(30,60,95,72,'#4b4650');g.translate(0,b+(1-r)*26);
  for(const s of[-1,1]){g.strokeStyle='#e8dcc0';g.lineWidth=17;g.lineCap='round';g.beginPath();g.moveTo(s*34,-46);g.quadraticCurveTo(s*98,-52,s*84,-112);g.stroke();el(s*66,-22,24,11,'#6b6470')}
  el(0,0,56,62,'#5d5763');el(0,42,42,28,'#8d8391');el(-14,42,6,8,INK);el(14,42,6,8,INK);
  for(const s of[-1,1])if(r>.5){el(s*24,-14,15,17,'#fff');el(s*24-5,-12,7,8,'#c81e14');line(INK,7,s*40,-40,s*12,-30)}else{g.strokeStyle=INK;g.lineWidth=5;g.beginPath();g.arc(s*24,-16,12,.2,2.9);g.stroke()}
  if(r<.5)for(let i=0;i<3;i++){const k=(t*.5+i/3)%1;txt('z',-70-k*50,-60-k*70,24+k*22,'#fff')}}

const top=l=>new Set([...l].sort((a,b)=>b[4]-a[4]).slice(0,phone?1:6).map(p=>p[0]));
function labels(l,best,h,u){l.forEach(p=>{const a=A.get(p[0]);if(p[0]!==me&&(best.has(p[0])&&p[4]>0||!phone&&l.length<=25))txt(p[1],Math.max(a.X,60*u),a.y-h*a.s,20*u*(phone?1.9:1))})}
/* nhân vật của tôi: cỡ bình thường, có vòng sáng, bảng tên và mũi tên */
function halo(x,y,s,t){const k=1+.12*Math.sin(t*6);el(x,y+3*s,54*s*k,24*s*k,'#fff');el(x,y+3*s,45*s*k,18*s*k,'#ffe600')}
function tag(p,x,y,t){const f=Math.max(26,Math.min(W*.058,H*.1)),b=Math.abs(Math.sin(t*4))*f*.25;g.font=`800 ${f}px Baloo,sans-serif`;
  const w=g.measureText(p[1]).width+f*1.1,h=f*1.35,X=Math.max(w/2+6,Math.min(W-w/2-6,x)),Y=Math.max(h+6,y-b-f*.55);
  g.lineWidth=f*.22;g.strokeStyle='#fff';g.lineJoin='round';g.fillStyle=COL[p[2]];g.beginPath();
  g.roundRect?g.roundRect(X-w/2,Y-h,w,h,h*.32):g.rect(X-w/2,Y-h,w,h);g.stroke();g.fill();
  const ax=Math.max(X-w/2+f,Math.min(X+w/2-f,x));g.beginPath();g.moveTo(ax-f*.42,Y-1);g.lineTo(ax+f*.42,Y-1);g.lineTo(ax,Y+f*.55);g.closePath();g.fill();
  g.textAlign='center';g.fillStyle='#fff';g.fillText(p[1],X,Y-h*.27)}
function self(l,t,h,f){const p=l.find(p=>p[0]===me);if(!p)return;const a=A.get(me),s=a.s;halo(a.X,a.y,s,t);at(a.X,a.y,s,()=>f(p));tag(p,a.X,a.y-h*s,t)}
/* Ai sống sót: cả làng đứng, ai bị loại thì ngã */
function crowd(t,y0,y1,bg){if(bg){g.fillStyle=bg;g.fillRect(0,0,W,H)}const l=S.ps.filter(p=>p[6]),n=l.length||1,v=y1-y0,c=Math.max(phone?4:9,Math.ceil(Math.sqrt(n*W/H/v*.4))),r=Math.ceil(n/c),s=Math.min(W/c/46,H*v*1.12/r/50,phone?H/170:H/420),hop=p=>p[9]&&(S.game==='major'&&S.rd&&S.rd.st==='show'?p[7]:p[10]),few=!phone&&l.filter(p=>p[9]).length<=12;let m;
  l.forEach((p,i)=>{const x=W*(.05+.9*((i%c)+.5)/c),y=H*(y0+v*((i/c|0)+.7)/r);if(p[0]===me){m=[p,x,y];return}g.globalAlpha=p[9]?1:.32;at(x,y,s,()=>man(COL[p[2]],hop(p)?t*12+i:0,p[9]?0:1.45));g.globalAlpha=1;if(few&&p[9])txt(p[1],x,y-84*s,H/42)});
  if(m){const[p,x,y]=m,k=s;halo(x,y,k,t);at(x,y,k,()=>man(COL[p[2]],hop(p)?t*12:0,p[9]?0:1.45));tag(p,x,y-(p[9]?82:34)*k,t)}}
/* đua thuyền rồng */
let bA=[0,0];
function boats(t,u){let q=0;const N=S.notes||[],e=S.el||0;for(const n of N){const d=e-n[0];if(d>=0&&d<420)q=1-d/420}
  hills('#8fdcf2','#4f9a3d','#1b8fa8',H*.26);for(let i=0;i<24;i++){const y=H*(.31+.029*i);line('#ffffff2e',3,(i*337-t*40+9e4)%(W+80)-60,y,(i*337-t*40+9e4)%(W+80),y)}
  const k=phone?1.5:1,L=W*(phone?.5:.36),fx=W*.95;for(let i=0;i<18;i++)for(let j=0;j<2;j++){g.fillStyle=(i+j)%2?'#fff':'#d92b20';g.fillRect(fx+j*12*u,H*.3+i*H*.039,12*u,H*.039)}
  let mine;[0,1].forEach(c=>{bA[c]+=((S.b?S.b[c]:0)-bA[c])*.1;const x=W*.02+(fx-L*1.02-W*.02)*bA[c],y=H*(c?.85:.54)+Math.sin(t*3+c)*3*u,h=L*.085,l=S.ps.filter(p=>p[2]===c&&p[6]),m=l.findIndex(p=>p[0]===me);
    el(x+L*.5,y+h*1.1,L*.52,h*.5,'#0f6d83');
    const ns=Math.min(l.length,phone?8:11),off=m>=0?Math.min(Math.max(0,m-(ns>>1)),l.length-ns):0,s=L/(phone?330:430)*1.15;
    for(let i=0;i<ns;i++){const p=l[off+i],X=x+L*(.12+.72*(i+.5)/ns),me1=p[0]===me;if(me1){halo(X,y-h*.15,s*1.05,t);mine=[p,X,y-h*.2-80*s]}at(X,y+h*.45,s,()=>{man(COL[c],0,-.12+.3*q)});line('#6b3f1d',5*s,X+4*s,y-h*.4,X+(-26+44*q)*s,y+h*1.35);el(X+(-26+44*q)*s,y+h*1.35,6*s,11*s,'#8a5a1e')}
    g.fillStyle=COL[c];g.beginPath();g.moveTo(x-L*.05,y-h*.75);g.quadraticCurveTo(x+L*.02,y,x+L*.1,y);g.lineTo(x+L*.86,y);g.quadraticCurveTo(x+L*.94,y,x+L*.98,y-h*.9);g.quadraticCurveTo(x+L,y+h,x+L*.84,y+h);g.lineTo(x+L*.12,y+h);g.quadraticCurveTo(x,y+h,x-L*.05,y-h*.75);g.fill();
    line('#ffc928',h*.14,x+L*.09,y+h*.35,x+L*.87,y+h*.35);at(x+L*.97,y-h*1.05,h/32,()=>head(c));
    if(!phone)txt(S.teams[c]+' '+Math.round(bA[c]*100)+'%',x+L*.45,y-h*.2-104*s,30*u,'#fff',COL[c])});
  if(mine)tag(mine[0],mine[1],mine[2],t)}
function head(c){poly('#ffc928',-22,-12,-40,-26,-24,-24,-34,-42,-14,-30);el(0,0,22,18,c?'#2f74ea':'#ee4a3c');el(20,5,18,11,c?'#2f74ea':'#ee4a3c');line('#ffc928',5,-6,-16,-14,-40);line('#ffc928',5,4,-17,2,-38);el(6,-6,7,8,'#fff');el(8,-5,3.5,4.5,INK);el(33,1,2.5,2.5,INK);line('#fff',4,16,14,20,19);line('#fff',4,28,13,31,18);line('#ffc928',3,34,6,50,0);line('#ffc928',3,34,9,50,14)}
/* đập niêu */
function pots(t,u){const d=S.rd,show=d.st==='show',go=d.st==='go',e=S.el||0,dark=go&&e>d.dk,k=phone?1.6:1,X=x=>W*(.05+.9*x);
  hills('#ffd98a','#c9562e','#e9b44c',H*.5);const y0=H*(phone?.12:.2),py=H*(phone?.32:.38),s=Math.min(W*.18/110,H*.2/90);
  line('#8a5a1e',12*u*k,W*.02,y0,W*.02,H*.62);line('#8a5a1e',12*u*k,W*.98,y0,W*.98,H*.62);line('#6b3f1d',7*u*k,W*.02,y0,W*.98,y0);
  for(let i=0;i<5;i++){const x=X(.1+.2*i),pz=i===d.pz;line('#6b3f1d',3*u*k,x,y0,x,py-34*s);at(x,py,s,()=>{if(show&&pz){for(let j=0;j<7;j++){const a=j*.9;poly('#7a4632',Math.cos(a)*38-9,Math.sin(a)*30+8,Math.cos(a)*38+9,Math.sin(a)*30+4,Math.cos(a)*38,Math.sin(a)*30-10)}gift(t)}else{el(0,2,38,33,'#8f5238');el(0,-24,24,7,'#5e3222');g.fillStyle='#b06c4a';g.fillRect(-22,-30,44,7);if(pz){g.save();g.scale(.62,.62);g.translate(0,6);gift(0);g.restore()}else txt('?',0,16,34,'#f3e3bd','#5e3222')}})}
  if(go&&!dark){const x=X(.5-.45*Math.cos(e/d.per*6.2832+d.ph));line(INK,20*u*k,x,H*.66,x,py+42*s);line('#e6c766',13*u*k,x,H*.66,x,py+42*s);poly('#d92b20',x-20*u*k,py+44*s,x+20*u*k,py+44*s,x,py+20*s)}
  if(!show){crowd(t,phone?.62:.6,.98,0);if(dark){g.fillStyle='#120a1ed0';g.fillRect(0,0,W,H);txt('Bịt mắt rồi! Đập đi!',W/2,H*.5,64*u*k,'#ffe08a')}else txt(go?'Nhìn kỹ nhịp gậy…':'Đập vào niêu có quà!',W/2,H*(phone?.5:.545),50*u*k,'#fff')}
  else{const l=S.ps.filter(p=>p[6]),n=l.length;l.forEach((p,i)=>{const a=glide(p),f=n>1?i/(n-1):.5,s=z*u*(n>50?.75:n>20?1:1.35)*(.8+.35*f);a.X=X(a.x);a.s=s;a.y=H*(.62+.35*f)-(p[7]?Math.abs(Math.sin(t*8+i))*16*s:0);if(p[0]!==me)at(a.X,a.y,s,()=>man(COL[p[2]],p[7]?t*12:0,0))});labels(l,new Set(),82,u);self(l,t,82,p=>man(COL[p[2]],p[7]?t*12:0,0))}}
function gift(t){g.save();g.rotate(Math.sin(t*5)*.08);g.fillStyle='#d92b20';g.fillRect(-24,-12,48,36);g.fillStyle='#ffc928';g.fillRect(-5,-12,10,36);g.fillRect(-28,-20,56,11);el(-9,-26,10,7,'#ffc928');el(9,-26,10,7,'#ffc928');g.restore()}
/* leo cột mỡ */
function poles(t,u){hills('#8fdcf2','#5fae3d','#c9a45a',H*.72);bamboo(W*.02,H*.75,H*.22);
  const l=S.ps.filter(p=>p[6]),n=l.length||1,m=Math.min(n,phone?12:25),y0=H*.94,y1=H*(phone?.2:.24),s=z*u*(n>50?.8:1.15);
  for(let k=0;k<m;k++){const x=W*(.05+.9*(k+.5)/m);line('#7a4a18',13*u*(phone?1.4:1),x,y0+10*u,x,y1);line('#d9a765',7*u*(phone?1.4:1),x,y0+8*u,x,y1);poly(k%2?'#d92b20':'#1558d6',x,y1-46*u,x+44*u,y1-32*u+Math.sin(t*5+k)*4*u,x,y1-16*u);line(INK,3*u,x,y1,x,y1-48*u)}
  l.forEach((p,i)=>{const a=glide(p),k=i%m,q=Math.floor(i/m);a.X=W*(.05+.9*(k+.5)/m)+(q%2?1:-1)*(7+3*(q>>1))*u;a.s=s;a.y=y0-(y0-y1-44*s)*a.x;if(p[0]!==me)at(a.X,a.y,s,()=>man(COL[p[2]],a.v>.0004?t*14+i:.8,(q%2?-1:1)*(p[7]?.5:.1)))});
  labels(l,top(l),82,u);self(l,t,82,p=>man(COL[p[2]],A.get(p[0]).v>.0004?t*14:.8,p[7]?.5:0))}
/* cây còn */
function neu(t){line('#7a4a18',9,0,6,0,-300);line('#d9a765',4,0,6,0,-300);g.lineWidth=13;g.strokeStyle='#d92b20';g.beginPath();g.ellipse(0,-262,34,34,0,0,7);g.stroke();g.lineWidth=5;g.strokeStyle='#ffc928';g.beginPath();g.ellipse(0,-262,34,34,0,0,7);g.stroke();for(const s of[-1,1])line('#0a7a5c',5,s*24,-234,s*30+Math.sin(t*4+s)*5,-196)}
/* rồng rắn lên mây */
function dragons(t,u){const D=S.d,x0=W*(phone?.01:.06),y0=H*(phone?.03:.15),c=Math.min((W-2*x0)/D.w,(H*(phone?.94:.82))/D.h),ox=(W-c*D.w)/2,oy=y0;
  g.fillStyle='#5b8fd6';g.fillRect(0,0,W,H);for(let i=0;i<7;i++){const x=(i*W/6+t*12*u)%(W*1.2)-W*.1,y=H*((i*.37)%1);el(x,y,90*u,30*u,'#7fabe4');el(x+50*u,y-16*u,60*u,28*u,'#7fabe4')}
  g.fillStyle='#ffffff2b';g.fillRect(ox,oy,c*D.w,c*D.h);for(let i=0;i<D.w;i++)for(let j=i%2;j<D.h;j+=2){g.fillStyle='#ffffff17';g.fillRect(ox+i*c,oy+j*c,c,c)}
  const P=n=>[ox+(n%D.w+.5)*c,oy+(Math.floor(n/D.w)+.5)*c];
  D.f.forEach((n,i)=>{const[x,y]=P(n),r=c*.36*(1+.08*Math.sin(t*5+i));el(x,y+r*.1,r,r,'#ff8a5c');el(x-r*.3,y-r*.2,r*.3,r*.3,'#ffc2a3');poly('#2f8a3a',x,y-r*.8,x+r*.9,y-r*1.3,x+r*.5,y-r*.6)});
  let mine;D.c.forEach((L,k)=>{const l=S.ps.filter(p=>p[2]===k&&p[6]),m=l.findIndex(p=>p[0]===me),seat=m<0?-1:1+m%Math.max(1,L.length-1),Q=L.map((n,i)=>{const id='d'+k+'_'+i;let a=A.get(id);const[x,y]=P(n);if(!a||Math.abs(a.x-x)>c*2.5||Math.abs(a.y-y)>c*2.5){a={x,y};A.set(id,a)}a.x+=(x-a.x)*.16;a.y+=(y-a.y)*.16;return a});
    g.globalAlpha=D.z[k]?.5+.3*Math.sin(t*20):1;for(let i=Q.length-1;i>0;i--){const a=Q[i],b=Q[i-1];if(Math.hypot(a.x-b.x,a.y-b.y)<c*2.2)line(COL[k],c*.62,a.x,a.y,b.x,b.y)}
    for(let i=Q.length-1;i>0;i--){const a=Q[i];if(i===seat){halo(a.x,a.y+c*.1,c/75,t);mine=[l[m],a.x,a.y-c*.75]}el(a.x,a.y,c*.4,c*.4,COL[k]);el(a.x,a.y,c*.24,c*.24,'#f2bd8d');poly('#f7e6b0',a.x-c*.42,a.y-c*.02,a.x,a.y-c*.5,a.x+c*.42,a.y-c*.02)}
    const h=Q[0],a=[0,1.571,3.1416,-1.571][D.d[k]];g.save();g.translate(h.x,h.y);if(D.d[k]===2)g.scale(-1,1);else g.rotate(a);g.scale(c/42,c/42);head(k);g.restore();g.globalAlpha=1});
  if(mine)tag(mine[0],mine[1],mine[2],t);
  if(!phone)[0,1].forEach(k=>txt(S.teams[k]+': '+D.c[k].length,W*(k?.76:.3),H*.985,34*u,'#fff',COL[k]))}
/* vẽ tranh cả làng */
const PAL=['#8fdcf2','#ffc928','#d92b20','#2f8a3a','#6b3f1d','#ffffff'];
function grid(a,x,y,w,h,G,bg){const cw=w/G.w,ch=h/G.h;g.fillStyle=bg;g.fillRect(x,y,w,h);for(let i=0;i<a.length;i++){const c=a[i];if(c==='.')continue;g.fillStyle=PAL[c];g.fillRect(x+(i%G.w)*cw,y+Math.floor(i/G.w)*ch,cw+.6,ch+.6)}}
function paints(t,u){const G=S.pic,n=G.tg.length;g.fillStyle='#0a7a5c';g.fillRect(0,0,W,H);const pc=k=>{let q=0;for(let i=0;i<n;i++)if(G.g[k][i]===G.tg[i])q++;return Math.floor(q/n*100)};
  const w=Math.min(W*(phone?.46:.37),H*(phone?.74:.66)*4/3),h=w*.75;[0,1].forEach(k=>{const x=W*(phone?(k?.75:.25):(k?.79:.21))-w/2,y=H*(phone?.2:.22);g.fillStyle='#6b3f1d';g.fillRect(x-9*u,y-9*u,w+18*u,h+18*u);grid(G.g[k],x,y,w,h,G,'#f3ead2');txt((phone?(k===S.team?'Đội bạn':'Đối thủ'):S.teams[k])+' '+pc(k)+'%',x+w/2,phone?H*.13:y+h+62*u,(phone?66:46)*u,'#fff',COL[k])});
  if(!phone){const a=W*.17,b=a*.75,x=W/2-a/2,y=H*.36;txt('Tranh mẫu',W/2,y-26*u,38*u,'#ffe08a');g.fillStyle='#ffc928';g.fillRect(x-7*u,y-7*u,a+14*u,b+14*u);grid(G.tg,x,y,a,b,G,'#fff')}}
/* bảng tô màu trên điện thoại: phóng to quanh ô được giao */
function paintBoard(G,i,t){g.fillStyle='#23130a';g.fillRect(0,0,W,H);const N=9,c=W/N,R=Math.ceil(H/c),cx=i%G.w,cy=Math.floor(i/G.w),x0=W/2-(cx+.5)*c,y0=H/2-(cy+.5)*c;
  for(let y=Math.max(0,cy-R);y<Math.min(G.h,cy+R+1);y++)for(let x=Math.max(0,cx-N);x<Math.min(G.w,cx+N+1);x++){g.fillStyle=PAL[G.tg[y*G.w+x]];g.fillRect(x0+x*c,y0+y*c,c-1.5,c-1.5)}
  const k=c*(.06+.05*Math.sin(t*8));for(const[w,q]of[[c*.2,INK],[c*.1,'#fff']]){g.lineWidth=w;g.strokeStyle=q;g.strokeRect(x0+cx*c-k,y0+cy*c-k,c+2*k,c+2*k)}
  const m=W*.27,mh=m*.75;g.fillStyle='#fff';g.fillRect(4,4,m+6,mh+6);grid(G.tg,7,7,m,mh,G,'#fff');g.fillStyle=INK;g.fillRect(7+cx/G.w*m-4,7+cy/G.h*mh-4,m/G.w+8,mh/G.h+8);g.fillStyle='#fff';g.fillRect(7+cx/G.w*m-1.5,7+cy/G.h*mh-1.5,m/G.w+3,mh/G.h+3)}
/* bảng nhịp chèo thuyền trên điện thoại */
function boatBoard(N,e,fx){g.fillStyle='#12677c';g.fillRect(0,0,W,H);const X=W/2,Y=H*.54,R=Math.min(W*.15,H*.24);let p=0;
  for(const n of N){const d=e-n[0];if(d>=0&&d<200)p=1-d/200}
  el(X,Y,R*(1.05+.1*p),R*(1.05+.1*p),'#d92b20');el(X,Y,R*.86,R*.86,'#f3e3bd');el(X,Y,R*.3,R*.3,'#d92b20');
  N.forEach((n,i)=>{const d=n[0]-e;if(d>1300||d<-60||fx.j[i])return;const r=R*(1.05+Math.max(0,d)/1300*2.3);g.globalAlpha=Math.min(1,1.35-d/1300);g.lineWidth=R*.13;g.strokeStyle=d<180?'#ffe600':'#fff';g.beginPath();g.ellipse(X,Y,r,r,0,0,7);g.stroke();g.globalAlpha=1});
  if(fx.at&&e-fx.at<450){const k=(e-fx.at)/450;g.globalAlpha=1-k*k;txt(fx.t,X,H*.2,H*.14,fx.c);g.globalAlpha=1}
  if(fx.combo>4)txt('Liên tiếp '+fx.combo,X,H*.95,H*.09,'#ffe600')}
/* bảng ném còn trên điện thoại: hệ toạ độ rộng 100, y hướng xuống */
function conBoard(o,t){const k=W/100,hh=H/k;g.fillStyle='#a7e0f2';g.fillRect(0,0,W,H);g.fillStyle='#6fb04a';g.fillRect(0,(hh-9)*k,W,9*k);
  line('#7a4a18',2.2*k,o.rx*k,(hh-6)*k,o.rx*k,(o.ry+9)*k);g.lineWidth=2.6*k;g.strokeStyle='#d92b20';g.beginPath();g.ellipse(o.rx*k,o.ry*k,4.2*k,9*k,0,0,7);g.stroke();g.lineWidth=1*k;g.strokeStyle='#ffc928';g.beginPath();g.ellipse(o.rx*k,o.ry*k,4.2*k,9*k,0,0,7);g.stroke();
  for(let i=0;i<Math.abs(o.w)/6;i++){const y=(8+i*7)*k,x=((t*Math.abs(o.w)*3+i*37)%120-10)*(o.w<0?-1:1)+(o.w<0?100:0);line('#ffffffb0',.8*k,x*k,y,(x+9)*k,y)}
  txt(Math.abs(o.w)<4?'Lặng gió':'Gió '+(o.w<0?'← ':'→ ')+(Math.abs(o.w)>15?'mạnh':'nhẹ'),24*k,9*k,6.4*k,'#fff');
  for(const p of o.dots)el(p[0]*k,p[1]*k,.9*k,.9*k,'#23130a99');
  at(o.sx*k,(hh-5)*k,k*.36,()=>man(COL[o.team],0,0));const b=o.ball;
  for(let i=0;i<3;i++)line(['#d92b20','#ffc928','#0a7a5c'][i],1.2*k,b[0]*k,b[1]*k,(b[0]-b[2]*.09-3)*k,(b[1]-b[3]*.09+i*2.4+1)*k);el(b[0]*k,b[1]*k,3.6*k,3.6*k,INK);el(b[0]*k,b[1]*k,3*k,3*k,'#d92b20');el(b[0]*k,b[1]*k,1.3*k,1.3*k,'#ffc928');
  if(o.msg&&t-o.mt<.9){g.globalAlpha=1-(t-o.mt)/.9;txt(o.msg,W*.5,H*.4,11*k,o.mc);g.globalAlpha=1}}
/* thổi cơm: người gánh nồi, đình làng */
function ganh(p,a,t,i){man(COL[p[2]],a.v>.0003?t*13+i:0,0);line('#8a5a1e',4,-6,-40,40,-58);line(INK,1.5,38,-57,38,-38);el(38,-28,11,10,p[7]?'#23130a':'#7a4632');el(38,-37,9,3,'#d9a765');
  if(p[5]){poly('#fff',29,-38,47,-38,38,-52)}else{const f=9+4*Math.sin(t*14+i);poly('#ff7a1a',31,-10,45,-10,38,-10-f);poly('#ffd23b',34,-10,42,-10,38,-10-f*.6)}
  if(p[7])for(let k=0;k<3;k++){const h=(t*.9+k/3)%1;g.globalAlpha=(1-h)*.7;el(38+Math.sin(t*4+k)*4,-44-h*34,5+h*8,5+h*8,'#3a3238');g.globalAlpha=1}}
function dinh(){el(0,42,64,8,'#8a6a30');g.fillStyle='#e8d3a0';g.fillRect(-46,-4,92,44);for(const x of[-44,-16,10,38]){g.fillStyle='#a5281c';g.fillRect(x,-4,7,44)}g.fillStyle='#5e2a14';g.fillRect(-9,10,18,30);poly('#b5402a',-66,-2,-46,-34,46,-34,66,-2);poly('#8f2d1c',-66,-2,-76,-14,-58,-13);poly('#8f2d1c',66,-2,76,-14,58,-13);line('#ffc928',5,-46,-36,46,-36);el(0,-41,7,7,'#ffc928')}
/* bảng nhịp nhảy sạp trên điện thoại */
function sapBoard(N,e,fx){
  g.fillStyle='#3a2212';g.fillRect(0,0,W,H);const Y=H*.8,R=Math.min(W*.13,H*.13),C=['#e07a00','#0a7a5c'];
  [0,1].forEach(k=>{const x=W*(.25+.5*k);g.fillStyle=k?'#4a3018':'#52341a';g.fillRect(W*.5*k,0,W*.5,H);g.lineWidth=R*.16;g.strokeStyle='#fff';g.beginPath();g.ellipse(x,Y,R*1.12,R*1.12,0,0,7);g.stroke()});
  line('#d8b24a',R*.16,0,Y,W*.25-R*1.2,Y);line('#d8b24a',R*.16,W*.25+R*1.2,Y,W*.75-R*1.2,Y);line('#d8b24a',R*.16,W*.75+R*1.2,Y,W,Y);
  N.forEach((n,i)=>{const d=n[0]-e;if(d>1600||d<-230||fx.j[i])return;const x=W*(.25+.5*n[1]),y=Y-d/1600*Y,s=n[1]?1:-1;el(x,y,R,R,'#fff');el(x,y,R*.86,R*.86,C[n[1]]);poly('#fff',x+s*R*.5,y,x-s*R*.3,y-R*.48,x-s*R*.3,y+R*.48)});
  if(fx.at&&e-fx.at<500){const k=(e-fx.at)/500;g.globalAlpha=1-k*k;txt(fx.t,W/2,H*.42-k*H*.08,H*.13,fx.c);g.globalAlpha=1}
  if(fx.combo>4)txt('Liên tiếp '+fx.combo,W/2,H*.16,H*.08,'#ffe600')}
/* bếp thổi cơm trên điện thoại: lửa h, vùng đúng lo..hi (0-100) */
function comBoard(o,t){
  g.fillStyle=o.st>0?'#8c2f1a':o.st<0?'#3d5570':'#2f6b2c';g.fillRect(0,0,W,H);const cx=W*.36,s=Math.min(W*.62/150,H/170);
  at(cx,H*.56,s,()=>{const f=18+o.h*.62;for(let i=0;i<7;i++){const v=f*(.75+.25*Math.sin(t*13+i*2));poly('#ff7a1a',-52+i*17-13,70,-52+i*17+13,70,-52+i*17,70-v)}for(let i=0;i<6;i++){const v=f*.6*(.75+.25*Math.sin(t*15+i*3));poly('#ffd23b',-43+i*17-8,70,-43+i*17+8,70,-43+i*17,70-v)}
    line('#5e3a10',10,-62,74,62,68);line('#7a4a18',10,-62,68,62,74);el(0,-8,54,44,o.st>0?'#3a221a':'#7a4632');el(0,-46,44,9,'#5e3222');el(0,-50,46,8,'#a8643f');el(0,-57,8,7,'#a8643f');
    for(let i=0;i<4;i++){const k=(t*(.5+o.h/110)+i/4)%1;g.globalAlpha=(1-k)*.7;el(-27+i*18+Math.sin(t*3+i)*5,-62-k*30,6+k*9,6+k*9,o.st>0?'#23130a':'#fff');g.globalAlpha=1}});
  const bx=W*.8,bw=W*.13,by=H*.07,bh=H*.86,Y=v=>by+bh*(1-v/100);g.fillStyle='#23130a';g.fillRect(bx-bw*.62,by-bw*.12,bw*1.24,bh+bw*.24);g.fillStyle='#f3e3bd';g.fillRect(bx-bw/2,by,bw,bh);
  g.fillStyle='#35b34a';g.fillRect(bx-bw/2,Y(o.hi),bw,Y(o.lo)-Y(o.hi));line('#fff',W*.03,bx-bw*.8,Y(o.h),bx+bw*.8,Y(o.h));line('#d92b20',W*.018,bx-bw*.8,Y(o.h),bx+bw*.8,Y(o.h));
  txt('Chín '+Math.floor(o.cook)+'%',cx,H*.13,H*.1,'#fff')}
/* hình vẽ của các trò mới */
function rat(t){line('#8a6d78',5,-26,2,-44,-4+Math.sin(t)*6,-58,4);el(0,0,28,15,'#8d8391');el(26,-5,13,10,'#8d8391');el(20,-15,7,7,'#c9a3ad');el(38,-4,3,3,INK);el(29,-8,2.5,2.5,INK);line(INK,4,-12,13,-12+Math.sin(t)*6,20);line(INK,4,12,13,12-Math.sin(t)*6,20)}
function mouse(hit){el(-27,-24,17,17,'#8d8391');el(27,-24,17,17,'#8d8391');el(-27,-24,10,10,'#e0aab4');el(27,-24,10,10,'#e0aab4');el(0,8,36,34,'#8d8391');el(0,20,20,15,'#cfc6d2');el(0,13,6,5,'#e0566b');
  if(hit)for(const s of[-1,1]){line(INK,5,s*14-6,-6,s*14+6,6);line(INK,5,s*14+6,-6,s*14-6,6)}else{el(-14,0,5,6,INK);el(14,0,5,6,INK)}
  poly('#fff',-6,27,6,27,5,36,-5,36);for(const s of[-1,1]){line(INK,2,s*14,18,s*38,13);line(INK,2,s*14,22,s*38,25)}}
function hen(){for(const x of[-10,0,10])el(x,-34,8,10,'#d92b20');el(0,8,34,36,'#fff');el(-13,-4,5,6,INK);el(13,-4,5,6,INK);poly('#f59a00',-10,8,10,8,0,24);el(0,29,6,9,'#d92b20');el(-30,20,9,16,'#e9e4dc');el(30,20,9,16,'#e9e4dc')}
function sign(k){if(k===0){g.save();g.rotate(.6);line('#a8682a',13,0,-10,0,46);g.fillStyle='#5d5763';g.fillRect(-32,-40,64,32);g.fillStyle='#8d8391';g.fillRect(-32,-40,64,10);g.restore()}
  else if(k===1){line('#8d9aa8',11,-22,-44,14,16);line('#b9c4cf',11,22,-44,-14,16);g.lineWidth=10;g.strokeStyle='#d92b20';for(const s of[-1,1]){g.beginPath();g.ellipse(s*20,31,14,14,0,0,7);g.stroke()}el(0,-7,5,5,INK)}
  else{poly('#d9a765',-30,-26,30,-26,36,46,-36,46);poly('#b9853f',-30,-26,30,-26,24,-44,16,-34,8,-44,0,-34,-8,-44,-16,-34,-24,-44);line('#8a5a1e',4,-14,4,14,4)}}
function chief(t){line(INK,8,-6,-14,-7,2);line(INK,8,6,-14,7,2);poly('#8a2a86',-19,-8,-12,-46,12,-46,19,-8);line('#ffc928',4,0,-44,0,-10);el(0,-57,13,13,'#f2bd8d');poly('#fff',-9,-52,9,-52,0,-26);line('#fff',4,-9,-53,9,-53);el(-5,-59,1.8,2,INK);el(5,-59,1.8,2,INK);el(0,-68,16,7,INK);el(0,-71,11,6,'#33264a');line('#f2bd8d',7,12,-40,24,-46+Math.sin(t*6)*3)}
function pot(t,on){for(let i=0;i<7;i++){const h=on?26+12*Math.sin(t*9+i*2):10;poly('#ff7a1a',-54+i*18-11,66,-54+i*18+11,66,-54+i*18,66-h);poly('#ffd23b',-54+i*18-6,66,-54+i*18+6,66,-54+i*18,66-h*.6)}
  line('#6b3f1d',11,-66,72,66,66);line('#6b3f1d',11,-66,66,66,72);
  for(const x of[-30,0,30]){g.fillStyle='#2f7a2b';g.fillRect(x-14,-50+Math.sin(t*3+x)*3,28,26);g.fillStyle='#e8dcc0';g.fillRect(x-2,-50+Math.sin(t*3+x)*3,4,26)}
  g.fillStyle='#4b4650';g.fillRect(-62,-32,124,76);el(0,44,62,9,'#4b4650');g.fillStyle='#6b6470';g.fillRect(-68,-36,136,12);el(-72,-8,8,13,'#6b6470');el(72,-8,8,13,'#6b6470');
  if(on)for(let i=0;i<5;i++){const k=(t*.45+i/5)%1;g.globalAlpha=(1-k)*.55;el(-40+i*20+Math.sin(t*2+i)*8,-58-k*46,8+k*13,8+k*13,'#fff');g.globalAlpha=1}}
function rice(x,y,s){at(x,y,s,()=>{el(0,12,46,9,'#a8772a');poly('#f6c945',-44,10,0,-62,44,10);poly('#ffe08a',-20,10,0,-62,14,10);line('#a8682a',6,0,-60,0,-82)})}
/* thẻ giới thiệu "đây là bạn" */
function card(t){const p=S.ps[0];if(!p)return;const s=H/160,y=H*.82;halo(W/2,y,s,t);at(W/2,y,s,()=>S.game==='duck'&&S.phase==='intro'?(g.translate(0,-14),duck(COL[p[2]],t*5)):man(COL[p[2]],t*8,0));tag(p,W/2,y-84*s,t)}
const PIC={mouse:()=>mouse(0),hit:()=>mouse(1),hen,s0:()=>sign(0),s1:()=>sign(1),s2:()=>sign(2)};
return{board(k,...a){W=cv.width;H=cv.height;({boat:boatBoard,con:conBoard,paint:paintBoard})[k](...a)},sapBoard(...a){W=cv.width;H=cv.height;sapBoard(...a)},comBoard(...a){W=cv.width;H=cv.height;comBoard(...a)},icon(k){const o=document.createElement('canvas');o.width=o.height=220;return makeScene(o).pic(k)},pic(k){g.translate(110,110);g.scale(2,2);PIC[k]();return cv.toDataURL()},clear(){A.clear();redA=0;posA=0;bA=[0,0]},draw(s,t,id){S=s;me=id;phone=id!==undefined;z=phone?1.35:1;W=cv.width;H=cv.height;g.clearRect(0,0,W,H);scene(t)}};
}
