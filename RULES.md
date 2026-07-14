# yinyangtris

**yinyangtris** is a competitive, head-to-head Tetris variant where two players play on the exact same board, but with opposite gravity. The game explores territorial dominance and aggressive line clearing through two distinct game modes: **No Border Mode** and **Border Mode**.

---

## The Basics
- **Player 1 (Top Player)**: Plays with Black blocks. Gravity pulls their pieces downwards from the top of the screen (`y = 0`) towards the bottom.
- **Player 2 (Bottom Player)**: Plays with White blocks. Gravity pulls their pieces upwards from the bottom of the screen (`y = 39`) towards the top.
- Both players move and rotate their pieces simultaneously on the same 10x40 grid.

## Game Modes

### 1. No Border Mode (The Free-for-All)
In No Border Mode, the two players share the entire board without any territorial restrictions. Their blocks can intermingle, collide, and stack on top of each other.

- **Objective**: Outlast your opponent. 
- **Collision**: Black blocks and White blocks act as solid ground for one another. You can build your towers by resting your blocks on top of your opponent's blocks.
- **Line Clearing**: To clear a line, the entire horizontal row must be filled. The row can be composed of *any combination* of Black and White blocks.
- **Game Over**: A player loses if they spawn a piece and it immediately collides with an existing block (meaning their stack has grown too tall and reached their spawn point).

### 2. Border Mode (The Territorial War)
In Border Mode, the board is strictly divided into two territories separated by a dynamic red Border line. Players cannot cross the border, but they can push it to crush their opponent.

- **Objective**: Conquer the entire board by pushing the border all the way to your opponent's spawn point, or survive until your opponent is crushed by their own stack.
- **The Border**: The game starts with the border exactly in the middle of the board (Row 20). Top Player's territory is above the border; Bottom Player's territory is below it.
- **Collision**: Pieces cannot pass through the red border. The border acts as an indestructible floor for the Top Player, and an indestructible ceiling for the Bottom Player.
- **Line Clearing & Territory**: 
  - Lines can only be cleared using your own blocks within your own territory. 
  - When a player clears a line, they **gain 1 row of territory**. The red border shifts, expanding their side of the board and shrinking their opponent's side.
  - As the border shifts, the opponent's entire stack is physically pushed backwards toward their spawn point.
- **Game Over**: A player loses if:
  1. Their territory is completely conquered (the border reaches their spawn point).
  2. Their stack is pushed out of bounds by the shifting border and they have no room left to spawn new pieces.
  3. Their stack naturally reaches their spawn point (colliding on spawn).

---

## Controls (Player 1)
*Note: Player 2 is currently controlled by AI.*
- **Left Arrow**: Move Piece Left
- **Right Arrow**: Move Piece Right
- **Up Arrow**: Rotate Piece
- **Down Arrow**: Soft Drop
- **Spacebar**: Hard Drop
