// World environment: split terminator sky, aurora ribbons, textured terrain, emerald oasis & lakes,
// dense dual-biome forest belts, Desert Rock-Pillar Arrays, Snowfield Ice-Towers & Floating Sky Islands.
import * as THREE from 'three';
import { LANDMARK_SPECS, OASIS_LAKES, SKY_ISLANDS, VILLAGES, WATER_LEVEL, WORLD_SIZE } from './config.js';
import { createRng } from './rng.js';
import { addToonOutline, createGlowTexture, createTerrainDetailTexture } from './textures.js';

const {Group,Mesh,CylinderGeometry:Cyl,ConeGeometry:Con,SphereGeometry:Sph,TorusGeometry:Tor,PlaneGeometry:Pln,OctahedronGeometry:Oct,DodecahedronGeometry:Dod,InstancedMesh:IM,BufferGeometry:BG,BufferAttribute:BA,Points,PointsMaterial:PM,ShaderMaterial:ShM,MeshStandardMaterial:SM,MeshBasicMaterial:BM,DoubleSide:DS,AdditiveBlending:AB,Object3D,Vector3:V3}=THREE;
const {sin,cos,hypot,min,max,floor,PI}=Math;
const Mk=(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0,out=0)=>{const s=new Mesh(g,m);s.position.set(x,y,z);if(rx||ry||rz)s.rotation.set(rx,ry,rz);if(out)addToonOutline(s,out);return s;};

export function buildWorldEnvironment(scene,terrain,worldData){
  scene.fog=new THREE.FogExp2(0x2a3852,0.0004);
  scene.add(new THREE.HemisphereLight(0xe4f2ff,0x875a3c,1.26));
  const sunL=new THREE.DirectionalLight(0xffd699,2.25);sunL.position.set(-420,235,-80);sunL.castShadow=true;sunL.shadow.mapSize.set(2048,2048);sunL.shadow.camera.near=60;sunL.shadow.camera.far=1200;sunL.shadow.bias=-0.0005;Object.assign(sunL.shadow.camera,{left:-340,right:340,top:340,bottom:-340});scene.add(sunL);
  const fL=new THREE.DirectionalLight(0x7aeaff,1.34);fL.position.set(420,250,140);scene.add(fL);

  const glowTex=createGlowTexture(),detailTex=createTerrainDetailTexture();
  const skyU={uTime:{value:0},uLib:{value:0},uSunDir:{value:new V3(-0.74,0.24,-0.62).normalize()}};
  const skyDome=new Mesh(new Sph(1260,48,32),new ShM({
    side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
    vertexShader:`varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float uTime,uLib;uniform vec3 uSunDir;varying vec3 vD;float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}void main(){vec3 d=normalize(vD);float h=clamp(d.y,0.,1.),sd=smoothstep(-.34,.34,d.x-uLib*.25);vec3 sS=mix(mix(vec3(1.,.8,.44),vec3(.94,.5,.26),smoothstep(0.,.26,h)),vec3(.26,.25,.46),smoothstep(.22,.78,h)),nS=mix(mix(vec3(.14,.54,.74),vec3(.07,.24,.45),smoothstep(0.,.24,h)),vec3(.03,.08,.22),smoothstep(.2,.74,h)),c=mix(sS,nS,sd);float sun=max(dot(d,uSunDir),0.);c+=vec3(1.,.85,.5)*pow(sun,12.)*.65+vec3(1.,.98,.88)*smoothstep(.996,.9986,sun)*1.45;if(h>.06&&sd>.22){float s=H(floor(vec2(atan(d.z,d.x)*150.,asin(clamp(d.y,-1.,1.))*150.)));if(s>.992)c+=vec3(.84,.96,1.)*(.65+.35*sin(uTime*2.4+s*80.))*sd*smoothstep(.06,.3,h);float b1=exp(-pow((h-.27-sin(d.z*8.+uTime*.4)*.04-cos(d.x*9.-uTime*.3)*.03)*13.,2.)),b2=exp(-pow((h-.4-sin(d.z*13.-uTime*.5)*.025)*11.,2.));c+=(vec3(.14,.98,.82)*b1+vec3(.48,.42,1.)*b2*.85)*(.55+.45*sin(d.z*56.+d.x*32.+uTime*.9))*sd*.68;}gl_FragColor=vec4(c,1.);}`,
  }));scene.add(skyDome);

  const aMat=new ShM({
    transparent:true,depthWrite:false,side:DS,blending:AB,fog:false,uniforms:{uTime:skyU.uTime},
    vertexShader:`uniform float uTime;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;p.x+=sin(uv.x*11.+uTime*.55)*28.;p.z+=cos(uv.x*7.5-uTime*.42)*20.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`uniform float uTime;varying vec2 vUv;void main(){float v=smoothstep(0.,.14,vUv.y)*pow(1.-vUv.y,1.65),e=smoothstep(0.,.16,vUv.x)*(1.-smoothstep(.84,1.,vUv.x)),r=.42+.58*pow(.5+.5*sin(vUv.x*92.+uTime*1.1),2.);gl_FragColor=vec4(mix(vec3(.12,.98,.82),vec3(.46,.4,1.),smoothstep(.15,.85,vUv.y)),v*e*r*.34);}`,
  });
  for(let i=0;i<3;i++)scene.add(Mk(new Pln(820,120,64,6),aMat,275+i*85,182+i*26,-245-i*95,0,-0.45+i*0.16));

  const tGeo=new Pln(WORLD_SIZE,WORLD_SIZE,216,216);tGeo.rotateX(-PI/2);
  const pos=tGeo.attributes.position;for(let i=0;i<pos.count;i++)pos.setY(i,terrain.groundHeight(pos.getX(i),pos.getZ(i)));
  tGeo.computeVertexNormals();const nrm=tGeo.attributes.normal,cols=new Float32Array(pos.count*3);
  for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),[r,g,b]=terrain.terrainColor(x,z,y,1-max(0,min(1,nrm.getY(i)))),st=(0.95+0.05*sin(y*1.35))*1.07;cols[i*3]=min(1,r*st);cols[i*3+1]=min(1,g*st);cols[i*3+2]=min(1,b*st);}
  tGeo.setAttribute('color',new BA(cols,3));
  const tMesh=new Mesh(tGeo,new SM({vertexColors:true,map:detailTex,roughness:0.84,metalness:0.05}));tMesh.receiveShadow=true;scene.add(tMesh);

  const wGeo=new Pln(WORLD_SIZE*0.98,WORLD_SIZE*0.98,40,40);wGeo.rotateX(-PI/2);
  scene.add(Mk(wGeo,new ShM({
    transparent:true,uniforms:{uTime:skyU.uTime,uLib:skyU.uLib},
    vertexShader:`varying vec3 vW;void main(){vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;gl_Position=projectionMatrix*viewMatrix*wp;}`,
    fragmentShader:`uniform float uTime,uLib;varying vec3 vW;void main(){float sm=sin((vW.z-224.)*.0068)*16.+sin((vW.z-36.)*.015)*4.5+1.2+uLib*48.,sd=smoothstep(-28.,28.,vW.x-sm),o1=1.-smoothstep(24.,62.,length(vW.xz-vec2(-78.,138.))),o2=1.-smoothstep(28.,70.,length(vW.xz-vec2(-64.,-96.))),om=max(o1,o2),rp=sin(vW.x*.2+uTime*1.8)*cos(vW.z*.18-uTime*1.4),fm=smoothstep(.76,.95,abs(sin(vW.x*.11+vW.z*.09+uTime*.45)));vec3 base=mix(vec3(.96,.64,.26)+vec3(.2,.16,.08)*rp,vec3(.14,.68,.94)+vec3(.3,.38,.44)*fm,sd);gl_FragColor=vec4(mix(base,vec3(.1,.84,.68)+vec3(.14,.24,.2)*rp+vec3(.22)*fm,om),.92);}`,
  }),0,WATER_LEVEL));

  const rng=createRng(worldData.seed^0x99123),dm=new Object3D();
  const sRk=new SM({color:0xde7a3a,roughness:0.78}),sDk=new SM({color:0xb85524,roughness:0.82}),sCp=new SM({color:0xf7be72,roughness:0.7});
  const grM=new SM({color:0xeba938,emissive:0x452804,emissiveIntensity:0.16,roughness:0.85,side:DS}),pmM=new SM({color:0x2ca358,roughness:0.68,side:DS});
  const amL=new SM({color:0xe68a2e,roughness:0.72}),emL=new SM({color:0x2d8f5e,roughness:0.74}),tkM=new SM({color:0x5c3e2c,roughness:0.88});
  const pnM=new SM({color:0x1e6b7c,roughness:0.74}),snM=new SM({color:0xe8f9ff,roughness:0.56}),bas=new SM({color:0x3b4760,roughness:0.72,metalness:0.25});
  const icM=new SM({color:0x7cf5ff,emissive:0x1884c4,emissiveIntensity:0.62,roughness:0.14,metalness:0.28,transparent:true,opacity:0.86});

  // Sunward Desert Rock-Pillar Arrays & Arches
  for(const[cx,cz,cnt]of[[-118,86,3],[-152,52,4],[-116,-42,3],[-146,-130,4],[-234,-58,4],[-248,92,3],[-86,46,2]])for(let k=0;k<cnt;k++){
    const a=(k/cnt)*6.28+cx*0.03,rad=k?rng.range(10,20):0,px=cx+cos(a)*rad,pz=cz+sin(a)*rad,py=terrain.groundHeight(px,pz);
    if(py<WATER_LEVEL+0.5||terrain.roadProximity(px,pz).dist<13)continue;
    const h=k?rng.range(20,38):rng.range(36,56),r=k?rng.range(2.6,4.2):rng.range(4.4,6.2),g=new Group();g.position.set(px,py-2,pz);
    const sh=Mk(new Cyl(r*0.68,r*1.15,h,7),sRk,0,h*0.5,0,0,0,0,1.03);sh.castShadow=true;
    g.add(sh,Mk(new Cyl(r*1.12,r*1.02,h*0.12,7),sDk,0,h*0.35),Mk(new Cyl(r*1.12,r*1.02,h*0.12,7),sDk,0,h*0.68),Mk(new Cyl(r*1.38,r*0.82,4.2,7),sCp,0,h+1.4,0,0,0,0,1.03));scene.add(g);
  }
  for(const[ax,az,rot,sc]of[[-96,128,0.4,1.15],[-162,86,-0.35,1.35],[-134,-68,0.7,1.4],[-240,-26,0.15,1.25]])scene.add(Mk(new Tor(11*sc,2.4*sc,7,16,PI),sRk,ax,terrain.groundHeight(ax,az)-1,az,0,rot));

  // Nightward Snowfield Ice-Towers
  const irM=new BM({color:0x74f7ff,transparent:true,opacity:0.75}),icC=new BM({color:0xc2fcff});
  for(const[cx,cz,cnt]of[[114,72,3],[148,44,4],[122,-32,3],[166,-78,4],[116,-142,4],[234,-52,4],[244,84,3],[88,34,2]])for(let k=0;k<cnt;k++){
    const a=(k/cnt)*6.28+cz*0.04,rad=k?rng.range(10,19):0,px=cx+cos(a)*rad,pz=cz+sin(a)*rad,py=terrain.groundHeight(px,pz);
    if(py<WATER_LEVEL-1||terrain.roadProximity(px,pz).dist<13)continue;
    const h=k?rng.range(22,40):rng.range(38,62),r=k?rng.range(2.5,4):rng.range(4.2,5.8),g=new Group();g.position.set(px,py-2,pz);
    g.add(Mk(new Con(r,h,6),icM,0,h*0.5,0,k%2?0.06:-0.05,k*1.1,0.04));
    if(!k)g.add(Mk(new Tor(r*1.35,0.42,8,24),irM,0,h*0.62,0,PI/2),Mk(new Oct(2.4,0),icC,0,h+3.5));scene.add(g);
  }

  // 6 Floating Sky Islands with waterfalls, trees & orbiting satellites
  const skyIsles=[],wfM=new BM({color:0x7ef7ff,transparent:true,opacity:0.56,side:DS,blending:AB,depthWrite:false}),wfS=new BM({color:0xffe28a,transparent:true,opacity:0.5,side:DS,blending:AB,depthWrite:false});
  SKY_ISLANDS.forEach((sp,i)=>{
    const g=new Group(),s=sp.zone==='sun';g.position.set(sp.x,sp.y,sp.z);
    const core=Mk(new Oct(2.6,0),new BM({color:s?0xffcf52:0x56f5ff}),0,-sp.r*1.48);
    g.add(Mk(new Con(sp.r,sp.r*1.35,7),s?sDk:bas,0,-sp.r*0.68,0,PI,0,0,1.03),Mk(new Cyl(sp.r*1.04,sp.r*0.96,2.8,7),s?emL:snM,0,1.2,0,0,0,0,1.03),Mk(new Tor(4.2,0.72,6,14,PI),s?sCp:icM,0,2.6,0,0,i*0.7),core);
    for(let t=0;t<4;t++){const a=t*1.55+i,tr=sp.r*0.52;g.add(Mk(new Cyl(0.35,0.5,2.8,5),tkM,cos(a)*tr,3.8,sin(a)*tr),Mk(new Con(2.4,5.8,6),s?amL:pnM,cos(a)*tr,7.2,sin(a)*tr));}
    if(sp.hasWaterfall){const fh=max(24,sp.y-terrain.groundHeight(sp.x,sp.z)-4);g.add(Mk(new Pln(3.4,fh),s?wfS:wfM,sp.r*0.72,-fh*0.5+1.5,sp.r*0.35,0,0.6));}
    const sats=[0,1,2].map((k)=>{const m=new Mesh(new Dod(1.8+k*0.4,0),s?sRk:icM);g.add(m);return{mesh:m,r:sp.r+5+k*3.5,ph:k*2.1+i};});
    scene.add(g);skyIsles.push({group:g,baseY:sp.y,ph:i*1.3,core,sats});
  });

  // Oasis Palm Groves & Glacial Lake Ice Floes
  for(const l of OASIS_LAKES){
    if(l.kind==='oasis'){for(let p=0;p<18;p++){
      const a=(p/18)*6.28+0.15,rad=rng.range(0.88,1.32),px=l.x+cos(a)*l.rx*rad,pz=l.z+sin(a)*l.rz*rad,py=terrain.groundHeight(px,pz);
      if(py<WATER_LEVEL+0.2||terrain.roadProximity(px,pz).dist<10)continue;
      const pg=new Group(),th=rng.range(7.5,11.5);pg.position.set(px,py,pz);
      pg.add(Mk(new Cyl(0.32,0.58,th,6),tkM,0,th*0.5,0,rng.range(-0.18,0.18),0,rng.range(-0.18,0.18)));
      for(let f=0;f<6;f++)pg.add(Mk(new Con(0.95,4.8,4),pmM,cos(f*1.05)*1.7,th-0.2,sin(f*1.05)*1.7,sin(f*1.05)*1.05,f*1.05,-cos(f*1.05)*1.05));scene.add(pg);
    }}else for(let i=0;i<8;i++)scene.add(Mk(new Cyl(rng.range(3,6.2),rng.range(3.5,6.8),0.7,6),snM,l.x+rng.range(-l.rx*0.55,l.rx*0.55),WATER_LEVEL+0.15,l.z+rng.range(-l.rz*0.55,l.rz*0.55)));
  }

  const inst=(geo,mat,list,fn)=>{const im=new IM(geo,mat,max(1,list.length));list.forEach((p,i)=>{fn(p,i);dm.updateMatrix();im.setMatrixAt(i,dm.matrix);});im.count=list.length;scene.add(im);};
  const sunP=worldData.props.filter((p)=>p.zone==='sun'),nightP=worldData.props.filter((p)=>p.zone==='night');
  inst(new Cyl(1,2.2,6.2,7),sRk,sunP,(p)=>{dm.position.set(p.x,p.y+p.scale*2.6,p.z);dm.rotation.set(0,p.rotY,0);dm.scale.setScalar(p.scale);});
  inst(new Cyl(2.4,1.4,1.9,7),sCp,sunP,(p)=>{dm.position.set(p.x,p.y+p.scale*6.2,p.z);dm.rotation.set(0,p.rotY,0);dm.scale.set(p.scale*1.1,p.scale,p.scale*1.1);});
  const icG=new Oct(2.2,0);icG.scale(0.58,2.7,0.58);
  inst(icG,icM,nightP,(p)=>{dm.position.set(p.x,p.y+p.scale*3.6,p.z);dm.rotation.set((p.variant-1)*0.14,p.rotY,(p.variant-1)*0.12);dm.scale.set(p.scale,p.scale*1.2,p.scale);});

  const grass=[],sTrees=[],pines=[],flwS=[],flwI=[];
  for(let t=0;t<4200&&(sTrees.length<165||pines.length<220||grass.length<185);t++){
    const inB=t<2400,fz=rng.range(-360,235),sx=terrain.baseSeamX(fz),fx=inB?sx+(t%2?rng.range(18,145):rng.range(-135,-18)):rng.range(-460,460),fy=terrain.groundHeight(fx,fz);
    if(fy<WATER_LEVEL+1.2||terrain.roadProximity(fx,fz).dist<10.2||LANDMARK_SPECS.some((lm)=>hypot(fx-lm.x,fz-lm.z)<lm.flatRadius+4)||VILLAGES.some((v)=>hypot(fx-v.x,fz-v.z)<22))continue;
    if(fx<sx-12&&sTrees.length<165&&(inB||rng.next()<0.35))sTrees.push({x:fx,y:fy,z:fz,s:rng.range(0.95,1.95),r:rng.range(0,6.28),em:rng.next()<0.48});
    else if(fx>sx+12&&pines.length<220)pines.push({x:fx,y:fy,z:fz,s:rng.range(0.95,2.05),r:rng.range(0,6.28)});
    else if(grass.length<185)grass.push({x:fx,y:fy,z:fz,s:rng.range(0.85,1.9),r:rng.range(0,3.14)});
  }
  for(let i=0;i<140;i++){const n=i<68,fx=n?rng.range(-38,38):rng.range(-220,220),fz=n?rng.range(176,240):rng.range(-180,220),fy=terrain.groundHeight(fx,fz);if(fy>=WATER_LEVEL+1&&terrain.roadProximity(fx,fz).dist>=6.2)(fx<terrain.baseSeamX(fz)?flwS:flwI).push({x:fx,y:fy,z:fz,s:rng.range(0.75,1.4)});}
  inst(new Cyl(0.32,0.56,3.8,6),tkM,sTrees,(p)=>{dm.position.set(p.x,p.y+p.s*1.8,p.z);dm.rotation.set(0,p.r,0);dm.scale.setScalar(p.s);});
  inst(new Dod(3.1,0),amL,sTrees.filter((t)=>!t.em),(p)=>{dm.position.set(p.x,p.y+p.s*5.2,p.z);dm.rotation.set(0,p.r,0);dm.scale.set(p.s*1.15,p.s*0.9,p.s*1.15);});
  inst(new Dod(3,0),emL,sTrees.filter((t)=>t.em),(p)=>{dm.position.set(p.x,p.y+p.s*5.1,p.z);dm.rotation.set(0,p.r,0);dm.scale.set(p.s*1.1,p.s*0.95,p.s*1.1);});
  inst(new Cyl(0.32,0.52,3.2,6),tkM,pines,(p)=>{dm.position.set(p.x,p.y+p.s*1.5,p.z);dm.rotation.set(0,p.r,0);dm.scale.setScalar(p.s);});
  inst(new Con(2.9,8.2,6),pnM,pines,(p)=>{dm.position.set(p.x,p.y+p.s*5.8,p.z);dm.rotation.set(0,p.r,0);dm.scale.setScalar(p.s);});
  inst(new Con(2,4.6,6),snM,pines,(p)=>{dm.position.set(p.x,p.y+p.s*8.5,p.z);dm.rotation.set(0,p.r,0);dm.scale.setScalar(p.s);});
  inst(new Con(1.15,2.3,5),grM,grass,(g)=>{dm.position.set(g.x,g.y+g.s*0.9,g.z);dm.rotation.set(0.12,g.r,0.08);dm.scale.set(g.s*1.3,g.s,g.s*1.3);});
  const fGeo=new Dod(0.42,0);
  inst(fGeo,new BM({color:0xff6e40}),flwS,(f,i)=>{dm.position.set(f.x,f.y+0.45,f.z);dm.rotation.set(0,i,0);dm.scale.setScalar(f.s);});
  inst(fGeo,new BM({color:0x70f5ff}),flwI,(f,i)=>{dm.position.set(f.x,f.y+0.45,f.z);dm.rotation.set(0,i,0);dm.scale.setScalar(f.s);});

  const postG=new Cyl(0.16,0.22,3.6,6),lampG=new Sph(0.36,8,8),flagG=new Pln(1.7,0.86);flagG.translate(0.85,0,0);
  const fG=new BM({color:0xff9436,side:DS}),fC=new BM({color:0x45e8ff,side:DS}),lG=new BM({color:0xffd059}),lC=new BM({color:0x62f5ff}),flags=[];
  for(const seg of terrain.roadSegments){
    if(seg.kind==='bridge')continue;
    const dx=seg.b.x-seg.a.x,dz=seg.b.z-seg.a.z,len=hypot(dx,dz),steps=max(2,floor(len/44)),nx=-dz/len,nz=dx/len;
    for(let i=1;i<steps;i++)for(const side of[-1,1]){
      const px=seg.a.x+(dx*i)/steps+nx*side*8.2,pz=seg.a.z+(dz*i)/steps+nz*side*8.2,py=terrain.groundHeight(px,pz),s=px<terrain.baseSeamX(pz);
      scene.add(Mk(postG,bas,px,py+1.7,pz),Mk(lampG,s?lG:lC,px,py+3.6,pz));
      if((i+(side>0?1:0))%2===0){const fl=Mk(flagG,s?fG:fC,px,py+2.85,pz);scene.add(fl);flags.push({mesh:fl,ph:px*0.1+pz*0.1});}
    }
  }

  const mN=360,mP=new Float32Array(mN*3),mC=new Float32Array(mN*3);
  for(let i=0;i<mN;i++){const mx=(((i*73.13)%1)-0.5)*900,mz=(((i*41.79)%1)-0.5)*900,s=mx<terrain.baseSeamX(mz);mP[i*3]=mx;mP[i*3+1]=terrain.surfaceHeight(mx,mz)+4+(i%40);mP[i*3+2]=mz;mC[i*3]=s?1:0.48;mC[i*3+1]=s?0.84:0.95;mC[i*3+2]=s?0.42:1;}
  const mGeo=new BG();mGeo.setAttribute('position',new BA(mP,3));mGeo.setAttribute('color',new BA(mC,3));
  const motes=new Points(mGeo,new PM({size:2,map:glowTex,vertexColors:true,transparent:true,opacity:0.62,depthWrite:false,blending:AB}));scene.add(motes);

  return{
    skyUniforms:skyU,
    update(dt,elapsed,pPos){
      const lib=terrain.getLibration()/48;
      skyU.uTime.value=elapsed;skyU.uLib.value=lib;skyU.uSunDir.value.set(-0.74+lib*0.18,0.24+lib*0.08,-0.62).normalize();
      skyDome.position.set(pPos.x,0,pPos.z);sunL.position.set(pPos.x-240+lib*90,220+lib*25,pPos.z-120);sunL.target.position.set(pPos.x,pPos.y,pPos.z);sunL.target.updateMatrixWorld();motes.position.y=sin(elapsed*0.45)*2;
      for(const f of flags)f.mesh.rotation.y=0.45+sin(elapsed*4.8+f.ph)*0.32;
      for(const si of skyIsles){si.group.position.y=si.baseY+sin(elapsed*0.75+si.ph)*1.8;si.core.rotation.y+=dt*1.1;for(const s of si.sats){const a=elapsed*0.32+s.ph;s.mesh.position.set(cos(a)*s.r,-2+sin(a*2)*2.2,sin(a)*s.r);s.mesh.rotation.y+=dt*0.7;}}
    },
  };
}
