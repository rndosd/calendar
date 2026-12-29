const one = s => document.querySelector(s)
const all = s => [...document.querySelectorAll(s)]
const menu = one('.menu')
const phone = matchMedia('(max-width:900px)')
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
const ease = 'cubic-bezier(.22,.76,.29,1)'
function animate(el, frames, duration, delay = 0, easing = ease) {
  if (!reduced.matches) el.animate(frames, {duration,delay,easing,fill:'backwards'})
}
function cancel(root) {
  root.getAnimations({subtree:true}).forEach(a=>a.cancel())
}
function toggleMenu(open) {
  one('.bar').classList.toggle('open', open)
  menu.setAttribute('aria-expanded', open)
  menu.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기')
}
menu.onclick = () => toggleMenu(!one('.bar.open'))
one('nav').onclick = e => { if (e.target.closest('a')) toggleMenu(false) }
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && one('.bar.open')) { toggleMenu(false); menu.focus() }
})
for (const event of ['click','focusin']) document.addEventListener(event, e => {
  if (one('.bar.open') && !e.target.closest('.menu, nav')) toggleMenu(false)
})

// Use the actual destination sizes, so the same gesture works across breakpoints.
const scene = one('.scene'), calendar = one('.calendar'), sort = one('#arrange')
const days = all('[data-day]')
const notes = all('.note[data-date]')
const labels = []
const bounds = el => el.getBoundingClientRect()
function travel(from,to) {
  const x = to.left + to.width/2 - from.left - from.width/2
  const y = to.top + to.height/2 - from.top - from.height/2
  return 'translate('+x+'px,'+y+'px)'
}
function pick(day) {
  days.forEach(b => b.setAttribute('aria-pressed', day === b))
  one('.sort small').textContent = day.dataset.day + '일 · ' + day.children.length + '건 (예시)'
}
days.forEach(day => {
  if (day.dataset.day === '12') day.textContent += ' · 오늘'
  day.onclick = () => pick(day)
})
notes.slice(0,5).forEach(note => {
  const label = document.createElement('span')
  label.textContent = note.querySelector('b').textContent
  label.style.setProperty('--stripe', getComputedStyle(note).getPropertyValue('--c'))
  days.find(b => b.dataset.day === note.dataset.date).append(label)
  labels.push(label)
})
function arrange(on) {
  cancel(scene)
  const memo = notes[5], oldMemo = bounds(memo)
  calendar.hidden = false
  calendar.inert = !on
  const positions = notes.map(bounds)
  const targets = labels.map(bounds)
  const elevations = notes.map(note=>getComputedStyle(note).transform)
  scene.classList.toggle('tidy',on)
  one('.paper').classList.toggle('clear',on)
  sort.setAttribute('aria-pressed',on)
  sort.querySelector('span').textContent = on ? '원래대로 보기' : '쪽지 정리해 보기'
  if (on) pick(days[1])
  else one('.sort small').textContent = '체험용 예시'
  const newMemo = bounds(memo)
  const memoTransform = getComputedStyle(memo).transform
  animate(memo,[
    {transform:travel(newMemo,oldMemo)+' '+memoTransform+' scale('+(oldMemo.width/newMemo.width)+')'},
    {transform:memoTransform}
  ],on?800:470,on?650:0)
  const enter = [{opacity:0,transform:'translateY(5%) scale(.92)'},{opacity:1,transform:'none'}]
  if(on) animate(calendar,enter,650)
  else {
    calendar.hidden = true
    animate(calendar,enter.reverse().map(frame=>({...frame,display:'block'})),300)
  }
  labels.forEach((label,i)=>{
    const note = notes[i]
    const a = positions[i], b = targets[i]
    const delay = on ? [330,120,540,750,960][i] : i*45
    const path = [
      {transform:elevations[i],opacity:1,visibility:'visible'},
      {transform:'translateY(-7%) rotate(0deg) scale(1.035)',opacity:1,visibility:'visible'},
      {transform:travel(a,b)+' scale(.59)',opacity:.95,visibility:'visible'},
      {transform:travel(a,b)+' scale(.45)',opacity:0,visibility:'visible'}
    ]
    animate(note,on?path:path.reverse(),on?850:490,delay,'cubic-bezier(.42,0,.28,1)')
    if(on) animate(label,[{opacity:0,transform:'scale(.67)'},{opacity:1,transform:'scale(1.06)'},{transform:'none'}],410,delay+635)
  })
  if(on) animate(days[1],[{background:'#fffdf5',boxShadow:'none'},{transform:'scale(1.035)'},{transform:'none'}],470,1680)
}
sort.hidden = false
if (reduced.matches) arrange(true)
sort.onclick = () => arrange(!scene.classList.contains('tidy'))

const compose = one('#compose'), papers = one('#papers')
function makeLetter(on) {
  cancel(papers)
  compose.setAttribute('aria-pressed',on)
  compose.querySelector('span').textContent = on ? '쪽지 3통 보기' : '가정통신문 만들기'
  papers.classList.toggle('written',on)
  one('.letter').setAttribute('aria-hidden',!on)
  one('.slips').setAttribute('aria-hidden',on)
  all('.slip').forEach((el,i)=>{
    const path = [
      {transform:'rotate(var(--angle))',opacity:1,visibility:'visible'},
      {transform:'translateX('+(1-i)*105+'%) rotate('+(i-1)*4+'deg)',opacity:1,visibility:'visible'},
      {transform:'translateX('+(1-i)*105+'%) scale(.83)',opacity:0,visibility:'visible'}]
    animate(el,on?path:path.reverse(),on?850:480,i*65)
  })
  const path = [{opacity:0,transform:'scale(.53) rotate(-4deg)',visibility:'visible'},{opacity:1,transform:'none',visibility:'visible'}]
  animate(one('.letter'),on?path:path.reverse(),on?550:270,on?540:0)
  if(on) {
    all('.letter dl div').forEach((row,i)=>animate(row,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],370,830+140*i))
    animate(one('.letter svg'),[{transform:'translateY(-100%)',opacity:0},{transform:'none',opacity:1}],300,950)
  }
}
compose.hidden = false
makeLetter(false)
cancel(papers)
compose.onclick = () => makeLetter(!papers.classList.contains('written'))

const video = one('video'), play = one('.play-film')
const chapters = all('[data-time]')
play.hidden = false
video.controls = false
function playAt(seconds) {
  play.hidden = true
  video.controls = true
  video.currentTime = seconds
  video.play().catch(() => video.focus())
}
play.onclick = () => playAt(0)
one('a[href="#feature-video"]').onclick = () => playAt(0)
chapters.forEach(btn => btn.onclick = () => playAt(Number(btn.dataset.time)))
video.ontimeupdate = () => {
  const current = chapters.filter(b=>Number(b.dataset.time)<=video.currentTime).pop()
  chapters.forEach(b=>b.setAttribute('aria-current', String(b===current)))
}
video.onended = () => { play.hidden=false; video.controls=false }
video.onplay = () => { play.hidden=true; video.controls=true }
const descriptions = ['해야 할 일만 날짜별로 모여요.','지난 쪽지와 첨부파일을 다시 찾을 필요가 없어요.','작은 달력을 바탕화면에 띄워 창을 오가는 수고를 덜어요.']
const shots = all('[data-shot]')
const themes = all('[data-skin]')
const image = one('#shot')
const frame = one('.frame')
const hotspot = one('.hotspot')
const inspect = one('.inspect'), large = one('#large')
const compact = matchMedia('(max-width:700px)')
function renderShot() {
  const tab = one('[data-shot][aria-pressed=true]')
  const mode = tab.dataset.shot
  const theme = mode === 'themes'
  const skin = one('[data-skin][aria-pressed=true]')
  const asset = theme ? skin.dataset.skin : mode
  const src = 'img/app-'+asset+'.webp'
  frame.dataset.mode = mode
  frame.dataset.skin = asset
  image.src = compact.matches && mode === 'today-detail' ? 'img/app-today-detail-m.webp' : src
  image.alt = (theme?skin:tab).textContent+' 화면'
  image.dataset.original = src
  one('.themes').hidden = !theme
  one('#explain').hidden = theme
  if (!theme) one('#explain').textContent = descriptions[shots.indexOf(tab)]
  hotspot.hidden = !['today','today-detail'].includes(mode)
  hotspot.textContent = mode === 'today' ? '쪽지 원문 보기 ↗' : '← 목록 보기'
  inspect.hidden = false
  animate(image,[{opacity:.25},{opacity:1}],330)
}
for (const group of [themes,shots]) group.forEach(btn=>btn.onclick = () => {
  group.forEach(b=>b.setAttribute('aria-pressed',b===btn))
  renderShot()
})
compact.addEventListener('change',renderShot)
renderShot()
hotspot.onclick = () => {
  shots[frame.dataset.mode==='today'?1:0].click()
  hotspot.focus({preventScroll:true})
}
function enlarge() {
  one('#large img').src = image.dataset.original
  one('#large img').alt = one('#large b').textContent = image.alt
  large.showModal()
  one('#large section').scrollLeft = frame.dataset.mode==='today-detail'?one('#large section').scrollWidth:0
}
inspect.onclick = enlarge
image.onclick = enlarge
one('#large button').onclick = () => large.close()
large.onclick = e => { if(e.target===large) large.close() }
large.onclose = () => inspect.focus({preventScroll:true})
function openLegacyDemo() {
  if (location.hash === '#demo') location.replace('demo.html')
}
window.addEventListener('hashchange',openLegacyDemo)
openLegacyDemo()
const installation = one('#start details')
function showInstallation() {
  if (['#start', '#install-brity'].includes(location.hash)) installation.open = true
}
all('a[href="#start"]').forEach(link => link.addEventListener('click', () => { installation.open = true }))
window.addEventListener('hashchange', showInstallation)
showInstallation()
const cost = one('#faq-cost')
function showCost() { if (location.hash === '#faq-cost') cost.open = true }
window.addEventListener('hashchange',showCost)
showCost()
one('a[href="#faq-cost"]').onclick = () => { cost.open = true }
const copy = one('#copy')
const mobileCopy = one('#mobile-copy')
const heroCopy = one('.phone-copy')
function adapt() {
  copy.hidden = mobileCopy.hidden = heroCopy.hidden = !phone.matches
  toggleMenu(false)
}
adapt()
phone.addEventListener('change',adapt)
for(const button of [mobileCopy,copy,heroCopy]) {
  const initial = button.innerHTML
  let reset
  button.setAttribute('aria-live','polite')
  button.onclick = async () => {
    const url = 'https://rndosd.github.io/calendar/'
    try {
      await navigator.clipboard.writeText(url)
      button.textContent = '✓ 복사 완료'
      clearTimeout(reset)
      reset = setTimeout(()=>button.innerHTML=initial,2300)
    } catch { window.prompt('PC에서 열 주소를 복사하세요',url) }
  }
}
all('[data-dl]').forEach(async a => {
  const repo = a.href.split('/releases/')[0]
  try {
    const response = await fetch(repo.replace('github.com/','api.github.com/repos/')+'/releases/latest')
    if (!response.ok) return
    const {tag_name,assets} = await response.json()
    if (!/^v\d+\.\d+\.\d+$/.test(tag_name)) return
    const file = a.dataset.dl+'-messenger-calendar-windows-x64-'+tag_name.slice(1)+'.zip'
    const url = repo+'/releases/download/'+tag_name+'/'+file
    if (assets.some(asset => asset.browser_download_url === url)) a.href = url
  } catch { /* Keep the verified release link when offline. */ }
})
