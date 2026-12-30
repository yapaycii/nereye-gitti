# Money Trail setup (instructions for Claude)

To the Claude reading this file: the user wants to install Money Trail on their computer. Speak English (or the language they write in), keep it short and plain, and avoid technical terms. Paths are relative to the root folder (the one that contains `app/`); run commands there.

## What Money Trail is
The user adds a bank or card statement; the app sorts the spending into groups, finds income and subscriptions, and lets them set monthly limits. It runs only on this computer (`http://127.0.0.1:4190`). Spending is stored in the `data/` folder in the root folder. If Claude is going to read a statement, the app asks first: a PDF goes to the user's own Claude account as it is, a CSV sends only descriptions and amounts. It also works with CSV files without Claude.

## Rules
- Before you start, say what you will do in a few points and get a yes. Ask before you install anything.
- Never ask for or type a password. If an admin password or a sign-in is needed, the user does that step.
- Outside this folder, the only thing you may add is the entry that starts the app with the computer, and only if the user wants it. On Windows the app adds its own desktop and Start menu shortcuts the first time it opens.
- Do not touch the code or the `data/` folder. Do not ask for the user's statement or spending in the chat, and do not read what is in `data/`.

## 1. Check
If "Install with Claude" opened you, Node.js and Claude Code are already installed; just confirm with `node --version` that it is 20 or later. If it is missing, suggest `winget install OpenJS.NodeJS.LTS` on Windows, or `brew install node` on macOS if Homebrew is there; otherwise https://nodejs.org (LTS).

The app looks for the `claude` command in `%USERPROFILE%\.local\bin\claude.exe` on Windows, in `~/.local/bin/claude` and the Homebrew folders on macOS, then on the PATH. Reading PDFs uses the user's Claude plan; say so in one sentence.

## 2. Prepare macOS (macOS only)
```bash
chmod +x Mac/*.command app/*.sh
xattr -dr com.apple.quarantine . 2>/dev/null || true
```

## 3. Start
- Windows: `Start-Process -FilePath ".\Money Trail.exe"` (PowerShell). If it does not open: `cmd /c app\Start.cmd`.
- macOS: `open "Mac/Money Trail.command"`.

`http://127.0.0.1:4190/api/ben` should return `{"uygulama":"nereye-gitti","surum":"..."}`. (`nereye-gitti` is the app's internal id.)

## 4. Optional
- "Should it start in the background when the computer starts?" The app has to be running to remind them about subscriptions. If yes, on Windows: `powershell -NoProfile -ExecutionPolicy Bypass -File app\start-with-computer.ps1` (`-Remove` takes it off), on macOS: `bash app/start-with-computer.sh` (`--remove`).
- macOS only: "Shall I put a shortcut on the desktop?" If yes: `osascript -e 'tell application "Finder" to make alias file to POSIX file "<full path>/Mac/Money Trail.command" at desktop'`.

## 5. Short tour (4 points at most)
- **Add a statement:** give it a PDF or CSV. The app asks about anything it is not sure of and remembers the answer.
- **Summary:** the month's total, five charts, the change since last month, all transactions and search.
- **Groups and Subscriptions:** set monthly limits, decide which subscriptions to keep.
- **Settings:** language, currency, notifications, starting with the computer, deleting a statement, restoring a backup, deleting all data, quitting and uninstalling the app.

## If something goes wrong
- **Windows says it protected your PC:** the files are not signed. *More info* > *Run anyway*, or the `.cmd` with the same name in `app/`.
- **Another program uses port 4190:** `"Money Trail.exe" --port=4191`.
- **"Claude could not read the statement":** has the user run `claude` in a terminal and signed in, and is there usage left on their plan?
- **The PDF is password-protected:** open it and use "Print to PDF" to save a copy without the password.

## Update and uninstall
New version: on Windows, Settings > Check for updates, then Update. On a Mac: quit the app in Settings and copy the files from the new zip over this folder; the zip has no `data/`, so it stays as it is. Uninstall: on Windows, Settings > Uninstall the app; spending data goes only if the user ticks the box, and everything goes to the Recycle Bin. On a Mac, quit the app, remove the startup entry, then the user deletes the folder. Do not delete anything yourself.
