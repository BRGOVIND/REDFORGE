// Render a static field of glyphs once per camera orientation. All coordinates
// stay in the source plate's space, shared with the signs and the hit targets.
const alphabet = ' .,:;-~=+*ox%#MW@|/\\_![]:01';
const cellW = 7, cellH = 10;

function glyphs() {
  const strip = document.createElement('canvas');
  strip.width = cellW * alphabet.length;
  strip.height = cellH;
  const ctx = strip.getContext('2d');
  ctx.font = 'bold 10px Consolas, monospace';
  ctx.fillStyle = 'white';
  ctx.textAlign = 'center';
  for (let i=0; i<alphabet.length; i++) {
    ctx.fillText(alphabet[i],(i+.5)*cellW,8,cellW);
  }
  return strip;
}

export function renderSkyline(image, canvas, plate) {
  const {width,height,windows,original} = plate;
  if (!image.complete || image.naturalWidth!==width || canvas.dataset.plate===String(width)) return;

  const source = document.createElement('canvas');
  source.width=width;
  source.height=height;
  const scene=source.getContext('2d');
  scene.drawImage(image,0,0);
  // Swap lit and unlit panes before sampling. The glass detail and shadows
  // come from the same tower, and a resize never reshuffles the floor plan.
  original?.forEach(([cx,cy,w,h],i)=>{
    const y=windows[i][1];
    if(cy===y) return;
    const left=Math.floor(cx-w/2)-4;
    const from=Math.floor(cy-h/2)-3, to=Math.floor(y-h/2)-3;
    w+=8; h+=6;
    scene.drawImage(image,left,to,w,h,left,from,w,h);
    scene.drawImage(image,left,from,w,h,left,to,w,h);
  });

  const cols=original ? 112 : 308;
  const rows=Math.round(height/width*cols*cellW/cellH);
  const sample=document.createElement('canvas');
  sample.width=cols; sample.height=rows;
  const sampler=sample.getContext('2d');
  sampler.imageSmoothingQuality='high';
  sampler.drawImage(source,0,0,cols,rows);
  const pixels=sampler.getImageData(0,0,cols,rows).data;
  const values=new Float32Array(cols*rows);
  for(let n=0;n<values.length;n++) {
    values[n]=pixels[n*4]*.27+pixels[n*4+1]*.63+pixels[n*4+2]*.10;
  }
  const movable=new Uint8Array(cols*rows);
  const ink=glyphs();
  canvas.width=cols*cellW;
  canvas.height=rows*cellH;
  const ctx=canvas.getContext('2d');
  // A finer layer of type fills the mullions and concrete between large glyphs.
  const fine=document.createElement('canvas');
  fine.width=ink.width;
  fine.height=cellH;
  const small=fine.getContext('2d');
  for(let i=0;i<alphabet.length;i++) {
    small.globalAlpha=.3;
    for(let k=0;k<4;k++) {
      const letter=5+(i*3+k*7)%19;
      small.drawImage(ink,letter*cellW,0,cellW,cellH,(i+k%2*.5)*cellW,Math.floor(k/2)*5,cellW*.5,5);
    }
    small.globalAlpha=1;
    small.drawImage(ink,i*cellW,0,cellW,cellH,i*cellW,0,cellW,cellH);
  }
  for(let row=0;row<rows;row++) {
    for(let col=0;col<cols;col++) {
      const n=row*cols+col;
      const tone=values[n];
      const dx=col && col+1<cols ? values[n+1]-values[n-1] : 0;
      const dy=row && row+1<rows ? values[n+cols]-values[n-cols] : 0;
      const contrast=Math.max(Math.abs(dx),Math.abs(dy));
      const noise=((col*719+row*983+col*row*31)%149)/149;
      let glyph=Math.min(16,Math.floor(Math.sqrt(Math.max(0,tone-5))*1.45+noise*3-1));
      // Use the direction of each edge for railings, window frames and cables.
      if(contrast>11 && tone<85 && noise<.76) {
        if(Math.abs(dx)>Math.abs(dy)*1.7) glyph=noise>.42 ? 17 : 21;
        else if(Math.abs(dy)>Math.abs(dx)*1.7) glyph=noise>.3 ? 7 : 5;
        else glyph=dx*dy>0 ? 18 : 19;
      }
      // Sparse punctuation in smooth sky leaves a clean silhouette at the roofline.
      const air=row<rows*.63 && tone>17 && contrast<3.4;
      if(air) {
        if(noise<.62) continue;
        glyph=noise>.94 ? 3 : 1;
      }
      if(glyph<=0) continue;
      if(!air) {
        // Break up repeated midtones with recognizable type, keeping edge strokes.
        if(glyph>=4 && glyph<=16 && noise>.68) {
          const variants=glyph<10 ? '+/01x[]' : 'M#@%W';
          glyph=alphabet.indexOf(variants[(row+col*13+n*7)%variants.length]);
        }
        if(tone>8 && noise>.35) movable[n]=1;
      }
      ctx.drawImage(air?ink:fine,glyph*cellW,0,cellW,cellH,col*cellW,row*cellH,cellW,cellH);
    }
  }
  // Reinforce the type, then color its strokes from the full-resolution plate.
  ctx.globalAlpha=.36;
  ctx.drawImage(canvas,0,0);
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-in';
  scene.globalCompositeOperation='lighter';
  scene.drawImage(source,0,0);
  ctx.drawImage(source,0,0,canvas.width,canvas.height);
  // Color the printed strokes in the interactive panes, leaving the gaps dark.
  ctx.globalCompositeOperation='source-atop';
  ctx.save();
  ctx.scale(canvas.width/width,canvas.height/height);
  ctx.fillStyle='#ffe33580';
  for(const [x,y,w,h] of windows) ctx.fillRect(x-w/2,y-h/2,w,h);
  ctx.restore();
  ctx.globalCompositeOperation='source-over';
  canvas.dataset.plate=String(width);
  return makeScatter(canvas,movable,cols,rows);
}

// Keep an untouched print. Only cells touched by the moving beam get animated.
function makeScatter(canvas,movable,cols,rows) {
  const still=document.createElement('canvas');
  still.width=canvas.width;
  still.height=canvas.height;
  still.getContext('2d').drawImage(canvas,0,0);
  const ctx=canvas.getContext('2d');
  // Reuse a cell's direction and motion state on repeated passes.
  const cells=new Array(cols*rows);
  const moving=[];
  const visible=[];
  let dirty, last=0;

  return function scatter(now,box,beam,radius,force,paused) {
    if(force<.025) force=0;
    if(!moving.length && !force) return;
    const dt=Math.min(65,now-last);
    last=now;
    if(dirty) {
      ctx.clearRect(...dirty);
      ctx.drawImage(still,...dirty,...dirty);
      dirty=null;
    }
    if(paused) {
      for(const key of moving) key.active=false;
      moving.length=0;
      return;
    }
    const [left,top,width,height]=box;
    const stepX=width/cols, stepY=height/rows;
    const x=beam.x-left, y=beam.y-top;
    // A repeatable direction per key keeps motion fluid when the beam doubles back.
    if(force>0) {
      const endX=Math.min(cols,(x+radius)/stepX), endY=Math.min(rows,(y+radius)/stepY);
      for(let j=Math.max(0,Math.floor((y-radius)/stepY));j<endY;j++) {
        for(let i=Math.max(0,Math.floor((x-radius)/stepX));i<endX;i++) {
          const n=j*cols+i;
          if(!movable[n]) continue;
          const dx=((i+.5)*stepX-x)/radius, dy=((j+.5)*stepY-y)/radius;
          const falloff=1-dx*dx-dy*dy;
          if(falloff<=0) continue;
          const power=1.12*force*falloff*falloff;
          if(power<.025) continue;
          let key=cells[n];
          if(!key) {
            const angle=n*2.39996; // Golden angle
            key=cells[n]={x:i*cellW,y:j*cellH,ux:Math.cos(angle),uy:Math.sin(angle),active:false};
          }
          if(!key.active) {
            key.dx=key.dy=0;
            key.active=true;
            moving.push(key);
          }
          key.tx=(key.ux*7+dx*12)*power;
          key.ty=(key.uy*7+dy*12)*power;
        }
      }
    }
    const attack=1-Math.exp(-dt/42), release=Math.exp(-dt/135);
    // Restore the original glyph once its drift is below a third of a screen pixel.
    const cutoffSq=(.33/Math.max(stepX/cellW,stepY/cellH))**2;
    visible.length=0;
    let l=canvas.width,t=canvas.height,r=0,b=0,count=0;
    for(const k of moving) {
      const pushed=k.tx!==undefined;
      if(pushed) {
        k.dx+=(k.tx-k.dx)*attack;
        k.dy+=(k.ty-k.dy)*attack;
        k.tx=undefined;
      } else {
        k.dx*=release;
        k.dy*=release;
      }
      const displaced=k.dx*k.dx+k.dy*k.dy>=cutoffSq;
      if(!pushed && !displaced) {k.active=false;continue;}
      moving[count++]=k;
      // Even on high refresh displays, let small impulses build up over frames.
      if(!displaced) continue;
      visible.push(k);
      ctx.clearRect(k.x,k.y,cellW,cellH);
      l=Math.min(l,k.x); t=Math.min(t,k.y);
      r=Math.max(r,k.x+cellW); b=Math.max(b,k.y+cellH);
    }
    moving.length=count;
    if(!visible.length) return;
    for(const k of visible) {
      ctx.drawImage(still,k.x,k.y,cellW,cellH,k.x+k.dx,k.y+k.dy,cellW,cellH);
    }
    // Include the displaced edges so the last frame restores the exact print.
    dirty=[l-12,t-12,r-l+24,b-t+24];
  };
}
