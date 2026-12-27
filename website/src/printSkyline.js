// Render a static field of glyphs once per camera orientation. All coordinates
// stay in the source plate's space, shared with the signs and the hit targets.
const alphabet = ' .,:;-~=+*ox%#MW@|/\\_![]:01';
const cellW = 7, cellH = 10;

function surface() {
  return typeof document==='undefined' ? new OffscreenCanvas(1,1) : document.createElement('canvas');
}

function glyphs() {
  const strip = surface();
  strip.width = cellW * alphabet.length;
  strip.height = cellH;
  const ctx = strip.getContext('2d', {willReadFrequently:true});
  ctx.font = 'bold 10px Consolas, monospace';
  ctx.fillStyle = 'white';
  ctx.textAlign = 'center';
  for (let i=0; i<alphabet.length; i++) {
    ctx.fillText(alphabet[i],(i+.5)*cellW,8,cellW);
  }
  return strip;
}

export function printSkyline(image, plate) {
  const {width,height,windows,original} = plate;


  const source = surface();
  source.width=width;
  source.height=height;
  const scene=source.getContext('2d',{willReadFrequently:true});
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
  const sample=surface();
  sample.width=cols; sample.height=rows;
  const sampler=sample.getContext('2d',{willReadFrequently:true});
  sampler.imageSmoothingQuality='high';
  sampler.drawImage(source,0,0,cols,rows);
  const pixels=sampler.getImageData(0,0,cols,rows).data;
  const values=new Float32Array(cols*rows);
  for(let n=0;n<values.length;n++) {
    values[n]=pixels[n*4]*.27+pixels[n*4+1]*.63+pixels[n*4+2]*.10;
  }
  const movable=new Uint8Array(cols*rows);
  const ink=glyphs();

  // Finish the print on the sampling surface before uploading it. Reading
  // the large displayed canvas back would stall the first interactive frame.
  sample.width=cols*cellW;
  sample.height=rows*cellH;
  const ctx=sampler;
  // A finer layer of type fills the mullions and concrete between large glyphs.
  const fine=surface();
  fine.width=ink.width;
  fine.height=cellH;
  const small=fine.getContext('2d',{willReadFrequently:true});
  for(let i=0;i<alphabet.length;i++) {
    small.globalAlpha=.3;
    for(let k=0;k<4;k++) {
      const letter=5+(i*3+k*7)%19;
      small.drawImage(ink,letter*cellW,0,cellW,cellH,(i+k%2*.5)*cellW,Math.floor(k/2)*5,cellW*.5,5);
    }
    small.globalAlpha=1;
    small.drawImage(ink,i*cellW,0,cellW,cellH,i*cellW,0,cellW,cellH);
  }
  // Stamp the glyph atlas into one buffer. Dispatching a canvas draw per
  // character used to block the first frame on slower graphics drivers.
  const stripPixels = sheet => new Uint32Array(
    sheet.getContext('2d').getImageData(0,0,sheet.width,cellH).data.buffer
  );
  const plain=stripPixels(ink), detailed=stripPixels(fine);
  const print=ctx.createImageData(sample.width,sample.height);
  const out=new Uint32Array(print.data.buffer);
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
      const strip=air?plain:detailed;
      let from=glyph*cellW, to=row*cellH*sample.width+col*cellW;
      for(let line=0;line<cellH;line++) {
        for(let x=0;x<cellW;x++) out[to+x]=strip[from+x];
        from+=ink.width;
        to+=sample.width;
      }
    }
  }
  ctx.putImageData(print,0,0);
  // Reinforce the type, then color its strokes from the full-resolution plate.
  ctx.globalAlpha=.36;
  ctx.drawImage(sample,0,0);
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='source-in';
  scene.globalCompositeOperation='lighter';
  scene.drawImage(source,0,0);
  ctx.drawImage(source,0,0,sample.width,sample.height);
  // Color the printed strokes in the interactive panes, leaving the gaps dark.
  ctx.globalCompositeOperation='source-atop';
  ctx.save();
  ctx.scale(sample.width/width,sample.height/height);
  ctx.fillStyle='#ffe33580';
  for(const [x,y,w,h] of windows) ctx.fillRect(x-w/2,y-h/2,w,h);
  ctx.restore();
  const still=ctx.getImageData(0,0,sample.width,sample.height);
  return {still,movable,cols,rows};
}
