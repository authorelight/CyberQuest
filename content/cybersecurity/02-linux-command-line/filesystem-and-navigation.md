---
title: Filesystem & Navigation
---
Most servers and cloud workloads run Linux. Knowing where key artifacts live—`/etc` for configuration, `/var/log` for logs, `/home` for user files, and `/tmp` for temporary data—lets you orient yourself in seconds.

In this lesson you will examine how **Filesystem & Navigation** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Adversaries often drop temporary scripts into world-writable directories like `/tmp` or `/var/tmp` where any user can write.
%% end

%% blueteam Blue Team · Defensive Engineering
Defenders monitor `/etc` for unexpected changes and mount `/tmp` with `noexec` where possible.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ls -l
```

Now run the live Python example below to see how security engineers automate this check:

```python run
paths = ["/etc/passwd", "/var/log/auth.log", "/tmp/cache"]
for p in paths:
    print(p.split("/")[1], "->", p)
```

%% question q-filesystem-and-navigation-check | choice
Which defensive principle best applies to **Filesystem & Navigation**?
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

%% exercise ex-log-path | Extract log directory
Print the parent directory of `/var/log/auth.log` (i.e. `/var/log`).
%% starter
path = "/var/log/auth.log"
# Print the directory part without the filename
%% solution
path = "/var/log/auth.log"
print(path.rsplit("/", 1)[0])
%% tests
expect_output("/var/log")
check(calls("print"), "prints the directory")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Explore the Linux directory hierarchy where logs, configs, and binaries live.
- **Red Team view:** Adversaries often drop temporary scripts into world-writable directories like `/tmp` or `/var/tmp` where any user can write.
- **Blue Team view:** Defenders monitor `/etc` for unexpected changes and mount `/tmp` with `noexec` where possible.
- Automated verification in Python turns manual security checks into repeatable controls.
