import * as T from '../vendor/three/three.module.js';

const V = T.Vector3;
const skin = new T.MeshStandardMaterial({color:0xb67a64,roughness:.68});
const nail = new T.MeshStandardMaterial({color:0xd79d8b,roughness:.46});
const knit = new T.MeshStandardMaterial({color:0x343e42,roughness:.94});
const sphere = new T.SphereGeometry(1,24,16);
function oval(group,material,x,y,z,w,l,h) {
  const mesh=new T.Mesh(sphere,material);
  mesh.position.set(x,y,z);
  mesh.scale.set(w,l,h);
  mesh.castShadow=mesh.receiveShadow=true;
  group.add(mesh);
  return mesh;
}

// Continuous tapered finger skin around a moving knuckle centreline.
function digit(parent, radius) {
  const curve=new T.CatmullRomCurve3(Array.from({length:5},()=>new V()));
  const geometry=new T.TubeGeometry(new T.LineCurve3(new V(),new V(0,1,0)),18,radius,12,false);
  const mesh=new T.Mesh(geometry,skin);
  mesh.frustumCulled=false;
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh);
  const tip=oval(parent,skin,0,0,0,radius*.84,radius*.84,radius*.84);
  const polish=oval(parent,nail,0,0,0,radius*.55,radius*.75,.036);
  const tangent=new V(), side=new V(), normal=new V(), point=new V(), p=new V();
  return (base,end,arch)=>{
    const [start,mcp,pip,dip,pad]=curve.points;
    start.copy(base);
    mcp.lerpVectors(base,end,.25); mcp.z+=arch*.49;
    pip.lerpVectors(base,end,.60); pip.z+=arch;
    dip.lerpVectors(base,end,.84); dip.z+=arch*.67;
    pad.copy(end);
    const pos=geometry.attributes.position;
    for(let i=0;i<=18;i++){
      const t=i/18, r=radius*(1.19-.39*t+.065*Math.cos(8*Math.PI*(t-.6)));
      curve.getPoint(t,point);
      curve.getTangent(t,tangent);
      side.set(tangent.y,-tangent.x,0).normalize();
      normal.crossVectors(side,tangent);
      for(let j=0;j<=12;j++){
        const a=j*Math.PI/6;
        const width=r*(1+.16*Math.max(0,1-t*3));
        p.copy(point).addScaledVector(side,width*Math.cos(a)).addScaledVector(normal,r*Math.sin(a));
        pos.setXYZ(i*13+j,p.x,p.y,p.z);
      }
    }
    pos.needsUpdate=true;
    geometry.computeVertexNormals();
    tip.position.copy(end);
    polish.position.copy(end).addScaledVector(tangent,-radius*.58).addScaledVector(normal,radius*.808);
    polish.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,tangent,normal));
  };
}

// Cross sections from forearm through the heel, metacarpals and knuckles.
// The wrist drifts outward while the little-finger side falls away.
function handBody(parent,side) {
  const sections=[
    [-2.16,.615,.32,.335,-.285],[-1.95,.604,.28,.28,-.245],
    [-1.49,.59,.295,.21,-.14],[-1.2,.57,.28,.17,-.11],
    [-.93,.61,.305,.13,-.08],[-.56,.735,.336,.055,-.045],
    [-.24,.84,.343,0,-.028],[.13,.89,.32,-.035,-.01],
    [.42,.91,.298,-.022,0],[.65,.89,.269,0,.006],
    [.78,.835,.218,-.028,.007],[.855,.77,.12,-.044,0],
    [.88,.69,.03,-.045,0]
  ];
  const vertices=[],faces=[],steps=40;
  sections.forEach(([y,width,height,offset,z],i)=>{
    for(let j=0;j<steps;j++){
      const a=j*2*Math.PI/steps;
      const lateral=Math.cos(a), dorsal=Math.sin(a);
      const x=Math.sign(lateral)*Math.abs(lateral)**.76;
      const ridge=Math.max(0,dorsal)*Math.cos((x*width+offset+.21)*14.5);
      vertices.push(x*width+side*offset,
        y-Math.max(0,y)*(.29*Math.max(0,x*side)**2+.065*x*x),
        z+height*Math.sign(dorsal)*Math.abs(dorsal)**.76
          -side*x*.042+ridge*.024*Math.max(0,1-Math.abs(y-.55)));
      if(i){
        const m=i*steps+j,n=i*steps+(j+1)%steps;
        faces.push(m-steps,m,n,m-steps,n,n-steps);
      }
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setIndex(faces);
  geo.computeVertexNormals();
  const body=new T.Mesh(geo,skin);
  body.castShadow=body.receiveShadow=true;
  parent.add(body);
  const sleeve=new T.Mesh(new T.CylinderGeometry(.768,.99,3.2,40),knit);
  sleeve.rotation.z=side*.155;
  sleeve.position.set(side*.505,-3.14,-.23);
  sleeve.scale.z=.73;
  sleeve.castShadow=true;
  parent.add(sleeve);
}

export function createHands(scene, keys) {
  const group=new T.Group();
  scene.add(group);
  const hands=[];
  const byCode=new Map();
  const rows=[
    ['Escape Digit1 KeyQ KeyA Tab CapsLock ShiftLeft ControlLeft','Digit2 KeyW KeyS KeyZ MetaLeft','Digit3 KeyE KeyD KeyX KeyC AltLeft','Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB',''],
    ['Digit0 KeyP Minus Equal Backspace BracketLeft BracketRight Backslash Semicolon Quote Enter ShiftRight ControlRight','Digit9 KeyO KeyL Slash ContextMenu','Digit8 KeyI KeyK Period Fn','Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM Comma','Space AltRight']
  ];
  for(const [i,side] of [-1,1].entries()){
    const palm=new T.Group();
    group.add(palm);
    const center=side*2.16-.15;
    palm.position.set(center,-3.08,1.02);
    handBody(palm,side);
    const fingers=rows[i].map((codes,j)=>{
      const thumb=j===4;
      const home=new V(center+side*[1.02,.34,-.34,-1.02,-1.6][j],[-.48,-.18,-.045,-.22,-1.65][j],.827);
      const finger={home,end:home.clone(),base:new V(side*[.639,.237,-.199,-.62,-.39][j],[-.01,.32,.36,.31,-.47][j],thumb ? -.024 : 0),
        draw:digit(group,[.153,.177,.185,.183,.221][j]),targets:new Map(),thumb};
      for(const code of codes.split(' ').filter(Boolean)) byCode.set(code,finger);
      return finger;
    });
    hands.push({palm,center,fingers});
  }
  return {
    press(code) {
      if(!group.visible)return;
      const finger=byCode.get(code);
      if(!finger)return;
      const target=keys.get(code).getWorldPosition(new V());
      // Land the finger pad on the depressed cap, accounting for each row.
      const surface = keys.get(code).geometry;
      if(!surface.boundingBox)surface.computeBoundingBox();
      target.z += (surface.boundingBox.max.y-.0034)*.68/.01905 + (finger.thumb ? .18 : .143);
      if(code==='Space')target.x=.79;
      finger.targets.set(code,{target,until:Infinity,start:performance.now()});
    },
    release(code) {
      const entry=byCode.get(code)?.targets.get(code);
      if(entry)entry.until=entry.start+125;
    },
    update(dt){
      if(!group.visible)return;
      const now=performance.now();
      for(const {palm,center,fingers} of hands){
        let dx=0,dy=0;
        for(const f of fingers){
          for(const [code,item] of f.targets)if(item.until<now)f.targets.delete(code);
          const goal=Array.from(f.targets.values()).at(-1)?.target;
          f.goal=goal;
          if(goal){
            const x=goal.x-f.home.x, y=goal.y-f.home.y;
            if(Math.abs(x)>Math.abs(dx))dx=x;
            if(Math.abs(y)>Math.abs(dy))dy=y;
          }
        }
        palm.position.lerp(new V(center+dx*.66,-3.08+dy*.54,1.02),1-Math.exp(-22*dt));
        for(const f of fingers){
          const rest=f.home.clone().add(new V(palm.position.x-center,palm.position.y+3.08,0));
          f.end.lerp(f.goal||rest,1-Math.exp(-(f.goal?38:15)*dt));
          f.draw(f.base.clone().add(palm.position),f.end,f.thumb ? .09 : .365);
        }
      }
    },
    set visible(value){
      group.visible=value;
      if(!value)for(const f of byCode.values())f.targets.clear();
    }
  };
}
