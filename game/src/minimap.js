// Synchronized circular contour minimap (with oasis, lakes, villages & lighthouses) & full Atlas.
import { LIGHTHOUSES, ROAD_EDGES, ROAD_NODES, THERMAL_VENTS, VILLAGES, WATER_LEVEL, WORLD_HALF, WORLD_SIZE } from './config.js';

export function createMapRenderer(terrain,wd,miniCv,atlasCv,onSelect){
  const mCtx=miniCv.getContext('2d'),nMap=new Map(ROAD_NODES.map((n)=>[n.id,n])),sz=300,bk=document.createElement('canvas');
  bk.width=bk.height=sz;const bCtx=bk.getContext('2d'),img=bCtx.createImageData(sz,sz),d=img.data;
  for(let py=0;py<sz;py++){const wz=((py/(sz-1))-0.5)*WORLD_SIZE;for(let px=0;px<sz;px++){
    const wx=((px/(sz-1))-0.5)*WORLD_SIZE,h=terrain.groundHeight(wx,wz),i=(py*sz+px)*4;
    if(h<WATER_LEVEL){const oa=terrain.oasisProximity(wx,wz),s=wx<terrain.baseSeamX(wz),[r,g,b]=oa.kind==='oasis'&&oa.normDist<1.3?[28,196,166]:s?[196,116,52]:[26,128,182];d[i]=r;d[i+1]=g;d[i+2]=b;d[i+3]=255;}
    else{const[r,g,b]=terrain.terrainColor(wx,wz,h,0.14),c=(Math.abs(((h%6)+6)%6-3)>2.74?0.8:1)*268;d[i]=Math.min(255,Math.round(r*c));d[i+1]=Math.min(255,Math.round(g*c));d[i+2]=Math.min(255,Math.round(b*c));d[i+3]=255;}
  }}
  bCtx.putImageData(img,0,0);const w2b=(x,z)=>[((x+WORLD_HALF)/WORLD_SIZE)*sz,((z+WORLD_HALF)/WORLD_SIZE)*sz];
  bCtx.save();bCtx.lineCap='round';
  for(const e of ROAD_EDGES){const a=nMap.get(e.a),b=nMap.get(e.b),[ax,ay]=w2b(a.x,a.z),[bx,by]=w2b(b.x,b.z);bCtx.strokeStyle=e.kind==='bridge'?'rgba(255,226,132,.95)':'rgba(235,240,250,.52)';bCtx.lineWidth=e.kind==='bridge'?3.2:1.9;bCtx.beginPath();bCtx.moveTo(ax,ay);bCtx.lineTo(bx,by);bCtx.stroke();}
  bCtx.strokeStyle='rgba(255,246,184,.92)';bCtx.lineWidth=1.9;bCtx.setLineDash([5,4]);bCtx.beginPath();
  for(let z=-WORLD_HALF;z<=WORLD_HALF;z+=20){const[sx,sy]=w2b(terrain.baseSeamX(z),z);z===-WORLD_HALF?bCtx.moveTo(sx,sy):bCtx.lineTo(sx,sy);}
  bCtx.stroke();bCtx.setLineDash([]);
  for(const v of VILLAGES){const[vx,vy]=w2b(v.x,v.z);bCtx.fillStyle='#ffe299';bCtx.fillRect(vx-2.2,vy-2.2,4.4,4.4);}
  for(const l of LIGHTHOUSES){const[lx,ly]=w2b(l.x,l.z);bCtx.fillStyle=l.zone==='sun'?'#ff9d3b':'#58f2ff';bCtx.beginPath();bCtx.arc(lx,ly,2.3,0,6.283);bCtx.fill();}
  bCtx.restore();

  const drawPin=(ctx,x,y,lm,act,big)=>{
    const r=big?7.6:4.8;ctx.save();ctx.translate(x,y);
    if(act){ctx.strokeStyle='#ffe580';ctx.lineWidth=big?2.4:1.8;ctx.beginPath();ctx.arc(0,0,r+(big?4.4:3),0,6.283);ctx.stroke();}
    ctx.fillStyle=lm.calibrated?'#56f59a':lm.color;ctx.strokeStyle='#0c1320';ctx.lineWidth=1.5;ctx.beginPath();
    if(lm.isFinalGate){ctx.moveTo(0,-r*1.25);ctx.lineTo(r*1.15,0);ctx.lineTo(0,r*1.25);ctx.lineTo(-r*1.15,0);ctx.closePath();}else if(lm.id==='outpost')ctx.rect(-r*0.85,-r*0.85,r*1.7,r*1.7);else ctx.arc(0,0,r,0,6.283);
    ctx.fill();ctx.stroke();if(lm.calibrated&&big){ctx.strokeStyle='#062014';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-3,0);ctx.lineTo(-0.7,2.6);ctx.lineTo(3.6,-2.6);ctx.stroke();}ctx.restore();
  };
  const drawArrow=(ctx,x,y,yaw,mode,sc=1)=>{ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(Math.cos(yaw),Math.sin(yaw)));ctx.fillStyle=mode==='rover'?'#45f0ff':mode==='glider'?'#ffe47a':'#fff';ctx.strokeStyle='#09101d';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(8.5*sc,0);ctx.lineTo(-5.8*sc,-5.2*sc);ctx.lineTo(-3*sc,0);ctx.lineTo(-5.8*sc,5.2*sc);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();};

  function renderMinimap(state,sum){
    const w=miniCv.width,cx=w*0.5,rad=w*0.48,pos=state.mode==='rover'?state.rover:state.player,sc=w/760,toM=(x,z)=>[cx+(x-pos.x)*sc,cx+(z-pos.z)*sc];
    mCtx.clearRect(0,0,w,w);mCtx.save();mCtx.beginPath();mCtx.arc(cx,cx,rad,0,6.283);mCtx.clip();mCtx.fillStyle='#0b1220';mCtx.fillRect(0,0,w,w);
    const[tx,ty]=toM(-WORLD_HALF,-WORLD_HALF);mCtx.drawImage(bk,tx,ty,WORLD_SIZE*sc,WORLD_SIZE*sc);
    mCtx.strokeStyle='rgba(255,255,255,.16)';mCtx.lineWidth=1;mCtx.beginPath();mCtx.arc(cx,cx,rad*0.52,0,6.283);mCtx.stroke();
    if(sum.route?.samples.length>1){mCtx.save();mCtx.strokeStyle='#ffd55e';mCtx.lineWidth=3.2;mCtx.lineCap=mCtx.lineJoin='round';mCtx.shadowColor='#ffa826';mCtx.shadowBlur=7;mCtx.beginPath();sum.route.samples.forEach((p,i)=>{const[mx,my]=toM(p.x,p.z);i?mCtx.lineTo(mx,my):mCtx.moveTo(mx,my);});mCtx.stroke();mCtx.restore();}
    for(const v of THERMAL_VENTS){const[vx,vy]=toM(v.x,v.z);mCtx.strokeStyle=v.zone==='sun'?'rgba(255,204,84,.75)':'rgba(90,242,255,.75)';mCtx.lineWidth=1.4;mCtx.beginPath();mCtx.arc(vx,vy,3.6,0,6.283);mCtx.stroke();}
    for(const lm of wd.landmarks){let[lx,ly]=toM(lm.x,lm.z),act=sum.activeTarget?.id===lm.id,dd=Math.hypot(lx-cx,ly-cx);if(dd>rad-10){if(!act)continue;lx=cx+((lx-cx)/dd)*(rad-10);ly=cx+((ly-cx)/dd)*(rad-10);}drawPin(mCtx,lx,ly,lm,act,false);}
    if(state.mode!=='rover'){const[rx,ry]=toM(state.rover.x,state.rover.z);mCtx.fillStyle='#45f0ff';mCtx.strokeStyle='#09111f';mCtx.lineWidth=1.4;mCtx.fillRect(rx-4,ry-4,8,8);mCtx.strokeRect(rx-4,ry-4,8,8);}
    drawArrow(mCtx,cx,cx,pos.yaw,state.mode,1);mCtx.restore();
    mCtx.lineWidth=3.2;mCtx.strokeStyle='#ffbe47';mCtx.beginPath();mCtx.arc(cx,cx,rad,Math.PI*0.5,Math.PI*1.5);mCtx.stroke();mCtx.strokeStyle='#45f0ff';mCtx.beginPath();mCtx.arc(cx,cx,rad,-Math.PI*0.5,Math.PI*0.5);mCtx.stroke();
    mCtx.fillStyle='#0c1322';mCtx.beginPath();mCtx.arc(cx,10,9.5,0,6.283);mCtx.fill();mCtx.strokeStyle='#ffcf66';mCtx.lineWidth=1.5;mCtx.stroke();mCtx.fillStyle='#ffde82';mCtx.font='900 10px system-ui';mCtx.textAlign='center';mCtx.fillText('N',cx,13.5);
  }
  function renderAtlasTo(cv,state,sum,cmp=false){
    const ctx=cv.getContext('2d'),w=cv.width,pad=cmp?10:16,mw=w-pad*2,toA=(x,z)=>[pad+((x+WORLD_HALF)/WORLD_SIZE)*mw,pad+((z+WORLD_HALF)/WORLD_SIZE)*mw];
    ctx.clearRect(0,0,w,w);ctx.fillStyle='#0a101c';ctx.fillRect(0,0,w,w);ctx.drawImage(bk,pad,pad,mw,mw);
    ctx.save();ctx.font=cmp?'800 9px system-ui':'800 10.5px system-ui';const bL=cmp?120:210,bR=cmp?132:220;ctx.fillStyle='rgba(10,16,28,.86)';ctx.fillRect(pad+6,pad+6,bL,18);ctx.fillRect(w-pad-bR-6,pad+6,bR,18);
    ctx.fillStyle='#ffd57a';ctx.textAlign='left';ctx.fillText(cmp?'SUNWARD TERRACES':'SUNWARD TERRACES · OASIS',pad+11,pad+18);ctx.fillStyle='#7bf2ff';ctx.textAlign='right';ctx.fillText(cmp?'AURORA GLACIER':'AURORA FROST · ICE TOWERS',w-pad-11,pad+18);ctx.restore();
    const gate=wd.landmarks.find((l)=>l.isFinalGate),[gx,gy]=toA(gate.x,gate.z);
    for(const lm of wd.landmarks)if(lm.calibratable&&lm.calibrated){const[lx,ly]=toA(lm.x,lm.z);ctx.save();ctx.strokeStyle=lm.zone==='sun'?'rgba(255,204,88,.82)':'rgba(84,244,255,.82)';ctx.lineWidth=cmp?2.2:2.6;ctx.setLineDash([5,4]);ctx.beginPath();ctx.moveTo(lx,ly);ctx.lineTo(gx,gy);ctx.stroke();ctx.restore();}
    if(sum.route?.samples.length>1){ctx.save();ctx.strokeStyle='#ffcf52';ctx.lineWidth=cmp?3.2:4.2;ctx.lineCap=ctx.lineJoin='round';ctx.shadowColor='#ffa62b';ctx.shadowBlur=9;ctx.beginPath();sum.route.samples.forEach((p,i)=>{const[ax,ay]=toA(p.x,p.z);i?ctx.lineTo(ax,ay):ctx.moveTo(ax,ay);});ctx.stroke();ctx.restore();}
    const cn={outpost:'OUTPOST',viaduct:'VIADUCT',conservatory:'DOME',prism_arch:'PRISM',helio_tower:'HELIO',zenith_dish:'ZENITH',convergence:'CONVERGENCE'};
    ctx.font=cmp?'800 8.5px system-ui':'700 11px system-ui';ctx.textAlign='center';
    for(const lm of wd.landmarks){
      const[lx,ly]=toA(lm.x,lm.z),act=sum.activeTarget?.id===lm.id;drawPin(ctx,lx,ly,lm,act,!cmp);
      const lbl=(cmp?cn[lm.id]||lm.shortName:lm.shortName)+(lm.calibrated?' ✓':''),tw=ctx.measureText(lbl).width+(cmp?6:8);let ox=0,oy=cmp?-12:-15;
      if(cmp){if(lm.id==='viaduct'||lm.id==='outpost')oy=17;else if(lm.id==='conservatory'||lm.id==='helio_tower')ox=-16;else if(lm.id==='prism_arch'||lm.id==='zenith_dish')ox=16;}else if(lm.id==='convergence')oy=22;
      ctx.fillStyle=act?'rgba(255,200,72,.94)':'rgba(10,17,30,.88)';ctx.fillRect(lx+ox-tw*0.5,ly+oy-8.5,tw,cmp?12.5:14);ctx.fillStyle=act?'#0a101b':'#f2f5fb';ctx.fillText(lbl,lx+ox,ly+oy+1);
    }
    const pos=state.mode==='rover'?state.rover:state.player,[px,py]=toA(pos.x,pos.z);drawArrow(ctx,px,py,pos.yaw,state.mode,cmp?1:1.25);
  }
  atlasCv.addEventListener('click',(ev)=>{
    const r=atlasCv.getBoundingClientRect(),pad=16,wx=((((ev.clientX-r.left)/r.width)*atlasCv.width-pad)/(atlasCv.width-pad*2))*WORLD_SIZE-WORLD_HALF,wz=((((ev.clientY-r.top)/r.height)*atlasCv.height-pad)/(atlasCv.height-pad*2))*WORLD_SIZE-WORLD_HALF;
    let best=null,bd=115;for(const lm of wd.landmarks){const dd=Math.hypot(lm.x-wx,lm.z-wz);if(dd<bd){bd=dd;best=lm;}}if(best&&onSelect)onSelect(best.id);
  });
  return{renderMinimap,renderAtlas:(s,sum)=>renderAtlasTo(atlasCv,s,sum,false),renderAtlasTo};
}
