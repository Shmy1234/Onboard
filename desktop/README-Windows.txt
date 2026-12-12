Onboard for Windows x64

Install Git for Windows with git available on PATH. Extract the entire ZIP
to a writable folder. Keep the files together and launch Onboard.exe.
This is an unsigned local build. Verify the archive against the accompanying
SHA-256 file before opening it. No separate Python or Node install is needed.

Choose repository folder and select the top of a trusted local Git checkout
with a commit and clean working tree. Ask "Where is the source code?" or
"How do I install the project?" Check the file, line and commit below each
answer. An abstention means Onboard found too little supporting evidence.
If stale_evidence appears, review git status and commit or safely set aside
changes, including untracked files, before asking again. Never discard
work to clear this message. Analysis runs locally. Review commands before
running them yourself.

To remove the portable app, close it and delete the extracted directory.
Electron may retain user data under %APPDATA%.

Licenses and notices included in this directory
Onboard                    LICENSE and NOTICE
Electron                   LICENSE.electron.txt
Chromium and dependencies  LICENSES.chromium.html
CPython 3.11.9             resources\python\LICENSE.txt
