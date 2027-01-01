# Agent Phrasebook

Terms I learnt while working with AI agents: https://hongc03.github.io/agent-phrasebook/

## Add a term

When I say "add <term>":

1. Pick a file name from the term: small letters and numbers, with hyphens for spaces. "Layout shift" becomes `layout-shift`. Its page is then `terms/layout-shift.html`.
2. Copy `terms/viewport-clipping.html` to `terms/<file-name>.html`. If the picture needs to move, copy `terms/layout-shift.html` instead.
3. Replace everything in the copy: the name (in `<title>` and `<h1>`), date learnt, one-sentence meaning, pictures with their captions and `aria-label`, where I met it, a sentence I can say to an agent, and one good source. Follow “How to write each part” below. Check the meaning against that source. If you don't know where I met it, ask me. The list takes the name, meaning, date and first picture from this file, so write them only here.
4. Add `<file-name>` as the first line of `terms/list.txt`. The list shows terms in that order, newest first, and the previous and next links follow it.
5. Run `node check.mjs` in this folder. It names each problem and how to fix it. Fix them and run it again until it finds none.
6. Run `python -m http.server` in this folder and open http://localhost:8000/compare.html. It shows every picture in light and dark, newest first. Put the new ones beside the old ones and compare:
   - Things are the same size: windows, phones, subtitles, text.
   - Lines are the same weight.
   - There is the same amount of detail, no more and no less.
   - It looks like a piece of a real screen.
   - The first picture makes the point on its own, without its caption.
7. Open http://localhost:8000. Look at the list and the new term on a phone width and a wide screen, in light and dark.
8. Fix what you found and run the check again. Only then commit and push to `main`. The site updates in a minute or two.

## How to write each part

The examples come from the terms already here.

- **Name**: the term as people say it, with one capital letter at the start. “Viewport clipping”
- **Meaning**: one sentence that says what happens or what it is, with no other hard words. “Something on the page jumps when you don’t expect it, because something around it changed.”
- **Date learnt**: day, month, year. “1 January 2027”
- **`aria-label`**: what the picture shows, for someone who can’t see it. “The playback controls appear at the bottom of a video and push the subtitle up.”
- **Caption**: a short bold label that says where or when, then one sentence that says what happens there. “**On a web page.** An image loads late and pushes the text down.”
- **Colour key**: names only the colours you drew. “In the pictures, **blue** is what you want to look at.”
- **Where I met it**: the kind of project, without its name, then what happened. “In a browser extension that shows two subtitle languages on a streaming site. In full screen, the Chinese line was missing from the bottom.”
- **Say it to an agent**: the words I would type, in curly quotes, with the term in them and the result I want. “Prevent layout shift. The subtitles should stay in place when a line gets longer or the controls appear.”
- **Source**: one link, with the site and then the page’s title. “MDN: Viewport”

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
- `check.mjs`: checks every term against these rules. Change a rule here and there together
- `compare.html`: every picture side by side, for step 6. The site does not link to it
- `pictures/`: drawings used inside the pictures
- `fonts/`: Geist, with its licence
- `README.md`: a link and one drawing, `pictures/how-it-works.png`. Keep its text minimal
