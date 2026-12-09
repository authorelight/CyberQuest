---
title: Processes & Services
---
Commands like `ps aux` and `ss -tuln` show what programs are running and which network ports they listen on. A service bound to `127.0.0.1` is local-only; `0.0.0.0` exposes it to all network interfaces.

In this lesson you will examine how **Processes & Services** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Unexpected listeners on `0.0.0.0` or services running as `root` unnecessarily increase post-compromise impact.
%% end

%% blueteam Blue Team · Defensive Engineering
Bind internal databases like PostgreSQL or Redis to `127.0.0.1` and run web services under dedicated low-privilege accounts.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
ls -l
```

Now run the live Python example below to see how security engineers automate this check:

```python run
sockets = [("sshd", "0.0.0.0:22"), ("postgres", "127.0.0.1:5432")]
for svc, addr in sockets:
    print(svc, "LOCAL" if addr.startswith("127.") else "EXPOSED")
```

%% question q-processes-and-services-check | choice
Which defensive principle best applies to **Processes & Services**?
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

%% exercise ex-local-only | Check localhost binding
Print `OK` if `bind_addr` starts with `127.0.0.1`, else `EXPOSED`.
%% starter
bind_addr = "127.0.0.1:5432"
# Check if bound to localhost
%% solution
bind_addr = "127.0.0.1:5432"
print("OK" if bind_addr.startswith("127.0.0.1") else "EXPOSED")
%% tests
expect_output("OK")
check(calls("startswith"), "checks prefix with startswith()")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Inspect running daemons and listening sockets to verify host hygiene.
- **Red Team view:** Unexpected listeners on `0.0.0.0` or services running as `root` unnecessarily increase post-compromise impact.
- **Blue Team view:** Bind internal databases like PostgreSQL or Redis to `127.0.0.1` and run web services under dedicated low-privilege accounts.
- Automated verification in Python turns manual security checks into repeatable controls.
