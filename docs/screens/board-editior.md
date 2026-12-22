# Board editor

Purpose: set up any position (like the Lichess board editor), then turn it into an exercise, a study chapter, a private analysis, or a live lesson. Coach only.

### Coach: board editor `/board-editor`

![Coach: board editor](../design/images/board-editor.png)

Breadcrumbs "Board editor", a serif title and one line of help.

**Left: the board with two piece palettes** (a bar above for black pieces and a bar below for white pieces; the top one is for the side at the top of the board). Each bar has: a select tool (move pieces around the board), king, queen, rook, bishop, knight, pawn, and a delete tool (trash). How to use it: pick a piece in a palette, then click squares to place it (clicking an occupied square with the same piece removes it); drag a piece from a palette onto a square; drag a piece already on the board to another square; drag a piece off the board, or use the delete tool, to remove it. Right-click on a square removes its piece. The board uses the app's normal board look (blue squares, coordinates, frame); there is no move legality here.

**Right column:**

- **Position:** side to move (White to play or Black to play); castling rights (White O-O and O-O-O, Black O-O and O-O-O) as checkboxes that are disabled and unchecked unless the king and the rook are on their starting squares; en passant (a select that lists only squares where en passant is possible, or None).
- **Set the board:** a select with starting points (Starting position, Empty board, a group of common endgames such as Lucena, Philidor and king and pawn against king, and "From FEN"), and buttons Starting position, Clear board, Flip board and Paste FEN. Undo and redo for edits (Ctrl+Z and Ctrl+Shift+Z).
- **FEN:** the current FEN in a monospace box with a Copy button and a status pill: "Legal position", or the list of problems (a missing king, more than one king, pawns on the first or last rank, kings next to each other, the side that is not to move is in check, castling rights that do not match the pieces, an impossible en passant square). The action buttons below are disabled while the position is not legal.
- **Use this position:** "Create an exercise from here" (opens the exercise editor with this position), "Add to a study as a chapter" (opens the dialog below), "Analysis board (private)" (the coach's private board with the engine, starting from this position), "Teach live from here" (starts a live session on a new chapter with this position, using the student's Lessons study).

### Dialog: add position as a chapter

![Dialog: add position as chapter](../design/images/board-editor-chapter.png)

Study (a select with the coach's studies and "New study"), chapter title, board orientation, and "Open the chapter editor after adding". The new chapter starts from this position (the PGN has the SetUp and FEN headers) with no moves yet.

### Other entry points

- Study page and study editor: in "Add chapter" a choice "From a position (board editor)".
- Exercise editor: "Set up the position" opens the board editor and returns with the FEN.
- Studies page: a secondary button "Board editor".
