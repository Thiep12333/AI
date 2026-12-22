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
    labels(l,best,58,u);self(l,t,u*2.5*z,58,a=>duck(COL[a[2]],t*5))}
  else if(S.phase==='play'&&S.game==='buff'){
    redA+=((S.red?1:0)-redA)*.2;
    hills(S.red?'#f2674a':'#9adcf0',S.red?'#8c4a24':'#5fae3d',S.red?'#d9a441':'#a9d25a',H*.3);bamboo(W*.04,H*.32,H*.2);
    const x0=W*.05,x1=W*.78;line('#fff',8*u,x1,H*.32,x1,H);
    at(W*.89,H*.62,u*1.55*(1+.05*redA*Math.sin(t*20)),()=>buffalo(t));
    const l=lanes(),n=l.length;
    l.forEach((p,i)=>{const a=glide(p),f=n>1?i/(n-1):.5,y=H*(.4+.55*f),s=z*u*(n>50?.75:n>20?1:1.35)*(.8+.35*f),x=x0+(x1-x0)*a.x-(p[5]?0:8*u);a.X=x;a.y=y;a.s=s;if(p[0]!==me)at(x,y,s,()=>man(COL[p[2]],a.v>.0004?t*16+i:0,p[7]&&S.red?1.35:0))});
    labels(l,top(l),82,u);self(l,t,u*2.3*z,82,p=>man(COL[p[2]],A.get(p[0]).v>.0004?t*16:0,p[7]&&S.red?1.35:0));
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
    if(mine){const[x,p,k]=mine,s=u*3.4;halo(x,y+26*u,s,t);at(x,y+26*u,s,()=>{man(COL[k],t*9,.34);line('#f2bd8d',7,4,-38,-20,-34)},k===0);tag(p,x,y+26*u-84*s,t)}}
  else if(phone&&S.phase==='play'&&S.game==='quiz')crowd(t,u);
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
/* nhân vật của tôi: to, có vòng sáng, bảng tên và mũi tên */
function halo(x,y,s,t){const k=1+.12*Math.sin(t*6);el(x,y+4*s,46*s*k,17*s*k,'#fff');el(x,y+4*s,38*s*k,13*s*k,'#ffe600')}
function tag(p,x,y,t){const f=Math.max(26,Math.min(W*.058,H*.1)),b=Math.abs(Math.sin(t*4))*f*.25;g.font=`800 ${f}px Baloo,sans-serif`;
  const w=g.measureText(p[1]).width+f*1.1,h=f*1.35,X=Math.max(w/2+6,Math.min(W-w/2-6,x)),Y=Math.max(h+6,y-b-f*.55);
  g.lineWidth=f*.22;g.strokeStyle='#fff';g.lineJoin='round';g.fillStyle=COL[p[2]];g.beginPath();
  g.roundRect?g.roundRect(X-w/2,Y-h,w,h,h*.32):g.rect(X-w/2,Y-h,w,h);g.stroke();g.fill();
  const ax=Math.max(X-w/2+f,Math.min(X+w/2-f,x));g.beginPath();g.moveTo(ax-f*.42,Y-1);g.lineTo(ax+f*.42,Y-1);g.lineTo(ax,Y+f*.55);g.closePath();g.fill();
  g.textAlign='center';g.fillStyle='#fff';g.fillText(p[1],X,Y-h*.27)}
function self(l,t,s,h,f){const p=l.find(p=>p[0]===me);if(!p)return;const a=A.get(me);halo(a.X,a.y,s,t);at(a.X,a.y,s,()=>f(p));tag(p,a.X,a.y-h*s,t)}
/* Ai sống sót: cả làng đứng, ai bị loại thì ngã */
function crowd(t,u){g.fillStyle='#8fd14a';g.fillRect(0,0,W,H);const l=S.ps.filter(p=>p[6]),n=l.length||1,c=Math.max(4,Math.ceil(Math.sqrt(n*W/H*.62))),r=Math.ceil(n/c),s=Math.min(W/c/46,H*.72/r/50,H/170);let m;
  l.forEach((p,i)=>{const x=W*(.05+.9*((i%c)+.5)/c),y=H*(.3+.64*((i/c|0)+.7)/r);if(p[0]===me){m=[p,x,y];return}g.globalAlpha=p[9]?1:.32;at(x,y,s,()=>man(COL[p[2]],p[9]&&p[10]?t*12+i:0,p[9]?0:1.45));g.globalAlpha=1});
  if(m){const[p,x,y]=m,k=Math.max(s*2,H/190);halo(x,y,k,t);at(x,y,k,()=>man(COL[p[2]],p[9]&&p[10]?t*12:0,p[9]?0:1.45));tag(p,x,y-(p[9]?82:34)*k,t)}}
/* thẻ giới thiệu "đây là bạn" */
function card(t){const p=S.ps[0];if(!p)return;const s=H/150,y=H*.86;halo(W/2,y,s,t);at(W/2,y,s,()=>S.game==='duck'&&S.phase==='intro'?(g.translate(0,-14),duck(COL[p[2]],t*5)):man(COL[p[2]],t*8,0));tag(p,W/2,y-84*s,t)}
return{clear(){A.clear();redA=0;posA=0},draw(s,t,id){S=s;me=id;phone=id!==undefined;z=phone?1.35:1;W=cv.width;H=cv.height;g.clearRect(0,0,W,H);scene(t)}};
}
