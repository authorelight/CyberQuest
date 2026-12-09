---
title: Command & Template Boundaries
---
The same code-vs-data boundary applies to OS commands. Passing a single concatenated string to a shell allows separators like `;`, `&&`, or `|` to run extra commands.

In this lesson you will examine how **Command & Template Boundaries** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Untrusted filenames containing `;` or `$(...)` can hijack shell calls if `shell=True` is used.
%% end

%% blueteam Blue Team · Defensive Engineering
Use argument arrays (`['ls', '-l', filename]`) with `shell=False` and validate filenames against an allowlist.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat web.log
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import shlex
filename = "report 2026.txt"
cmd = ["cat", filename]
print("Safe argv list:", cmd)
print("Quoted preview:", shlex.join(cmd))
```

%% question q-command-boundaries-check | choice
Which defensive principle best applies to **Command & Template Boundaries**?
%% choice
Rely on obscurity and hide configuration details without validating access
%% choice correct
Verify assumptions automatically, apply least privilege, and layer independent controls
%% choice
Disable logging to reduce server overhead during assessments
%% explain
Strong security engineering never relies on obscurity alone. Automated checks, least privilege, and defense in depth ensure mistakes are caught early and contained.
%% end

## Your turn

%% exercise ex-safe-argv | Build an argument list
Create a list `cmd` with `'grep'`, `'ERROR'`, and `'auth.log'` and print `len(cmd)`.
%% starter
# Build safe argv list instead of a shell string
%% solution
cmd = ["grep", "ERROR", "auth.log"]
print(len(cmd))
%% tests
expect_output("3")
check(uses("List"), "uses a list")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Prevent command injection by passing argument lists instead of shell strings.
- **Red Team view:** Untrusted filenames containing `;` or `$(...)` can hijack shell calls if `shell=True` is used.
- **Blue Team view:** Use argument arrays (`['ls', '-l', filename]`) with `shell=False` and validate filenames against an allowlist.
- Automated verification in Python turns manual security checks into repeatable controls.
