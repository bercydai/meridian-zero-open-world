// Meridian Zero entry: WebGL2 renderer, tri-modal camera, creatures & banners, branching NPC dialogue & playtest hooks.
import * as THREE from 'three';
import { DEFAULT_SEED } from './config.js';
import { createTerrain } from './terrain.js';
import { generateWorldData } from './world-data.js';
import { createNavigator } from './navigation.js';
import { buildWorldEnvironment } from './scene-world.js';
import { buildAmbientLife } from './ambient.js';
import { buildCreaturesAndBanners } from './creatures.js';
import { buildSettlement } from './settlement.js';
import { buildLandmarksAndRoutes } from './scene-landmarks.js';
import { buildEntities } from './entities.js';
import { createPhysicsState, recallRoverNearby, stepPhysics, toggleGliderMode, toggleVehicleMode } from './physics.js';
import { createQuestManager } from './quests.js';
import { createMapRenderer } from './minimap.js';
import { createAudioEngine } from './audio.js';
import { createHudController } from './hud.js';

const readSeed=()=>{const s=Number(new URLSearchParams(window.location.search).get('seed'));return Number.isInteger(s)&&s>0?s:DEFAULT_SEED;};

function bootGame(initSeed){
  const cv=document.getElementById('viewport'),ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
  ren.setPixelRatio(Math.min(window.devicePixelRatio||1,2));ren.setSize(window.innerWidth,window.innerHeight);
  ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.toneMappingExposure=1.15;
  const cam=new THREE.PerspectiveCamera(58,window.innerWidth/window.innerHeight,0.4,2400),audio=createAudioEngine();
  let sc,tr,wd,nav,env,amb,crt,set,lmV,ent,st,qs,mapR,hud,cY=0,cP=0.14,cZ=1,drg=false,lx=0,ly=0,el=0,rAcc=0;
  const cPos=new THREE.Vector3(),cLk=new THREE.Vector3(),keys=new Set(),inp={forward:false,backward:false,left:false,right:false,boost:false,jump:false};
  const syncK=()=>{inp.forward=keys.has('KeyW')||keys.has('ArrowUp');inp.backward=keys.has('KeyS')||keys.has('ArrowDown');inp.left=keys.has('KeyA')||keys.has('ArrowLeft');inp.right=keys.has('KeyD')||keys.has('ArrowRight');inp.boost=keys.has('ShiftLeft')||keys.has('ShiftRight');inp.jump=keys.has('Space');};
  const chooseOpt=(i)=>{const r=qs.selectDialogOption(i,st,tr,audio);if(r?.routeChanged)lmV.updateRouteVisual(qs.getSummary(st).route);return r;};
  const actPos=()=>st.mode==='rover'?st.rover:st.player;

  function rebuildWorld(seed){
    sc=new THREE.Scene();tr=createTerrain(seed);wd=generateWorldData(tr,seed);nav=createNavigator(tr);
    env=buildWorldEnvironment(sc,tr,wd);amb=buildAmbientLife(sc,tr,seed);crt=buildCreaturesAndBanners(sc,tr);set=buildSettlement(sc,tr);lmV=buildLandmarksAndRoutes(sc,tr,wd);ent=buildEntities(sc);
    st=createPhysicsState(tr);qs=createQuestManager(wd,nav);
    lmV.updateRouteVisual(qs.setTarget('viaduct',st.player,'fastest'));lmV.syncWorldStates(wd);
    mapR=createMapRenderer(tr,wd,document.getElementById('minimap-canvas'),document.getElementById('atlas-canvas'),(id)=>{lmV.updateRouteVisual(qs.setTarget(id,actPos()));audio.playPing();});
    hud=createHudController(wd,{
      onSelectLandmark:(id)=>{lmV.updateRouteVisual(qs.setTarget(id,actPos()));audio.playPing();},
      onRoutePref:(p)=>{lmV.updateRouteVisual(qs.setRoutePreference(p,actPos()));audio.playPing();},
      onInteract:()=>performAct(),onSelectDialogOption:(i)=>chooseOpt(i),onCloseDialog:()=>qs.closeDialog(),
      onToggleMute:()=>audio.toggleMute(),onNewSeed:()=>rebuildWorld(((seed*1664525+1013904223)>>>0)%8999999+1000000),
    });
    cY=0;cP=0.14;cZ=1;cPos.set(0.2,st.player.y+6.6,st.player.z+13.5);cLk.set(0,st.player.y+4.4,st.player.z-80);cam.position.copy(cPos);cam.lookAt(cLk);
  }
  function performAct(){
    audio.unlock();const res=qs.calibrateNearestLandmark(st,audio);
    if(res){lmV.syncWorldStates(wd);lmV.updateRouteVisual(qs.getSummary(st).route);return res;}
    return st.mode==='foot'?toggleVehicleMode(st,tr,audio):null;
  }

  window.addEventListener('keydown',(ev)=>{
    audio.unlock();if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Tab'].includes(ev.code))ev.preventDefault();
    keys.add(ev.code);syncK();if(ev.repeat)return;
    if(qs.isDialogOpen()){if(ev.code==='Digit1')chooseOpt(0);else if(ev.code==='Digit2')chooseOpt(1);else if(ev.code==='Digit3')chooseOpt(2);else if(ev.code==='Escape'||ev.code==='KeyF')qs.closeDialog();return;}
    if(ev.code==='KeyM'||ev.code==='Tab')hud.setAtlasOpen(!hud.isAtlasOpen());
    else if(ev.code==='Escape'&&hud.isAtlasOpen())hud.setAtlasOpen(false);
    else if(ev.code==='KeyE'||ev.code==='KeyV')toggleVehicleMode(st,tr,audio);
    else if(ev.code==='KeyG'||(ev.code==='Space'&&st.mode==='foot'&&!st.player.grounded))toggleGliderMode(st,tr,audio);
    else if(ev.code==='KeyF')performAct();
    else if(ev.code==='KeyQ'){lmV.updateRouteVisual(qs.cycleTarget(actPos()));audio.playPing();}
    else if(ev.code==='KeyR')recallRoverNearby(st,tr,audio);
    else if(ev.code==='KeyZ'){tr.setLibration(tr.getLibration()-12);audio.playPing();}
    else if(ev.code==='KeyC'){tr.setLibration(tr.getLibration()+12);audio.playPing();}
    else if(ev.code==='KeyX')audio.toggleMute();
  });
  window.addEventListener('keyup',(ev)=>{keys.delete(ev.code);syncK();});
  cv.addEventListener('mousedown',(ev)=>{audio.unlock();if(ev.button===0||ev.button===2){drg=true;lx=ev.clientX;ly=ev.clientY;}});
  window.addEventListener('mouseup',()=>{drg=false;});
  window.addEventListener('mousemove',(ev)=>{if(!drg)return;cY-=(ev.clientX-lx)*0.0052;cP=Math.max(0.06,Math.min(0.68,cP+(ev.clientY-ly)*0.0042));lx=ev.clientX;ly=ev.clientY;});
  cv.addEventListener('wheel',(ev)=>{cZ=Math.max(0.7,Math.min(1.65,cZ+ev.deltaY*0.0008));},{passive:true});
  cv.addEventListener('contextmenu',(ev)=>ev.preventDefault());
  window.addEventListener('resize',()=>{cam.aspect=window.innerWidth/window.innerHeight;cam.updateProjectionMatrix();ren.setSize(window.innerWidth,window.innerHeight);});

  function updateCam(dt,snap=false){
    const isR=st.mode==='rover',isG=st.mode==='glider',f=isR?st.rover:st.player;
    if((isR&&Math.abs(st.rover.speed)>4||isG)&&!drg){let d=(Math.PI-f.yaw-cY+Math.PI)%(Math.PI*2);if(d<0)d+=Math.PI*2;cY+=(d-Math.PI)*Math.min(1,2.8*dt);}
    const dist=(isG?16.5:isR?17.5:13)*cZ+(isR?Math.min(5.5,Math.abs(st.rover.speed)*0.065):0),h=(isG?6.2:isR?6.8:5.2)+Math.sin(cP)*dist*0.62;
    const ix=f.x+Math.sin(cY)*dist,iz=f.z+Math.cos(cY)*dist,iy=Math.max(tr.surfaceHeight(ix,iz)+2.4,f.y+h),la=isG?46:isR?34:26;
    const lx2=f.x-Math.sin(cY)*la,lz2=f.z-Math.cos(cY)*la,ly2=f.y+(isG?-2:isR?3.8:3.2);
    if(snap){cPos.set(ix,iy,iz);cLk.set(lx2,ly2,lz2);}else{const k=Math.min(1,7.5*dt);cPos.lerp(new THREE.Vector3(ix,iy,iz),k);cLk.lerp(new THREE.Vector3(lx2,ly2,lz2),k);}
    const fov=isG?66:isR?60+Math.min(10,Math.abs(st.rover.speed)*0.12)+(st.rover.boosting?5:0):58;
    if(Math.abs(cam.fov-fov)>0.05){cam.fov+=(fov-cam.fov)*Math.min(1,6*dt);cam.updateProjectionMatrix();}
    cam.position.copy(cPos);cam.lookAt(cLk);
  }
  function step(dt,snap=false){
    el+=dt;if(!hud.isAtlasOpen()&&!qs.isDialogOpen())stepPhysics(st,inp,cY,tr,dt,audio);
    if(qs.update(st,dt,audio))lmV.syncWorldStates(wd);
    if((rAcc+=dt)>=0.45){rAcc=0;lmV.updateRouteVisual(qs.refreshRoute(actPos()));}
    const f=actPos();env.update(dt,el,f);amb.update(dt,el);crt.update(dt,el);set.update(dt,el);lmV.update(dt,el);ent.update(st,dt,el,tr);
    audio.update(st,dt);updateCam(dt,snap);
    const sum=qs.getSummary(st);hud.update(st,sum,qs.getInteractPrompt(st),cY,mapR,tr.getLibration());
    mapR.renderMinimap(st,sum);if(hud.isAtlasOpen())mapR.renderAtlas(st,sum);ren.render(sc,cam);
  }

  rebuildWorld(initSeed);step(0.016,true);let last=performance.now();
  (function loop(now){requestAnimationFrame(loop);step(Math.min(0.05,Math.max(0.001,(now-last)/1000)),false);last=now;})(performance.now());

  window.__MERIDIAN_ZERO__={
    getState:()=>({mode:st.mode,player:{...st.player},rover:{...st.rover},thermal:{...st.thermal},stats:{...st.stats},summary:qs.getSummary(st),connectivity:wd.connectivity,atlasOpen:hud.isAtlasOpen(),dialogOpen:qs.isDialogOpen()}),
    getInternals:()=>({state:st,terrain:tr,worldData:wd,quests:qs,landmarkVisuals:lmV,entityVisuals:ent,hud,mapRenderer:mapR,keys,setCamera(y,p,z=1,cp=null,cl=null){cY=y;cP=p;cZ=z;if(cp&&cl){cPos.set(...cp);cLk.set(...cl);cam.position.copy(cPos);cam.lookAt(cLk);}else updateCam(0.016,true);},performAction:performAct,chooseNpcOption:chooseOpt,toggleMode:()=>toggleVehicleMode(st,tr,audio),toggleGlider:()=>toggleGliderMode(st,tr,audio),renderNow:()=>ren.render(sc,cam)}),
    stepFrames(n=1,dt=1/60){for(let i=0;i<n;i++)step(dt,false);},
  };
}
bootGame(readSeed());
