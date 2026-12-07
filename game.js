
'use strict';

const copy = {
 zh: {
  title:'桃源记事', subtitle:'Tales of Peach Blossom Spring', start:'开始游戏', resume:'继续游戏',
  hero:'循溪入桃源，在四时流转中过自己的田园日子。', choose:'选择你的角色', chooseHint:'选一身衣裳，开始你的桃源生活。',
  qing:'角色一', mi:'角色二', enter:'进入桃源', season:'春分', settings:'设置', audio:'音效', on:'开启', off:'关闭',
  close:'关闭窗口', homeScreen:'返回首页', change:'更换角色', map:'桃源村地图', shortcuts:'快捷入口',
  fieldCleared:'田地已清理', home:'玩家小屋', ahe:'阿禾小屋', study:'文化小屋', square:'桃源广场', farm:'田园', villagers:'村民', journal:'文化手札',
  homeDesc:'这是你的家。围栏内的菜畦将用于耕作与消消乐。', aheDesc:'阿禾住在桃树旁的小院里。她会和你聊聊桃源的日常。',
  studyDesc:'窗边的书卷记录了桃源故事、二十四节气和传统节日。', squareDesc:'老桃树下的石桌和石凳是村民聚会的地方。',
  phase2:'第二阶段开放玩法', phase3:'第三阶段开放文化手札', later:'节日与村民活动将在后续开放',
  tap:'再次点击查看', back:'返回地图', aheAlt:'村民阿禾'
 },
 en: {
  title:'Tales of Peach Blossom Spring', subtitle:'桃源记事', start:'Start game', resume:'Continue',
  hero:'Follow the stream into a quiet village and make a life among the changing seasons.', choose:'Choose Your Character', chooseHint:'Pick an outfit for your new life in the valley.',
  qing:'Character one', mi:'Character two', enter:'Enter the Village', season:'Spring Equinox', settings:'Settings', audio:'Sound', on:'On', off:'Off',
  close:'Close dialog', homeScreen:'Return to title', change:'Change villager', map:'Peach Blossom Spring village map', shortcuts:'Shortcuts',
  fieldCleared:'Field cleared', home:'Your Cottage', ahe:'A-He’s Cottage', study:'Reading Cottage', square:'Village Square', farm:'Farm', villagers:'Villagers', journal:'Culture Journal',
  homeDesc:'This is your home. The fenced beds will host farming and match-three puzzles.', aheDesc:'A-He lives in the little courtyard by the peach tree. She’ll tell you about village life.',
  studyDesc:'The scrolls by the window hold village stories, the 24 solar terms, and traditional festivals.', squareDesc:'Villagers gather at the stone tables beneath the old peach tree.',
  phase2:'Gameplay opens in Phase 2', phase3:'The Culture Journal opens in Phase 3', later:'Festivals and village events open in a later phase',
  tap:'Tap again to visit', back:'Back to map', aheAlt:'A-He, a village resident'
 }
};

const places = {
 home: {x:23,y:66, image:'home', status:'phase2'},
 ahe: {x:23,y:36, image:'ahe-house', status:'phase2'},
 study: {x:84,y:40, image:'study', status:'phase3'},
 square: {x:54,y:47, image:'square', status:'later'}
};
const saveKey = 'taoyuan.demo.v1';
const presets = ['qing', 'mi'];
let saved = {};
try { saved = JSON.parse(localStorage.getItem(saveKey)) || {}; } catch {}
const state = {
 lang: saved.lang === 'en' ? 'en' : 'zh',
 character: presets.includes(saved.character) ? saved.character : null,
 lastPlace: Object.hasOwn(places, saved.lastPlace) ? saved.lastPlace : null,
 garden: { cleared: saved.garden?.cleared === true, completed: saved.garden?.completed === true || saved.garden?.cleared === true, last: saved.garden?.last || null, seeds: Number.isInteger(saved.garden?.seeds) ? Math.max(0,saved.garden.seeds) : 0 },
 journal: { peachFieldPoem: saved.journal?.peachFieldPoem === true },
 sound: saved.sound !== false
};

const game = document.querySelector('#game');
const panel = document.querySelector('#panel');
let draft = state.character || 'qing';
let screen = 'title';
let openPanel = null;
let activePin = null;
let audioContext;
const word = key => copy[state.lang][key];
const asset = (key, format = 'jpg') => 'assets/' + key + '.' + format;

function save() {
 try { localStorage.setItem(saveKey, JSON.stringify(state)); } catch {}
}

function chime() {
 if (!state.sound) return;
 try {
  audioContext ||= new (window.AudioContext || window.webkitAudioContext)();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  const note = audioContext.createOscillator();
  const volume = audioContext.createGain();
  const time = audioContext.currentTime;
  note.type = 'sine';
  note.frequency.setValueAtTime(660, time);
  volume.gain.setValueAtTime(.045, time);
  volume.gain.exponentialRampToValueAtTime(.001, time + .16);
  note.connect(volume).connect(audioContext.destination);
  note.start(time);
  note.stop(time + .17);
 } catch {}
}

function button(action, label, style = 'pill', extra = '') {
 return '<button type="button" class="' + style + '" data-action="' + action + '" ' + extra + '>' + label + '</button>';
}
function icon(name) {
 return '<img src="' + asset(name, 'svg') + '" alt="" draggable="false">';
}
function actions() {
 const language = state.lang === 'zh' ? 'English' : '简体中文';
 return '<div class="actions">' + button('language', language) +
  button('settings', word('settings')) +
  (screen === 'map' ? button('sound', (state.sound ? '♪ ' : '♪︎ ') + word(state.sound ? 'on' : 'off'), 'pill', 'aria-label="' + word('audio') + '" aria-pressed="' + state.sound + '"') : '') + '</div>';
}
function titleScreen() {
 return '<section class="screen home-screen"><div class="title-landscape" aria-hidden="true"></div><div class="title-mist" aria-hidden="true"></div><div class="petals" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>' + actions() + '<div class="hero"><h1>' + word('title') +
  '</h1><div class="subtitle" lang="' + (state.lang === 'zh' ? 'en' : 'zh-CN') + '">' + word('subtitle') +
  '</div><p>' + word('hero') + '</p>' + button('start', word(state.character ? 'resume' : 'start'), 'primary') + '</div></section>';
}
function selectionScreen() {
 const cards = presets.map(id => button('pick-' + id,
  '<img src="' + asset(id) + '" alt="">' ,
  'character', 'aria-label="' + word(id) + '" aria-pressed="' + (draft === id) + '"')).join('');
 return '<section class="screen choose-screen">' + actions() + '<div class="selection"><h1>' +
  word('choose') + '</h1><div class="choices">' + cards +
  '</div>' + button('title', word('homeScreen'), 'pill selection-back') + button('enter', word('enter'), 'primary') + '</div></section>';
}
function mapScreen() {
 const pins = Object.entries(places).map(([id, place]) =>
  button('pin-' + id, icon(id) + '<span>' + word(id === 'home' && state.garden.cleared ? 'fieldCleared' : id) + '<small class="touch-hint"> · ' + word('tap') + '</small></span>', 'pin',
   'aria-label="' + word(id) + '" style="--x:' + place.x + '%;--y:' + place.y + '%" data-active="' + (activePin === id) + '"')).join('');
 const links = [['home',state.garden.cleared ? 'fieldCleared' : 'farm'], ['ahe','villagers'], ['study','journal']].map(([id, label]) =>
  button('visit-' + id, icon(id) + word(label), '')).join('');
 return '<section class="map-screen"><header class="map-top"><div class="identity"><img class="avatar" src="' +
  asset(state.character) + '" alt="' + word(state.character) + '"><span>' + word('season') +
  '</span></div>' + actions() + '</header><div class="viewport"><div class="map"><img class="map-image" src="' +
  asset('village') + '" alt="' + word('map') + '">' + pins + '</div></div><nav class="shortcuts" aria-label="' +
  word('shortcuts') + '">' + links + '</nav></section>';
}
const garden = createGarden({
 language: () => state.lang,
 controls: actions,
 sound: chime,
 repaint(index) {
  if (screen !== 'garden') return;
  const active = document.activeElement;
  const restore = active?.dataset.garden !== undefined;
  render();
  if (restore) game.querySelector('[data-garden="' + index + '"]')?.focus({preventScroll:true});
 },
 record(outcome, cleared, movesLeft) {
  const earned = outcome === 'won' && !state.garden.cleared;
  state.garden.last = {outcome, cleared, movesLeft};
  state.garden.completed = outcome === 'won' || state.garden.completed;
  if (earned) {
   state.garden.cleared = true;
   state.garden.seeds += 3;
   state.journal.peachFieldPoem = true;
  }
  save();
  return earned;
 }
});
const screens = {title:titleScreen, choose:selectionScreen, map:mapScreen, garden:garden.render};

function render(focusAction) {
 document.documentElement.lang = state.lang === 'zh' ? 'zh-CN' : 'en';
 game.innerHTML = screens[screen]();
 if (focusAction) game.querySelector('[data-action="' + focusAction + '"]')?.focus({preventScroll:true});
 if (openPanel) renderPanel();
}

function renderPanel() {
 const id = openPanel;
 if (id === 'settings') {
  panel.innerHTML = '<div class="panel-body"><h2 id="panel-title">' + word('settings') +
   '</h2><p><strong>' + word('audio') + '</strong> · ' + word(state.sound ? 'on' : 'off') + '</p><div class="panel-row">' +
   button('sound-panel', word(state.sound ? 'off' : 'on'), 'pill', 'aria-pressed="' + state.sound + '"') +
   button('language-panel', state.lang === 'zh' ? 'English' : '简体中文') +
   (state.character ? button('change', word('change')) : '') +
   (screen !== 'title' ? button('title', word('homeScreen')) : '') +
   button('close', word('close')) + '</div></div>';
 } else if (id === 'home') {
  const cleared = state.garden.cleared;
  panel.innerHTML = '<div class="homestead-panel"><div class="homestead-scene ' + (cleared ? 'field-cleared' : '') + '"><div class="homestead-field"><span class="crop-row crop-row-one">✿　🌱　✿</span><span class="crop-row crop-row-two">🌱　　🌱　　✿</span>' + (cleared ? '' : '<span class="weed-clump weed-one">✦</span><span class="weed-clump weed-two">✦</span><span class="weed-clump weed-three">✦</span>') + '<span class="farm-tool hoe">⌁</span><span class="farm-tool basket">◡</span></div></div><div class="homestead-copy"><h2>' + (state.lang === 'zh' ? '整理我的田地' : 'Tidy My Field') + '</h2><p>' + (state.lang === 'zh' ? '田地里长出了不少杂草！快来帮助我们清理它们吧。通过消消乐清除杂草，还能获得种子，用来种植新的作物哦！' : 'Your field is overgrown with weeds! Play the matching game to clear them and collect seeds for planting new crops.') + '</p>' + (cleared ? '<p class="field-status">' + (state.lang === 'zh' ? '田地已经整理干净，新的作物正在生长。' : 'The field is tidy and new crops are growing.') + '</p>' : '') + button('start-garden', cleared ? (state.lang === 'zh' ? '再次整理田地' : 'Start Gardening') : (state.lang === 'zh' ? '开始整理田地' : 'Start Gardening'), 'primary') + button('close', word('back'), 'pill') + '</div></div>';
 } else {
  const place = places[id];
  const journal = id === 'study' && state.journal.peachFieldPoem ? '<article class="journal-entry"><h3>' + (state.lang === 'zh' ? '诗意桃源' : 'Poetic Peach Spring') + '</h3><p>晨兴理荒秽，带月荷锄归。</p><p><strong>' + (state.lang === 'zh' ? '作者：陶渊明' : 'Author: Tao Yuanming') + '</strong><br>' + (state.lang === 'zh' ? '出处：《归园田居·其三》' : 'Source: Returning to Dwell in the Fields, III') + '</p><p>' + (state.lang === 'zh' ? '这句诗描绘了诗人亲自耕作、清理田地的田园生活，表达了对自然生活的热爱。' : 'These lines describe the poet working in the fields and clearing weeds, expressing his appreciation for a simple life close to nature.') + '</p><p class="journal-hint">' + (state.lang === 'zh' ? '这句诗已经收入你的文化手札。' : 'This poem has been added to your Cultural Journal.') + '</p></article>' : '';
  const placeCopy = {
   ahe: {zh:'阿禾的小屋', en:"A-He's Cottage", descZh:'阿禾就住在这里。她总是热情地帮助村民，也很乐意和你分享桃源的故事。', descEn:'A-He lives here. She is always happy to help the villagers and share stories of Peach Village.', actionZh:'与阿禾交谈', actionEn:'Talk to A-He'},
   study: {zh:'文化小屋', en:'Cultural Cottage', descZh:'这里收藏着诗词、节气和传统节日的故事，来探索中华文化的魅力吧。', descEn:'Explore poems, solar terms, and traditional festival stories from Chinese culture.', actionZh:'探索文化手札', actionEn:'Explore Culture'},
   square: {zh:'桃源广场', en:'Peach Village Square', descZh:'村民们经常在这里相聚、聊天，分享桃源生活中的点点滴滴。', descEn:'Villagers gather here to chat and share the small joys of life in Peach Village.', actionZh:'探索广场', actionEn:'Explore the Square'}
  }[id];
  panel.innerHTML = '<div class="scene-detail"><img class="panel-art" src="' + asset(place.image) + '" alt=""><div class="scene-overlay"><h2 id="panel-title">' + (state.lang === 'zh' ? placeCopy.zh : placeCopy.en) + '</h2>' +
   (id === 'ahe' ? '<img class="avatar scene-avatar" src="' + asset('ahe') + '" alt="' + word('aheAlt') + '">' : '') +
   '<p>' + (state.lang === 'zh' ? placeCopy.descZh : placeCopy.descEn) + '</p><button class="primary" type="button" data-action="close">' + (state.lang === 'zh' ? placeCopy.actionZh : placeCopy.actionEn) + '</button>' + journal + '</div></div>';
 }
 if (!panel.open) panel.showModal();
}

function navigate(destination) {
 if (panel.open) panel.close();
 openPanel = null;
 activePin = null;
 screen = destination;
 render({title:'start',choose:'pick-' + draft,map:'pin-home',garden:'village'}[screen]);
}

function visit(id) {
 state.lastPlace = id;
 save();
 if (id === 'home') {
  openPanel = 'home';
  renderPanel();
  return;
 }
 openPanel = id;
 renderPanel();
}

panel.addEventListener('close', () => {
 if (!panel.open) openPanel = null;
});
document.addEventListener('click', event => {
 const gardenControl = event.target.closest('button[data-garden]');
 if (gardenControl?.dataset.garden !== undefined && screen === 'garden') {
  garden.activate(gardenControl.dataset.garden);
  return;
 }
 const control = event.target.closest('button[data-action]');
 if (!control) return;
 const action = control.dataset.action;
 const [type, id] = action.split('-');
 if (type === 'sound') {
  state.sound = !state.sound;
  save();
  render(id ? null : action);
  if (id) panel.querySelector('[data-action="' + action + '"]').focus();
  chime();
  return;
 }
 chime();
 if (type === 'language') {
  state.lang = state.lang === 'zh' ? 'en' : 'zh';
  save();
  render(id ? null : action);
  if (id) panel.querySelector('[data-action="' + action + '"]').focus();
 } else if (type === 'pick') {
  draft = id;
  render(action);
 } else if (type === 'visit') {
  visit(id);
 } else if (type === 'pin') {
  if (event.detail > 0 && matchMedia('(hover: none)').matches && activePin !== id) {
   activePin = id;
   for (const pin of game.querySelectorAll('.pin')) pin.dataset.active = String(pin === control);
  } else {
   activePin = null;
   control.dataset.active = 'false';
   visit(id);
  }
 } else if (action === 'settings') {
  openPanel = 'settings';
  renderPanel();
 } else if (action === 'close') {
  panel.close();
 } else if (action === 'start') {
  navigate(state.character ? 'map' : 'choose');
 } else if (action === 'enter') {
  state.character = draft;
  save();
  navigate('map');
 } else if (action === 'change') {
  draft = state.character;
  navigate('choose');
 } else if (action === 'village') {
  navigate('map');
 } else if (action === 'start-garden') {
  panel.close();
  openPanel = null;
  garden.start();
  navigate('garden');
 } else if (action === 'journal') {
  openPanel = 'study';
  renderPanel();
 } else if (action === 'title') {
  navigate('title');
 }
});
render();




