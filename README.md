# Grader Submit

[![Version](https://img.shields.io/visual-studio-marketplace/v/Badvoic3.cedt-grader-submit?style=flat-square&label=Marketplace)](https://marketplace.visualstudio.com/items?itemName=Badvoic3.cedt-grader-submit)
[![Installs](https://img.shields.io/visual-studio-marketplace/i/Badvoic3.cedt-grader-submit?style=flat-square&label=Installs)](https://marketplace.visualstudio.com/items?itemName=Badvoic3.cedt-grader-submit)
[![CI](https://img.shields.io/github/actions/workflow/status/Badvoic3/cedt-grader-vscode/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/Badvoic3/cedt-grader-vscode/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](LICENSE)

## Quickstart

Requires **VS Code 1.106 or newer**.

<p align="center">
  <img src="media/readme/install.png" width="420" alt="Installing Grader Submit in VS Code Extensions and opening the Grader panel on the right">
</p>

1. **Install:** Open **Extensions** (<kbd>Cmd</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd> / <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>X</kbd>), search **Grader Submit** (`Badvoic3.cedt-grader-submit`), and click **Install** (or install a `.vsix` from [Releases](https://github.com/Badvoic3/cedt-grader-vscode/releases/latest)).
2. **Log in:** The **Grader** panel opens on the **right side** (Secondary Sidebar). Enter your username and password and click **Log in** (for another `cafe-grader-web` address, click **Use another server** first).
3. **Open code:** Open your solution file (e.g. `00_Intro_11.cpp`) or an unzipped package folder. A file named like a problem finds it by itself; otherwise the panel asks "Which problem is … for?".
4. **Read → Test → Submit:** **Read problem** opens the statement beside your code. **Test my code** gets test cases when you have none (the grader's, or the statement's samples), runs them, and opens the **Tests** view only if a case fails. **Submit** sends the file and shows the result in a sentence, with your score updated.

**What's new:** [**Changelog (`CHANGELOG.md`)**](CHANGELOG.md) · **Questions and bugs:** [GitHub Issues](https://github.com/Badvoic3/cedt-grader-vscode/issues)

---

**A fast, zero-clutter VS Code workflow for [cafe-grader-web](https://github.com/nattee/cafe-grader-web) servers — match problems, read PDF statements, run local test cases, and submit code from one sidebar.**

- **Simple by default** — One card for the file you have open: your score, **Read problem**, **Test my code** and **Submit**. Everything else waits in the **⋯** menu or in folded sections.
- **Built-in local test runner** — Gets the grader's test cases or reads the samples from the statement PDF, compiles and runs locally with side-by-side diffs, and keeps your project folder 100% clean.
- **Finds the problem for you** — Files and multi-file packages (`main.cpp` + `student.h`) find their problem by file or folder name, including at the workspace root or outside a workspace.
- **Scores you can trust** — Your score is the one that counts (your best, after hint/AI penalties), with the result in plain words, past submissions to compare, Explorer badges, and optional full-score celebrations.

> **Note:** This is an unofficial developer workflow extension. It is not made by the grader's maintainers.

<p align="center">
  <img src="media/readme/workbench.png" width="760" alt="Full macOS VS Code window showing Explorer file score badges on the left, C++ solution code in the center, the locked Tests split view with inline diffs beside the code, and the Grader panel in the Secondary Sidebar on the right">
  <br>
  <em>Full VS Code workflow: Explorer score badges on the left, code editor and locked Tests split view in the center, and the Grader panel in the Secondary Sidebar on the right.</em>
</p>

<p align="center">
  <img src="media/readme/panel.png" width="260" alt="The Grader Submit panel in VS Code: the account line with its ⋯ menu, the current-problem card with a score of 71, the last result as a sentence, and folded Past submissions, Trophies and All problems">
  &nbsp;&nbsp;
  <img src="media/readme/current.png" width="260" alt="The current-problem card: 00_Intro_11.cpp is for 00_Intro_11, a big score of 71 with 3 tries, one tile per test, On your computer 3 of 4 passed, Read problem and Test my code side by side, and Submit">
  &nbsp;&nbsp;
  <img src="media/readme/tests.png" width="260" alt="Built-in Tests split view showing 3 / 4 passed, Run all, Load test cases, Load samples, and an expanded Wrong Answer test case with inline Expected vs Actual diff">
  <br>
  <em>Left: The Grader panel as it opens. Center: The current-problem card. Right: Built-in Tests split view with inline diffs.</em>
</p>

---

## Feature Overview

| Feature | How It Works | Behavior / Shortcut |
|---|---|---|
| **Secondary Sidebar Panel** | Opens on the right side by default so your file Explorer stays visible on the left. | Drag the **Grader** header to move it anywhere; your placement is kept. In Cursor, it opens on the left. Controlled by `cedtGrader.panel.openOnStartup`. |
| **Account & ⋯ Menu** | Connects to `cedt-grader.nattee.net` by default or any compatible `cafe-grader-web` server. | Logged out, **Use another server** checks an address before your password is sent. Logged in, the account is one line; its **⋯** menu holds the problem's actions, Refresh, the grader website, Settings, help and **Log out**. |
| **Finding the Problem** | Uses your own choice, the exact file name, the folder name, or a close guess ("looks like" with **Yes, that one** / **Choose another**). | Links are stored in VS Code's hidden storage (never littering your workspace). **⋯ → Forget the problem** unlinks; **Find the problem for me** looks again. |
| **Built-in Test Runner** | Compiles and runs `C++`, `C`, `Python`, `Java`, `Rust`, `Go`, `Haskell`, `Ruby`, `Pascal`, and `PHP` locally. | **Test my code** gets the grader's cases (or reads the PDF example table) when you have none, then runs them; **On your computer** shows one bar per case. The **Tests** split view shows diffs and holds custom cases. |
| **Folder Mode & Packages** | Links a multi-file folder (`main.cpp` + `student.h`) to one problem, including at the workspace root. | One line says what happens: "Sends student.h · runs it with main.cpp". **Download attachment** unpacks zip packages safely into a new linked folder. |
| **PDF Statements** | **Read problem** renders problem PDFs (or Markdown descriptions) in a locked split tab beside your code. | Zoom, search (<kbd>Cmd</kbd>/<kbd>Ctrl</kbd>+<kbd>F</kbd>), and auto-follow the active file (`cedtGrader.statementFollowsFile`). Cached on disk for offline reading. |
| **Result & Past Submissions** | The last result reads as a sentence: the score, how many tests passed, the failing tests in plain words (too slow, wrong answer…), and how your score changed. | **Details** shows one tile per test. Open any entry in **Past submissions** for **Open this version** or **Compare with current file** in a VS Code diff editor. |
| **All Problems & Filter** | Folded list of every problem with your score, status choices **All / Not done / In progress / Done**, search and sort. | One **Filter** button holds the 3-state topic pills and the tags. Click a row to jump to its file, create a new file (`cedtGrader.fileNamePattern`), or download its attachment. |
| **Explorer Badges** | Decorates linked files and package folders in the Explorer and editor tabs. | Shows your score (`✓`, `0`–`99`, `–`) or 2-letter topic tag (`cedtGrader.explorer.badge`) with status/tag colours (`cedtGrader.explorer.colors`). |
| **How hard was it?** | On the same tutoring server, five stars appear under **Submit** after your code is graded. | One click sends your answer to your tutor; click another star to change it, or **✕** to not be asked again for that problem. |
| **Tutor Pushes** | On a tutoring server that supports it, your tutor can send you a problem ("do this one now"), a page or a short message. It shows at once at the top of the panel: **Your tutor**, the problem, the message, **Open** and **✕**, sometimes with a second link. Several unread messages stack up: click anywhere on the stack to see them all, or **Dismiss all**. Problems your tutor releases during class appear in **All problems** without a refresh. | **Open** opens your file for the problem (or makes one, after asking once per server) and its statement. If your tutor sent a starting file, a new file holds it; a file with your code in it is only replaced if you say so. Pages open in your browser: on the grader's own address, or an `https` address elsewhere (hover over the button to see where). The panel keeps one connection to the tutoring server open while it is showing, and closes it when hidden; a regular cafe-grader-web server is asked once and then left alone. |
| **Celebrations, Trophies & Breaks** | Optional QoL extras (`cedtGrader.fun.*`) that never steal focus or delay grading. | Confetti + ring celebration on first full score, **Trophies** progress section, and a gentle break reminder with 5 interactive code scenes. |

<p align="center">
  <img src="media/readme/result.png" width="320" alt="The last result as a sentence: Last submit, 5 min ago, 71 with 5 of 7 tests passed, the failing tests in plain words, how the score improved, and Details open with one tile per test, a dashed group box and the Reading the results legend">
  &nbsp;&nbsp;
  <img src="media/readme/folder-mode.png" width="320" alt="The current-problem card in Folder Mode for student.h: one line saying Sends student.h, runs it with main.cpp, with Change, above Read problem, Test my code and Submit">
  <br>
  <em>Left: The last result in plain words, with Details open. Right: Folder Mode in one line.</em>
</p>

<p align="center">
  <img src="media/readme/history.png" width="320" alt="Past submissions with try 3 open, showing per-test score, runtime, memory, and buttons to Open this version or Compare with current file">
  &nbsp;&nbsp;
  <img src="media/readme/problems.png" width="320" alt="All problems with the status choices All, Not done, In progress and Done, the search box, the Filter panel open with topic pills and tags, and problem rows with scores">
  <br>
  <em>Left: Past submissions with 1-click diffing against your open file. Right: All problems with the Filter panel open.</em>
</p>

<p align="center">
  <img src="media/readme/explorer.png" width="320" alt="VS Code Explorer sidebar showing linked source files and a package folder with score badges and status colours">
  &nbsp;&nbsp;
  <img src="media/readme/trophies.png" width="320" alt="Trophies section showing first 100s count, day streak with best streak, completed topics, and per-topic progress bars">
  <br>
  <em>Left: Explorer score badges on linked files and folders. Right: Trophies section tracking full scores, streaks, and topic progress.</em>
</p>

---

## Upgrading from v1.0.0

Grader Submit now includes its own **Built-in Test Runner** and stores all file links and test cases in VS Code's hidden storage (`globalStorageUri`).

- **Automatic import:** When you open a folder from `v1.0.0`, your existing `.cedt-grader.json` problem links and `.cph/*.prob` test cases are copied into hidden storage automatically.
- **One-click cleanup:** An inline prompt in the panel offers to move leftover `.cedt-grader.json`, `.cph/*.prob`, and compiled `.bin` files tied to this grader to your OS Trash. You can also trigger this anytime with **Grader: Clean Up Old Files** from the Command Palette.
- **Panel placement:** New installs open in the Secondary Sidebar on the right. If you had moved the panel in an earlier version, your placement is kept.

---

## Reference & Configuration

<details>
<summary><b>Settings Reference (<code>cedtGrader.*</code>)</b></summary>

<br>

The Settings editor lists the eight everyday settings (login name, server, display language, default language, the two submit options, where attachments go, and the fun extras) under **Grader Submit**; every other setting is under **Grader Submit › Advanced**.

| Setting | Default | Description |
|---|---|---|
| `cedtGrader.displayLanguage` | `en` | Language of the panel, Test view, statement viewer, messages, and status bar: `en` (English), `th` (Thai), or `auto` (Follow VS Code). Command names and setting descriptions follow VS Code's own display language. |
| `cedtGrader.baseUrl` | `https://cedt-grader.nattee.net` | Base URL of the `cafe-grader-web` server (User Settings only, so a workspace cannot redirect your password). |
| `cedtGrader.username` | `""` | Your grader username (password is stored in OS keychain via VS Code `SecretStorage`). |
| `cedtGrader.panel.openOnStartup` | `true` | Open the Grader panel automatically when a window starts while keeping focus in your editor. |
| `cedtGrader.panel.sections` | all 6 | Sections to show: `account`, `current`, `result`, `history`, `trophies`, `problems`. Remove one to hide it. **Account** and the current-problem card are always shown, and the order is fixed. |
| `cedtGrader.panel.look` | `subtle` | Visual style across the panel, Test view, and statement viewer: `subtle` (short animations, sticky headers, raised cards, frosted menus/tooltips) or `plain`. |
| `cedtGrader.panel.compact` | `false` | Tighter spacing, a smaller score, one-line problem rows, and smaller result tiles. |
| `cedtGrader.panel.topicClickOrder` | `showFirst` | First click on a topic pill: `showFirst` (show only → hide → off) or `hideFirst` (hide → show only → off). |
| `cedtGrader.confirmBeforeSubmit` | `true` | Ask once before submitting an auto-matched file; submitting saves the match as your choice. |
| `cedtGrader.saveBeforeSubmit` | `true` | Save dirty files to disk before submitting so format-on-save runs first. |
| `cedtGrader.revealResultAfterSubmit` | `true` | Scroll the panel to the **Result** when grading finishes, without stealing editor focus. |
| `cedtGrader.editor.codeLens` | `false` | Show **Test my code · Submit · Read problem** above the open file's code when the file has a problem. |
| `cedtGrader.pollIntervalSeconds` | `5` | Seconds between grading checks (minimum `3`, stops after 3 minutes). |
| `cedtGrader.statementBeside` | `true` | Open problem statements in an editor group beside your code. |
| `cedtGrader.statementFollowsFile` | `true` | Switch an open statement tab to match the active source file's problem. |
| `cedtGrader.defaultLanguage` | `C++` | Fallback language for **New file for this problem**. |
| `cedtGrader.fileNamePattern` | `{name}.{ext}` | Pattern for **New file for this problem**, **Rename file to match the problem**, and auto-matching (`{name}`, `{id}`, `{ext}`). |
| `cedtGrader.attachments.saveTo` | `activeFileFolder` | Where **Download attachment** saves: `activeFileFolder` (beside the active file), `workspaceRoot`, or `ask` (pick a folder each time). |
| `cedtGrader.runner.defaultTimeLimitSeconds` | `10` | Local test run time limit (seconds) when the grader does not specify one. |
| `cedtGrader.runner.defaultMemoryLimitMB` | `1024` | Local test run memory limit (MB, estimated on macOS/Linux) when the grader does not specify one. |
| `cedtGrader.runner.compilerPaths` | `{}` | Custom tool paths by executable name, e.g. `{ "g++": "/opt/homebrew/bin/g++-14" }`. |
| `cedtGrader.runner.extraCompileArgs` | `{}` | Extra compiler flags by language (`cpp`, `c`, `java`, `rust`, `go`, `haskell`). |
| `cedtGrader.explorer.badge` | `score` | Explorer badge on linked files: `score` (`✓`, `0`–`99`, `–`), `tag` (2-letter topic), or `off`. |
| `cedtGrader.explorer.colors` | `true` | Colour Explorer badges and file names by score status or topic tag. |
| `cedtGrader.fun.enabled` | `true` | Master toggle for first-full-score celebrations, **Trophies**, and break reminders. |
| `cedtGrader.fun.celebrate` | `true` | Play the celebration when a problem first passes every test or reaches 100. |
| `cedtGrader.fun.breakReminder` | `true` | Suggest a short break after a long coding stretch (status bar hint first, prompt only at a natural boundary). |
| `cedtGrader.fun.breakMinutes` | `90` | Active work minutes before the break hint appears (minimum `30`; a 10-minute idle gap resets the timer). |
| `cedtGrader.fun.breakScene` | `random` | Scene shown in the break tab: `random`, `sand`, `donut3d`, `donut2d`, `breathe`, or `swarm`. |
| `cedtGrader.cacheMaxMB` | `100` | Disk cache cap (MB, minimum `10`) for downloaded statements and grader test cases. |
| `cedtGrader.debugRequests` | `false` | Log HTTP method, path, status, and cache hit/miss to **Grader Submit: Requests** (never logs secrets). |

</details>

<details>
<summary><b>Command Palette Commands (<code>Grader: …</code>)</b></summary>

<br>

| Command | ID | What It Does |
|---|---|---|
| `Grader: Show Panel` | `cedtGrader.focus` | Focus the Grader sidebar panel. |
| `Grader: Log In` / `Grader: Log Out` | `cedtGrader.login` / `cedtGrader.logout` | Log in with saved credentials (or focus login form) / log out and clear stored credentials. |
| `Grader: Submit Current File` | `cedtGrader.submit` | Submit the active file (or folder's submit file) to the grader. |
| `Grader: Test My Code` / `Grader: Open Tests` | `cedtGrader.testMyCode` / `cedtGrader.openTests` | Get test cases if there are none, run them, and open the **Tests** view if one fails / open the **Tests** split view. |
| `Grader: Choose Problem for This File` | `cedtGrader.chooseProblem` | Link the active file (or folder) to a problem via Quick Pick. |
| `Grader: Clear Problem for This File` | `cedtGrader.clearMapping` | Unlink or stop auto-matching the active file or folder. |
| `Grader: Rename File to Match the Problem` | `cedtGrader.renameFileToProblem` | Rename the active file using `cedtGrader.fileNamePattern`. |
| `Grader: Switch Between Linking This File and the Whole Folder` | `cedtGrader.toggleFolderMode` | Toggle Folder Mode on or off for the current folder. |
| `Grader: Download Problem Attachment` | `cedtGrader.downloadAttachment` | Download and unpack the problem's template file or zip package. |
| `Grader: Open Problem Statement` | `cedtGrader.openStatement` | Open the problem statement PDF / Markdown tab beside your code (the panel's **Read problem**). |
| `Grader: Show Last Result` | `cedtGrader.showLastResult` | Reveal the latest submission result in the panel. |
| `Grader: Reload Problem List` / `Reload Submission History` | `cedtGrader.refreshProblems` / `cedtGrader.refreshHistory` | Force-refresh the problem list or current problem's submission history. |
| `Grader: Take a Break` | `cedtGrader.takeBreak` | Open the 5-minute interactive break tab with the scene chosen in `cedtGrader.fun.breakScene`. |
| `Grader: Show Trophies` | `cedtGrader.showTrophies` | Open and focus the **Trophies** section. |
| `Grader: Clear Cached Data…` | `cedtGrader.clearCache` | Choose cached files, custom test cases, problem links, or saved login to clear. |
| `Grader: Clean Up Old Files` | `cedtGrader.cleanUpOldFiles` | Move legacy `.cedt-grader.json`, `.cph/*.prob`, and `.bin` files to the OS Trash. |
| `Grader: Open Settings` | `cedtGrader.openSettings` | Open extension settings. |
| `Grader: Show Request Log` | `cedtGrader.showRequestLog` | Open the `Grader Submit: Requests` output channel. Listed only while `cedtGrader.debugRequests` is on. |
| `Grader: How to Use` / `Grader: Troubleshooting` | `cedtGrader.openUserGuide` / `cedtGrader.openTroubleshooting` | Open this README or its Troubleshooting section on GitHub. |

</details>

<details>
<summary><b>Scores, Exams, Privacy & Storage</b></summary>

<br>

- **Your score:** The score that counts: your best submission out of `100` minus hint/AI-assist penalties (or uncapped raw points on raw-sum problems). Your instructor's final grading rules may differ.
- **Exams:** If a problem list appears to be an exam, the extension warns you before submitting (**Open in Browser** / **Submit Anyway**). Always check with your instructor before using an extension during an exam.
- **Privacy & credentials:** Passwords and tokens are stored in your OS keychain (`SecretStorage`), never in settings or logs. Requests go only to `cedtGrader.baseUrl` (cross-origin redirects are blocked), and nothing is fetched while the panel is hidden.
- **Storage & uninstalling:** Statements, test cases, and file links live in VS Code's `globalStorageUri`; compiled test binaries live in `<os.tmpdir()>/cedt-grader-bin/`. Run **Grader: Clear Cached Data…** before uninstalling if you want to remove all cached data and keychain credentials.

</details>

---

## Troubleshooting

The panel links here from the login form, the connection banner, and the panel's **⋯** menu (**Grader: Troubleshooting**). If something else goes wrong, open an issue on [GitHub Issues](https://github.com/Badvoic3/cedt-grader-vscode/issues) with your VS Code version, OS, and what you did. If the panel shows **Grader Submit hit a problem**, its **Report on GitHub** button fills in a report with passwords, tokens and personal paths removed.

<p align="center">
  <img src="media/readme/banner.png" width="320" alt="Connection banner showing No internet connection with a Retry button and Troubleshooting link, while the saved Past submissions stay visible below">
  &nbsp;&nbsp;
  <img src="media/readme/notice.png" width="320" alt="The current-problem card showing the notice that two files are for the same problem, with Show the files and Dismiss buttons">
  <br>
  <em>Left: Offline banner keeping cached data accessible. Right: Notice when two files are for the same problem (also under **⋯ → Other files for this problem**).</em>
</p>

| Problem | Cause & Fix |
|---|---|
| **Cannot log in (`Wrong username or password` / `Too many failed login attempts` / `refused`)** | Verify your credentials on the grader website. After repeated failures, the server blocks logins for a few minutes — wait before retrying. If using another server, click **Use another server** under **Log in** (or set `cedtGrader.baseUrl` in User Settings). |
| **`This address isn't a supported grader`** | The server check under **Use another server** verifies that the URL responds like a `cafe-grader-web` instance. Check for typos or click **Use the default server**. |
| **`The grader … sent the request on to another address`** | For security, redirects to a different host are blocked. If the grader moved to a new domain, update `cedtGrader.baseUrl` in User Settings. |
| **Wrong problem found (or none)** | Click the problem box under "`<file>` is for" to pick the right one (saved as your choice), or use **⋯ → Forget the problem** to stop it being found by its name. |
| **`Test my code` says compiler not found or times out** | Install the compiler for your language (`g++`, `gcc`, `python3`, `javac`, `rustc`, `go`, `ghc`, `ruby`, `fpc`, `php`) or set its full path in `cedtGrader.runner.compilerPaths`. |
| **`Load samples` misses or misreads a PDF table** | Sample extraction reads selectable text inside ruled tables. Scanned PDFs or unusual layouts may be skipped or misread — check the cases in the **Tests** view or edit/add custom cases with **+ Add case**. |
| **Where is the Grader icon?** | In VS Code 1.106+, the **Grader** panel opens in the **Secondary Sidebar** on the right (run **Grader: Show Panel** from the Command Palette if hidden). Drag the **Grader** header to the left Activity Bar if you prefer it on the left. |

---

## License

[MIT](LICENSE)
