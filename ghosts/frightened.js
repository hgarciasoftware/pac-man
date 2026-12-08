// ghosts/frightened.js

// Remaining frightened-mode duration, in seconds.
let timeLeft = 0;

// Ghosts caught during the current frightened period.
// Caught ghosts are no longer considered frightened.
const caughtGhosts = new Set();

/**
 * Starts or refreshes frightened mode.
 * A new super pellet resets the timer and caught-ghost list.
 */
export function activateFrightenedMode(seconds = 8) {
  timeLeft = seconds;
  caughtGhosts.clear();
}

/**
 * Advances the frightened-mode timer by dt seconds.
 * Once the timer expires, clear caught ghosts so they can be
 * frightened again when the mode is activated next time.
 */
export function updateFrightenedMode(dt) {
  timeLeft = Math.max(0, timeLeft - dt);

  if (timeLeft === 0) {
    caughtGhosts.clear();
  }
}

/**
 * Returns whether this ghost is currently frightened.
 * A ghost must be in an active frightened period and not already caught.
 */
export function isFrightened(name) {
  return timeLeft > 0 && !caughtGhosts.has(name);
}

/**
 * Records that this ghost was caught during frightened mode.
 */
export function markGhostCaught(name) {
  caughtGhosts.add(name);
}

// The four possible orthogonal moves through the maze.
const DIRS = [
  { dx: 0, dy: -1 }, // up
  { dx: 0, dy: 1 },  // down
  { dx: -1, dy: 0 }, // left
  { dx: 1, dy: 0 },  // right
];

/**
 * Chooses a legal neighboring tile that is farthest from the player.
 *
 * Uses breadth-first search (BFS) from the player's tile to calculate
 * the shortest-path distance to every reachable open tile. The ghost
 * then selects the neighboring tile with the greatest distance.
 *
 * @returns The chosen move, including its direction and destination,
 *          or null if the ghost has no legal neighboring tile.
 */
export function frightenedNextStep(x, y, playerX, playerY, maze) {
  // -1 means a tile has not yet been reached by the BFS.
  const distances = maze.map(row => row.map(() => -1));

  // BFS queue starts at the player's position.
  const queue = [{ x: playerX, y: playerY }];
  let head = 0;

  distances[playerY][playerX] = 0;

  // Visit each reachable open tile, recording its distance from the player.
  // head avoids removing items from the front of the array on every iteration.
  while (head < queue.length) {
    const current = queue[head++];

    for (const { dx, dy } of DIRS) {
      const nx = current.x + dx;
      const ny = current.y + dy;

      // Only traverse open tiles (value 0) that have not been visited.
      if (maze[ny]?.[nx] !== 0 || distances[ny][nx] !== -1) continue;

      distances[ny][nx] = distances[current.y][current.x] + 1;
      queue.push({ x: nx, y: ny });
    }
  }

  // Gather the ghost's legal moves and include each destination coordinate.
  const options = DIRS
    .map(direction => ({
      ...direction,
      nx: x + direction.dx,
      ny: y + direction.dy,
    }))
    .filter(({ nx, ny }) => maze[ny]?.[nx] === 0);

  // The ghost is trapped or surrounded by walls.
  if (options.length === 0) return null;

  // Find the greatest player-distance among the ghost's legal destinations.
  const farthestDistance = Math.max(
    ...options.map(({ nx, ny }) => distances[ny][nx])
  );

  // Keep every move tied for the greatest distance.
  const farthestOptions = options.filter(
    ({ nx, ny }) => distances[ny][nx] === farthestDistance
  );

  // Randomize ties so the ghost does not always take the same route.
  return farthestOptions[
    Math.floor(Math.random() * farthestOptions.length)
  ];
}
