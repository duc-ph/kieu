# Truyen Kieu reader

**Read it at <https://duc-ph.github.io/kieu/>**

A web page for reading all 3,254 lines of *Truyện Kiều* (*The Tale of Kiều*, also *Đoạn trường tân thanh*) by Nguyễn Du. By default it shows only the verse. Tap a couplet to see a paraphrase in modern Vietnamese and notes on hard words and allusions, and from there a summary of the passage. The scenes in the contents list are this project's own divisions; the original poem has none.

It also has contents by scene, search (with or without accents), text sizes and a light/dark switch. The last reading position is kept in each reader's own browser. The interface and the explanations are entirely in Vietnamese.

## Accounts

Reading needs no account. Readers who sign in (Google, or email and password) can save couplets, add notes to them, see them all at `?da-luu`, and continue reading on another device. This uses Firebase Authentication and Firestore, loaded only when someone signs in. The Firebase config in `cloud.js` is public by design; `firestore.rules` is what keeps each reader's data private. After changing that file, paste it into the Firebase console (Firestore Database, Rules) and publish it.

The live site also uses Google Analytics, with advertising features off. `rieng-tu.html` tells readers what is stored.

## Run it locally

The page is static HTML with nothing to install or build. It fetches `kieu.json`, so serve it rather than opening the file directly:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Files

- `index.html`: the whole interface.
- `cloud.js`: accounts, saved couplets and notes. After changing it, run `tests/check_data.py`, which gives the version to put in `index.html`.
- `firestore.rules`: who can read and write what in the database.
- `rieng-tu.html`: the privacy page.
- `kieu.json`: the verse and explanations, one passage per line.
- `icon.svg`, `icon.png`, `apple-touch-icon.png`: the browser tab and home screen icons.
- `tests/check_data.py`: checks the data.
- `tests/page.test.js`, `tests/reading-position.test.js`, `tests/touch.test.js`, `tests/search-keyboard.test.js`, `tests/search.test.js`: check the page at phone and desktop sizes (need Playwright).
- `tests/account.test.js`: checks accounts, notes and the database rules against the local Firebase emulators, never the real project. The commands are at the top of the file.

Fields in `kieu.json`:

| Field | Contents |
| --- | --- |
| `s`, `e` | first and last line of the passage |
| `ch` | chapter title and description, only on the first passage of a chapter |
| `tv`, `sv` | passage title and summary |
| `c` | couplets: `n` line number, `a` and `b` the two lines of verse, `v` paraphrase, `g` notes as `[term, meaning]` |

Each note's term must match the verse exactly, and notes must follow the order in which the terms appear. After editing, run:

```bash
python3 tests/check_data.py
```

## Source and accuracy

- The verse comes from the quốc ngữ transcription on [Vietnamese Wikisource](https://vi.wikisource.org/wiki/Truy%E1%BB%87n_Ki%E1%BB%81u), with 47 typing errors corrected. Printed editions differ in some words.
- The paraphrases, summaries and notes were written by Claude (AI) and have not been checked line by line against published commentaries. Check a scholarly edition before quoting them.
