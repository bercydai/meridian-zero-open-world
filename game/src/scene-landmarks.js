// Monumental 3D landmarks, 5-arch Basalt Viaduct, luminous 3D route ribbon, sky beams, shrines & shards.
import * as THREE from 'three';
import { addToonOutline, createRoadDeckTexture, createStoneMasonryTexture } from './textures.js';

const {Group,Mesh,BoxGeometry:Box,CylinderGeometry:Cyl,ConeGeometry:Con,SphereGeometry:Sph,TorusGeometry:Tor,OctahedronGeometry:Oct,RingGeometry:Rng,BufferGeometry:BG,Float32BufferAttribute:F32,Line,LineBasicMaterial:LM,MeshStandardMaterial:SM,MeshBasicMaterial:BM,ShaderMaterial:ShM,DoubleSide:DS,AdditiveBlending:AB,Vector3:V3,Color}=THREE;
const {PI,sin,atan2,hypot,max,min}=Math;
const M=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{const s=new Mesh(g,m);s.position.set(x,y,z);if(rx||ry||rz)s.rotation.set(rx,ry,rz);return s;};
const makeBeam=(h,r,col,op=0.14)=>{const g=new Cyl(r*0.45,r,h,14,1,true);g.translate(0,h*0.5,0);return new Mesh(g,new BM({color:col,transparent:true,opacity:op,side:DS,depthWrite:false,blending:AB}));};

export function buildLandmarksAndRoutes(scene,terrain,worldData){
  const root=new Group();scene.add(root);
  const deckTex=createRoadDeckTexture(),stoneTex=createStoneMasonryTexture();
  const slate=new SM({color:0x42516c,roughness:0.45,metalness:0.58}),stone=new SM({color:0xd9c5a7,map:stoneTex,roughness:0.72}),roadDeck=new SM({color:0xd8dde8,map:deckTex,roughness:0.65,metalness:0.18}),warmS=new SM({color:0xde8b4c,map:stoneTex,roughness:0.7});
  const gold=new SM({color:0xffcb52,emissive:0xa6600d,emissiveIntensity:0.52,roughness:0.25,metalness:0.85}),cyan=new SM({color:0x62f2ff,emissive:0x1080a8,emissiveIntensity:0.62,roughness:0.2,metalness:0.78}),white=new SM({color:0xf0f4fa,roughness:0.36,metalness:0.32});
  const lmVis=new Map(),anim=[],convBeams=new Map();

  for(const lm of worldData.landmarks){
    const g=new Group();g.position.set(lm.x,lm.y,lm.z);root.add(g);
    const ac=lm.zone==='sun'?0xffb845:lm.zone==='night'?0x4ef2ff:0xffe8a3,ringM=new BM({color:ac,transparent:true,opacity:0.82,side:DS});
    if(lm.id==='outpost'){const pad=M(new Cyl(16,18.5,1.8,12),stone,0,-0.85);pad.receiveShadow=true;g.add(pad,M(new Rng(4.2,4.9,32),ringM,6.8,0.22,-25.6,-PI/2));}
    else if(lm.id==='viaduct'){
      const bg=new Group(),segs=26,z0=-32,z1=96;bg.position.set(0,-lm.y,0);g.add(bg);
      for(let i=0;i<segs;i++){
        const za=z0+((z1-z0)*i)/segs,zb=z0+((z1-z0)*(i+1))/segs,zm=(za+zb)*0.5,ya=terrain.bridgeDeckHeight(2,za),yb=terrain.bridgeDeckHeight(2,zb),ym=(ya+yb)*0.5,dz=zb-za,p=-atan2(yb-ya,dz);
        const slab=M(new Box(19.2,1.9,dz+0.35),roadDeck,0,ym-0.95,zm-lm.z,p);slab.receiveShadow=true;
        bg.add(slab,M(new Box(0.68,1.4,dz+0.25),gold,-9.2,ym+0.7,zm-lm.z,p),M(new Box(0.68,1.4,dz+0.25),cyan,9.2,ym+0.7,zm-lm.z,p));
        if(i%4===2)bg.add(M(new Sph(0.42,8,8),new BM({color:0xffdc78}),-9.2,ym+2.2,zm-lm.z),M(new Sph(0.42,8,8),new BM({color:0x6af5ff}),9.2,ym+2.2,zm-lm.z));
      }
      for(const az of[-16,10,36,62,84]){const a=M(new Tor(11.5,2.2,7,16,PI),stone,0,terrain.bridgeDeckHeight(2,az)-13.5,az-lm.z,0,PI/2);a.scale.set(1,1,4.1);bg.add(a);}
      for(const pz of[-28,-3,23,49,74,94])bg.add(M(new Box(18.6,26,4.2),stone,0,terrain.bridgeDeckHeight(2,pz)-14,pz-lm.z));
      for(const tz of[-8,36,76]){
        const dy=terrain.bridgeDeckHeight(2,tz),lz=tz-lm.z,mid=tz===36,th=mid?46:34;
        for(const sx of[-9.7,9.7])bg.add(M(new Box(2.6,th+14,3.2),sx<0?warmS:slate,sx,dy+th*0.5-7,lz),M(new Box(0.62,th,3.4),sx<0?gold:cyan,sx+(sx<0?1.25:-1.25),dy+th*0.5,lz));
        bg.add(M(new Box(23.5,3,3.4),mid?gold:stone,0,dy+th-2,lz));
        if(mid){const cr=M(new Tor(6.5,0.75,8,28),gold,0,dy+th+5.5,lz);bg.add(cr);anim.push({mesh:cr,axis:'y',speed:0.55});}
        const cM=new LM({color:mid?0xffe8a6:0x9ce2fa,transparent:true,opacity:0.78});
        for(const sx of[-9.1,9.1])for(const off of[-22,-12,12,22]){const zt=max(z0,min(z1,tz+off));bg.add(new Line(new BG().setFromPoints([new V3(sx,dy+th-2.5,lz),new V3(sx,terrain.bridgeDeckHeight(2,zt)+0.85,zt-lm.z)]),cM));}
      }
    }else if(lm.id==='conservatory'){
      const gl=new SM({color:0xffb84d,emissive:0xd9660b,emissiveIntensity:0.62,roughness:0.15,transparent:true,opacity:0.76}),h=M(new Tor(18,1.15,10,32),gold,0,52,0,PI*0.35);
      g.add(addToonOutline(M(new Cyl(31,35,8,12),warmS,0,3.5),1.02),M(new Sph(28,18,12,0,6.283,0,PI*0.56),gl,0,7),M(new Sph(28.5,12,8,0,6.283,0,PI*0.56),new BM({color:0xffe494,wireframe:true,transparent:true,opacity:0.78}),0,7),M(new Con(5.2,56,6),gold,0,32),h);anim.push({mesh:h,axis:'z',speed:0.7});
    }else if(lm.id==='prism_arch'){
      const cm=new SM({color:0x82f6ff,emissive:0x1a8ec9,emissiveIntensity:0.76,roughness:0.12,metalness:0.3,transparent:true,opacity:0.85}),pr=M(new Oct(6.4,0),cyan,0,31);
      g.add(M(new Tor(31,5,6,20,PI),cm,0,9,0,0,0.28),M(new Tor(31,1.5,6,20,PI),cyan,0,9,0,0,0.28),M(new Con(6,32,5),cm,-29,16,0,0,0,-0.14),M(new Con(6,32,5),cm,29,16,0,0,0,0.14),pr);anim.push({mesh:pr,axis:'y',speed:0.9,bob:2.2,baseY:31});
    }else if(lm.id==='helio_tower'){
      g.add(M(new Cyl(16,23,12,8),warmS,0,5),M(new Cyl(4.4,10.2,80,8),slate,0,46),M(new Oct(8.2,1),new BM({color:0xffec9c}),0,92));
      for(let r=0;r<3;r++){const rg=M(new Tor(14.5+r*5.8,1.3,8,28),gold,0,78+r*4,0,0.65+r*0.45,r*0.9);g.add(rg);anim.push({mesh:rg,axis:r%2?'x':'y',speed:0.55+r*0.22});}
    }else if(lm.id==='zenith_dish'){
      const piv=new Group(),bw=M(new Sph(26,24,14,0,6.283,0,PI*0.36),white,0,0,0,0,0,-0.52);piv.position.y=49;bw.scale.set(1,-0.78,1);
      piv.add(bw,M(new Tor(23,1.25,8,32),cyan,11.2,9,0,PI/2,-0.52),M(new Cyl(0.65,1.25,32,8),cyan,14.8,17,0,0,0,-0.52));
      g.add(M(new Cyl(16,20,14,8),slate,0,6),M(new Cyl(5.5,8.5,35,8),white,0,29),piv);anim.push({mesh:piv,axis:'y',speed:0.28});
    }else if(lm.id==='convergence'){
      const o1=M(new Tor(22,1.5,10,36),gold,0,70),o2=M(new Tor(15,1.3,10,32),cyan,0,70,0,PI*0.42),cr=M(new Oct(7.2,1),new BM({color:0xffffff}),0,70);
      g.add(M(new Cyl(28,36,8,12),stone,0,3),M(new Box(10,108,12),warmS,-24,55,0,0,0,-0.1),M(new Box(2.8,104,13.4),gold,-18,55,0,0,0,-0.1),M(new Box(10,108,12),slate,24,55,0,0,0,0.1),M(new Box(2.8,104,13.4),cyan,18,55,0,0,0,0.1),o1,o2,cr);
      anim.push({mesh:o1,axis:'y',speed:0.48},{mesh:o2,axis:'x',speed:0.72},{mesh:cr,axis:'y',speed:1.2});
    }
    const beam=makeBeam(lm.isFinalGate?310:195,lm.isFinalGate?2.8:1.35,ac,lm.calibratable?0.15:0.12);beam.position.y=lm.towerHeight*0.65;g.add(beam);
    const padRing=(lm.calibratable||lm.isFinalGate)?M(new Rng(lm.id==='viaduct'?4.3:7.8,(lm.id==='viaduct'?4.3:7.8)+1.1,36),ringM.clone(),0,0.35,0,-PI/2):null;
    if(padRing)g.add(padRing);g.add(M(new Sph(2,12,12),new BM({color:ac}),0,lm.towerHeight+4));lmVis.set(lm.id,{group:g,beam,padRing,lm});
  }

  const gateLm=worldData.landmarks.find((l)=>l.isFinalGate),gateTop=new V3(gateLm.x,gateLm.y+70,gateLm.z);
  for(const lm of worldData.landmarks){
    if(!lm.calibratable)continue;const st=new V3(lm.x,lm.y+lm.towerHeight*0.8,lm.z),len=st.distanceTo(gateTop),bG=new Cyl(1.7,1.7,len,10,1,true);bG.translate(0,len*0.5,0);bG.rotateX(PI/2);
    const m=new Mesh(bG,new BM({color:lm.zone==='sun'?0xffc64d:lm.zone==='night'?0x52f2ff:0xfff0aa,transparent:true,opacity:0.68,blending:AB,depthWrite:false}));m.position.copy(st);m.lookAt(gateTop);m.visible=false;root.add(m);convBeams.set(lm.id,m);
  }
  const shrM=new Map(),shdM=new Map(),shdG=new Oct(1.3,0);
  for(const sh of worldData.shrines){const sg=new Group(),col=sh.zone==='sun'?0xffaa42:sh.zone==='night'?0x4ef0ff:0xf6eab2,mb=makeBeam(58,0.62,col,0.16);sg.position.set(sh.x,sh.y,sh.z);mb.position.y=4;sg.add(M(new Con(1.9,9.5,4),stone,0,4.75),M(new Tor(3.2,0.25,8,24),new BM({color:col}),0,6.8,0,PI/2),mb);root.add(sg);shrM.set(sh.id,{group:sg,miniBeam:mb});}
  for(const sh of worldData.shards){const col=sh.zone==='sun'?0xffcc52:sh.zone==='night'?0x56f4ff:0xffffff,m=M(shdG,new SM({color:col,emissive:col,emissiveIntensity:0.9,roughness:0.15,metalness:0.4}),sh.x,sh.y,sh.z);m.add(M(new Rng(1.75,2.1,20),new BM({color:col,side:DS,transparent:true,opacity:0.72}),0,0,0,PI/2));root.add(m);shdM.set(sh.id,m);}

  const rGrp=new Group(),rU={uTime:{value:0},uColorA:{value:new Color(0xffc852)},uColorB:{value:new Color(0x52f2ff)}};root.add(rGrp);
  const rMat=new ShM({transparent:true,depthWrite:false,side:DS,blending:AB,uniforms:rU,vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float uTime;uniform vec3 uColorA,uColorB;varying vec2 vUv;void main(){float a=abs(vUv.y-.5)*2.,c=1.-smoothstep(.18,.95,a),e=smoothstep(.55,.8,a)*(1.-smoothstep(.82,1.,a)),ch=fract(vUv.x*1.15-uTime*2.2-a*.48),cv=smoothstep(0.,.16,ch)*(1.-smoothstep(.16,.46,ch));gl_FragColor=vec4(mix(uColorA,uColorB,clamp(vUv.x*.014,0.,1.))+vec3(.36)*cv,c*.44+e*.68+cv*c*.54);}`});
  let rRib=null;const rGts=[],gtG=new Tor(2.2,0.14,6,18,PI),gtM=new BM({color:0xffe484,transparent:true,opacity:0.72}),tBeam=makeBeam(240,1.65,0xffe07d,0.22);root.add(tBeam);

  function updateRouteVisual(route){
    if(rRib){rGrp.remove(rRib);rRib.geometry.dispose();rRib=null;}while(rGts.length)rGrp.remove(rGts.pop());
    if(!route||route.samples.length<2)return;
    const pts=route.samples,w=2.35,pos=[],uvs=[],idx=[];
    for(let i=0;i<pts.length;i++){
      const p0=pts[max(0,i-1)],p1=pts[min(pts.length-1,i+1)];let tx=p1.x-p0.x,tz=p1.z-p0.z;const l=hypot(tx,tz)||1;tx/=l;tz/=l;
      const rx=-tz*w,rz=tx*w,p=pts[i],y=p.y+0.52,u=p.dist*0.085;pos.push(p.x-rx,y,p.z-rz,p.x+rx,y,p.z+rz);uvs.push(u,0,u,1);
      if(i<pts.length-1){const b=i*2;idx.push(b,b+1,b+2,b+1,b+3,b+2);}
      if(i>1&&i<pts.length-2&&i%5===0){const gt=M(gtG,gtM,p.x,p.y+0.25,p.z,0,atan2(tx,tz)+PI/2);rGrp.add(gt);rGts.push(gt);}
    }
    const geo=new BG();geo.setAttribute('position',new F32(pos,3));geo.setAttribute('uv',new F32(uvs,2));geo.setIndex(idx);
    rRib=new Mesh(geo,rMat);rGrp.add(rRib);const end=pts[pts.length-1];tBeam.position.set(end.x,end.y,end.z);
  }
  function syncWorldStates(ws){
    let cal=0;for(const lm of ws.landmarks){const v=lmVis.get(lm.id);if(!v)continue;if(lm.calibrated){cal++;v.beam.material.opacity=0.28;v.beam.scale.set(1.3,1.3,1.3);if(v.padRing)v.padRing.material.color.setHex(0x69ff9c);}const cb=convBeams.get(lm.id);if(cb)cb.visible=Boolean(lm.calibrated);}
    const gv=lmVis.get('convergence');if(gv){const d=cal>=5;gv.beam.material.opacity=d?0.62:0.14+cal*0.06;gv.beam.scale.set(d?2.4:1,d?1.5:1,d?2.4:1);}
    for(const sh of ws.shrines){const v=shrM.get(sh.id);if(v&&sh.discovered)v.miniBeam.material.opacity=0.36;}
    for(const sh of ws.shards){const m=shdM.get(sh.id);if(m)m.visible=!sh.collected;}
  }
  return{
    updateRouteVisual,syncWorldStates,
    update(dt,elapsed){
      rU.uTime.value=elapsed;for(const it of anim){it.mesh.rotation[it.axis]+=it.speed*dt;if(it.bob)it.mesh.position.y=it.baseY+sin(elapsed*1.8)*it.bob;}
      for(const sh of worldData.shards)if(!sh.collected){const m=shdM.get(sh.id);if(m){m.rotation.y=elapsed*2.1+sh.phase;m.position.y=sh.y+sin(elapsed*2.6+sh.phase)*0.45;}}
      for(const[,v]of lmVis)if(v.padRing){const s=1+sin(elapsed*3)*0.05;v.padRing.scale.set(s,s,1);}
    },
  };
}
