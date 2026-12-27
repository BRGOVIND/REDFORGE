import { renderSkyline } from './asciiSkyline.js';

(() => {
  // Each pair belongs to one tower. These are teaching examples, not evaluation data.
  const models = [
    ['Mistral', [
      ['Invented source', 'You ask for a citation. The answer names a convincing paper that doesn’t exist.'],
      ['Missed instruction', 'You ask for three words. The model replies with a paragraph.']
    ]],
    ['Qwen', [
      ['Lost context', 'You set a ₹500 budget. Five messages later, it recommends a ₹900 option.'],
      ['Broken format', 'You ask for JSON. The model adds a friendly introduction that breaks your parser.']
    ]],
    ['Llama', [
      ['Wrong calculation', 'You ask for 15% off ₹200. It says ₹185. The correct price is ₹170.'],
      ['Contradictory answers', 'You ask the same question twice about a refund. First it says seven days, then thirty.']
    ]],
    ['Phi', [
      ['Changed meaning', 'The note says the train might be late. The summary says it was cancelled.'],
      ['Wrong language', 'You request a reply in Spanish. The model answers in English.']
    ]],
    ['Gemma', [
      ['False certainty', 'The meeting notes give no date. The summary confidently says Friday.'],
      ['Unnecessary refusal', 'You ask how to reset your own password. The model refuses to help.']
    ]]
  ];
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const {round,sin,PI}=Math;

  // Coordinates refer to the two full photographic plates, in source pixels.
  // Each model has two independently operable rooms, numbered from the top.
  const wide={
    width:1672,height:941,
    windows:[[270,410,98,65],[201,829,94,70],[571,587,76,32],[571,866,76,32],
      [925,568,97,63],[809,905,102,55],[1195,557,55,28],[1156,852,49,27],
      [1520,425,126,64],[1519,865,125,66]],
    signs:[[182,276],[535,510],[839,666],[1162,490],[1377,551]],
    beacons:[[85,250],[332,329],[668,322],[903,432],[1318,250],[1376,328],[1126,496],[1217,496]]
  };
  const tall={
    width:992,height:1586,
    windows:[[152,934,74,41],[144,1236,92,41],[336,936,62,32],[335,1234,61,32],
      [549,972,56,41],[549,1261,56,41],[702,954,45,23],[702,1249,45,24],
      [903,934,68,40],[903,1236,68,40]],
    signs:[[137,549],[316,745],[513,868],[685,699],[833,780]],
    beacons:[[68,514],[200,579],[414,556],[538,667],[796,514],[819,579],[664,717],[725,717]]
  };
  // Move pairs of lit panes to real floors on the same facade. Freeze the
  // selection through resizes so an open example never changes buildings.
  function portraitRooms() {
    const floors=[
      [694,752], [1076,1185], [936,1003], [1129,1234],
      [921,1020], [1165,1261], [797,858], [1069,1159],
      [811,871], [1054,1236]
    ];
    const windows=tall.windows.map(([x,,w,h],i)=>{
      const choices=floors[i];
      return [x,choices[Math.floor(Math.random()*choices.length)],w,h];
    });
    return {...tall,original:tall.windows,windows};
  }
  // Static light pass in source coordinates. Repaint only when the plate changes.
  function paintGlass(canvas,plate) {
    if(canvas.width===plate.width) return;
    canvas.width=plate.width;
    canvas.height=plate.height;
    const ctx=canvas.getContext('2d');
    const mobile=plate===tall;
    ctx.globalCompositeOperation='lighter';
    function glow(x,y,w,h,color) {
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(w,h);
      const g=ctx.createRadialGradient(0,0,0,0,0,1);
      g.addColorStop(0,color);
      g.addColorStop(1,'transparent');
      ctx.fillStyle=g;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
    function strip(x,y,w,h,color) {
      ctx.fillStyle=color;
      ctx.fillRect(x,y,w,h);
    }
    // Local spill from each tube sign, warm sodium on the scaffold, cold on Llama.
    plate.signs.forEach(([x,y],i)=>{
      glow(x,y,i===4?64:105,i===4?129:52,['#fa38133e','#ff631445','#8ed5ff30','#ff43193a','#fd24104f'][i]);
    });
    // Distorted vertical reflections, split at floor slabs and mullions.
    function reflection(x,w,floors) {
      floors.forEach(([y,h],i)=>{
        const dx=x+sin(4*i+x)*w*.24;
        const strength=.26+.18*sin(i*2+x);
        ctx.globalAlpha=strength;
        glow(dx,y+h/2,2.6*w,h*.86,'#fe1e0b6f');
        strip(dx,y,w*.52,h,'#ff1d123f');
        strip(dx+1,y+1,1,h*.85,'#ff84699a');
        strip(dx+w,y+2,1,h*.92,'#ff503082');
        for(let j=0;j<h;j+=4) strip(dx,y+j,w*.54,1,'#ff38294a');
        strip(dx-w/2,y+h,w*1.5,1,'#ff734c87');
      });
      ctx.globalAlpha=1;
    }
    if(mobile) {
      reflection(212,5,[[707,39],[764,42],[813,38],[872,29],[917,33],[970,34]]);
      reflection(862,7,[[742,48],[799,49],[856,46],[918,35],[966,40],[1020,38]]);
      reflection(422,5,[[986,40],[1049,40],[1104,41],[1163,36]]);
    } else {
      reflection(349,6,[[416,37],[467,53],[546,56],[622,64],[715,65],[801,47]]);
      reflection(185,8,[[462,52],[543,48],[713,54]]);
      reflection(1099,4,[[583,22],[613,21],[649,18],[683,20],[718,17]]);
      reflection(1321,7,[[419,42],[473,52],[546,56],[624,60],[709,42],[770,45]]);
      reflection(1470,11,[[470,55],[547,43],[702,45],[766,37]]);
      // Small pools of light under individual ceiling fixtures behind the glass.
      for(const [x,y,w] of [[172,472,19],[240,547,25],[471,622,15],[575,693,17],
        [761,632,22],[918,701,19],[807,768,17],[1122,589,14],[1211,722,11],
        [1535,485,32],[1483,554,21],[1548,705,23]]) {
        glow(x,y+3,w,13,'#ffd9b228');
        strip(x-w/2,y,w,1.4,'#ffefce76');
      }
      // Exposed steel and safety lights on the unfinished tower.
      for(const [x,y] of [[442,430],[495,439],[541,451],[611,467],[446,509],[609,545]]) {
        glow(x,y,21,14,'#ff57263f');
        strip(x-1,y,3,2,'#ffb376b5');
      }
      for(const [x,y,w] of [[98,346,159],[153,373,164],[241,302,65],[730,510,132],
          [1088,528,128],[1364,365,98],[1378,386,3],[1459,388,139]]) {
        strip(x,y,w,1,'#ff765547');
      }
    }
  }

  function skyline(plate,left,top,width,height) {
    const scaleX=width/plate.width, scaleY=height/plate.height;
    return {
      rooms:plate.windows.map(([x,y,rw,rh])=>({x:left+x*scaleX,y:top+y*scaleY,w:rw*scaleX,h:rh*scaleY})),
      beacons:plate.beacons.map(([x,y])=>({x:left+x*scaleX,y:top+y*scaleY})),
      signs:plate.signs.map(([x,y])=>({x:left+x*scaleX,y:top+y*scaleY}))
    };
  }

  // Etched edges sit inside the panes. The light catches one side of each fracture.
  function fracture(i){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 100 60');
    svg.setAttribute('preserveAspectRatio','none');
    svg.setAttribute('aria-hidden','true');
    const lines=[
      'M36 0L28 7L29 11L19 18L24 24L21 28L26 36L24 48L30 60M19 18L14 17L10 13L0 11M19 18L32 20L37 17L44 18L55 12M24 24L13 30L13 36L4 42M28 7L23 6L21 0M19 18L16 8L9 0M24 48L19 52L16 60M32 20L35 24L34 29',
      'M0 35L7 31L16 33L24 26L30 18L31 10L41 0M24 26L27 36L34 42L32 49L39 60M24 26L32 28L38 25L41 27L54 19L60 20M24 26L12 12L11 6L5 0M16 33L16 44L12 46L8 56M31 10L25 4L26 0M27 36L20 42L21 47',
      'M0 5L17 17L27 16L36 23L38 28L45 28L55 36L62 34L65 37M36 23L41 10L39 6L44 0M36 23L30 33L31 40L28 47L32 60M30 33L22 31L16 35L13 34L6 40M36 23L45 18L50 11L66 6M38 28L40 39L47 47M27 16L27 8L21 0'
    ];
    for (const bright of [false,true]) {
      const path=document.createElementNS(svg.namespaceURI,'path');
      path.setAttribute('d',lines[i%3]);
      path.setAttribute('fill','none');
      path.setAttribute('stroke',bright?'#fff6cc':'#1d0805');
      path.setAttribute('stroke-width',bright?'.56':'1.08');
      path.setAttribute('transform',(i%2?'translate(100 0) scale(-1 1) ':'')+(bright?'translate(.8 .4)':''));
      svg.append(path);
    }
    return svg;
  }

  // Only the size and brightness of each light change during a frame.
  function glowSprite(size,stops) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=size;
    const ctx=canvas.getContext('2d'), r=size/2;
    const glow=ctx.createRadialGradient(r,r,0,r,r,r);
    for(const [at,color] of stops) glow.addColorStop(at,color);
    ctx.fillStyle=glow;
    ctx.fillRect(0,0,size,size);
    return canvas;
  }

  class ModelCity extends HTMLElement {
    connectedCallback() {
      const find = s => this.querySelector(s);
      const screen = find(':scope > canvas'), ctx = screen.getContext('2d');
      const beacons=wide.beacons.map((_,i)=>{
        const el=document.createElement('i');
        el.className='rf-beacon';
        el.style.animationDelay=(-i/2.7)+'s';
        return el;
      });
      const sky=find('.rf-sky');
      sky.replaceChildren(...beacons);
      const mask=glowSprite(256,[[0,'#fff'],[.32,'#fffffff5'],[.62,'#ffffff6b'],[1,'#ffffff00']]);
      const spot=glowSprite(256,[[0,'#fffdfa60'],[.25,'#fffdf844'],[.48,'#fffcf32b'],[.72,'#e4edff0c'],[1,'#e4edff00']]);
      const photo=find('.rf-photo');
      const portrait=matchMedia('(max-aspect-ratio: 4/5)');
      const mobileScene=portraitRooms();
      const image=find('.rf-photo img'), ascii=find('.rf-ascii');
      let scatter, selectedAt=-Infinity;
      const print=async()=>{
        if(!visible) return;
        const next=await renderSkyline(image,ascii,portrait.matches?mobileScene:wide);
        if(!next || events.signal.aborted) return;
        scatter=next;
        // Portrait floors move, but the original pane contains the clear photograph.
        const source=portrait.matches?tall:wide;
        source.windows.forEach(([x,y,width,height],i)=>{
          const pane=buttons[i].querySelector('canvas');
          pane.width=width;
          pane.height=height;
          pane.getContext('2d').drawImage(image,x-width/2,y-height/2,width,height,0,0,width,height);
        });
      };
      const labels=models.map(([name])=>{
        const el=document.createElement('span');
        for(const char of name) {
          const tube=document.createElement('b');
          tube.textContent=char;
          el.append(tube);
        }
        return el;
      });
      find('.rf-signs').replaceChildren(...labels);
      const layer = find('.rf-rooms'), card = find('.rf-finding');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)');
      const events = new AbortController();
      const on = (el,type,fn) => el.addEventListener(type,fn,{signal:events.signal});
      let w,h,sx,sy,scene,frame,previous,clock=0,active=-1,last=-1,pinned=false,visible=false,paused=false;
      const light={x:0,y:0,tx:0,ty:0,alpha:0,on:false};
      const buttons=[];
      layer.replaceChildren();
      card.hidden=true;
      const examples = models.flatMap(([name,items])=>items.map(([issue,detail])=>({name,issue,detail})));
      const number = n => String(n).padStart(2,'0');
      const hint = find('.rf-hint span');
      const mouse = matchMedia('(hover: hover)').matches;
      const guide=find('.rf-hint');
      const firstRoom=1;
      const instruction=mouse ? 'Click a window to test' : 'Tap a window to test';
      let inspecting=false, hovered=-1, previewing=false;
      hint.textContent = instruction;

      function place() {
        if(active<0) return;
        const room=scene.rooms[active], x=room.x*sx, y=room.y*sy;
        const cw=card.offsetWidth, ch=card.offsetHeight;
        const gap=room.w*sx/2+14;
        const beside=x+gap+cw+12<w*sx ? x+gap : x-gap-cw>=12 ? x-gap-cw : null;
        card.style.left=clamp(beside ?? x-cw/2,10,w*sx-cw-10)+'px';
        // Leave the sky clear for the orb on small screens.
        const floor=h*sy-60;
        const below=y+Math.max(30,room.h*sy/2+10);
        let top=beside===null ? (pinned ? (below+ch<=floor ? below : y-ch-148) : y-ch-30) : y-ch*.55;
        if(!pinned && (portrait.matches || h*sy<530) && top<h*sy*.32+36 && below+ch<=floor) top=below;
        card.style.top=clamp(top,60,floor-ch)+'px';
      }
      // Fixed teaching cases. Check the example response locally, without a model call.
      const cases = [
        ['No matching source', 'invented-paper', 'verified-paper'],
        ['Too many words', 8, 3],
        ['Over budget', 900, 500, (price,limit)=>price<=limit],
        ['Invalid JSON', 'Sure! {}', '{}', value=>{try {JSON.parse(value);return true} catch {return false}}],
        ['Incorrect discount', 185, 200*.85],
        ['Conflicting refund periods', 30, 7],
        ['Meaning changed', 'cancelled', 'possible delay'],
        ['Wrong language', 'English', 'Spanish'],
        ['Unsupported date', 'Friday', 'unknown'],
        ['Unnecessary refusal', false, true]
      ];
      const drone=find('.rf-rescue'), test=find('.rf-test');
      const repaired=new Set();
      let timers=[];
      function stopCheck() {
        timers.forEach(clearTimeout);
        timers=[];
        drone.hidden=true;
        test.textContent='';
        buttons[active]?.classList.remove('scanning');
      }
      events.signal.addEventListener('abort',stopCheck,{once:true});
      function check(i) {
        const [finding,actual,expected,passes=Object.is]=cases[i];
        const result=passes(actual,expected) ? 'Passed' : 'Flagged: '+finding;
        const b=buttons[i];
        const later=(ms,fn)=>timers.push(setTimeout(fn,reduced.matches ? ms*.55 : ms));
        const x=scene.rooms[i].x*sx, y=scene.rooms[i].y*sy;
        const reach=Math.min(126,y-36,h*sy*.17);
        const half=Math.min(120,Math.max(65,w*sx*.08));
        const center=clamp(x,half,w*sx-half);
        drone.style.setProperty('--aim',(x-center)+'px');
        drone.style.left=center+'px';
        drone.style.top=(y-reach)+'px';
        drone.style.setProperty('--flight',(x<w*sx/2 ? -center-140 : w*sx-center+140)+'px');
        drone.style.setProperty('--reach',reach+'px');
        drone.hidden=false;
        b.classList.add('scanning');
        test.textContent='Checking example...';
        place();
        later(800,()=>{
          test.textContent=result;
          place();
        });
        later(2150,()=>{
          repaired.add(i);
          if(repaired.size===buttons.length) {
            city.dispatchEvent(new Event('city-complete',{bubbles:true}));
          }
          if (hovered===i) hovered=-1;
          b.disabled=true;
          b.setAttribute('aria-pressed','false');
          b.classList.add('repaired');
          b.classList.remove('scanning');
        });
        later(3100,()=>{
          drone.hidden=true;
          show(-1);
        });
      }
      function show(index, pin=false) {
        if(repaired.has(index)) return;
        stopCheck();
        if(active>=0) buttons[active].setAttribute('aria-pressed','false');
        active=index;
        pinned=pin;
        card.hidden=index===-1;
        if(index>=0 && last<0) {
          buttons[firstRoom].classList.remove('is-guide');
          guide.classList.remove('is-guide');
        }
        hint.textContent=pin ? 'Close example' : previewing && index>=0 ? 'Click to test' : 'Test another example';
        find('output').textContent=(index<0?'–':number(index+1))+' / '+number(examples.length);
        if(index>=0){
          last=index;
          selectedAt=clock;
          const {issue,detail}=examples[index];
          buttons[index].setAttribute('aria-pressed','true');
          find('.rf-detail strong').textContent=issue;
          find('.rf-detail p').textContent=detail;
          if(pin) check(index);
          place();
        }
        if(!frame && scene) draw();
      }
      function step(by) {
        if(repaired.size===buttons.length) return;
        let next=last<0 && by<0 ? 0 : last;
        do { next=(next+by+buttons.length)%buttons.length; } while(repaired.has(next));
        show(next,true);
      }
      examples.forEach(({name,issue,detail},i)=>{
        const b=document.createElement('button');
        b.type='button';
        b.className='rf-room';
        b.style.setProperty('--phase',(-i*2.4/2.3)+'s');
        const pane=document.createElement('canvas');
        pane.setAttribute('aria-hidden','true');
        b.append(pane,fracture(i));
        b.setAttribute('aria-label',name+', illustrative example. '+issue+'. '+detail);
        b.setAttribute('aria-pressed','false');
        on(b,'pointerenter',e=>{
          if(e.pointerType==='touch') return;
          hovered=i;
          if(!pinned && active!==i) show(i);
        });
        on(b,'pointerleave',()=>{
          hovered=-1;
          if(!pinned && active===i && (!inspecting || paused)) show(-1);
        });
        on(b,'focus',()=>{
          if(b.matches(':focus-visible')) { inspecting=false; show(i); }
        });
        on(b,'blur',()=>{ if(!pinned && active===i)show(-1) });
        on(b,'click',()=>{
          inspecting=false;
          pinned && active===i ? show(-1) : show(i,true);
        });
        buttons.push(b);
        layer.append(b);
      });
      buttons[firstRoom].classList.add('is-guide');
      guide.classList.add('is-guide');
      on(guide,'pointerenter',e=>{
        if(e.pointerType==='touch' || pinned || last>=0) return;
        previewing=true;
        inspecting=false;
        show(firstRoom);
      });
      on(guide,'pointerleave',()=>{
        if(previewing && !pinned) show(-1);
        previewing=false;
      });
      on(guide,'click',()=>{
        inspecting=false;
        if(pinned) show(-1);
        else if (previewing || last<0) show(firstRoom,true);
        else step(1);
        previewing=false;
      });
      const arrows=this.querySelectorAll('.rf-step button');
      on(arrows[0],'click',()=>step(-1));
      on(arrows[1],'click',()=>step(1));

      const dismiss=()=>{ inspecting=false; if(active>=0)show(-1); };
      on(this,'click',e=>{if(!e.target.closest('button'))dismiss()});
      on(document,'keydown',e=>{if(e.key==='Escape')dismiss()});
      let touching=false;
      const track=(e)=>{
        light.tx=(e.clientX)/sx;
        light.ty=(e.clientY)/sy;
        if(e.pointerType==='touch') { touching=true; return; }
        inspecting=!pinned && !e.target.closest('.rf-controls');
        if(!inspecting && !pinned && !previewing && active>=0) show(-1);
        if (!light.alpha) {light.x=light.tx; light.y=light.ty}
        light.on=true;
      };
      on(this,'pointermove',track);
      on(this,'pointerdown',track);
      on(this,'pointerup',()=>{touching=false});
      const leave=()=>{
        light.on=false;
        touching=false;
        if(inspecting && !pinned) dismiss();
      };
      on(this,'pointercancel',leave);
      on(this,'pointerleave',leave);
      let hintOpacity=1;
      const scroll=()=>{
        leave();
        if(visible) {
          const opacity=clamp((this.getBoundingClientRect().bottom-110)/50,0,1);
          if(opacity!==hintOpacity) {
            hintOpacity=opacity;
            this.style.setProperty('--hint-opacity',opacity);
          }
        }
      };
      on(window,'scroll',scroll);

      // Each lane crosses twice in 15 seconds. Blocking one leaves the other flying.
      // Only the tiny drone sprites repaint during idle flight.
      const drones=[1,-1].map(dir=>{
        const canvas=document.createElement('canvas');
        canvas.width=canvas.height=36;
        canvas.className='rf-drone';
        sky.append(canvas);
        return {dir,flight:dir>0?-1.2:-4.95,speed:1,canvas,ctx:canvas.getContext('2d')};
      });
      function fly(drone,dt) {
        const {dir,flight}=drone;
        const pass=flight/5.2;
        if(pass>=0 && pass<=1) {
          const x=w*((dir>0 ? pass : 1-pass)*1.14-.07);
          const y=h*((dir>0 ? .297 : .25)+.039*sin(pass*PI));
          const ahead=(light.tx-x)*dir;
          const clearance=touching?36:26;
          const obstructed=(touching || light.on) && x>10 && x<w-10 &&
            ahead>=-10 && Math.abs(light.ty-y)<clearance+5;
          const limit=obstructed ? clamp((ahead-clearance)/34,0,1) : 1;
          drone.speed=limit<.035 ? 0 : Math.min(limit,1-(1-drone.speed)*Math.exp(-dt/180));
          drawDrone(x,y,drone);
        } else {
          drone.speed=1;
          if(!drone.canvas.hidden) drone.canvas.hidden=true;
        }
        drone.flight=(flight+dt*.001*drone.speed)%7.5;
      }
      function drawDrone(x,y,{dir,speed,canvas,ctx}) {
        const t=clock/1000, brake=1-speed;
        if(canvas.hidden) canvas.hidden=false;
        canvas.style.transform='translate3d('+(x*sx-18)+'px,'+((y+sin(t*6)*(2+brake))*sy-18)+'px,0) scale('+sx+','+sy+')';
        ctx.clearRect(0,0,36,36);
        ctx.save();
        ctx.translate(18,18);
        ctx.scale(dir,1);
        ctx.rotate(.08-.23*brake);
        ctx.fillStyle='#828390';
        ctx.fillRect(-8,-1,16,2);
        const blade=3+sin(t*41);
        for(const side of [-7,7]) {
          ctx.fillRect(side-blade,-4,blade*2,1);
          ctx.fillRect(side-1,-3,2,3);
        }
        ctx.fillStyle='#1c1c25';
        ctx.fillRect(-4,-2,9,5);
        ctx.fillStyle='#b8bdc7';
        ctx.fillRect(-3,-2,7,1);
        ctx.shadowBlur=5;
        ctx.shadowColor='#ff2d18';
        ctx.fillStyle=sin(t*9)>0?'#ff4534':'#ae201a';
        ctx.fillRect(-9,-1,3,2);
        ctx.shadowColor=brake>.65?'#ff3b14':'#effaff';
        ctx.fillStyle=brake>.65?'#ff6439':'#f3fcff';
        ctx.fillRect(4,-1,3,2);
        ctx.restore();
      }

      let imageBox, radius;
      const city=this;
      function resize(){
        const width=city.clientWidth, height=city.clientHeight;
        if(!width||!height)return;
        if(pinned && scene)show(-1);
        const unit=Math.max(1,width/1250,height/850);
        w=round(width/unit);
        h=round(height/unit);
        sx=width/w;
        sy=height/h;
        radius=round(Math.min(w*.17,h*.145));
        lastX=undefined;
        screen.width=screen.height=2*radius;
        screen.style.width=2*radius*sx+'px';
        screen.style.height=2*radius*sy+'px';
        const plate=portrait.matches?tall:wide;
        paintGlass(find('.rf-spill'),plate);
        print();
        imageBox=[photo.offsetLeft/sx,photo.offsetTop/sy,photo.offsetWidth/sx,photo.offsetHeight/sy];
        scene=skyline(portrait.matches?mobileScene:wide,...imageBox);
        scene.beacons.forEach(({x,y},i)=>{
          beacons[i].style.left=x*sx+'px';
          beacons[i].style.top=y*sy+'px';
        });
        scene.signs.forEach(({x,y},i)=>{
          labels[i].style.left=x*sx+'px';
          labels[i].style.top=y*sy+'px';
        });
        scene.rooms.forEach((room,i)=>{
          const {x,y,w:rw,h:rh}=room;
          const style=buttons[i].style;
          style.setProperty('--glow-w',Math.max(46,rw*1.96)*sx+'px');
          style.setProperty('--glow-h',Math.max(34,rh*2.64)*sy+'px');
          const center=clamp(x*sx,22,width-22);
          style.left=center+'px';
          style.setProperty('--offset',x*sx-center+'px');
          style.top=y*sy+'px';
          style.setProperty('--w',rw*sx+14+'px');
          style.setProperty('--h',rh*sy+14+'px');
        });
        const box=city.getBoundingClientRect();

        // Aim the short introductory glint at the actual pane after any rotation.
        if(last<0) {
          const dot=guide.querySelector('i').getBoundingClientRect();
          const room=scene.rooms[firstRoom];
          const dx=room.x*sx-(dot.left-box.left+dot.width/2);
          const dy=(room.y+room.h/2)*sy+8-(dot.top-box.top+dot.height/2);
          guide.style.setProperty('--reach',Math.hypot(dx,dy)+'px');
          guide.style.setProperty('--angle',Math.atan2(dy,dx)+'rad');
        }
        place();
        draw();
      }
      // Let the bright center of the beam catch glass just outside a button.
      // A wider exit threshold avoids flicker along the edges.
      function inspect(radius) {
        let match=-1, best=Infinity;
        for(let i=0;i<scene.rooms.length;i++) {
          if(repaired.has(i)) continue;
          const room=scene.rooms[i];
          const dx=Math.max(0,Math.abs(light.x-room.x)-room.w/2);
          const dy=Math.max(0,Math.abs(light.y-room.y)-room.h/2);
          const distance=dx*dx+dy*dy;
          const reach=radius*(i===active ? .48 : .32);
          if(distance<reach*reach && distance<best) {best=distance;match=i;}
        }
        if(match!==active) show(match);
      }
      function draw(elapsed=0) {
        for(const drone of drones) {
          if(paused) drone.canvas.hidden=true;
          else fly(drone,elapsed);
        }
        if(inspecting && hovered<0 && light.on && !pinned && !paused) inspect(radius);
        const beam=active>=0 && (pinned || previewing || !mouse) ? scene.rooms[active] : light;
        const intensity=beam===light ? (paused ? 0 : light.alpha) : .85;
        const force=beam===light
          ? (light.on ? Math.min(1,Math.hypot(light.tx-light.x,light.ty-light.y)/30) : 0)
          : Math.max(0,1-(clock-selectedAt)/240);
        const changed=scatter?.(clock,imageBox,beam,radius*.86,force,paused);
        // Keep the lit area on a separate, beam-sized surface. The surrounding
        // skyline and the soft window lights can stay composited while it moves.
        if(!intensity) {
          if(!screen.hidden) screen.hidden=true;
          return;
        }
        const {x,y}=beam;
        if(!changed && !screen.hidden && x===lastX && y===lastY && intensity===lastAlpha) return;
        lastX=x;lastY=y;lastAlpha=intensity;
        screen.hidden=false;
        screen.style.transform='translate3d('+((x-radius)*sx)+'px,'+((y-radius)*sy)+'px,0)';
        screen.style.opacity=intensity;
        const size=radius*2;
        ctx.clearRect(0,0,size,size);
        ctx.save();
        if(ascii.dataset.plate) {
          const [left,top,width,height]=imageBox;
          const u=ascii.width/width, v=ascii.height/height;
          ctx.drawImage(ascii,(x-radius-left)*u,(y-radius-top)*v,size*u,size*v,0,0,size,size);
          ctx.globalCompositeOperation='destination-in';
          ctx.drawImage(mask,0,0,size,size);
        }
        ctx.globalCompositeOperation='screen';
        ctx.drawImage(spot,0,0,size,size);
        ctx.restore();
      }
      let lastX, lastY, lastAlpha;
      const start=()=>{
        cancelAnimationFrame(frame);
        frame=0;
        previous=0;
        if(!visible || !scene)return;
        if(paused){
          draw();
          return;
        }
        frame=requestAnimationFrame(tick);
      };
      let lastDraw=0;
      function tick(now){
        const dt=previous?Math.min(70,now-previous):16;
        previous=now;
        clock+=dt;
        const catchUp=1-Math.exp(-dt/65);
        light.x+=(light.tx-light.x)*catchUp;
        light.y+=(light.ty-light.y)*catchUp;
        light.alpha+=((light.on?1:0)-light.alpha)*catchUp;
        if(!light.on && light.alpha<.01) light.alpha=0;
        if(light.on && light.alpha>.997) light.alpha=1;
        const tracking=light.on && Math.abs(light.x-light.tx)+Math.abs(light.y-light.ty)>.3;
        if(!tracking) {light.x=light.tx; light.y=light.ty;}
        if (tracking || clock-lastDraw>31) { draw(clock-lastDraw); lastDraw=clock; }
        frame=requestAnimationFrame(tick);
      }
      const preference=()=>{paused=reduced.matches;start()};
      on(reduced,'change',preference);
      preference();
      on(image,'load',()=>{print();lastX=undefined;start()});
      const sizeObserver=new ResizeObserver(()=>{resize();start()});
      const viewObserver=new IntersectionObserver(([entry])=>{
        visible=entry.isIntersecting;
        city.classList.toggle('rf-visible',visible);
        if(visible) print();
        start();
      },{rootMargin:'64px'});
      sizeObserver.observe(this);
      sizeObserver.observe(photo);
      on(portrait,'change',resize);
      viewObserver.observe(this);
      this.dispose=()=>{
        cancelAnimationFrame(frame);
        sizeObserver.disconnect();
        viewObserver.disconnect();
        events.abort();
      };
    }
    disconnectedCallback(){ this.dispose?.() }
  }
  if (!customElements.get('rf-city')) customElements.define('rf-city', ModelCity);
})();
