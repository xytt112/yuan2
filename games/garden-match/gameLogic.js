
'use strict';

const GardenRules = (() => {
 const size = 7;
 const count = size * size;
 const types = 5;
 function neighbors(index) {
  return [
   index >= size ? index - size : -1,
   index < count - size ? index + size : -1,
   index % size ? index - 1 : -1,
   index % size < size - 1 ? index + 1 : -1
  ].filter(value => value >= 0);
 }
 function swap(board, from, to) {
  [board[from], board[to]] = [board[to], board[from]];
 }
 function matches(board) {
  const found = new Set();
  for (let line = 0; line < size; line++) {
   for (const vertical of [false, true]) {
    const cell = offset => vertical ? offset * size + line : line * size + offset;
    for (let start = 0, end; start < size; start = end) {
     end = start + 1;
     const type = board[cell(start)];
     while (end < size && board[cell(end)] === type) end++;
     if (type >= 0 && end - start >= 3) {
      for (let offset = start; offset < end; offset++) found.add(cell(offset));
     }
    }
   }
  }
  return found;
 }
 function moves(board) {
  const candidate = board.slice();
  const found = [];
  for (let from = 0; from < count; from++) {
   for (const to of neighbors(from)) {
    if (to <= from || candidate[from] === candidate[to]) continue;
    swap(candidate, from, to);
    if (matches(candidate).size) found.push([from, to]);
    swap(candidate, from, to);
   }
  }
  return found;
 }
 function createBoard(random = Math.random) {
  for (let attempt = 0; attempt < 64; attempt++) {
   const board = [];
   for (let i = 0; i < count; i++) {
    const allowed = [0, 1, 2, 3, 4].filter(type =>
     !(i % size >= 2 && board[i - 1] === type && board[i - 2] === type) &&
     !(i >= size * 2 && board[i - size] === type && board[i - size * 2] === type));
    board.push(allowed[Math.floor(random() * allowed.length)]);
   }
   if (moves(board).length) return board;
  }
  const board = Array.from({length:count}, (_, i) => (i % size + Math.floor(i / size) * 2) % types);
  board[0] = 0;
  board[1] = 0;
  board[2] = 1;
  board[9] = 0;
  return board;
 }
 function clearWeeds(weeds, cleared) {
  const removed = new Set();
  for (const index of cleared) {
   for (const near of [index, ...neighbors(index)]) {
    if (weeds.has(near)) removed.add(near);
   }
  }
  return removed;
 }
 function refill(board, cleared, random = Math.random) {
  const next = board.slice();
  const fall = Array(count).fill(0);
  const spawned = new Set();
  for (let column = 0; column < size; column++) {
   let target = size - 1;
   for (let row = size - 1; row >= 0; row--) {
    const index = row * size + column;
    if (cleared.has(index)) continue;
    const destination = target * size + column;
    next[destination] = board[index];
    fall[destination] = target - row;
    target--;
   }
   const gap = target + 1;
   for (; target >= 0; target--) {
    const destination = target * size + column;
    next[destination] = Math.floor(random() * types);
    fall[destination] = gap;
    spawned.add(destination);
   }
  }
  return {board:next, fall, spawned};
 }
 function createLevel() {
  return {board:createBoard(), weeds:new Set([3,8,12,16,18,22,26,30,33,36,40,45]),
   turns:20, cleared:0, selected:null, busy:false, outcome:null, effect:null, notice:null};
 }
 return {size, neighbors, swap, matches, moves, createBoard, clearWeeds, refill, createLevel};
})();

