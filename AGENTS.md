# Agent Phrasebook

Terms I learnt while working with AI agents: https://hongc03.github.io/agent-phrasebook/

## Add a term

When I say "add <term>":

1. Pick a file name from the term: small letters, with hyphens for spaces. "Layout shift" becomes `layout-shift`. Its page is then `terms/layout-shift.html`.
2. Copy `terms/viewport-clipping.html` to `terms/<file-name>.html`. If the picture needs to move, copy `terms/layout-shift.html` instead.
3. Replace everything in the copy: the name (in `<title>` and `<h1>`), date learnt, one-sentence meaning, pictures with their captions and `aria-label`, where I met it, a sentence I can say to an agent, and one good source. Check the meaning against that source. If you don't know where I met it, ask me. The list takes the name, meaning, date and first picture from this file, so write them only here.
4. Add `<file-name>` as the first line of `terms/list.txt`. The list shows terms in that order, newest first, and the previous and next links follow it.
5. Check it: run `python -m http.server` in this folder and open http://localhost:8000. Look at the list and the new term on a phone width and a wide screen, in light and dark.
6. Commit and push to `main`. The site updates in a minute or two.

## Words and pictures

- Use plain words and short sentences. No em dashes or emoji. Use curly quotes.
- This repo is public. Leave out emails, full names, file paths, chat links, and the names of private projects.
- Draw each picture as an SVG inside the term's file, 360 wide and 270 high, with about 20 free on each side. Text in it is 11 or 12, so it stays readable on a phone. One or two pictures is enough. The list shows the first one, so it must make the point on its own.
- Make it look like a small piece of a real screen: a player, a phone, a browser window. Start from the ones already drawn. `pictures/` has an evening street for videos and a beach for photos.
- Blue is what you want to look at. Red is what goes wrong. Everything else has quiet colours. Use the shape classes in `style.css`, which also handle light and dark. The line under the pictures names the colours, so keep only the ones you drew.
- To show movement, draw the picture as it looks after the change. Give moving parts the class `moves` with `--from` set to where they start, and give new parts the class `appears`. A `data-replay` button under the caption plays it.

## Files

- `index.html`: the list
- `terms/`: one page per term, and `list.txt` with their order
- `terms.js`: makes the list, adds the links between terms, and runs the replay buttons
- `style.css`: the look
- `pictures/`: drawings used inside the pictures
- `fonts/`: Geist, with its licence
- `README.md`: a link and one drawing, `pictures/how-it-works.png`. Keep its text minimal
