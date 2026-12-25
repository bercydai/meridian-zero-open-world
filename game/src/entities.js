// Outlined Explorer with flowing scarf, Thermal Glider with tapered wingtip ribbons & Strider Sail-Rover.
import * as THREE from 'three';
import { addToonOutline, createGlowTexture } from './textures.js';

const {Group,Mesh,BoxGeometry:Box,CylinderGeometry:Cyl,ConeGeometry:Con,SphereGeometry:Sph,TorusGeometry:Tor,RingGeometry:Rng,BufferGeometry:BG,BufferAttribute:BA,Points,PointsMaterial:PM,MeshStandardMaterial:SM,MeshBasicMaterial:BM,DoubleSide:DS,AdditiveBlending:AB,Shape,ShapeGeometry}=THREE;
const {PI,sin,cos,abs,min,max,hypot}=Math;
const P=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,sh=0,out=0)=>{const o=new Mesh(g,m);o.position.set(x,y,z);if(rx||ry||rz)o.rotation.set(rx,ry,rz);if(sh)o.castShadow=true;if(out)addToonOutline(o,out);return o;};

function createWingRibbon(scene,col,maxPts=28){
  const pts=[],pos=new Float32Array(maxPts*6),idx=[];for(let i=0;i<maxPts-1;i++){const b=i*2;idx.push(b,b+1,b+2,b+1,b+3,b+2);}
  const geo=new BG();geo.setAttribute('position',new BA(pos,3));geo.setIndex(idx);
  const mesh=new Mesh(geo,new BM({color:col,transparent:true,opacity:0.62,side:DS,blending:AB,depthWrite:false}));mesh.frustumCulled=false;scene.add(mesh);
  return{
    clear(){pts.length=0;mesh.visible=false;},
    push(x,y,z,rx,rz){
      pts.unshift({x,y,z,rx,rz});if(pts.length>maxPts)pts.pop();mesh.visible=pts.length>2;if(!mesh.visible)return;
      for(let i=0;i<maxPts;i++){const p=pts[min(i,pts.length-1)],t=max(0.02,(1-i/maxPts)*0.44),o=i*6;pos[o]=p.x-p.rx*t;pos[o+1]=p.y;pos[o+2]=p.z-p.rz*t;pos[o+3]=p.x+p.rx*t;pos[o+4]=p.y;pos[o+5]=p.z+p.rz*t;}
      geo.attributes.position.needsUpdate=true;
    },
  };
}

export function buildEntities(scene){
  const glowTex=createGlowTexture(),playerGroup=new Group(),body=new Group();playerGroup.add(body);scene.add(playerGroup);
  const coat=new SM({color:0x1e7485,roughness:0.5}),poncho=new SM({color:0x268999,roughness:0.48}),gold=new SM({color:0xffc84d,emissive:0x6b3a05,emissiveIntensity:0.32,roughness:0.32});
  const scM=new SM({color:0xf05232,emissive:0x661505,emissiveIntensity:0.28,roughness:0.48,side:DS}),hatM=new SM({color:0xeba342,roughness:0.5});
  const pkM=new SM({color:0x8f5932,roughness:0.7}),bts=new SM({color:0x2d3547,roughness:0.62}),sk=new SM({color:0xf4cca8,roughness:0.72});
  const wG=new SM({color:0xffc245,emissive:0xc26508,emissiveIntensity:0.68,side:DS,transparent:true,opacity:0.9}),wC=new SM({color:0x52f4ff,emissive:0x0e7ca3,emissiveIntensity:0.72,side:DS,transparent:true,opacity:0.9});

  body.add(
    P(new Cyl(0.36,0.58,1.08,10),coat,0,1.36,0,0,0,0,1,1.055),P(new Cyl(0.42,0.66,0.42,10),poncho,0,1.72,0,0,0,0,0,1.04),P(new Cyl(0.46,0.48,0.16,10),gold,0,1.18),
    P(new Sph(0.35,12,10),sk,0,2.18,0,0,0,0,1),P(new Cyl(0.84,0.9,0.11,16),hatM,0,2.4,0,0,0,0,1,1.04),P(new Cyl(0.44,0.46,0.14,12),scM,0,2.5),
    P(new Con(0.46,0.58,12),hatM,0,2.76,0,0,0,0,0,1.05),P(new Con(0.08,0.68,5),wC,0.36,2.78,-0.05,0,0,-0.55),
    P(new Box(0.68,0.78,0.38),pkM,0,1.54,-0.44,0,0,0,1,1.04),P(new Cyl(0.14,0.14,0.74,8),gold,0,1.98,-0.46,0,0,PI/2),P(new Sph(0.11,8,8),new BM({color:0x56f5ff}),0.22,1.62,-0.64));
  const scSegs=[];let sp=body;for(let s=0;s<3;s++){const sg=new Group();sg.position.set(s?0:-0.18,s?0:1.88,s?-0.62:-0.26);sg.add(P(new Box(0.28-s*0.04,0.06,0.66),scM,0,0,-0.32));sp.add(sg);scSegs.push(sg);sp=sg;}
  const lL=P(new Cyl(0.14,0.16,0.84,8),bts,-0.21,0.44,0,0,0,0,1),rL=P(new Cyl(0.14,0.16,0.84,8),bts,0.21,0.44,0,0,0,0,1),lA=P(new Cyl(0.11,0.12,0.72,8),coat,-0.52,1.46),rA=P(new Cyl(0.11,0.12,0.72,8),coat,0.52,1.46);
  const glider=new Group();glider.position.set(0,2.55,-0.1);glider.visible=false;
  glider.add(P(new Box(6.6,0.14,0.24),bts),P(new Box(3.25,0.06,1.68),wG,-1.66,0.04,-0.35,0,0.14,-0.08),P(new Box(3.25,0.06,1.68),wC,1.66,0.04,-0.35,0,-0.14,0.08),P(new Cyl(0.05,0.05,0.85,6),gold,-0.52,-0.45,0.05),P(new Cyl(0.05,0.05,0.85,6),gold,0.52,-0.45,0.05));
  body.add(lL,rL,lA,rA,glider);
  const pSh=P(new Rng(0.75,1.02,24),new BM({color:0xffe496,transparent:true,opacity:0.48,side:DS}),0,0.08,0,-PI/2);playerGroup.add(pSh);
  const lWR=createWingRibbon(scene,0xffd059,28),rWR=createWingRibbon(scene,0x5cf4ff,28);

  const roverGroup=new Group(),hull=new Group();roverGroup.add(hull);scene.add(roverGroup);
  const coral=new SM({color:0xeb5e2c,emissive:0x611905,emissiveIntensity:0.26,roughness:0.34,metalness:0.22}),pearl=new SM({color:0xf6f3ec,roughness:0.32,metalness:0.28});
  const slate=new SM({color:0x35455e,roughness:0.42,metalness:0.62}),gl=new SM({color:0x62f4ff,emissive:0x1586b0,emissiveIntensity:0.72,roughness:0.1,metalness:0.8,transparent:true,opacity:0.86});
  hull.add(
    P(new Box(2.55,0.84,4.95),coral,0,0.66,0,0,0,0,1,1.03),P(new Box(2.15,0.54,1.75),pearl,0,1.08,1.48,0.14,0,0,0,1.03),P(new Box(2.75,0.36,0.55),gold,0,0.52,2.55),
    P(new Box(2.05,0.82,0.22),gl,0,1.56,0.72,-0.35),P(new Box(1.65,0.62,1.35),slate,0,1.12,-0.35),P(new Cyl(0.64,0.64,0.42,14),slate,0,0.92,-2.62,PI/2,0,0,0,1.05),P(new Cyl(0.32,0.32,0.48,12),gold,0,0.92,-2.62,PI/2));
  const hRM=new BM({color:0x52f2ff,side:DS,transparent:true,opacity:0.86});
  const hRings=[[-1.58,1.55],[1.58,1.55],[-1.58,-1.45],[1.58,-1.45]].map(([rx,rz])=>{const r=P(new Rng(0.46,0.76,20),hRM,rx,0.04,rz,-PI/2);hull.add(P(new Cyl(0.58,0.66,0.56,14),slate,rx,0.42,rz,0,0,0,1,1.05),P(new Cyl(0.34,0.34,0.6,12),gold,rx,0.42,rz),r);return r;});

  const sail=new Group();sail.position.set(0,1.15,-1.25);hull.add(sail);
  const sh=new Shape();sh.moveTo(0,0.55);sh.lineTo(0,3.65);sh.lineTo(-2.25,0.62);sh.closePath();const sG=new ShapeGeometry(sh);sG.rotateY(PI/2);
  sail.add(P(new Cyl(0.08,0.11,3.7,8),pearl,0,1.85),P(new Cyl(0.06,0.06,2.3,6),gold,0,0.55,-1,PI/2),new Mesh(sG,new SM({color:0xff6e30,emissive:0x701e05,emissiveIntensity:0.36,side:DS,roughness:0.45})),P(new Tor(0.44,0.065,8,18),gold,0.03,1.6,-0.82,0,PI/2));

  const pM=new BM({color:0x52f3ff,transparent:true,opacity:0.86,blending:AB,depthWrite:false}),pC=new BM({color:0xffd262,transparent:true,opacity:0.94,blending:AB,depthWrite:false});
  const thrs=[-0.72,0.72].map((sx)=>{const o=P(new Con(0.34,2.6,10),pM,sx,0.56,-3.9,-PI/2),i=P(new Con(0.16,1.7,8),pC,sx,0.56,-3.45,-PI/2);hull.add(P(new Cyl(0.28,0.36,0.44,10),slate,sx,0.56,-2.55,PI/2),o,i,P(new Sph(0.22,8,8),new BM({color:0xfff4c4}),sx,0.82,2.52));return{o,i};});
  const rHalo=P(new Rng(2.1,2.65,32),new BM({color:0x52f2ff,transparent:true,opacity:0.52,side:DS}),0,0.14,0,-PI/2);roverGroup.add(rHalo);

  const tN=56,tPos=new Float32Array(tN*3),tGeo=new BG();tGeo.setAttribute('position',new BA(tPos,3));
  const tMat=new PM({color:0x62f4ff,size:1.5,map:glowTex,transparent:true,opacity:0,blending:AB,depthWrite:false});scene.add(new Points(tGeo,tMat));let tH=0;

  return{
    playerGroup,roverGroup,
    clearTrail(){tPos.fill(0);tGeo.attributes.position.needsUpdate=true;tMat.opacity=0;lWR.clear();rWR.clear();},
    update(state,dt,el,terrain){
      const{player:p,rover:r,mode:m,thermal:th}=state,sE=m==='foot'||m==='glider';playerGroup.visible=sE;glider.visible=m==='glider';
      if(sE){
        playerGroup.position.set(p.x,p.y,p.z);playerGroup.rotation.y=p.yaw;
        const gy=terrain.surfaceHeight(p.x,p.z);pSh.position.y=-(p.y-gy)+0.08;pSh.material.opacity=max(0.12,0.48-(p.y-gy)*0.012);
        if(m==='glider'){body.rotation.set(0.34,0,-p.gliderBank*0.38);lA.rotation.x=rA.rotation.x=-2.6;lL.rotation.x=0.35;rL.rotation.x=0.22;const rx=cos(p.yaw),rz=-sin(p.yaw);lWR.push(p.x-rx*3.15,p.y+2.55,p.z-rz*3.15,rx,rz);rWR.push(p.x+rx*3.15,p.y+2.55,p.z+rz*3.15,rx,rz);}
        else{lWR.clear();rWR.clear();body.rotation.set(0,0,0);const sr=min(1,hypot(p.vx,p.vz)/14),st=sin(el*(9+sr*5))*sr;lL.rotation.x=st*0.68;rL.rotation.x=-st*0.68;lA.rotation.x=-st*0.55;rA.rotation.x=st*0.55;body.position.y=abs(st)*0.12;}
        const amp=m==='glider'?0.32:0.16+min(0.25,p.speed*0.015);scSegs.forEach((sg,s)=>{sg.rotation.y=sin(el*6.2-s*0.9)*amp+(s?0:-0.35);sg.rotation.x=0.08+cos(el*5-s*0.8)*0.08;});
      }else{lWR.clear();rWR.clear();}
      const rGy=terrain.surfaceHeight(r.x,r.z);roverGroup.position.set(r.x,rGy,r.z);roverGroup.rotation.y=r.yaw;
      hull.position.y=max(0.55,r.y-rGy)+sin(el*3.6)*0.14;hull.rotation.set(r.pitchTilt,0,-r.steerBank*0.22);sail.rotation.y=sin(el*2.8)*0.12-r.steerBank*0.25+(m==='foot'?0.55:0.12);
      const spd=abs(r.speed),fS=(0.32+min(1.65,spd/34))*(r.boosting||th.overdriveTimer>0?1.85:1),col=th.overdriveTimer>0?0xffcb57:0x52f3ff;
      pM.color.setHex(col);hRM.color.setHex(col);rHalo.material.color.setHex(col);
      for(const t of thrs){t.o.scale.set(1,fS,1);t.o.position.z=-2.55-fS*1.1;t.i.scale.set(1,fS*0.85,1);t.i.position.z=-2.55-fS*0.7;}
      for(const hr of hRings){const s=0.92+sin(el*8)*0.1;hr.scale.set(s,s,1);}
      if(m==='rover'&&spd>12){
        const rx=cos(r.yaw),rz=-sin(r.yaw),bx=r.x-sin(r.yaw)*3.4,bz=r.z-cos(r.yaw)*3.4;
        for(const sd of[-0.72,0.72]){tPos[tH*3]=bx+rx*sd;tPos[tH*3+1]=r.y+0.62;tPos[tH*3+2]=bz+rz*sd;tH=(tH+1)%tN;}
        tGeo.attributes.position.needsUpdate=true;tMat.opacity=min(0.65,spd/54);tMat.color.setHex(th.overdriveTimer>0?0xffcf60:0x5cf2ff);
      }else tMat.opacity=max(0,tMat.opacity-dt*1.8);
    },
  };
}
