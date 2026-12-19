import * as T from '../vendor/three/three.module.js';
import {GLTFLoader} from '../vendor/three/addons/loaders/GLTFLoader.js';

const V=T.Vector3;
const skin=new T.MeshStandardMaterial({color:0xffb18b,roughness:.78});
const gold=new T.MeshStandardMaterial({color:0xffa518,roughness:.68});

// Calculate falloff along each digit once, keeping the webs attached.
function bind(mesh){
  const {roots,tips}=mesh.userData;
  const position=mesh.geometry.attributes.position;
  const rest=position.clone();
  const closed=position.clone();
  let wasCurled=false;
  const fingers=Array.from({length:5},(_,i)=>{
    const root=new V().fromArray(roots,3*i);
    const tip=new V().fromArray(tips,3*i);
    return {tip,root,axis:tip.clone().sub(root),offset:new V(),targets:new Map(),vertices:[]};
  });
  for(let i=0;i<position.count;i++){
    const point=new V().fromBufferAttribute(rest,i);
    let closest=Infinity, owner, weight;
    for(const f of fingers){
      const t=T.MathUtils.clamp(point.clone().sub(f.root).dot(f.axis)/f.axis.lengthSq(),0,1);
      const distance=point.distanceTo(f.root.clone().lerp(f.tip,t));
      if(distance<closest){
        closest=distance;
        owner=f;
        weight=T.MathUtils.smoothstep(t,.13,.96)*(1-T.MathUtils.smoothstep(distance,.22,.38));
      }
    }
    if(weight>0)owner.vertices.push([i,weight]);

    // Bend each finger around the knuckle, retaining its thickness along the arc.
    const local=point.clone().sub(owner.root);
    if(owner===fingers[4]){
      const tuck=T.MathUtils.smoothstep(-local.x,0,1);
      closed.setXYZ(i,point.x+.53*tuck,point.y+.68*tuck,point.z-.44*tuck);
    }else if(local.y>0){
      const r=.42, angle=Math.min(3.35,local.y/r);
      const radius=r+local.z;
      const across=local.x-owner.axis.x*local.y/owner.axis.y;
      closed.setXYZ(i,owner.root.x+across,owner.root.y+radius*Math.sin(angle),
        owner.root.z+radius*Math.cos(angle)-r);
    }
  }
  return {fingers,pose(curl=0){
    if(curl || wasCurled){
      for(let i=0;i<position.array.length;i++){
        position.array[i]=T.MathUtils.lerp(rest.array[i],closed.array[i],curl);
      }
      wasCurled=curl>0;
    }
    if(!curl)for(const f of fingers){
      for(const [i,w] of f.vertices){
        position.setXYZ(i,rest.getX(i)+w*f.offset.x,rest.getY(i)+w*f.offset.y,rest.getZ(i)+w*f.offset.z);
      }
    }
    position.needsUpdate=true;
    mesh.geometry.computeVertexNormals();
  }};
}

export async function createHands(scene,keys){
  const {scene:model}=await new GLTFLoader().loadAsync(new URL('./hands.glb',import.meta.url).href);
  const group=new T.Group();
  scene.add(group);
  const hands=[],byCode=new Map();
  const rows=[
    ['Escape Backquote F1 Digit1 KeyQ KeyA Tab CapsLock ShiftLeft ControlLeft','F2 Digit2 KeyW KeyS KeyZ MetaLeft','F3 Digit3 KeyE KeyD KeyX KeyC AltLeft','F4 F5 Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB',''],
    ['F11 F12 PrintScreen ScrollLock Pause PageUp PageDown ArrowRight NumpadAdd NumpadEnter NumpadSubtract Digit0 KeyP Minus Equal Backspace BracketLeft BracketRight Backslash Semicolon Quote Enter ShiftRight ControlRight','F10 Home End Numpad9 Numpad6 Numpad3 NumpadMultiply Digit9 KeyO KeyL Slash ContextMenu','F8 F9 ArrowUp ArrowDown Numpad8 Numpad5 Numpad2 NumpadDivide Digit8 KeyI KeyK Period Fn','F6 F7 Insert Delete ArrowLeft NumLock Numpad7 Numpad4 Numpad1 Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM Comma','Space AltRight MetaRight Numpad0 NumpadDecimal']
  ];
  for(const [i,side] of [-1,1].entries()){
    const palm=new T.Group();
    palm.scale.x=side;
    const origin=new V(side*2.23,-2.33,.99);
    palm.position.copy(origin);
    group.add(palm);
    const source=model.getObjectByName('Hand');
    const mesh=new T.Mesh(source.geometry.clone(),skin);
    mesh.userData=source.userData;
    mesh.castShadow=true;
    palm.add(mesh);
    const profile=[[0,-.47],[.61,-.47],[.69,-.45],[.74,-.39],[.75,-.32],
      [.735,.28],[.72,.36],[.68,.41],[.62,.43],[0,.43]];
    const cuff=new T.Mesh(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48),gold);
    cuff.position.set(.37,-1.31,-.155);
    cuff.rotation.set(.34,0,.34,"ZXY");
    cuff.scale.z=.76;
    cuff.castShadow=true;
    palm.add(cuff);
    const {fingers,pose}=bind(mesh);
    fingers.forEach((f,j)=>{
      f.home=f.tip.clone().multiply(palm.scale).add(origin);
      for(const code of rows[i][j].split(' ').filter(Boolean))byCode.set(code,f);
    });
    hands.push({palm,origin,fingers,pose,shift:new V()});
  }
  let split, visible=true, slamStart=-Infinity;
  function finishSlam(){
    slamStart=-Infinity;
    group.visible=visible;
    for(const {palm,origin,pose,shift,fingers} of hands){
      palm.rotation.x=0;
      palm.position.copy(origin);
      shift.setScalar(0);
      for(const f of fingers)f.offset.setScalar(0);
      pose();
    }
  }
  const thumbSides=new Map([
    ['Space',0],['MetaLeft',0],['AltLeft',0],
    ['Enter',1],['AltRight',1],['ControlRight',1]
  ]);
  function fingerFor(code){
    if(split && thumbSides.has(code))return hands[thumbSides.get(code)].fingers[4];
    return byCode.get(code);
  }
  function align(){
    if(Number.isFinite(slamStart))finishSlam();
    split=!keys.has("Digit1");
    const home=keys.get('KeyA').getWorldPosition(new V());
    for(const {palm,origin,fingers,pose,shift} of hands){
      origin.set(home.x+5.25*.68+palm.scale.x*2.23,home.y-2.33,.99);
      if(split)origin.set(palm.scale.x*3.1,-2.15,.99);
      palm.position.copy(origin);
      shift.setScalar(0);
      for(const f of fingers){
        f.targets.clear();
        f.offset.setScalar(0);
        f.home.copy(f.tip).multiply(palm.scale).add(origin);
      }
      pose();
    }
  }
  align();
  return {
    align,
    slam(){
      group.visible=true;
      slamStart=performance.now();
    },
    cancelSlam(){if(Number.isFinite(slamStart))finishSlam();},
    press(code) {
      if(!group.visible)return;
      const finger=fingerFor(code);
      if(!finger)return;
      const target=keys.get(code).getWorldPosition(new V());
      // Land the finger pad on the depressed cap, accounting for each row.
      const surface = keys.get(code).geometry;
      if(!surface.boundingBox)surface.computeBoundingBox();
      target.z += (surface.boundingBox.max.y-.0034)*.68/.01905 + .19;
      if(!split && code==='Space')target.x+=.79+.625*.68;
      finger.targets.set(code,{target,until:Infinity,start:performance.now()});
    },
    release(code) {
      const entry=fingerFor(code)?.targets.get(code);
      if(entry)entry.until=entry.start+125;
    },
    update(dt){
      if(!group.visible)return;
      const now=performance.now();
      if(Number.isFinite(slamStart)){
        const t=(now-slamStart)/1000;
        if(t>=1.15)finishSlam();
        else{
          const smooth=T.MathUtils.smoothstep;
          const curl=smooth(t,0,.32)*(1-smooth(t,.74,1.15));
          const lift=smooth(t,0,.36)*(1-smooth(t,.36,.5));
          const bounce=Math.max(0,Math.sin(Math.PI*(t-.5)/.22))*(t>.5 && t<.72);
          for(const {palm,origin,pose} of hands){
            palm.position.copy(origin);
            palm.position.y+=curl*1.59;
            palm.position.z+=curl*.46+lift*1.42+bounce*.32;
            palm.rotation.x=.22*lift;
            pose(curl);
          }
          return 1-smooth(Math.abs(t-.5),.025,.115);
        }
      }
      for(const {palm,origin,fingers,pose,shift} of hands){
        const move=new V();
        let active=0;
        for(const f of fingers){
          for(const [code,item] of f.targets)if(item.until<now)f.targets.delete(code);
          f.goal=Array.from(f.targets.values()).at(-1)?.target;
          if(f.goal){
            move.add(f.goal.clone().sub(f.home));
            active++;
          }
        }
        if(active){
          move.divideScalar(active);
          move.multiplyScalar(Math.max(.84,1-.55/Math.max(.01,move.length())));
        }
        move.z*=.32;
        if(!active&&shift.lengthSq()<1e-7&&fingers.every(f=>f.offset.lengthSq()<1e-7))continue;
        const blend=1-Math.exp(-(active?36:19)*dt);
        shift.lerp(move,blend);
        palm.position.copy(origin).add(shift);
        for(const f of fingers){
          const delta=f.goal ? f.goal.clone().sub(f.home).sub(move).multiply(palm.scale) : new V();
          delta.clampLength(0,.69);
          f.offset.lerp(delta,blend);
        }
        pose();
      }
    },
    set visible(value){
      visible=value;
      group.visible=value || Number.isFinite(slamStart);
      if(!value)for(const hand of hands)for(const f of hand.fingers)f.targets.clear();
    }
  };
}
