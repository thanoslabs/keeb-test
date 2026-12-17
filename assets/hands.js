import * as T from '../vendor/three/three.module.js';

const V = T.Vector3;
const skin = new T.MeshStandardMaterial({color:0xb97856,roughness:.68});
const nail = new T.MeshStandardMaterial({color:0xe4a98f,roughness:.46});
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
  const polish=oval(parent,nail,0,0,0,radius*.6,radius*.69,.046);
  const tangent=new V(), side=new V(), normal=new V(), point=new V(), p=new V();
  return (base,end,arch)=>{
    const [start,mcp,pip,dip,pad]=curve.points;
    start.copy(base);
    mcp.lerpVectors(base,end,.25); mcp.z+=arch*.74;
    pip.lerpVectors(base,end,.60); pip.z+=arch;
    dip.lerpVectors(base,end,.84); dip.z+=arch*.57;
    pad.copy(end);
    const pos=geometry.attributes.position;
    for(let i=0;i<=18;i++){
      const t=i/18, r=radius*(1.08-.24*t+.034*Math.cos(6*Math.PI*t));
      curve.getPoint(t,point);
      curve.getTangent(t,tangent);
      side.set(tangent.y,-tangent.x,0).normalize();
      normal.crossVectors(side,tangent);
      for(let j=0;j<=12;j++){
        const a=j*Math.PI/6;
        p.copy(point).addScaledVector(side,r*Math.cos(a)).addScaledVector(normal,r*Math.sin(a));
        pos.setXYZ(i*13+j,p.x,p.y,p.z);
      }
    }
    pos.needsUpdate=true;
    geometry.computeVertexNormals();
    tip.position.copy(end);
    polish.position.copy(end).addScaledVector(tangent,-radius*.5).addScaledVector(normal,radius*.825);
    polish.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(side,tangent,normal));
  };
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
    palm.position.set(center,-2.65,1.02);
    oval(palm,skin,0,0,0,1.08,1.59,.395);
    oval(palm,skin,-side*.57,-.17,-.12,.56,1.01,.335);
    oval(palm,skin,0,-1.46,-.15,.825,1.66,.405);
    oval(palm,knit,0,-3.76,-.23,1.06,2.9,.66);
    oval(palm,knit,0,-1.98,-.14,.99,.72,.61);
    const fingers=rows[i].map((codes,j)=>{
      const thumb=j===4;
      const home=new V(center+side*[1.02,.34,-.34,-1.02,-1.6][j],[-.35,-.13,-.06,-.12,-1.65][j],.827);
      const finger={home,end:home.clone(),base:new V(side*[.78,.28,-.24,-.69,-.57][j],thumb?-.36:.64,thumb?-.075:0),
        draw:digit(group,[.205,.238,.25,.245,.282][j]),targets:new Map(),thumb};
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
      target.z += (surface.boundingBox.max.y-.0034)*.68/.01905 + (finger.thumb ? .22 : .175);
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
        palm.position.lerp(new V(center+dx*.66,-2.65+dy*.54,1.02),1-Math.exp(-22*dt));
        for(const f of fingers){
          const rest=f.home.clone().add(new V(palm.position.x-center,palm.position.y+2.65,0));
          f.end.lerp(f.goal||rest,1-Math.exp(-(f.goal?38:15)*dt));
          f.draw(f.base.clone().add(palm.position),f.end,f.thumb ? .16 : .32);
        }
      }
    },
    set visible(value){
      group.visible=value;
      if(!value)for(const f of byCode.values())f.targets.clear();
    }
  };
}
