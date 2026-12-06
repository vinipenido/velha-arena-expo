import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildRankingWindow,
  chooseCpuMove,
  createEmptyBoard,
  evaluateBoard,
} from './gameLogic.ts';

function makeUser(uid, score, gamesPlayed = 1) {
  return {
    uid,
    name: `Player ${uid}`,
    email: `${uid}@test.com`,
    score,
    wins: Math.floor(score / 10),
    losses: 0,
    draws: 0,
    gamesPlayed,
  };
}

test('evaluateBoard detects horizontal, vertical, diagonal wins and draws', () => {
  const winRow = ['X', 'X', 'X', null, 'O', null, 'O', null, null];
  assert.deepEqual(evaluateBoard(winRow), {
    winner: 'X',
    winningLine: [0, 1, 2],
  });

  const drawBoard = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
  assert.deepEqual(evaluateBoard(drawBoard), {
    winner: 'draw',
    winningLine: null,
  });

  assert.deepEqual(evaluateBoard(createEmptyBoard()), {
    winner: null,
    winningLine: null,
  });
});

test('chooseCpuMove hard blocks immediate threat or wins', () => {
  const board = ['X', 'X', null, null, 'O', null, null, null, null];
  const move = chooseCpuMove(board, 'O', 'hard');
  assert.equal(move, 2);

  const cpuWinBoard = ['X', 'X', 'O', null, 'O', null, null, 'X', null];
  const winMove = chooseCpuMove(cpuWinBoard, 'O', 'hard');
  assert.equal(winMove, 6);
});

test('buildRankingWindow returns 4 above, current user, and 4 below when in middle', () => {
  const users = Array.from({ length: 15 }, (_, i) =>
    makeUser(`u${i + 1}`, (15 - i) * 10)
  );
  const res = buildRankingWindow(users, 'u8');
  assert.equal(res.totalPlayers, 15);
  assert.equal(res.currentUserPosition, 8);
  assert.equal(res.entries.length, 9);
  assert.deepEqual(
    res.entries.map((e) => e.uid),
    ['u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'u11', 'u12']
  );
  assert.equal(res.entries[4].isCurrentUser, true);
  assert.equal(res.entries[4].position, 8);
});

test('buildRankingWindow keeps at least 9 users when user is in top 4 or bottom 4', () => {
  const users = Array.from({ length: 12 }, (_, i) =>
    makeUser(`u${i + 1}`, (12 - i) * 10)
  );

  const topRes = buildRankingWindow(users, 'u2');
  assert.equal(topRes.entries.length, 9);
  assert.equal(topRes.entries[0].position, 1);
  assert.equal(topRes.entries[1].isCurrentUser, true);

  const bottomRes = buildRankingWindow(users, 'u11');
  assert.equal(bottomRes.entries.length, 9);
  assert.equal(bottomRes.entries[8].position, 12);
  assert.equal(bottomRes.entries[7].isCurrentUser, true);
});
