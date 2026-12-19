import * as T from '../vendor/three/three.module.js';

const words=['easteregg','love','rage','night','day'];
const prefixes=new Set(words.flatMap(word=>Array.from(word,(_,i)=>word.slice(0,i+1))));

// Retain only a matching prefix, never a running copy of the typed text.
export function commands(trigger){
  let prefix='', enabled=false;
  return {
    get enabled(){return enabled;},
    reset(){prefix='';},
    press(code){
      if(/^Shift/.test(code))return;
      prefix=/^Key[A-Z]$/.test(code) ? prefix+code[3].toLowerCase() : '';
      while(prefix && !prefixes.has(prefix))prefix=prefix.slice(1);
      if(!words.includes(prefix))return;
      const word=prefix;
      prefix='';
      if(word==='easteregg'){
        enabled=!enabled;
        trigger(enabled?'on':'off');
      }else if(enabled)trigger(word);
    }
  };
}

export function lighting(scene,sky,key,fill,lamp,desk){
  const wood=desk.material.color.clone();
  const moonlit=new T.Color('#718cc0');
  const colors=[sky,key,fill,lamp].map((light,i)=>[
    light,light.color.clone(),new T.Color(['#92afff','#789aff','#90bcff','#ff9958'][i]),
    light.intensity,[.38,.59,.55,19][i]
  ]);
  let override=null, next=0, target, mix;
  return {
    get period(){return target ? 'night' : 'day';},
    set(value){override=value;next=0;},
    update(now,dt){
      if(now>=next){
        const hour=new Date().getHours();
        target=Number(override ?? (hour<7 || hour>=19));
        next=now+1000;
      }
      if(mix===target)return;
      mix=mix===undefined ? target : T.MathUtils.damp(mix,target,3,dt);
      if(Math.abs(mix-target)<.001)mix=target;
      for(const [light,day,night,a,b] of colors){
        light.color.lerpColors(day,night,mix);
        light.intensity=T.MathUtils.lerp(a,b,mix);
      }
      desk.material.color.lerpColors(wood,moonlit,mix);
      scene.environmentIntensity=T.MathUtils.lerp(.23,.11,mix);
    }
  };
}

export function heartWave(scene){
  const shape=new T.Shape();
  shape.moveTo(0,-.49);
  shape.bezierCurveTo(.11,-.36,.49,-.12,.49,.17);
  shape.bezierCurveTo(.49,.49,.14,.54,0,.29);
  shape.bezierCurveTo(-.14,.54,-.49,.49,-.49,.17);
  shape.bezierCurveTo(-.49,-.12,-.11,-.36,0,-.49);
  const geometry=new T.ExtrudeGeometry(shape,{depth:.14,bevelThickness:.06,bevelSize:.045,bevelSegments:4});
  geometry.center();
  const materials=['#ff285b','#ff89b2','#ff4356','#ffd1df'].map(color=>
    new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.48,roughness:.24}));
  const hearts=Array.from({length:32},(_,i)=>{
    const mesh=new T.Mesh(geometry,materials[i%4]);
    mesh.visible=false;
    scene.add(mesh);
    return mesh;
  });
  let start=-Infinity;
  return {
    launch(keys){
      const sources=[...keys.values()].filter(k=>/^Key[A-Z]$/.test(k.userData.code));
      sources.sort((a,b)=>a.position.x-b.position.x);
      start=performance.now();
      hearts.forEach((mesh,i)=>{
        const source=sources[Math.floor(i*sources.length/hearts.length)];
        mesh.userData={origin:source.getWorldPosition(new T.Vector3()),size:.28+.39*Math.random(),
          drift:Math.random()-.5,delay:i*.036+Math.random()*.14};
      });
    },
    stop(){start=-Infinity;for(const heart of hearts)heart.visible=false;},
    update(now){
      if(start===-Infinity)return;
      const elapsed=(now-start)/1000;
      if(elapsed>3.4)return this.stop();
      for(const [i,heart] of hearts.entries()){
        const {origin,size,drift,delay}=heart.userData;
        const t=(elapsed-delay)/2;
        heart.visible=t>0 && t<1;
        if(!heart.visible)continue;
        heart.position.copy(origin);
        heart.position.x+=drift*t*2+.18*Math.sin(7*t+i);
        heart.position.y+=t*.8;
        heart.position.z+=.27+t*(3.9+drift);
        heart.rotation.set(.77,.56*Math.sin(6*t+i),drift+.16*Math.sin(t*9),'XYZ');
        heart.scale.setScalar(size*T.MathUtils.smoothstep(t,0,.14)*(1-T.MathUtils.smoothstep(t,.67,1)));
      }
    }
  };
}
