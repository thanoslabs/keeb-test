import * as T from '../vendor/three/three.module.js';

function screen(board,name){
  const canvas=document.createElement('canvas');
  canvas.width=144;
  canvas.height=360;
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  const face=new T.Mesh(new T.PlaneGeometry(.0144,.036),
    new T.MeshBasicMaterial({map,toneMapped:false}));
  face.rotation.x=-Math.PI/2;
  face.position.y=.00055;
  board.getObjectByName(name).add(face);
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';
  return draw=>{
    ctx.fillStyle='#071114';
    ctx.fillRect(0,0,144,360);
    ctx.fillStyle='#a1fff2';
    draw(ctx);
    map.needsUpdate=true;
  };
}

export function corneDisplays(board){
  const speed=screen(board,'Speed'), graph=screen(board,'Graph');
  const times=[];
  let next=0;
  return {
    press(code){
      if(/^(Key[A-Z]|Space|Comma|Period|Slash|Semicolon|Quote)$/.test(code)){
        times.push(performance.now());
        next=0;
      }
    },
    reset(){times.length=0;next=0;},
    update(now){
      if(now<next)return;
      while(times.length && now-times[0]>=6000)times.shift();
      next=times.length ? now+100 : Infinity;
      // Six seconds at five characters per word gives two WPM per press.
      speed(g=>{
        g.font='bold 98px monospace';
        g.fillText(String(times.length*2),72,182,138);
        g.fillRect(12,211,120,5);
        g.font='bold 60px monospace';
        g.fillText('WPM',72,286);
      });
      graph(g=>{
        const bins=Array(12).fill(0);
        for(const t of times)bins[Math.floor((now-t)/500)]++;
        bins.forEach((count,i)=>{
          g.fillRect(10,320-i*26,Math.min(124,9+count*17),16);
        });
      });
    }
  };
}
