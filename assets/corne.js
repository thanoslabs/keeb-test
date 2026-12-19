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
  let icon, iconStart;
  let next=0, enabled=false, word, started;

  return {
    effect(action){
      enabled=action!=='off';
      word=action;
      started=performance.now();
      next=0;
    },
    press(code){
      if(/^(Key[A-Z]|Space|Comma|Period|Slash|Semicolon|Quote)$/.test(code)){
        times.push(performance.now());
        next=0;
      }
    },
    reset(){times.length=0;next=0;},
    update(now,period){
      if(icon!==period){
        iconStart=icon ? now : -Infinity;
        icon=period;
        next=0;
      }
      if(now<next)return;
      while(times.length && now-times[0]>=6000)times.shift();
      next=enabled || times.length || now-iconStart<700 ? now+100 : Infinity;
      // Six seconds at five characters per word gives two WPM per press.
      speed(g=>{
        skyIcon(g,icon,now-iconStart);
        g.font='bold 98px monospace';
        g.fillText(String(times.length*2),72,182,138);
        g.fillRect(12,211,120,5);
        g.font='bold 60px monospace';
        g.fillText('WPM',72,286);
      });
      graph(g=>{
        if(enabled)return companion(g,now,word,now-started);
        const bins=Array(12).fill(0);
        for(const t of times)bins[Math.floor((now-t)/500)]++;
        bins.forEach((count,i)=>{
          g.fillRect(10,320-i*26,Math.min(124,9+count*17),16);
        });
      });
    }
  };
}

const sprites={
  love:['0##0##0','#######','#######','0#####0','00###00','000#000'],
  night:['000###000','00##00000','0##000000','###000000','###00000#','####000##','0#######0','00#####00'],
  day:['0000#0000','0#00000#0','000###000','00#####00','#0#####0#','00#####00','000###000','0#00000#0','0000#0000']
};

// Each eye is mirrored across the face. Keep the smile level with the eyes.
const smile=['#..#','.##.'];
const faces={
  idle:{eye:['.####','.####','.####','.####'],mouth:smile},
  blink:{eye:['.....','.....','.####'],mouth:smile},
  love:{eye:['##.##','#####','#####','.###.','..#..'],mouth:smile,color:'#ff5487'},
  day:{eye:['.....','..##.','.#..#','.#..#'],mouth:['####','####','.##.'],color:'#ffdf72'},
  night:{eye:['.....','.....','.#..#','..##.'],mouth:['.##.','#..#','.##.'],color:'#bbcaff'},
  rage:{eye:['##...','.##..','..###','..##.'],mouth:['.##.','#..#'],color:'#ff724d'}
};

function pixels(g,rows,x,y,step=1){
  rows.forEach((row,j)=>{
    for(let k=0;k<row.length;k++){
      if(row[k]==='#')g.fillRect(x+k*step,y+j,1,1);
    }
  });
}

function skyIcon(g,word,elapsed){
  g.save();
  g.beginPath();
  g.rect(0,0,144,102);
  g.clip();
  g.scale(10,10);
  g.fillStyle=word==='night'?'#d7e6ff':'#ffcf51';
  const rise=T.MathUtils.smoothstep(elapsed,0,700);
  pixels(g,sprites[word],2.7,Math.round(11-10*rise));
  g.restore();
}

function companion(g,now,word,elapsed){
  g.save();
  g.scale(9,9); // 16 by 40 pixels
  const reacting=faces[word] && elapsed<(word==='rage'?1400:3200);
  const mood=reacting?word:now%3400<150?'blink':'idle';
  const face=faces[mood];
  const y=17+Math.round(Math.sin(now/520))+(mood==='night'?2:0);
  if(mood==='love'){
    g.fillStyle='#ff557e';
    // Leave the eyes and mouth clear as the icons rise past them.
    g.save();
    g.beginPath();
    g.rect(0,0,16,y-1);
    g.rect(0,y+8,16,40);
    g.clip();
    for(let i=0;i<4;i++){
      const t=(elapsed-i*470)/1600;
      const top=40-t*48;
      const left=4+Math.round(3*Math.sin(t*6+i*3));
      pixels(g,sprites[word],left,Math.round(top));
    }
    g.restore();
  }
  g.fillStyle=face.color || '#a1fff2';
  pixels(g,face.eye,0,y);
  pixels(g,face.eye,15,y,-1);
  g.fillStyle=mood==='rage'?'#ff724d':'#cefff9';
  pixels(g,face.mouth,6,y+2);
  g.restore();
}
