# The Word for That

Terms I learnt while working with AI agents: https://hongc03.github.io/the-word-for-that/

## Add a term

When I say "add <term>":

1. Pick a file name from the term: small letters, with hyphens for spaces. "Layout shift" becomes `layout-shift`. This is also its link: `#layout-shift`.
2. Copy `terms/viewport-clipping.html` to `terms/<file-name>.html`. If the picture needs to move, copy `terms/layout-shift.html` instead.
3. Replace everything in the copy: name, date learnt, one-sentence meaning, picture, where I met it, a sentence I can say to an agent, and one good source. Check the meaning against that source. If you don't know where I met it, ask me. The list takes the name, meaning and date from this file, so write them only here.
4. Add `<file-name>` as the first line of `terms/list.txt`. The list shows terms in that order, newest first.
5. Check it: run `python -m http.server` in this folder and open http://localhost:8000. Look at the list and the new term on a phone width and a wide screen, in light and dark.
6. Commit and push to `main`. The site updates in a minute or two.

## Words and pictures

- Use plain words and short sentences. No em dashes or emoji.
- This repo is public. Leave out emails, full names, file paths, chat links, and the names of private projects.
- Draw the picture as an SVG inside the term's file, about 320 wide, so its text stays readable on a phone. One or two scenes is enough.
- Blue is what you want to look at. Red is what goes wrong. Grey is everything else. Use the shape classes in `style.css`, which also handle light and dark.
- To show movement, draw the scene as it looks after the change. Give moving parts the class `moves` with `--from` set to where they start, and give new parts the class `appears`. A `data-replay` button in the scene plays it.

## Files

- `terms/`: one file per term, and `list.txt` with their order
- `terms.js`: makes the list, opens one term at a time, and runs the replay buttons
- `style.css`: the look
- `index.html`: the page around the list and the terms
