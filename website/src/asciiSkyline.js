import { printSkyline } from './printSkyline.js';

const cellW = 7, cellH = 10;

async function prepare(image,plate) {
  if (typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap === 'function') {
    let worker;
    try {
      worker = new Worker(new URL('./skyline.worker.js',import.meta.url),{type:'module'});
      const bitmap = await createImageBitmap(image);
      return await new Promise((resolve,reject)=>{
        worker.onmessage = e=>resolve(e.data);
        worker.onerror = reject;
        worker.postMessage({bitmap,plate},[bitmap]);
      });
    } catch {
      // Older browsers can support workers without supporting 2D canvas in them.
    } finally {
      worker?.terminate();
    }
  }
  return printSkyline(image,plate);
}

export async function renderSkyline(image,canvas,plate) {
  const key=String(plate.width);
  if (!image.complete || image.naturalWidth!==plate.width || canvas.dataset.plate===key) return;
  canvas.dataset.plate=key;
  const {still,movable,cols,rows}=await prepare(image,plate);
  if (!canvas.isConnected || canvas.dataset.plate!==key) return;
  canvas.width=still.width;
  canvas.height=still.height;
  canvas.getContext('2d').putImageData(still,0,0);
  return makeScatter(canvas,still,movable,cols,rows);
}

// Keep an untouched print. Only cells touched by the moving beam get animated.
function makeScatter(canvas,print,movable,cols,rows) {
  const ctx=canvas.getContext('2d');
  const {width:stride,height:lines}=canvas;
  // Keep one immutable snapshot, and reuse a small buffer for the trail.
  const still=new Uint32Array(print.data.buffer);
  let patch, buffer;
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
    const restored=!!dirty;
    if(paused) {
      if(dirty) ctx.putImageData(print,0,0,...dirty);
      dirty=null;
      for(const key of moving) key.active=false;
      moving.length=0;
      return restored;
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
      l=Math.min(l,k.x); t=Math.min(t,k.y);
      r=Math.max(r,k.x+cellW); b=Math.max(b,k.y+cellH);
    }
    moving.length=count;
    if(!visible.length) {
      if(dirty) ctx.putImageData(print,0,0,...dirty);
      dirty=null;
      return restored;
    }
    // Restore the region once, then stamp all moving keys in memory. One
    // transfer replaces hundreds of clearRect/drawImage calls per pointer frame.
    l=Math.max(0,l-12); t=Math.max(0,t-12);
    const pw=Math.min(stride,r+12)-l, ph=Math.min(lines,b+12)-t;
    if(dirty && (dirty[0]<l || dirty[1]<t || dirty[0]+dirty[2]>l+pw || dirty[1]+dirty[3]>t+ph)) {
      ctx.putImageData(print,0,0,...dirty);
    }
    if(!patch || patch.width<pw || patch.height<ph) {
      patch=ctx.createImageData(Math.ceil(pw/128)*128,Math.ceil(ph/128)*128);
      buffer=new Uint32Array(patch.data.buffer);
    }
    const pitch=patch.width;
    for(let j=0;j<ph;j++) {
      const start=(t+j)*stride+l;
      buffer.set(still.subarray(start,start+pw),j*pitch);
    }
    for(const k of visible) {
      let pos=(k.y-t)*pitch+k.x-l;
      for(let j=0;j<cellH;j++,pos+=pitch) buffer.fill(0,pos,pos+cellW);
    }
    for(const k of visible) {
      const x=k.x+Math.round(k.dx)-l, y=k.y+Math.round(k.dy)-t;
      if(x<0 || y<0 || x+cellW>pw || y+cellH>ph) continue;
      let src=k.y*stride+k.x, dest=y*pitch+x;
      for(let j=0;j<cellH;j++,src+=stride,dest+=pitch) {
        for(let i=0;i<cellW;i++) {
          const pixel=still[src+i];
          if(pixel) buffer[dest+i]=pixel;
        }
      }
    }
    ctx.putImageData(patch,l,t,0,0,pw,ph);
    dirty=[l,t,pw,ph];
    return true;
  };
}
