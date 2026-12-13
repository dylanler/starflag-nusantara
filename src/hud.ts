import { routes, type Flag } from './outposts'
import { jalur } from './ship'
import './style.css'

const paths={
  map:'<circle cx="6" cy="17" r="2"/><circle cx="18" cy="14" r="2"/><circle cx="10" cy="5" r="2"/><path d="M4 12a8.3 8.3 0 0 1 2.4-5.8M14 4.6a8 8 0 0 1 6 6.3M8.6 19.5a8 8 0 0 0 7.4-.7M6.7 15 9.4 7m2 0 5.3 5.6m-8.6 4L16 15"/>',
  off:'<path d="m11 4-6 5H2v6h3l6 5zM16 9l6 6m0-6-6 6"/>',
  on:'<path d="m11 4-6 5H2v6h3l6 5zM15.5 8.5a5 5 0 0 1 0 7M18.6 5a10 10 0 0 1 0 14"/>',
  screen:'<path d="M3.5 9V4h5M15 4h5.5v5M3.5 15v5h5M15 20h5.5v-5"/>',
  exit:'<path d="M3.5 9H9V4M15 4v5h5.5M3.5 15H9v5M15 20v-5h5.5"/>',
  help:'<circle cx="12" cy="12" r="9.4"/><path d="M9.3 9a2.75 2.75 0 1 1 4.35 2.2C12 12.43 12 12.7 12 13.65M12 17v.12"/>',
  flag:'<path d="M5 21V4c4-4 9 4 15 0v10c-6 4-11-4-15 0"/>',
  warp:'<path stroke-width="2.6" d="m5 5 7 7-7 7m8-14 7 7-7 7"/>',
  mouse:'<rect x="5.2" y="2" width="13.6" height="20" rx="6.8"/><path d="M12 6v4"/>',
  close:'<path d="m5 5 14 14m0-14L5 19"/>',
  home:'<path d="m12 3 9 18-9-4-9 4z"/>',
  bolt:'<path d="M14 2 4 14h7l-1 8 10-12h-7z"/>',
  done:'<path d="m5 12 5 5L20 6"/>',
  camera:'<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>'
}
export function icon(key:keyof typeof paths) {
  return `<svg viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" fill="none" aria-hidden="true">${paths[key]}</svg>`
}
const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T
const keys=(s:string)=>s.split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')
function button(id:string,label:string,glyph:keyof typeof paths){
  return `<button class="square" id="${id}" title="${label}" aria-label="${label}">${icon(glyph)}</button>`
}
const mapPoints=[[75,29],[75,72],[20,66],[47,16],[23,24]]
const graph=routes.map((r,i)=>`
<button data-route="${i}" class="site site-${i}" style="--ink:${r.color};left:${mapPoints[i][0]}%;top:${mapPoints[i][1]}%">
  <span class="sphere"></span><span class="pin">${icon('flag')}</span>
  <strong>${r.name}</strong><small></small>
</button>`).join('')
const help=[
  ['W S','Throttle forward or reverse'],
  ['A D','Turn left or right'],
  ['Q E','Descend or climb'],
  ['Shift','Hold to boost forward'],
  ['Drag','Orbit your ship'],
  ['T','Cycle destination'],
  ['Space','Warp to selected beacon'],
  ['F','Plant a holo-flag in orbit'],
  ['M','Open star map'],
  ['H','Hide or show flight display'],
  ['Esc','Close panel or reset view']
]
export function makeHUD() {
  const hud=get('hud')
  hud.innerHTML=`
  <div class="instruments">
    <header>
      <div class="brand"><img src="/emblem.svg" alt=""><h1>STARFLAG<span>NUSANTARA 2157</span></h1></div>
      <div id="compass" aria-hidden="true"><div id="tape"></div><i></i></div>
      <nav>
        <button class="mapButton" id="mapButton" title="Star map (M)">${icon('map')}<span>Star Map</span>${keys('M')}</button>
        ${button('sound','Enable sound','off')}
        ${button('fullscreen','Enter fullscreen','screen')}
        ${button('help','Flight controls','help')}
      </nav>
    </header>
    <div id="markers">${routes.map((r,i)=>`
      <button class="beacon" data-id="${i}" aria-label="Warp to ${r.name}">
        <span class="locator"><i></i></span><span class="leader"></span>
        <span class="caption"><strong>${r.name}</strong><small></small></span>
      </button>`).join('')}
    </div>
    <svg class="sight" viewBox="0 0 70 70" fill="none" aria-hidden="true">
      <g stroke="currentColor" stroke-width="1.3"><path d="M19 21a21 21 0 0 0 0 28m32 0a21 21 0 0 0 0-28M7 35h11m34 0h11M35 9v6m0 40v6"/><circle cx="35" cy="35" r="1.6" fill="currentColor"/></g>
    </svg>
    <div id="orbit" hidden><div id="class"></div><h2 id="destination"></h2><p id="lore"></p></div>
    <div class="telemetry">
      <div class="ship-id"><canvas id="jalur" width="112" height="56" aria-label="Malaysia"></canvas>K.D. HANG TUAH</div>
      <div class="velocity"><b id="speed">1,280</b><span>KM/S</span><span id="boosting" hidden>BOOST</span></div>
      <div class="gauge"><i id="fuel"></i></div>
    </div>
    <button id="legend" aria-label="Show flight controls">
      <span>${keys('W A S D')}<b>Fly</b></span>
      <span>${keys('Shift')}<b>Boost</b></span>
      <span>${icon('mouse')}<b>Drag to orbit</b></span>
    </button>
    <div class="touch">
      <button data-key="KeyA" aria-label="Turn left">‹</button>
      <button data-key="KeyW" aria-label="Fly forward">‹</button>
      <button data-key="KeyS" aria-label="Reverse">›</button>
      <button data-key="KeyD" aria-label="Turn right">›</button>
      <button data-key="ShiftLeft" aria-label="Boost">${icon('bolt')}</button>
    </div>
    <aside>
      <button id="score" title="View flags on star map">${icon('flag')}<strong id="total">0 / 5</strong> Flags planted</button>
      <button id="primary"></button>
    </aside>
  </div>
  <div id="toast" role="status" hidden></div>
  <div id="jump" hidden><div>Warp drive engaged</div><h2></h2></div>
  <div id="clean" hidden>${button('restore','Show flight display','exit')}</div>
  <dialog id="dialog" aria-label="Flight console">
    ${button('close','Close','close')}
    <section id="chart" hidden>
      <div class="eyebrow">Nusantara &nbsp; / &nbsp; 2157</div>
      <h2>Star Map</h2>
      <div class="graph">
        <svg viewBox="0 0 800 400" preserveAspectRatio="none" aria-hidden="true">
          <g fill="none" stroke="currentColor"><ellipse cx="400" cy="199" rx="309" ry="154"/><ellipse cx="400" cy="199" rx="206" ry="103"/><ellipse cx="400" cy="199" rx="110" ry="55"/>
          <path stroke-dasharray="4 8" d="M160 264 184 96 376 64 600 116 600 288 160 264ZM184 96l416 192M160 264l440-148M376 64l24 135"/></g>
        </svg>
        ${graph}
        <button id="home"><span>${icon('home')}</span>Home sector</button>
      </div>
      <div class="map-foot"><span>Select a destination to warp</span><b id="chartScore"></b></div>
    </section>
    <section id="manual" hidden>
      <div class="eyebrow">K.D. Hang Tuah</div><h2>Flight controls</h2>
      <p>Warp to a beacon or fly into orbit. Plant your flag at all five outposts to complete the expedition.</p>
      <div class="key-list">${help.map(([key,text])=>`<div><span>${keys(key)}</span>${text}</div>`).join('')}</div>
      <p>Arrow keys also steer your ship. On touchscreens, hold the flight buttons and drag the sky to look around.</p>
      <button id="photo">${icon('camera')} Hide flight display ${keys('H')}</button>
    </section>
    <section id="flags" hidden>
      <div class="eyebrow" id="location"></div><h2>Plant a holo-flag</h2>
      <p>Choose a signal to leave at this outpost.</p>
      <div class="choices">
        <button id="malaysia"><canvas width="252" height="126"></canvas>Jalur Gemilang</button>
        <button id="moon"><img src="/emblem.svg" alt="">Wau Bulan</button>
      </div>
    </section>
  </dialog>
  `
  for (const c of hud.querySelectorAll('canvas'))jalur(c.getContext('2d')!,0,0,c.width,c.height)
  const tape=get('tape')
  let heading=0
  function compass(bearing:number){
    const base=Math.round(bearing/5)
    if(heading!==base || !tape.firstChild){
      heading=base
      tape.innerHTML=Array.from({length:27},(_,i)=>{
        const d=((base+i-13)*5%360+360)%360
        const label=d%45===0?['N','NE','E','SE','S','SW','W','NW'][d/45]:d%15===0?String(d).padStart(3,'0'):''
        return `<span class="${label?'long':''} ${d%45===0?'cardinal':''}">${label}</span>`
      }).join('')
    }
    tape.style.transform='translateX('+((base-bearing/5)*15)+'px)'
  }
  const markers=[...hud.querySelectorAll<HTMLButtonElement>('.beacon')]
  const sites=[...hud.querySelectorAll<HTMLButtonElement>('.site')]
  const dialog=get<HTMLDialogElement>('dialog')
  const primary=get<HTMLButtonElement>('primary')
  function panel(section?:string){
    if(!section){dialog.close();return}
    for(const el of dialog.querySelectorAll('section'))el.hidden=section!==el.id
    dialog.classList.toggle('wide',section==='chart')
    if(!dialog.open)dialog.showModal()
  }
  function state(at:number,flags:Record<number,Flag>){
    const count=Object.keys(flags).length
    get('orbit').hidden=at===-1
    hud.classList.toggle('arrived',at>=0)
    get('total').textContent=count+' / 5'
    get('chartScore').textContent=count+'/5 flags planted'
    sites.forEach((s,i)=>{
      s.classList.toggle('flagged',!!flags[i])
      s.querySelector('small')!.textContent=at===i?'In orbit':flags[i]?'Flag planted':routes[i].type
    })
    if(at!==-1){
      const r=routes[at]
      get('class').textContent='In orbit   /   '+r.type
      get('destination').textContent=get('location').textContent=r.name
      get('lore').textContent=r.story
      primary.innerHTML=flags[at]?icon('map')+'Star Map'+keys('M'):icon('flag')+'Plant Flag'+keys('F')
    }else{
      primary.innerHTML=icon('warp')+'Warp'+keys('Space')
    }
  }
  let timer=0
  function toast(message:string) {
    clearTimeout(timer)
    get('toast').textContent=message
    get('toast').hidden=false
    timer=window.setTimeout(()=>get('toast').hidden=true,3400)
  }
  return {hud, get, compass, markers, sites, primary, dialog, panel, state, toast}
}
