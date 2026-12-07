// Topic-specific conceptual illustrations replace decorative banners only.
const stories = {
  'ibm-7094': ['mainframe', 'Booting a mainframe and running ELIZA', ['Start the IBM 7094 simulator', 'Load the program', 'Talk to ELIZA']],
  'the-big-room': ['journey', 'From cybersecurity puzzles to Washington', ['Solve the challenge', 'First place at USCC', 'A trip to Washington']],
  'dsl-failing': ['compiler', 'Turning a UI language into an application', ['Write a declarative interface', 'Translate the description', 'Render the interface']],
  'hi-im-ved': ['personal', 'The systems I keep coming back to', ['Embedded software', 'Distributed execution', 'AI accelerator runtimes']],
  'competitive-coding': ['algorithms', 'From problem to solution', ['Read the constraints', 'Explore candidate paths', 'Check the solution']],
  cricket: ['cricket', 'The cricket final', ['The delivery', 'Meet the ball', 'Follow through']],
  'optical-computing': ['optics', 'Computing with light', ['Encode an input', 'Propagate through an optical system', 'Measure the output']],
  'where-from-where-to': ['systems', 'Where my engineering interests meet', ['Software and infrastructure', 'Execution and data movement', 'The hardware underneath']],
  'affordance-learning': ['affordance', 'From seeing an object to acting on it', ['Recognize the object', 'Identify possible actions', 'Test an action']],
  'embodied-ai-schema': ['body', 'Updating an internal body model', ['Observe the body', 'Estimate reach and joint state', 'Update after a change']],
  'world-models': ['world', 'A model that persists between actions', ['Observe the environment', 'Update internal state', 'Predict before acting']],
  'vla-cv-reduction': ['vision', 'Perception before action', ['Locate the target', 'Resolve the instruction', 'Plan a grasp']],
  'workflow-automation-api-calling': ['tools', 'Retrieve the tool a task needs', ['Describe the task', 'Select a capability and schema', 'Call the service']],
  'making-multimodal-agents': ['graph', 'A reusable map of browser actions', ['Visit a page', 'Record actions and transitions', 'Reuse the learned route']],
  'multimodal-agents': ['agent', 'From interpretation to an action loop', ['Read multimodal input', 'Plan with memory and tools', 'Act and observe again']],
};
const line = (d, extra = '') => `<path d="${d}" fill="none" ${extra}/>`;
const box = (x,y,w,h,text) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="var(--paper)"/><text x="${x+w/2}" y="${y+h/2+5}" text-anchor="middle">${text}</text>`;
function scene(kind) {
  if (kind === 'mainframe') return `<rect x="65" y="80" width="215" height="290"/><path d="M80 125h185M80 170h185M80 215h185M80 260h185M80 305h185"/>${[110,200,290].map(y=>`<circle cx="98" cy="${y}" r="5" fill="currentColor"/>`).join('')}<path d="M300 240h40"/><rect x="355" y="140" width="230" height="180"/><path d="M445 320v30h-45m45 0h55"/><text x="377" y="185">ELIZA&gt;</text><text data-article-terminal x="377" y="224">Hello.</text><text data-article-terminal x="377" y="259">How do you do?</text><path data-article-route d="M100 105V345H300V240H350" stroke="none"/><circle data-article-packet r="7" fill="currentColor"/><text x="65" y="423">IBM 7094 simulator</text><text x="355" y="423">Program interaction</text>`;
  if (kind === 'journey') return `<path d="M80 330Q230 100 535 215" stroke-dasharray="5 7"/><circle cx="80" cy="330" r="16"/><circle cx="535" cy="215" r="16"/><path d="M465 350h130m-115 0v-65m22 65v-65m22 65v-65m22 65v-65m22 65v-65m-97-5 48-35 47 35z"/><path d="M85 245v-65h80v65l-40 30z"/><path d="M106 209l14 14 27-34"/><path data-article-route d="M80 330Q230 100 535 215" stroke="none"/><g data-article-packet><path d="M0-15l4 12 17 7v4L4 5l-2 10h-4L-4 5l-17 3V4l17-7z" fill="currentColor"/></g><text x="55" y="415">U.S. Cybersecurity Challenge</text><text x="465" y="415">Washington</text>`;
  if (kind === 'compiler') return `${box(40,150,165,150,'UI source')}${box(245,150,165,150,'Translation')}${box(450,150,165,150,'Application')}<path d="M60 192h110m-110 22h82m-82 22h102M205 225h40m165 0h40M468 188h128v88H468z"/><path data-article-route d="M65 250H585" stroke="none"/><circle data-article-packet r="7" fill="currentColor"/><text x="60" y="385">Declarative intent → executable interface</text>`;
  const route = '<path data-article-route d="M110 270H540" fill="none" stroke="none"/><circle data-article-packet r="7" fill="currentColor"/>';
  if (kind === 'optics') return `${line('M80 200H215M80 230H215M80 260H215')}<ellipse cx="250" cy="230" rx="24" ry="105"/>${line('M275 150L470 230M275 230H470M275 310L470 230')}<rect x="480" y="135" width="25" height="190"/>${line('M505 230H565')}<path data-article-route d="M80 230H250L480 230H565" stroke="none"/><circle data-article-packet r="7" fill="currentColor"/><text x="90" y="390">Input</text><text x="220" y="390">Optical transform</text><text x="475" y="390">Detector</text>`;
  if (kind === 'cricket') return `<path d="M120 330H540M430 330V210m15 120V210m15 120V210m-33 0h36"/><g data-article-bat><path d="M380 130l-50 145 23 9 50-145zM341 280l-22 49"/></g><path data-article-route d="M100 160Q180 340 290 300Q380 110 555 90" fill="none" stroke-dasharray="5 7"/><circle data-article-packet r="9" fill="var(--paper)"/><text x="95" y="395">Delivery</text><text x="285" y="395">Contact</text><text x="465" y="395">Outfield</text>`;
  if (['algorithms','graph','world'].includes(kind)) return `${line('M105 250L245 130L390 240L540 120M105 250L245 365L390 240L540 370M245 130L245 365')} ${[[105,250],[245,130],[245,365],[390,240],[540,120],[540,370]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="20" fill="var(--paper)"/>`).join('')}<path data-article-route d="M105 250L245 365L390 240L540 120" stroke="none"/><circle data-article-packet r="8" fill="currentColor"/><text x="90" y="440">${kind==='world'?'Observed state':kind==='graph'?'Page and action graph':'Candidate paths'}</text>`;
  if (['affordance','body','vision'].includes(kind)) return `<rect x="90" y="150" width="160" height="150" stroke-dasharray="6 6"/><path d="M135 210h55v65h-55zM190 220h20v35h-20M110 330H560"/><g data-article-bat><path d="M400 330v-95l-70-65 16-17 80 72v105M335 160l-45 50m-8-7 16 14"/><circle cx="340" cy="160" r="12" fill="var(--paper)"/></g><path data-article-route d="M170 225H290L340 160L415 230" stroke="none"/><circle data-article-packet r="7" fill="currentColor"/><text x="95" y="395">${kind==='body'?'Body + environment':'Observed object'}</text><text x="355" y="395">${kind==='affordance'?'Possible interaction':kind==='body'?'Internal model':'Planned action'}</text>`;
  const labels = kind === 'tools' ? ['Task','Tool registry','API call'] : ['systems','personal'].includes(kind) ? ['Software','Runtime','Hardware'] : ['Perception','Memory + plan','Action'];
  return `${box(45,190,160,110,labels[0])}${box(245,190,160,110,labels[1])}${box(445,190,160,110,labels[2])}${line('M205 245H245M405 245H445')}${kind==='agent'?line('M525 305V375H125V305','stroke-dasharray="5 6"'):''}${route}`;
}
export function initArticleGraphic(container, slug) {
  const story = stories[slug];
  if (!story || !container) return;
  const image = [...container.querySelectorAll('img')].find(img => /(?:^|\/)assets\/banners\//.test(img.getAttribute('src') || ''));
  const [kind, title, steps] = story;
  const figure = document.createElement('figure');
  figure.className = 'article-story';
  figure.innerHTML = `<div class="article-story-sticky"><svg viewBox="0 0 650 480" class="article-story-svg" role="img" aria-label="${title}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${scene(kind)}</svg><p class="article-story-caption">Conceptual illustration · ${title}</p></div><ol class="article-story-steps">${steps.map(step=>`<li>${step}</li>`).join('')}</ol>`;
  if (image) {
    const original = image.closest('figure') || (image.parentElement.tagName === 'P' && image.parentElement.childElementCount === 1 ? image.parentElement : image);
    original.replaceWith(figure);
  } else {
    // Preserve documentary photographs and screenshots; add the animated introduction before them.
    const heading = container.querySelector('h1');
    if (heading) heading.after(figure);
    else container.prepend(figure);
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const route = figure.querySelector('[data-article-route]');
  const length = route.getTotalLength();
  const packet = figure.querySelector('[data-article-packet]');
  const items = [...figure.querySelectorAll('li')];
  let visible = false, frame = 0, elapsed = 0, lastTime = 0;
  function render(time = performance.now()) {
    frame = 0;
    const rect = figure.getBoundingClientRect();
    const p = reduced.matches ? .6 : Math.max(0, Math.min(1, (innerHeight * .6 - rect.top) / (rect.height - innerHeight * .15)));
    if (visible && !reduced.matches && !document.hidden) {
      if (lastTime) elapsed += Math.min(64, time - lastTime);
      lastTime = time;
    } else lastTime = 0;
    const travel = reduced.matches ? .6 : (p * .65 + elapsed / 6000) % 1;
    const point = route.getPointAtLength(travel * length);
    packet.setAttribute('transform', `translate(${point.x} ${point.y})`);
    const bat = figure.querySelector('[data-article-bat]');
    if (bat) bat.setAttribute('transform', `rotate(${-18*travel} 400 330)`);
    items.forEach((item,i)=>item.classList.toggle('is-active', reduced.matches || i===Math.min(2,Math.floor(p*3))));
    figure.querySelectorAll('[data-article-terminal]').forEach((line,i) => line.style.opacity = reduced.matches || travel > .18 + i*.22 ? '1' : '.2');
    if (visible && !reduced.matches && !document.hidden) frame=requestAnimationFrame(render);
  }
  function request() { if (visible && !frame && !document.hidden) frame=requestAnimationFrame(render); }
  new IntersectionObserver(([entry])=>{ visible=entry.isIntersecting; if (!visible) lastTime=0; request(); }).observe(figure);
  addEventListener('scroll',request,{passive:true});
  addEventListener('resize',request,{passive:true});
  reduced.addEventListener('change', () => { if (frame) cancelAnimationFrame(frame); frame=0; lastTime=0; render(); });
  document.addEventListener('visibilitychange', () => { lastTime=0; request(); });
  render();
}
