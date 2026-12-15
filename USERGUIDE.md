# Grader Submit — User Guide

[**← Back to README**](README.md) · [**Developer Guide (`DEVGUIDE.md`)**](DEVGUIDE.md) · [**Support (`SUPPORT.md`)**](SUPPORT.md) · [**Changelog (`CHANGELOG.md`)**](CHANGELOG.md)

Grader Submit brings your [cafe-grader-web](https://github.com/nattee/cafe-grader-web) workflow into VS Code. The panel is simple by default: one card for the file you have open, with your score and three buttons, **Read problem**, **Test my code** and **Submit**. Everything else (PDF statements, the built-in test runner, multi-file packages, past submissions, Explorer badges, optional celebrations and break scenes) is one click away.

> **Note:** This is an unofficial developer workflow extension. It is not made by the grader's maintainers.

---

## Contents

1. [Installation & Panel Placement](#1-installation--panel-placement)
2. [Account, Server & the ⋯ Menu](#2-account-server--the--menu)
3. [The Panel at a Glance](#3-the-panel-at-a-glance)
4. [Finding the Problem for a File](#4-finding-the-problem-for-a-file)
5. [Folder Mode, Packages & Attachments](#5-folder-mode-packages--attachments)
6. [Built-in Test Runner & Test Split View](#6-built-in-test-runner--test-split-view)
7. [Problem Statements](#7-problem-statements)
8. [Submitting, Results & Past Submissions](#8-submitting-results--past-submissions)
9. [All Problems & the Filter](#9-all-problems--the-filter)
10. [Explorer Badges](#10-explorer-badges)
11. [Celebrations, Trophies & Break Scenes](#11-celebrations-trophies--break-scenes)
12. [Look & Feel, Language & Storage](#12-look--feel-language--storage)
13. [Upgrading from v1.0.0 & Cleaning Up Old Files](#13-upgrading-from-v100--cleaning-up-old-files)
14. [Troubleshooting](#troubleshooting)

---

## 1. Installation & Panel Placement

Requires **VS Code 1.106 or newer**.

- **From the VS Code Marketplace:** Open the **Extensions** view (<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd> on macOS / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd> on Windows & Linux), search for **Grader Submit** (`Badvoic3.cedt-grader-submit`), and click **Install**.
- **From a `.vsix` file:** Download `cedt-grader-submit-<version>.vsix` from [GitHub Releases](https://github.com/Badvoic3/cedt-grader-vscode/releases/latest), click **⋯ → Install from VSIX…** in the Extensions view, and select the file.

<p align="center">
  <img src="media/readme/install.png" width="420" alt="Installing Grader Submit in VS Code Extensions and opening the Grader panel on the right">
</p>

### Where the Panel Lives

- **Secondary Sidebar (Right Side) by Default:** On a fresh install in VS Code 1.106+, the **Grader** panel opens in the **Secondary Sidebar** on the right side of the window so your file Explorer stays visible on the left.
- **Opens on Startup (`cedtGrader.panel.openOnStartup`):** By default (`true`), the panel opens automatically when you start a VS Code window while keeping keyboard focus in your editor. Turn `cedtGrader.panel.openOnStartup` off if you prefer to open it manually (`Grader: Show Panel`).
- **Moving the Panel:** Drag the **Grader** title or icon to the left Activity Bar (Primary Sidebar) or bottom Panel. VS Code remembers your placement across restarts and updates.
- **Cursor Note:** In Cursor (where the right sidebar is reserved for Cursor's AI pane), the **Grader** panel opens in the Primary Sidebar on the left.

<p align="center">
  <img src="media/readme/workbench.png" width="760" alt="Full macOS VS Code window showing Explorer file score badges on the left, C++ solution code in the center, the locked Tests split view with inline diffs beside the code, and the Grader panel in the Secondary Sidebar on the right">
</p>

---

## 2. Account, Server & the ⋯ Menu

<p align="center">
  <img src="media/readme/account.png" width="380" alt="The login form: Log in to the grader, Username and Password, Remember password on this computer, Log in, the server's address with Use another server, and How to use and Troubleshooting links">
</p>

- **Logging In:** Under **Log in to the grader**, enter your username and password and press **Log in**. With **Remember password on this computer** ticked, your password and session token are stored in your OS keychain (`SecretStorage`) so expired 12-hour tokens renew automatically.
- **Another Server:** Under **Log in**, the panel shows which server receives your login (`cedt-grader.nattee.net` by default). Click **Use another server** to enter another `cafe-grader-web` address (or set `cedtGrader.baseUrl` in your **User Settings**). As you type or press <kbd>Enter</kbd>, the extension checks whether the server is reachable and works with Grader Submit (**This server works**) before your password is ever sent. **Use the default server** switches back.
- **Help:** While logged out, **How to use** (this guide on GitHub) and **Troubleshooting** sit under the form.
- **Logged In:** The account is one line at the top of the panel: your name and the server. Its **⋯** button opens the panel's menu:
  - **The problem's actions:** **Read problem**, **Copy problem name**, **Open on the grader website**, **Download attachment** (when the problem has one).
  - **Changing things:** **Change problem…**, **Change language…** (when the problem takes more than one), **Other files for this problem** (when there are some), **This whole folder is one problem** / **Only this file is for the problem**, **Find the problem for me**, **Rename file to match the problem**, **Forget the problem**.
  - **Open tests** / **Close tests**, then **Refresh problem list**, **Grader website**, **Settings**, **How to use**, **Troubleshooting** and **Log out**. A menu item that can't be used right now says why in its tooltip.
- **Log out** clears your session and deletes any saved password from the keychain.

---

## 3. The Panel at a Glance

<p align="center">
  <img src="media/readme/panel.png" width="380" alt="The Grader panel as it opens: the account line with ⋯, the current-problem card, the last result as a sentence, and folded Past submissions, Trophies and All problems">
</p>

From top to bottom:

| Part | What it shows |
|---|---|
| **Account line** | Your name, the server, and the **⋯** menu (logged out: the login form). |
| **Current-problem card** | "`<file>` is for" and the problem; **your score** as one big number with your tries and any penalty, and one tile per test of the submission that counts; **On your computer** (your local test result, one bar per case); **Read problem**, **Test my code** and **Submit**. |
| **Result** | The last submission in a sentence: when, the score, how many tests passed, the failing tests in plain words, and how your score changed. **Details** shows the tiles. Hidden until you have a result. |
| **Past submissions** | Folded, with a count. Every submission for the problem (including the website's). |
| **Trophies** | Folded. Your first full scores, daily streak and progress per topic (only while `cedtGrader.fun.enabled` is on). |
| **All problems** | Folded, with a count. Every problem with your score, a search box, status choices and the **Filter**. |

A section you open stays open. To hide Result, Past submissions, Trophies or All problems, remove it from `cedtGrader.panel.sections` (the account line and the card are always shown, and the order is fixed). `cedtGrader.panel.compact` tightens the spacing.

---

## 4. Finding the Problem for a File

<p align="center">
  <img src="media/readme/current.png" width="380" alt="The current-problem card: 00_Intro_11.cpp is for 00_Intro_11, a big score of 71 with 3 tries, one tile per test, On your computer 3 of 4 passed, Read problem and Test my code, and Submit">
</p>

The card starts with "`<file>` is for" over the problem picker. Hover the picker to see how the file got its problem.

### How the Problem Is Found

1. **Chosen by you (`saved`):** Picking a problem in the picker saves a link in VS Code's hidden storage (`globalStorageUri/links/links.json`). Your workspace stays completely clean — no `.cedt-grader.json` files are created.
2. **Matched by file name (`filename`):** A file named like a problem (`00_Intro_11.cpp` or matching `cedtGrader.fileNamePattern`, e.g. `{id}_{name}.{ext}`) matches automatically. Case, spaces, `-`, `_`, and `.` are ignored.
3. **Matched by folder name (`folder`):** If the file name does not match a problem, the immediate folder name is checked with the same rules.
4. **A guess (`suggested`):** If a file or folder name is close to a problem name, the card says the file "looks like" that problem, with **Yes, that one** and **Choose another**. You can see its score, past submissions and statement right away; **Yes, that one** (or confirming on the first submit) saves the link.
5. **Nothing found:** The card asks "Which problem is `<file>` for?" with the picker and **Find it for me**.

### Working at the Workspace Root or Outside a Workspace

- **Workspace-root packages (`File → Open Folder… → package_vector/`):** Opening a problem folder directly as your workspace root matches by the workspace folder's name and supports Folder Mode at the root.
- **Single files outside a workspace (`code ~/Downloads/solution.cpp`):** Files opened without a workspace folder (or outside the open workspace) match by file name or immediate parent directory name, and their links and test cases persist in global storage. Clicking a problem row whose linked file is outside the current workspace opens that file directly.

### The ⋯ Menu & Several Files for One Problem

- **The problem's actions are in the ⋯ menu** on the account line (see [§2](#2-account-server--the--menu)); right-clicking the problem picker opens the same problem part of it.
- **Rename file to match the problem** (uses `cedtGrader.fileNamePattern`) lets you edit the name first, never overwrites an existing file, and supports Undo.
- **Forget the problem** stops the file showing this problem; it won't be found by its name again until you choose one or use **Find the problem for me**.
- **Several files for one problem:** When two or more files in your workspace are for the same problem, a notice on the card lets you **Show the files** (**Open** / **Forget** / **Keep only this file**) or **Dismiss** it until the files change; **⋯ → Other files for this problem** shows them any time. If you submit while another file for the problem was edited more recently, the panel asks which one you meant.

<p align="center">
  <img src="media/readme/notice.png" width="380" alt="The notice on the card when another file with the same name is for this problem, with Show and Dismiss">
</p>

---

## 5. Folder Mode, Packages & Attachments

Many data-structure and class problems ship as a package with a driver `main.cpp` and a header or implementation file you edit (such as `student.h`).

<p align="center">
  <img src="media/readme/folder-mode.png" width="380" alt="The card in Folder Mode: grader/07_Class_12/ is for 07_Class_12, one line saying Sends student.h, runs it with main.cpp, with Change, then the score, Read problem, Test my code and Submit">
</p>

### Downloading Attachments

Click **⋯ → Download attachment** or the download button on a problem row (or run **Grader: Download Problem Attachment**):

- **Single file (e.g. template `.cpp` or `.dig`):** Saved beside your active file (or into a folder you pick if no workspace is open), opened in the editor, and offered **Rename file to match the problem**. Existing files are never overwritten (`_2`, `_3`, …).
- **Zip package:** Inspected before extraction (refuses path traversal, > 500 entries, or > 50 MB; skips `__MACOSX`, hidden `.git` / `.vscode` folders, and pre-compiled binaries). Then choose:
  - **Name it after the problem (`<problem>/`) and link it** — extracts into a new folder and enables Folder Mode automatically.
  - **Keep the original name (`<name>/`), don't link** — extracts into a new folder without linking.
- **Where it goes (`cedtGrader.attachments.saveTo`):** `activeFileFolder` (default) saves beside your active file, `workspaceRoot` saves at the workspace root (in a multi-root workspace, the root that holds the active file), and `ask` asks for a folder every time.

### Which File Is Sent and Which Runs

In Folder Mode (turned on with **⋯ → This whole folder is one problem**, by a zip download, by the folder's name, or by opening the package as the workspace root with both `main.cpp` and `student.h` present), one line on the card says what happens, for example "Sends student.h · runs it with main.cpp":

- **Sends (`student.h`):** The single file sent when you press **Submit** (`cafe-grader` takes one file per submission and compiles it with the server's driver).
- **Runs it with (`main.cpp`):** The file with `main()` that **Test my code** builds together with the folder's other source files.

Click **Change** to show the two dropdowns. Hover one (`Automatic: <file>`) to see why that file was picked, or pick another file to override it. The first option always names the file the automatic choice would pick; choosing it forgets your choice.

---

## 6. Built-in Test Runner & Test Split View

Grader Submit includes a zero-configuration local test runner for **C++** (`gnu++17 -O2 -DEVAL`), **C** (`gnu11 -O2 -DEVAL`), **Python**, **Java**, **Rust**, **Go**, **Haskell**, **Ruby**, **Pascal**, and **PHP**.

<p align="center">
  <img src="media/readme/tests.png" width="380" alt="Built-in Tests split view showing 3 / 4 passed, Run all, Load test cases, Load samples, and an expanded Wrong Answer test case with inline Expected vs Actual diff">
</p>

### Loading Cases

**Test my code** in the panel loads cases by itself when the list is empty: the grader's test cases first, then the statement's samples. To load them yourself (for example to add the samples to the grader's cases), use the two buttons side by side at the top of the **Tests** split view:

- **Load test cases:** Downloads official test cases from the grader API (for problems that publish them). Cases are deduplicated automatically, and trailing `KEY: …` lines printed only by the grader's secret driver are stripped in Folder Mode so local runs match.
- **Load samples:** Reads the example input/output table directly from the problem statement PDF — works on any problem with a ruled PDF example table, even when the grader hides official test cases.

What was loaded (or what went wrong) shows as a short notice under the buttons, with **Read problem** or **Download again** when that helps.

### Running & Inspecting Cases

- **Test my code (`Grader: Test My Code`):** Gets test cases when there are none (see above), runs them, and opens the **Tests** view only when a case fails, the code doesn't compile, or no cases could be found. When every case passes, the panel just shows the summary.
- **Running:** Saves dirty files (when `cedtGrader.saveBeforeSubmit` is on), compiles your program into a per-user `cedt-grader-bin-…` folder in your temp folder (skipping recompilation when source and headers haven't changed, and building in the extension's own storage instead if the temp folder is mounted `noexec`), and runs each case sequentially with process-group cleanup and a 64 KB display cap.
- **On your computer:** The card shows the last local run with one bar per case (green passed, red failed). Click it to open or close the **Tests** view.
- **Open tests (`Grader: Open Tests`):** Opens the **Tests** split view in a locked editor group beside your code (the command always opens or shows it; **⋯ → Open tests** / **Close tests** also closes it):
  - View **Passed (`AC`)**, **Wrong Answer (`WA`)**, **Time Limit (`TLE`)**, **Runtime Error (`RE`)**, or **Compile Error** with runtime (`ms`) and estimated peak memory (`MB` on macOS and Linux).
  - Every case shows its **Input**. A passed case shows one **Output** block; a failed one shows **Expected** and **Actual** side by side, plus a collapsible **Stderr** (stderr never fails a case if exit code is `0` and stdout matches).
  - Highlight character/token differences inline, click **Compare in VS Code** to open a full side-by-side diff editor, or click **Set Actual as Expected** to adopt the current output.
  - **Results older than your code:** after you edit the file (or any source of a linked folder), the run summary turns grey with a clock, in the panel and in the Tests view. Undo back to the same code, or run again, and it clears.
  - **Compile errors:** **Go to line** puts the cursor on the first error, for your compiler here and for the grader's in the Result.
  - Add custom cases (**+ Add case**), edit inputs/outputs inline (editing a grader or PDF sample case turns its badge into `Custom`), reorder cases by drag or <kbd>Alt</kbd>+<kbd>↑</kbd>/<kbd>↓</kbd>, and re-run individual cases.
  - If only `PDF Sample` cases fail twice in a row, a tip reminds you to check the statement PDF in case the table layout was misread.

---

## 7. Problem Statements

Click **Read problem** on the card (or run `Grader: Open Problem Statement`) to open the statement in a locked split tab beside your code:

- **Controls:** Zoom with trackpad pinch or <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>+</kbd>/<kbd>-</kbd>, fit width with <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>0</kbd>, step through pages, and search text with <kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>F</kbd>. These keys act on the statement only; VS Code's own zoom stays as it is.
- **Follows your active file (`cedtGrader.statementFollowsFile`):** Switching to another solution file updates the open statement tab in place without stealing focus, and closes it when you switch to a source file with no problem.
- **Offline cache:** Statements are cached in `globalStorageUri` (up to `cedtGrader.cacheMaxMB`) and reopen across restarts without network requests.

---

## 8. Submitting, Results & Past Submissions

### Submitting

- Press **Submit** on the card, click the status bar item (`$(cloud-upload) Submit to Grader`), or run **Grader: Submit Current File**.
- With `cedtGrader.confirmBeforeSubmit` on (`true`), a file whose problem was found by its name asks once, right above **Submit**; confirming saves it as your choice so later submits go straight through.
- The language shows in **Submit**'s tooltip. A dropdown appears on the card only when no language is chosen yet; to change it, use **⋯ → Change language…**.
- With `cedtGrader.saveBeforeSubmit` on (`true`), the file is saved before upload so formatters run first.
- No keys are bound by default. To submit or run tests from the keyboard, bind **Grader: Submit Current File** or **Grader: Test My Code** in **Keyboard Shortcuts**.
- **Buttons above the code (`cedtGrader.editor.codeLens`, off by default):** turn it on to get **Test my code · Submit · Read problem** as a line above the open file's code, the same as the card's buttons. It shows only on the open file while its problem is known.

### The Result

<p align="center">
  <img src="media/readme/result.png" width="380" alt="The last result: Last submit, 5 min ago, 71 / 100 with 5 of 7 tests passed, the score improved from 40 to 71, test 4 too slow and test 7 wrong answer, and Details open with Try 3, the tiles and the Reading the results legend">
</p>

- While grading it shows `Submitting…` → `Waiting to be graded…`; when finished the panel scrolls to it (`cedtGrader.revealResultAfterSubmit`). If you stop waiting (**Cancel** on the notification), **Grader: Show Last Result** loads the submission you just sent.
- It reads as a sentence: **Last submit, 5 min ago**, the score and how many tests passed, how your score changed, and the first three failing tests by number in plain words (**too slow**, **wrong answer**, **crashed**, **used too much memory**…).
- **Details** shows the try number, a link to the submission's page, and one coloured tile per test (`P` correct, `-` wrong answer, `T` time limit, `X` crash/memory limit, `S` partial), with dashed boxes around tests scored together (the lowest tile sets the box's score). The tiles keep the grader's own words. Click **?** for the legend.
- A compile error shows the grader's message with **Go to line** and **Open in editor** (a read-only tab).
- If your latest submission scored below your best, the card says so: "Latest: X. Your best, Y, still counts."

### Past Submissions

<p align="center">
  <img src="media/readme/history.png" width="380" alt="Past submissions with try 3 open, showing per-test results, time and memory, and buttons to Open this version or Compare with current file">
</p>

- Folded by default, with a count. Lists every submission for the problem, with a `★` on the one that counts (your best).
- Click any submission to load per-test scores, runtime, peak memory, compiler output, **Open this version** (a read-only tab titled `Attempt N · file`), and **Compare with current file** (side-by-side diff against your active file).

---

## 9. All Problems & the Filter

<p align="center">
  <img src="media/readme/problems.png" width="380" alt="All problems with the status choices All, Not done, In progress and Done, the search box, the Filter panel open with topic pills and tags, and problem rows with scores">
</p>

**All problems** sits folded at the bottom of the panel with its count; open it to see every problem with your score.

- **Status:** **All**, **Not done** (not tried yet, or best score below 100), **In progress** (submitted, best below 100), or **Done** (best 100 or more). With the keyboard they are one <kbd>Tab</kbd> stop; the arrow keys pick another.
- **Filter:** One button opens the topic pills and the tags in one panel; it shows how many filters are on (and appears only when the problems have topics or tags).
  - **Topic pills (3 states):** Click once to **show only** problems in that topic (filled with `✓`), a second time to **hide** them (red, struck through), and a third time to turn it off. Set `cedtGrader.panel.topicClickOrder` to `hideFirst` to hide on the first click.
  - **Tags:** Tick other tags (e.g. `BFS`, `DP`, `Greedy`) and choose **Any of these** or **All of these**; **Clear** unticks them.
- **Search & Sort:** Search by problem name, full title, or ID, and sort by **Default order**, **Default order (reversed)**, **Name A–Z**, **Name Z–A**, **Latest submission**, **Best score (low to high)**, **Best score (high to low)**, or **Recently opened**.
- **Row Actions & Keyboard Navigation:** Click a row to open its file (or choose whether to use the open file, create a new file, find a matching file, or read the problem). Hover or focus a row for quick icons, right-click for the menu, or move with <kbd>↑</kbd> / <kbd>↓</kbd> / <kbd>Home</kbd> / <kbd>End</kbd> and <kbd>Tab</kbd>.

---

## 10. Explorer Badges

Grader Submit decorates files and Folder Mode folders in the VS Code Explorer and editor tabs without scanning the network:

<p align="center">
  <img src="media/readme/explorer.png" width="340" alt="VS Code Explorer sidebar showing linked source files and a package folder with score badges and status colours">
</p>

- **Badge Mode (`cedtGrader.explorer.badge`):**
  - `score` (default): shows `✓` for a full score (`100`), `0`–`99` for partial/zero scores, and `–` for untried problems.
  - `tag`: shows the first two letters of the problem's first topic tag (e.g. `GR`, `DP`), with all tags and your score in the hover tooltip.
  - `off`: disables Explorer badges.
- **Badge & Filename Colours (`cedtGrader.explorer.colors`, default `true`):** Tints badges and file names green (`100`), amber (`1`–`99`), red (submitted with `0`), or grey (untried) in `score` mode, or deterministically by topic tag in `tag` mode (unconfirmed suggestions stay neutral). Colours can be customized in `workbench.colorCustomizations` under `cedtGrader.explorer.*`.

---

## 11. Celebrations, Trophies & Break Scenes

Controlled by `cedtGrader.fun.enabled` (default `true`; turning it `false` hides Trophies and disables automatic triggers while keeping the manual Command Palette commands available):

<p align="center">
  <img src="media/readme/trophies.png" width="380" alt="Trophies section showing first 100s count, day streak with best streak, completed topics, and per-topic progress bars">
</p>

- **First-Full-Score Celebration (`cedtGrader.fun.celebrate`):** The first time your score on a problem reaches `100` (or passes every test on raw-sum / hint-capped problems), the Result plays a ring fill, confetti burst, ribbon, and trophy toast.
- **Trophies Section (`Grader: Show Trophies`):** Displays your total **First 100s**, current and best daily **Streak**, **Whole topics** completed, and progress bars for every course topic.
- **Break Reminder (`cedtGrader.fun.breakReminder`, `cedtGrader.fun.breakMinutes`):** After `90` minutes of active coding (edits, test runs, submits; a 10-minute idle gap resets the timer), a quiet `☕ Break?` hint appears in the status bar. Between 20 and 60 minutes later — only at a natural stopping point (after a full score, all local tests passing, or switching problems; never after a failure or during an exam) and at most twice a day — an inline prompt offers **Start a 5-min break**, **Snooze 30 min**, or **Not today**.
- **Five Interactive Break Scenes (`cedtGrader.fun.breakScene`):** Transforms the visible lines of your open code (with real syntax highlighting) into an interactive 5-minute break tab with smooth spring entry/exit. **Grader: Take a Break** opens the scene chosen in `cedtGrader.fun.breakScene` (by default a different one each time):
  1. **Falling Code (`sand`):** Code characters fall like sand; push, scoop, or pour them with the mouse.
  2. **3D Donut (`donut3d`):** Code spins into a 3D torus.
  3. **2D Donut (`donut2d`):** Code spins into a flat text donut.
  4. **Breathing (`breathe`):** Code forms a calm ring that expands and contracts with a 4-second breath cycle.
  5. **Swarm (`swarm`):** Code swirls through a 2D grid-fluid simulation around your pointer, for as long as it rests in the tab, and wanders once you move it away.

---

## 12. Look & Feel, Language & Storage

- **Panel Look (`cedtGrader.panel.look`):** `subtle` (default) adds sticky section headers, raised cards, smooth section/menu animations (respecting `prefers-reduced-motion`), and frosted menus/tooltips when VS Code's own menus use frost. Switch to `plain` for flat, animation-free styling.
- **Display Language (`cedtGrader.displayLanguage`):** Choose `en` (English), `th` (Thai), or `auto` (Follow VS Code). Switching applies immediately to the panel, Test view, statement viewer, status bar, and messages. Command names and setting descriptions follow VS Code's own display language.
- **Clear Cached Data (`Grader: Clear Cached Data…`):** Accessible from the Command Palette or the panel's **⋯** menu. Shows disk usage and lets you selectively clear:
  - **Downloaded files** (cached PDFs, grader test cases, submission details — ticked by default)
  - **Problem list, history and remembered matches** (ticked by default)
  - **Custom test cases** (unticked by default)
  - **File-to-problem links** (unticked by default)
  - **Saved login** (unticked by default)
  - **Backup files from test-case imports** (`.prob.bak`, shown only if present)

---

## 13. Upgrading from v1.0.0 & Cleaning Up Old Files

In `v1.0.0`, links were stored in `.cedt-grader.json` and test cases were exported to `.cph/*.prob` or `<problem>/tests/*.in|out`. Starting in `v1.1.0`:

1. **Silent automatic migration:** When you open a workspace folder containing `.cedt-grader.json` or `.cph/*.prob` files for your grader, Grader Submit automatically copies your file/folder links and deduplicated test cases into hidden storage (`globalStorageUri`).
2. **Recoverable cleanup offer:** An inline prompt in the panel offers to move the old `.cedt-grader.json`, `.cph/*.prob` (only those belonging to this grader, leaving other judges' CPH files untouched), and compiled `<stem>.bin` files to your OS Trash.
3. **Run anytime:** You can re-run this cleanup whenever you want via **Grader: Clean Up Old Files** (`cedtGrader.cleanUpOldFiles`).

---

## Troubleshooting

<p align="center">
  <img src="media/readme/banner.png" width="380" alt="Connection banner at the top of the panel with Retry and Troubleshooting, while the saved Past submissions stay visible below">
</p>

### Login & Server Issues

- **"Wrong username or password."** — Check your credentials on the grader website. Any saved password for that account is cleared automatically so you can type a fresh one.
- **"Too many failed login attempts."** — `cafe-grader` temporarily blocks logins after repeated failures (counting website and extension attempts together). Wait a few minutes before clicking **Retry**; the extension never auto-retries a failed login.
- **"The grader refused the login."** — Your account may be disabled or restricted to campus/exam networks. Contact your instructor.
- **"This address isn't a supported grader"** — Shown by the server check under **Use another server** when the URL does not respond like a `cafe-grader-web` server. Verify the URL or click **Use the default server**.
- **"The grader … sent the request on to another address …, so it was stopped."** — Cross-origin redirects are refused to protect your credentials. If the course moved to a new domain, update `cedtGrader.baseUrl` in User Settings.

### Problem Matching & Folder Mode

- **The wrong problem was found for my file.** — Click the problem picker under "`<file>` is for" and pick the right problem (saved as your choice), or use **⋯ → Forget the problem** to stop the file being found by its name.
- **How do I link a multi-file package (`main.cpp` + `student.h`)?** — Use **⋯ → This whole folder is one problem**, or open the unzipped package folder directly as your workspace root when both `main.cpp` and `student.h` are present.
- **"Another file … also matches this problem"** — Click **Show the files** in the notice to open the other file or **Forget** it, or click **Dismiss** to hide the notice until the files change (**⋯ → Other files for this problem** shows them again).

### Local Test Runner & Samples

- **`Test my code` says the compiler was not found.** — Make sure your language's compiler/interpreter (`g++`, `gcc`, `python3`, `javac`/`java`, `rustc`, `go`, `ghc`, `ruby`, `fpc`, `php`) is installed and on `PATH`, or configure its full path in `cedtGrader.runner.compilerPaths`.
- **My program passes locally but fails on the grader (or vice versa).** — Local runs compile `C++` with `-std=gnu++17 -O2 -DEVAL` and compare stdout with trailing spaces ignored. Check for uninitialized variables, out-of-bounds memory access, or platform-specific behavior. Memory figures on macOS/Linux are estimates (Windows shows `—`).
- **`Load samples` says no example table was found, or a sample case looks wrong.** — PDF extraction reads selectable text from ruled input/output tables. Scanned image PDFs cannot be read, and multi-column or borderless PDF layouts can occasionally merge lines. Compare against the statement PDF and edit the case in the **Tests** view.

### Crashes & Bug Reports

- If an unexpected error occurs, an inline **Grader Submit hit a problem** card displays the exact redacted report (all tokens, passwords, and personal paths removed). Click **Report on GitHub** to open a prefilled issue, or see [**`SUPPORT.md`**](SUPPORT.md).
