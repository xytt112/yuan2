
'use strict';

function createGarden({language, controls, repaint, record, sound}) {
 const text = {
  zh:{title:'桃源耕趣', level:'第一关 · 清理田地', back:'返回桃源', weeds:'已清理杂草', turns:'剩余步数', board:'耕趣棋盘',
   hint:'交换相邻图案，凑成三连。消除杂草丛上方或紧挨着它的图案，即可清理杂草丛。', combo:'连锁消除！',
   invalid:'这次交换没有形成三连。', shuffled:'没有可用移动，棋盘已重新洗牌。', weedPatch:'下方有杂草丛',
   win:'田地清理完成！', success:'你成功清除了所有杂草。', reward:'种子奖励', earned:'+3 粒种子', claimed:'种子已在首次通关时领取。', journal:'打开文化手札',
   lose:'步数用完了', failure:'还有杂草没有清理。', retry:'重新挑战',
   tiles:['杂草图案','叶子','胡萝卜','桃花','水滴']},
  en:{title:'Garden Match', level:'Level 1 · Clear the Field', back:'Return to Village', weeds:'Weeds cleared', turns:'Moves left', board:'Garden board',
   hint:'Swap neighboring tiles to match three. Match on or directly beside a weed patch to clear it.', combo:'Combo!',
   invalid:'That swap did not make a match.', shuffled:'No moves remained, so the board was shuffled.', weedPatch:'Weed patch underneath',
   win:'Field Cleared!', success:'You successfully removed all the weeds.', reward:'Seeds Reward', earned:'+3 seeds', claimed:'Seeds were awarded on your first clear.', journal:'Open Cultural Journal',
   lose:'Out of moves', failure:'There are still weeds in the field.', retry:'Try again',
   tiles:['Weed tile','Leaf','Carrot','Peach Blossom','Water Drop']}
 };
 const shapes = [
  '<path fill="#749965" d="M32 52C29 34 19 23 11 17q1 24 17 35M32 52q5-27 22-35-1 24-17 35M32 51Q20 29 32 8q10 18 0 43"/>',
  '<path fill="#94bb77" d="M13 46Q8 17 54 11q-1 44-35 42Z"/><path fill="none" d="M12 54q13-18 31-30"/>',
  '<path fill="#8faf75" d="M39 24Q32 11 40 6l6 13 7-9 4 6-11 13Z"/><path fill="#e9a168" d="M40 20q13 1 11 13Q47 45 16 56q8-29 24-36Z"/><path fill="none" stroke="#b7794f" d="m33 31 6 4m-13 5 5 3"/>',
  '<path fill="#edb1b9" d="M32 15C22 3 10 11 15 25 0 26 6 47 20 43c1 16 20 17 24 2 16 2 21-17 6-21 2-15-12-21-18-9Z"/><circle fill="#f8db96" cx="32" cy="33" r="7"/>',
  '<path fill="#8bc3cf" d="M32 7C27 20 12 31 12 42a20 18 0 0 0 40 0C52 31 37 20 32 7Z"/><path fill="none" stroke="#e6f8ef" d="M21 42q0 7 7 9"/>'
 ];
 const svg = (type, extra = '') => '<svg ' + extra + ' viewBox="0 0 64 64" aria-hidden="true" focusable="false"><g stroke="#506749" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' + shapes[type] + '</g></svg>';
 const rules = GardenRules;
 let level;
 let earned = false;

 function start() {
  if (!level || level.outcome) reset();
 }
 function reset() {
  level = rules.createLevel();
  earned = false;
 }
 function tile(type, index, t) {
  const {effect, selected, weeds} = level;
  const patch = weeds.has(index);
  const removing = effect?.removed?.has(index);
  const clearing = effect?.clear?.has(index);
  let style = '';
  let motion = '';
  if (effect?.swap?.includes(index)) {
   const [from,to] = effect.swap;
   const other = index === from ? to : from;
   const x = other % 7 - index % 7;
   const y = Math.floor(other / 7) - Math.floor(index / 7);
   motion = ' shifting';
   style = '--dx:' + x * 116 + '%;--dy:' + y * 116 + '%';
  } else if (effect?.fall?.[index]) {
   motion = effect.spawned.has(index) ? ' dropping fresh' : ' dropping';
   style = '--fall:' + -116 * effect.fall[index] + '%';
  } else if (clearing) {
   motion = ' clearing';
  }
  const label = (Math.floor(index / 7) + 1) + '–' + (index % 7 + 1) + ' · ' + t.tiles[type] + (patch ? ' · ' + t.weedPatch : '');
  return '<button type="button" class="garden-cell' + (patch ? ' weed-patch' : '') + (removing ? ' weed-clear' : '') +
   '" data-garden="' + index + '" aria-label="' + label + '" aria-pressed="' + (selected === index) + '" aria-disabled="' + (level.busy || !!level.outcome) + '">' +
   '<span class="crop' + motion + '" style="' + style + '">' + svg(type) + '</span>' + (patch ? '<span class="weed-mark" aria-hidden="true">✦</span>' : '') + '</button>';
 }
 function render() {
  const t = text[language()];
  const result = level.outcome;
  return '<section class="garden-screen"><header class="garden-top"><button class="pill" data-action="village">' +
   t.back + '</button>' + controls() + '</header><div class="garden-main"><h1>' + t.title + '</h1><p class="garden-level">' + t.level +
   '</p><div class="garden-stats"><span>' + t.weeds + ' <strong>' + level.cleared + '/12</strong></span><span>' + t.turns +
   ' <strong>' + level.turns + '</strong></span></div><div class="garden-board" role="group" aria-label="' + t.board + '">' +
   level.board.map((type,index) => tile(type,index,t)).join('') + '</div><p class="garden-hint" role="status">' +
   (level.notice ? t[level.notice] : t.hint) + '</p>' + (result ? resultView(t,result) : '') + '</div></section>';
 }
 function resultView(t, outcome) {
  const win = outcome === 'won';
  return '<div class="garden-result" role="status">' + (win ? svg(1,'class="garden-prize"') : '') + '<h2>' +
   t[win ? 'win' : 'lose'] + '</h2><p>' + t[win ? 'success' : 'failure'] + '</p>' +
   (win ? '<p class="reward-line"><strong>' + t.reward + '</strong> · ' + t[earned ? 'earned' : 'claimed'] + '</p><article class="result-poem"><h3>' + (language() === 'zh' ? '诗意桃源' : 'Poetic Peach Spring') + '</h3><p>晨兴理荒秽，带月荷锄归。</p><p>' + (language() === 'zh' ? '陶渊明 · 《归园田居·其三》' : 'Tao Yuanming · Returning to Dwell in the Fields, III') + '</p><p>' + (language() === 'zh' ? '这句诗描绘了亲自耕作、清理田地的田园生活。' : 'These lines describe a simple life of working in the fields and clearing weeds.') + '</p></article><button class="pill" data-action="journal">' + t.journal + '</button>' :
    '<button class="pill" data-garden="retry">' + t.retry + '</button> ') +
   '<button class="primary" data-action="village">' + t.back + '</button></div>';
 }
 function pause(ms) {
  return new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms));
 }
 async function choose(index) {
  if (level.busy || level.outcome) return;
  const from = level.selected;
  level.notice = null;
  if (from === null || !rules.neighbors(from).includes(index)) {
   level.selected = from === index ? null : index;
   repaint(index);
   return;
  }
  level.selected = null;
  level.busy = true;
  level.effect = {swap:[from,index]};
  repaint(index);
  await pause(155);
  rules.swap(level.board,from,index);
  let matched = rules.matches(level.board);
  if (!matched.size) {
   repaint(index);
   await pause(155);
   rules.swap(level.board,from,index);
   level.notice = 'invalid';
  } else {
   level.turns--;
   for (let wave = 0; matched.size; wave++) {
    const removed = rules.clearWeeds(level.weeds,matched);
    level.effect = {removed, clear:matched};
    repaint(index);
    sound();
    await pause(210);
    for (const weed of removed) level.weeds.delete(weed);
    level.cleared += removed.size;
    if (wave > 0) level.notice = 'combo';
    const next = rules.refill(level.board,matched);
    level.board = next.board;
    level.effect = next;
    repaint(index);
    await pause(220);
    matched = rules.matches(level.board);
    if (wave >= 29 && matched.size) {
     level.board = rules.createBoard();
     break;
    }
   }
   if (level.cleared === 12 || level.turns === 0) {
    level.outcome = level.cleared === 12 ? 'won' : 'lost';
    earned = record(level.outcome,level.cleared,level.turns);
   } else if (!rules.moves(level.board).length) {
    level.board = rules.createBoard();
    level.notice = 'shuffled';
   }
  }
  level.effect = null;
  level.busy = false;
  repaint(index);
 }
 function activate(value) {
  if (value === 'retry') {
   reset();
   repaint(0);
  } else {
   choose(Number(value));
  }
 }
 return {start,render,activate};
}

