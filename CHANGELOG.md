# Changelog

## 2.1.1 — 2026-12-20

### On a tutoring server
- **Unread messages from your tutor stack up** instead of only the newest showing. Click anywhere on the stack to see them all; **Dismiss all** clears them. The stack stays in view while you scroll the panel. (Older messages show once the tutoring server supports it.)
- **How hard was it?** is centred, and only the stars stay after you answer.

## 2.1.0 — 2026-12-20

### Submitting
- **Submit says what is happening to your code:** "Sending hw1.cpp…", "Got it, waiting in line…", "Testing your code…", then how many tests passed, with the time it has taken. The button keeps its size and place, and is **Submit** again a moment later.

### On a tutoring server
These need a tutoring server that supports them; nothing changes on a regular cafe-grader-web server.
- **Your tutor's pushes show at once.** Before, a push waited until you opened the panel, came back to the window, refreshed or submitted. The panel now keeps one connection to the tutoring server open while it is showing.
- **Problems released during class appear in All problems** without a refresh.
- **A push can bring a starting file.** A new file holds it; if you already have code for the problem, you are asked first and Undo brings yours back.
- **A push can bring a second link, a page on another `https` site** (the button's tooltip names the site), **or only a short message.**
- **How hard was it?** Five stars under **Submit** after your code is graded: one click tells your tutor, ✕ stops asking for that problem.

### Fixed
- Opening a problem no longer leaves a second statement tab beside the first: there is one, and it switches.
- A saved password the server refuses is now forgotten and the login form shown also when the refusal comes from a check for pushes.

## 2.0.0 — 2026-12-16

### Panel
- **A ⋯ menu on the account line** holds what used to be a row of icons: the problem's actions (Read problem, copy name, website, attachment), Change problem…, the folder switch, Find the problem for me, rename, Forget the problem, Open tests, then Refresh problem list, the grader website, Settings, How to use, Troubleshooting and Log out. Items that can't be used now say why. Right-click on the problem still opens the problem's part of it.
- **The account is one line** (name · server) with no section header, always at the top of the panel. Logged out, the server address hides behind **Use another server** under **Log in**.
- **The current-problem card follows one loop: Read → Test → Submit.** "`<file>` is for" sits over the problem picker; how the file got its problem (file name, folder, your choice) is in the picker's tooltip. A guess says "looks like" with **Yes, that one** / **Choose another**; a file with no problem asks "Which problem is `<file>` for?" with **Find it for me**.
- **Your score is one big number** beside a thin rule in its colour, with the tries and any penalty under it and the counted submission's result per test as a strip (best, latest and where penalties came from are in the number's tooltip). Numbers, verdicts and file names use the editor's font.
- **On your computer** shows the local test result with one bar per case, right above **Read problem** / **Test my code**; a click opens or closes the Test view.
- **Read problem** and **Test my code** sit side by side above **Submit** (**Open tests** is also in the ⋯ menu). The card has no section header.
- **The language dropdown shows only when it's needed** (nothing chosen yet); otherwise **Change language…** is in the ⋯ menu and Submit's tooltip names the language.
- **Folder mode is one line:** "Sends student.h · runs it with main.cpp · Change"; Change shows the two dropdowns.
- **The last result reads as a sentence:** "Last submit, 2 min ago", the score and how many tests passed, the first three failing tests by number and name, and how the counted score changed. **Details** opens the per-test tiles (with the legend), the attempt number and the submission's page. With no result there is no Result block at all.
- **All problems** (was Problems) is folded by default at the bottom with its count. Its status choices are **All / Not done / In progress / Done**; one **Filter** button (it shows how many filters are on, and only appears when there are topics or tags) opens the topic pills and the tags (Any / All, Clear) in one panel. On narrow sidebars the button keeps only its icon and count.
- **Look pass:** Past submissions rows use the card's style (number and score in the editor font, the score as plain coloured text, the counted one marked by a quiet star, the website button on hover or focus); the "Latest: X. Your best, Y, still counts." note sits inside the score block; the login form starts with "Log in to the grader"; the tag match choices read "Any of these / All of these".
- **Plain words across the panel:** Read problem (was Open statement), Find the problem for me (was Auto-detect), Forget the problem (was Unlink this file / Don't match this file), This whole folder is one problem / Only this file is for the problem (was Link the whole folder / Link only this file), Sends / Runs it with (was Submits / Runs), Use for <file> (was Link to <file>), Didn't compile (was Compilation error), tries (was attempts), Submit (was Submit to Grader). Failing tests in the result say what went wrong in everyday words (too slow, wrong answer, crashed…); the tiles keep the grader's own words. The same pass in Thai.
- **Past submissions** (was History) is folded by default under the card and shows how many there are; opening it is remembered.
- **Other files for this problem** moved from a notice on the card to the ⋯ menu; **Rename file to match the problem** is in the menus only.
- The view's title bar keeps only its own **⋯** (Clear cached data, How to use, Troubleshooting); Show last result, Refresh and Settings icons are gone from it (Refresh and Settings are in the panel's menu; **Grader: Show Last Result** is in the Command Palette).

### Tutor pushes
- **Your tutor can send you a problem or a page** when your grader is a tutoring server that supports it: one slim notice at the top of the panel ("Your tutor · <problem>", the tutor's message, **Open**, ✕). **Open** opens your file for the problem (or makes a new one, after asking once per server whether pushes may create files in this folder; never over a file you have) and its statement, or the page in your browser (only on the grader's own address). The panel looks for a push only when you show it, come back to the window, log in, refresh, or after a submit, at most once a minute; a cafe-grader-web server that doesn't have it is asked once and then left alone.

### Testing
- **One "Test my code" button** in the panel replaces **Run tests**. With no test cases yet, it gets the grader's test cases first, then the statement's samples, and runs them. The **Tests** view opens only when there is something to look at: a failed case, a compile error, or no cases to run. **Open tests** still opens it any time, and the **Tests** view keeps its own **Load test cases** and **Load samples** buttons.
- **Grader: Test My Code** in the Command Palette; **Run Tests**, **Load Test Cases** and **Load Sample Cases** are no longer listed there (keybindings to them still work).

### Settings and commands
- **Settings come in two groups:** the eight everyday settings (login name, server, display language, default language, the two submit options, where attachments go, and the fun extras) under **Grader Submit**, everything else under **Grader Submit › Advanced**. No setting was renamed; your values stay.
- **`cedtGrader.panel.sections` only hides sections now:** the order is fixed, and the account line and the current-problem card are always shown. A list from an older version still hides what it leaves out; its order is no longer used.
- **Buttons above the code (`cedtGrader.editor.codeLens`, off by default):** **Test my code · Submit · Read problem** as a line above the open file's code.
- **`cedtGrader.revealResultAfterSubmit`** now only scrolls the panel to the Result (the Result is always open).
- **One guide: the README.** It describes the new panel, with new pictures. The User Guide, Developer Guide and Support pages are gone; **How to use** opens the README.
- **A shorter Command Palette:** the five per-scene break commands and **Play Celebration** are no longer listed; **Take a Break** opens the scene chosen in `cedtGrader.fun.breakScene`. **Show Request Log** is listed only while `cedtGrader.debugRequests` is on. Keybindings to these commands still work.

### Thai
- **Thai is no longer kept up to date.** The panel's existing Thai texts stay; texts added from now on show in English when the display language is Thai.
- **The Thai README is gone.** **How to use** and **Troubleshooting** open the English README in every display language.

### Fixes
- **Closing or reloading the window stops a test program that is still running.** Before, a program stuck in an endless loop could keep running after VS Code closed.

### Attachments
- **Choose where attachments are saved** (`cedtGrader.attachments.saveTo`): beside the active file (`activeFileFolder`, the default and the old behaviour), at the workspace root (`workspaceRoot`), or in a folder you pick each time (`ask`). Contributed by @atsuiiw.

## 1.1.2 — 2026-11-20

### Test view
- **The input always shows** on every case, passed or failed (it used to fold away once a case had run). Its fold still closes it.
- **A passed case shows one Output block** instead of Expected and Actual side by side. A failed case still shows both, with the differences marked.
- **Results older than your code are marked:** after you edit the file (or any source of a linked folder), the run summary turns grey with a clock, in the panel and in the Tests view, and the Tests view says the results are from before your last edit. Undoing back to the same code, or running again, clears it.
- **Load results show in the Tests view:** pressing **Load test cases** or **Load samples** there shows what was loaded, or what went wrong, right under the buttons (with **Open statement** or **Download again** where it helps), instead of a pop-up.
- **Go to line for compile errors:** a compile error has a **Go to line** button, in the Tests view for your compiler and on the Result card for the grader's.
- **`Grader: Open Tests` always opens the Tests view:** run from the Command Palette or a key binding while the view was showing, it used to close it. The panel's **Open tests** / **Close tests** button still does both.

### Submitting
- **Show Last Result after you stop waiting:** pressing **Cancel** on the "Grading …" notification (or waiting past 3 minutes) said to use **Show Last Result**, which then showed the submission before it. It now shows the one you just sent.
- **Submits and Runs always say what Automatic picks:** in folder mode, once you chose a file, the dropdown's first option read "Asked on the first submit" although picking it brings back the detected file. It now reads "Automatic: student.h" (or whichever file is detected).
- **The compiler message and old versions open read-only:** **Open in editor** on a compile error and **Open this version** in History opened an unsaved Untitled tab that asked to be saved when you closed it. They now open read-only, and an old version's tab says which attempt it is.

### Keyboard and screen readers
- **Arrow keys in the problem filters:** the status filter (All / Unsolved / In progress / Solved) and the tags' Any / All are one Tab stop each; the arrow keys, Home and End move to another choice and pick it, and focus stays on it.
- **The statement's pages show a focus ring** when you reach them with Tab, like every other control, and have a name for screen readers.

### Statements
- **Zooming the statement no longer zooms VS Code:** **Cmd/Ctrl +** and **Cmd/Ctrl −** in the statement tab zoomed the PDF and the whole VS Code window at once. They now zoom only the PDF, and **Cmd/Ctrl+F** only searches the statement.
- **pdf.js 6:** the statement viewer and **Load samples** now use pdf.js 6.5 (it was 4.10, which no longer gets fixes). Images in scanned statements (JPEG 2000, JBIG2) are decoded by pdf.js's newer decoders, CMYK colours use a colour profile, and **Load samples** reads more statements correctly (on statements drawn with shaded cells it used to find nothing, or cut text short).

### Reliability
- **Account switches stay clean:** a login that finishes after you log out, or a problem list that arrives after you switch accounts, no longer lands in the new session.
- **Submit pressed twice sends once,** and a submission that stalls while downloading is reported as a connection problem, with whether anything was sent.
- **Downloads wait as the grader asks** (`Retry-After`) when it is busy, and a refused web login is never retried by itself.
- **The statement viewer keeps up** when you switch between problems quickly, and keeps its page and zoom when its tab closes.
- **Clean Up Old Files** copies your old links before it moves anything to the Trash, and raw-sum problems show their score in the Explorer badges.
- **Faster matching** in big folders: finding the problem for each file takes about 40 % less time.

### Take a break
- **Swarm stays with a resting mouse:** your code now swirls around the cursor for as long as it rests in the tab, and starts to wander only once the cursor leaves (the 5-second idle timer is gone).

## 1.1.1 — 2026-11-09

### Break scenes & theme colouring
- **Custom VS Code theme token and background colors in break scenes:** fixed character colors and background colors in **Falling Code** (`sand`) and the other break scenes when using third-party or custom VS Code themes. Space-separated parent/descendant TextMate scope selectors (such as `"source.elixir entity.name.function"` or `"meta.import.js variable.other"`) and `-` exclusions (`"keyword - keyword.operator"`) now match only when their parent scopes are present, semantic token fallback probes all matching TextMate scopes and contributed semantic token supertypes (`contributes.semanticTokenTypes`), and themes with scopeless root `tokenColors` entries no longer override the editor default foreground. The break tab canvas also uses transparent framebuffer alpha and clears frames cleanly with `clearRect` (and `destination-out` for trails), letting the webview's fully resolved `--vscode-editor-background` render the background so standard themes, custom themes, color customizations (`workbench.colorCustomizations`), and macOS Vibrancy / transparency extensions match the code editor seamlessly.

## 1.1.0 — 2026-11-08

**Highlights:** a **built-in code & test runner** with a side-by-side **Tests** split view (no external runner extension or `.in` / `.out` files needed); **zero workspace clutter** (links and test cases now live in VS Code's hidden storage, with automatic import and a 1-click cleanup for old files); **Secondary Sidebar** placement on the right by default; **Explorer badges** for scores and topic tags; **server selector & compatibility check** at login; optional **first-full-score celebrations, Trophies, and 5 interactive break scenes**; a **subtle depth** visual look; and a new [**User Guide (`USERGUIDE.md`)**](USERGUIDE.md). Requires **VS Code 1.106 or newer**.

### Product name & panel placement
- **Renamed to Grader Submit** (command category and panel title **Grader**; extension ID stays `Badvoic3.cedt-grader-submit`, so updates and stored data carry over seamlessly).
- **Opens on the right (Secondary Sidebar) by default** in VS Code 1.106+, keeping your file Explorer visible on the left. If you had moved it, your placement is kept. In Cursor (where the right sidebar is reserved for chat), it opens in the Primary Sidebar on the left.
- **Open on startup** (`cedtGrader.panel.openOnStartup`, on by default): opens the panel when a window starts while leaving keyboard focus in your editor.

### Built-in code & test runner
- **Compile and run test cases locally** without CPH: supports `C++` (`-std=gnu++17 -O2 -DEVAL`), `C` (`-std=gnu11 -O2 -DEVAL`), `Python`, `Java`, `Rust`, `Go`, `Haskell`, `Ruby`, `Pascal`, and `PHP`.
- **Tests split view** (**Open tests** / `Grader: Open Tests`): opens in a locked editor group beside your code with per-case verdicts (`Passed`, `Wrong Answer`, `Time Limit`, `Runtime Error`, `Compile Error`), runtime (`ms`), estimated peak memory (`MB` on macOS and Linux), line-numbered **Input / Expected / Actual**, collapsible **Stderr** (stderr never fails a passing case), inline line/token diff, **Compare in VS Code**, and **Use as expected**.
- **Load test cases & Load samples** sit side by side at the top of the **Tests** view. Every case carries a source badge (**Grader**, **PDF Sample**, or **Custom**) and is deduplicated automatically. Add, edit, reorder, or delete cases inline.
- **Fast cached builds:** compiled binaries live in `<os.tmpdir()>/cedt-grader-bin/` (keyed by source, included headers, compiler, and flags, with automatic fallback if `/tmp` is mounted `noexec`). Configure compilers and flags with `cedtGrader.runner.compilerPaths`, `cedtGrader.runner.extraCompileArgs`, `cedtGrader.runner.defaultTimeLimitSeconds`, and `cedtGrader.runner.defaultMemoryLimitMB`.

### Hidden storage & one-time cleanup
- **Links and test cases moved out of your workspace:** file/folder problem links (`links/links.json`) and test cases (`runner-cases/`) are stored in VS Code's extension storage (`globalStorageUri`). The extension never creates `.cedt-grader.json`, `.cph/*.prob`, `.bin`, or `tests/*.in|out` files in your project folders.
- **Automatic migration & 1-click cleanup:** opening a folder from `v1.0.0` silently imports existing `.cedt-grader.json` links and `.cph/*.prob` test cases into hidden storage, then offers an inline prompt to move leftover `.cedt-grader.json`, `.cph/*.prob` (only those belonging to this grader), and `<stem>.bin` files to the OS Trash. Re-run anytime with **Grader: Clean Up Old Files**.
- **Clear Cached Data…** adds a separate **Custom test cases** option (unticked by default).

### Folder Mode, workspace root & out-of-workspace files
- **Workspace-root packages:** opening an unzipped package folder directly as your workspace root (`File → Open Folder…`) supports Folder Mode at the root and activates it automatically when both `main.cpp` (`Runs`) and `student.h` (`Submits`) are present.
- **Files outside a workspace:** single files opened without a workspace folder (`code ~/Downloads/solution.cpp`) match by file name or immediate parent folder name, store links in hidden storage, and open directly when clicked in the Problems list.
- **Sibling-file links:** choosing a problem or toggling Folder Mode in a non-auto-matched folder now consistently applies across all sibling files in that folder.

### Account & server selection
- **Server line (`Server: <host>`)** in the logged-out **Account** section shows the active `cafe-grader-web` server. Click **✎** to enter another server URL, check compatibility live (`Works with Grader Submit`) before sending your password, or reset with **Use the default server**. Plain `http://` addresses warn before sending credentials.
- **Website icon (`🌐`)** next to `<username> · <host>` in the logged-in **Account** section opens the grader website in your browser.
- **How to use** and **Troubleshooting** sit side by side at the bottom of the logged-out **Account** section and in the panel's **⋯** menu.

### Explorer badges
- **File and folder badges** in the VS Code Explorer and editor tabs (`cedtGrader.explorer.badge`): `score` (default: `✓` for 100, `0`–`99`, `–` untried), `tag` (first 2 letters of the first topic tag, with full tags and score in the tooltip), or `off`.
- **Status and tag colours** (`cedtGrader.explorer.colors`, on by default): tints badges and file names by score status (green full score, amber in progress, red zero, grey untried; unconfirmed suggestions stay neutral) or deterministically by topic tag (`cedtGrader.explorer.*` theme color tokens).

### Celebrations, Trophies & break scenes
- **First-full-score celebration** (`cedtGrader.fun.celebrate`, on by default): plays a ring fill, confetti burst, ribbon, and trophy toast the first time a problem reaches a counted score of 100 or passes every test (`Grader: Play Celebration` replays it anytime).
- **Trophies section** (`trophies` in `cedtGrader.panel.sections`, `Grader: Show Trophies`): tracks your First 100s, daily streak, completed topics, and per-topic progress bars.
- **Gentle break reminder** (`cedtGrader.fun.breakReminder`, `cedtGrader.fun.breakMinutes` default `90`): shows a status-bar hint (`☕ Break?`) after 90 minutes of active coding and prompts only at a natural stopping point (at most twice a day, never during an exam).
- **Five interactive break scenes** (`cedtGrader.fun.breakScene` and `Grader: Take a Break` commands): **Falling Code** (`sand`), **3D Donut** (`donut3d`), **2D Donut** (`donut2d`), **Breathing** (`breathe`), and **Swarm** (`swarm`), rendered from your open code with real syntax colours. Master toggle `cedtGrader.fun.enabled` turns all fun extras on or off.

### Look & feel, documentation & reliability
- **Subtle depth look** (`cedtGrader.panel.look`: `subtle` default, or `plain`): sticky section headers, raised cards, smooth section/menu animations (respecting `prefers-reduced-motion`), and frosted menus/tooltips when VS Code's own menus use frost.
- **Problem list & sorting:** added **Default order (reversed)** and **Score (low → high / high → low)**; reload clears stale caches so newly published problems appear immediately.
- **Crash reporting:** unexpected errors display a redacted inline report (no tokens, passwords, or personal paths) with a 1-click button to open a prefilled GitHub issue. Nothing is ever sent automatically.
- **Documentation set:** replaced the in-app Getting Started walkthrough with [**`USERGUIDE.md`**](USERGUIDE.md), [**`DEVGUIDE.md`**](DEVGUIDE.md), and [**`SUPPORT.md`**](SUPPORT.md) (plus Thai counterparts), reachable from **How to use** in the panel and `Grader: How to Use`.

## 1.0.0 — 2026-11-04

The first release on the VS Code Marketplace (search "CEDT Grader Submit", ID `Badvoic3.cedt-grader-submit`). Needs VS Code 1.90 or newer.

**Highlights:** download a problem's attachment and work on a whole folder (folder mode: **Submits** / **Runs**, **Run tests**); **Load samples** reads the example table in the statement PDF; test cases can always be saved as `.in` / `.out` files; problem tags and a **Tags** filter; a new Problems list layout; a smaller, faster extension; security fixes.

### Problem list
- **New row layout; rows can no longer overlap.** Rows are now laid out by the browser, each exactly as tall as its content, at any panel width and in compact mode (before, rows with several tags could cover the next row and leave gaps elsewhere). The score is in a column on the left and the problem name, full name and tags use the rest of the width, so long names are cut much later. The row icons appear over the row's bottom right when you hover or focus it instead of always taking room; the download icon comes first so the others stay in the same place on every row.
- **Keyboard:** the problem list is one Tab stop; ↑ / ↓ / Home / End move between problems, Tab goes on to that row's icons.
- Compact mode: problem rows are a little taller (24 px) and easier to hit.
- **Problems you never submitted show "–" in grey** (score pill and the current problem's counted score) instead of a red 0. A problem you submitted and scored 0 on stays red.
- **Tags on every problem row**, as on the website (topics and other tags such as Graph, DFS, BFS). Hidden in compact mode.
- **Topic pills have three states.** Click to cycle: show only that topic's problems (filled, ✓) → hide them (red, struck through) → off. The new setting **Topic Click Order** (`cedtGrader.panel.topicClickOrder`) puts "hide" first instead. Several pills can be set at once. A saved single-topic filter from an older version still works.
- **Filter by other tags:** a **Tags** dropdown next to the topic pills lists every tag that isn't a topic. Tick several and match **Any (OR)** or **All (AND)**. It combines with the status filter, the topic pill and the search, and is remembered per workspace. When the website's topic list can't be read, every tag is in the dropdown instead of showing as pills.

### Submitting
- **Confirm Before Submit asks once, not every time.** A file whose problem was matched automatically (file name, folder name or CPH data) asks once before its first submit. Submitting saves the match as your choice ("Chosen by you"), so later submits go straight through. Problems you chose yourself are never asked; suggestions still always ask. In folder mode, the "which file?" question is also asked only until the folder's submit file is chosen.

### CPH's panel
- With CPH installed and its setting "Auto Show Judge" on (CPH's default), CPH opens its panel on every switch to a source file and can cover this one. The panel now asks once, inside the panel: **Turn it off** (changes CPH's setting where it is on), **Keep it** (asks again next session) or **Don't ask again**.

### Attachments
- **Download attachment** (the website's "File"): a cloud-download icon on the current problem and on problem rows (and in their right-click menus, plus the command "Download Problem Attachment"), only for problems that have an attachment. Downloaded only when you click, through the grader's API (`GET /api/v1/problems/{id}/files/attachment`).
- A single file (e.g. a `.dig` or `.cpp` template) is saved next to the active file (or in the workspace root) under its own name, opened, and the panel offers to rename it to match the problem. Nothing is ever overwritten (`_2`, `_3`, …).
- A zip package is checked completely first (no unsafe paths, at most 500 files / 50 MB, macOS `__MACOSX` junk and shipped compiled programs skipped, a single top folder removed), then one question: **Name it after the problem (`<problem name>/`) and link it** (folder mode) or keep the zip's original name without linking. Always a new folder.

### Folder mode
- A problem can be linked to a **folder** instead of a single file (a package with `main.cpp` and headers): every file in the folder shows that problem. **Link the whole folder / Link only this file** switches it (folder icon on the current problem, right-click menu, command "Switch Between Linking This File and the Whole Folder").
- Two files are found automatically in a linked folder: the file you **submit** (the header you edit, e.g. `student.h` / `densegraph.h`, never the provided `main.cpp`) and the program that **runs** the tests (the driver with `main()`, e.g. `main.cpp` / `main_dense.cpp`). The rule matched every package on the grader. **Submits** and **Runs** dropdowns show them ("Automatic: …", with the reason in the tooltip) and let you choose others; choices are saved with the link in `.cedt-grader.json`. The grader takes one file per submission, so only the submit file is sent; language detection, the wrong-language hint and save-before-submit apply to it.
- **Load test cases** in folder mode always goes to the run file (CPH tests of `main.cpp`, or `<folder>/tests` files), whichever file of the folder is open.
- **Run tests** (with CPH installed): saves the folder's files, shows the run file and runs its test cases in CPH. Also works for a single linked file with CPH tests. Command "Run Tests".
- Renaming a folder now offers to move the CPH test cases of the files inside it (CPH names them after the full path).
- Folder links follow folder renames; the submit file follows renames inside the folder. ✕ unlinks the folder.

### Statement tab follows your file
- An open statement tab switches to the problem of the source file you switch to (in place, without taking focus; a tab already showing that problem is brought forward instead) and closes when that file has no problem. Test inputs, READMEs and other non-source files change nothing. Setting `cedtGrader.statementFollowsFile` (on by default).

### Test cases
- **Load test cases** and **Load samples** have the same width: side by side when they fit, stacked when the panel is narrow; when only one is there it fills the row, and with neither the row goes away. **Run tests** is below them, as wide as the panel (like Submit). **Load samples** is hidden once the downloaded statement is known to have no PDF.
- **Save test cases as files:** a save icon next to the problem name (and in its right-click menu, command "Save Test Cases as .in / .out Files") saves the grader's test cases as `.in` / `.out` files even when CPH is installed.
- After loading test cases or samples into CPH, CPH is reloaded automatically when the file is already open in front; otherwise you stay where you are and **Reload in CPH** is offered as before. The reload now only ever closes its own placeholder tab.
- Saving test cases or samples as `.in` / `.out` files now skips a case that is already in the `tests` folder under another name (for example a sample equal to grader case 1), as loading into CPH already did. Existing files are still never overwritten.
- "Find file by name" is now **Find a matching file**.

### Sample cases from the statement
- The statement icon is now a PDF icon (current problem, problem rows, menus). **Load test cases** has a shorter label; the details are in its tooltip.
- **Load samples** (button on the same row as **Load test cases** on the current problem, for every problem, also those without grader test cases; command "Load Sample Cases from the Statement"): reads the example input/output table in the problem's statement PDF and saves the cases where **Load test cases** would: into the file's CPH tests (own tests kept first, `.bak` backup, duplicates skipped) or, without CPH, as `tests/sample1.in`, `sample1.out`, … (never overwriting). In folder mode they go to the run file (`main.cpp`). The result says how many cases were loaded and which had a note removed, so you can check them.
- If some rows of the example table can't be read, nothing is loaded (not into CPH, not as files) and the panel says so. Uses the statement already downloaded for the viewer; if it isn't there yet, it is downloaded once (the same request as opening the statement) and kept. Works on ruled tables with selectable text; the tooltip notes that an unusual layout may be read wrong. Checked against 50 course statements: every stdin/stdout example table was read; statements without one gave nothing.

### Matching
- **Matched by folder name:** when a file's own name matches no problem, the name of the folder it is in is tried with the same rules (exact name first, then a confident suggestion), so any file in a folder named like a problem resolves to it. Same matcher both ways (clicking a problem finds those files; a folder counts as one item in "files for this problem").
- `.h` / `.hpp` headers count as C++ (`.h` as C when a problem takes C only).

### Packaging
- The `.vsix` is smaller: 1.7 MB instead of 4.4 MB. The statement viewer and "Load samples" share one copy of pdf.js's worker (the viewer now uses pdf.js's legacy build, like "Load samples"), the README's pictures, which load from GitHub, are no longer packed, and neither are pdf.js's Chinese / Japanese / Korean character maps (only PDFs with non-embedded CJK fonts need them).
- The extension's matching of files to problems is about 8× faster in big workspaces (5 000 source files: 1.7 s → 0.2 s).

### Fixes
- Test cases: the last line `KEY: …` in the expected outputs of problems with a provided `main.cpp` is left out when loading them (only the grader's own main prints it, so local runs always failed). Loading again updates tests loaded before.
- "Load test cases" without CPH no longer keeps spinning after the files are saved; "Download Again" in the result message works again.
- Questions about submitting (confirm, which file, newer file, suggested match) appear right above the **Submit to Grader** button instead of at the top of the panel.
- Folder mode: with another file of the folder open (e.g. `main.cpp`), Submit asks **Submit student.h** or **Submit main.cpp (open file)**. The answer is remembered for the folder (shown under **Submits**), so it is asked once; with "Confirm Before Submit" on it is the confirm question.
- A folder matched only by its name (e.g. a package opened in another VS Code window, where its folder link isn't saved) now works like a linked folder: **Submits** / **Runs** are detected and Submit sends the submit file instead of the open `main.cpp`. Choosing a file saves the folder link.
- The **Resubmit** button under Result is gone: **Submit to Grader** is the one way to submit.
- Long answers in the panel's questions (e.g. long folder names when extracting a zip) wrap instead of running out of the box; the extract choices say which name the folder gets ("Name it after the problem (…/) and link it" / "Keep the original name (…/), don't link").

### Security
- Zip packages: hidden folders (`.git/`, `.vscode/`, …), `.git` and `.cedt-grader.json` files are never extracted; a zip with a huge number of entries is refused before anything is read.
- The extension follows a redirect only within the grader's address (`cedtGrader.baseUrl`). Otherwise the request is stopped and the panel says so.
- Size limits are checked while downloading, not after: attachments 20 MB, statement PDFs 50 MB.
- Names from the server (file names, test numbers, extensions) are checked before they are used in a file path; `.cedt-grader.json` entries that point outside their folder are ignored.
- **Load samples** stops after a set number of pages and time on very long statements ("The statement is too long to read the example table …").
- When another user logs in, or the grader address changes, the saved password and token of the earlier login are deleted.
- Faster patterns for verdict strings and exam detection, so unusual server text can't slow the extension down.

### Texts
- Progress messages, the compare title and website-login errors now come from the string tables, so they are translated too.

### README
- Rewritten for the Marketplace: what the extension does and how to install it first, then one section per area (panel, linking, folder mode and attachments, test cases and sample cases, statements, CPH), with the reference sections (scores, settings, storage, troubleshooting) at the end.

## 0.7.0 — Phase 6 (language and customization)

### Language
- Thai: setting **CEDT Grader: Display Language** (English, ไทย (Thai), Follow VS Code), switches the panel, statement viewer, messages and status bar at once. Command names, settings and the walkthrough are in Thai when VS Code itself is in Thai. Grader content and verdict words stay as they are; Thai dates use Gregorian years.
- Plainer English messages (what happened, what to do next).
- `README.th.md` (Thai README) and pictures of the panel in both READMEs.

### Submitting
- **Save before submit** (`cedtGrader.saveBeforeSubmit`, on): the file is saved after you confirm, so the grader gets what is on disk; if saving fails nothing is sent.
- **Show the result** (`cedtGrader.revealResultAfterSubmit`, on): when grading finishes, the Result section opens and scrolls into view; keyboard focus stays in the editor.

### Files
- **File-name pattern** (`cedtGrader.fileNamePattern`, default `{name}.{ext}`): names for "New file for this problem" and "Rename file to match the problem", e.g. `{id}_{name}.{ext}`. Files named this way are matched to their problem automatically (both directions). An invalid pattern falls back to the default with a warning.

### Panel
- **Choose and order the sections** (`cedtGrader.panel.sections`): hide the ones you don't use, move Problems up, etc. Account comes back while logged out.
- **Compact mode** (`cedtGrader.panel.compact`): about 20% shorter panel with the same content.

### Releases
- Publisher `Badvoic3` (extension ID `Badvoic3.cedt-grader-submit`), the same ID the Marketplace version will use. If you installed an earlier `.vsix` (publisher `cedt-student`), uninstall it first.
- The `.vsix` is attached to GitHub Releases; README links and pictures point to the public GitHub repository.

### Help
- **Troubleshooting** link (connection banner, login errors, panel ⋯ menu, command) opens the README's troubleshooting section on GitHub, in the display language.

## 0.6.0 — Phase 5 (quality and packaging)

### Cache and storage
- Downloaded statements and test cases have a size limit (setting `cedtGrader.cacheMaxMB`, default 100 MB); the least recently used files are deleted first.
- Once a day: files unused for 30 days and leftover temporary files are removed (never anything in your workspace).
- New command **CEDT Grader: Clear Cached Data…** (also in the panel's ⋯ menu): shows the size in use and lets you choose what to clear: downloaded files, problem list / history / remembered matches, file-to-problem links (incl. `.cedt-grader.json` entries), saved login, and the `.prob.bak` backups this extension created. Asks before deleting.
- Cache files are written atomically (no half-written statements after a crash).

### Getting started
- A **Get started with CEDT Grader** walkthrough (opened by VS Code after installing from inside VS Code; any time with **CEDT Grader: Get Started** or the panel's ⋯ menu): open the panel, log in, open a solution file, check the problem, submit, optional CPH. Steps tick themselves off as you do them.
- README: step-by-step install from a `.vsix`, first steps, updating, uninstalling, troubleshooting, cache and storage.

### Packaging
- MIT `LICENSE`, extension icon, repository link.
- `npm run package` builds the `.vsix` once, without warnings and without source maps (the production build starts from empty output folders).

## 0.5.0 — pre-Phase 5 checkpoint

First tagged version (re-tagged after the last pre-Phase 5 fixes). Phases 1–4 of `claude-code-prompt.md` are done.

### Grader
- Uses cafe-grader's JSON API (`/api/v1`, JWT) for login, problems, languages, submit, polling, history, submission details, test cases and statements. The website is used only for the problem list page (hint / AI penalties, raw-sum mode, topic tags, exam hint).
- Counted score as the grader computes it: best regular submission, penalties taken off. Every score is shown out of 100 (the grader normalizes scores to 0–100, `app/engine/scorer.rb`; the API's `full_score` is not the maximum); raw-sum problems show the raw score, uncapped, with a tooltip. Fixes "100 / 40".
- Login with "Remember password on this computer" (OS keychain via SecretStorage); silent re-login once when the 12-hour login expires; never retries a failed login.
- Careful with the server: one shared cache, debounced file switches, no requests while the panel is hidden, polling only the just-submitted submission, back-off on errors. Optional request log (`cedtGrader.debugRequests`).
- Clear connection messages in a banner with Retry; cached data stays visible, marked "may be out of date". Submit failures say whether anything was sent.
- Exam hint: a warning before submitting when the problem list looks like an exam. No contest check-ins.

### Sidebar
- Account, Current problem, Result, History and Problems sections in the Activity Bar.
- Verdict strips exactly as on the website (codes, groups, tooltips, legend), wrapping cleanly with 100+ tests.
- Full submission history with per-test details, "Open this version" and "Compare with current file".
- Problems list: status and topic filters, sorting, every problem reachable (virtualized), keeps its scroll position; row click opens the problem's file(s).
- Statement viewer tab (bundled pdf.js: zoom, pinch, search, page navigation; Markdown fallback), cached on disk, reopened after a restart without downloading again.
- Icons with tooltips and aria-labels everywhere; right-click menus with the same actions.
- Questions that don't risk losing work appear inline in the panel instead of pop-up dialogs.

### Linking files to problems
- Automatic matching: saved choice → CPH data → exact file name → confident suggestion (with a confidence threshold; close candidates ask instead). Suggestions work like links for viewing; submitting or loading test cases asks once.
- One matcher for both directions: clicking a problem finds exactly the files that show that problem when opened (cached index of the workspace's source files); a file opened that way is a temporary link ("Suggested · Use this").
- ✕ in every state ("Unlink this file" / "Don't match this file"); "Rename file to match the problem" (editable, never overwrites, Undo works, link and CPH tests follow); Dismiss for the "files for this problem" notice.
- Links saved in `.cedt-grader.json` and workspace storage, with one path normalization (`./`, Unicode NFC, case on macOS / Windows); they follow renames and moves; deleted files leave a stale link that can reconnect.
- "Unlink this file" that sticks; Auto-detect; notice when several files belong to one problem (stable order, Open / Unlink / "Don't match this file").
- Copy problem name, new file for a problem (sensible extension choice), go to file, find file by name.

### Test cases and CPH
- "Load test cases": into CPH's `.prob` when CPH is installed (backup, own tests kept, no duplicates), otherwise as `.in` / `.out` files. Truncated cases are never imported. CPH is optional and never required.

### Code
- Tunables in `src/shared/constants.ts`, all user-facing text in `src/shared/strings.ts`, languages from the server, no course-specific names in code. 312 tests.
