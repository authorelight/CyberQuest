---
title: "Patching Without Breaking the Shop"
---
In Module 8 you found web01's four waiting security updates and decided what to fix first and by when. This lesson is the other half: installing updates on a live server without breaking the shop, making sure the new code is really running, and keeping a record that shows if anything quietly changes back. It ends the module with the habit that holds all the others together: a **baseline** you check against every week.

## What is waiting, and for how long

```shell sim label="Web server" host="web01"
apt list --upgradable
```

```python run
APT = """Listing... Done
nginx/jammy-updates,jammy-security 1.18.0-6ubuntu14.6 amd64 [upgradable from: 1.18.0-6ubuntu14.4]
openssh-server/jammy-updates,jammy-security 1:8.9p1-3ubuntu0.10 amd64 [upgradable from: 1:8.9p1-3ubuntu0.1]
openssl/jammy-updates,jammy-security 3.0.2-0ubuntu1.15 amd64 [upgradable from: 3.0.2-0ubuntu1.10]
sudo/jammy-updates,jammy-security 1.9.9-1ubuntu2.4 amd64 [upgradable from: 1.9.9-1ubuntu2.1]"""

for line in APT.splitlines()[1:]:
    words = line.split()
    package = words[0].split("/")[0]
    print(f"{package:15} {words[-1].rstrip(']'):22} -> {words[1]}")
```

`splitlines()[1:]` skips the first line, `Listing... Done`. The package name is the part before the `/`, the new version is the second word and the installed one is the last word, without its `]`.

Ubuntu published the SSH fix on 1 July 2024, in its security notice USN-6859-1. How long has web01 been without it?

```python run
from datetime import date

published = date(2024, 7, 1)
today = date(2026, 3, 12)
print((today - published).days, "days")
```

Subtracting one `date` from another gives a length of time, and `.days` is that length in whole days.

Ubuntu servers normally install security updates by themselves, every day, with a tool called **unattended-upgrades**. Six hundred days of waiting means it was switched off on web01 or has been failing without anyone noticing. Its log, in `/var/log/unattended-upgrades/`, would say which, and checking that log belongs in the weekly routine.

## Staging first

```shell sim label="Analyst workstation"
nmap -sV -p 22 shop.tundemart.internal staging.tundemart.internal
```

Staging already runs `3ubuntu0.10`; the shop does not. Somebody updated the copy and never did the real server: the update itself was fine, but there was no checklist to carry it through. Testing on staging first is the right idea, as long as the plan names the second step too.

The patch cycle Chidi will follow:

1. **Read** what each update changes: its Ubuntu Security Notice, or `apt changelog PACKAGE`.
2. **Test** on staging: install, restart, and use the shop as a customer would.
3. **Schedule** a quiet time for the shop, agreed with Zainab, and tell the team.
4. **Prepare a way back**: a backup or snapshot of the server, taken right before.
5. **Apply**: `sudo apt update` refreshes the list of updates, then `sudo apt upgrade` installs them, or `sudo apt install --only-upgrade openssh-server` installs one.
6. **Restart** what still runs the old code (next section).
7. **Check**: nothing left in `apt list --upgradable`, the new version in `nmap -sV`, services running, the shop working.
8. **Record** what was done, when and by whom.

A package can also be **held**, with `sudo apt-mark hold PACKAGE`, to keep it at its current version on purpose, for example while a problem with the new one is fixed. Holds are useful, and they are often forgotten, so list them with `apt-mark showhold` whenever you check updates.

## Old code keeps running

Installing an update replaces files on disk. A program that is already running keeps the old code in memory until it restarts, so an OpenSSL update does nothing for nginx until nginx restarts. Ubuntu's `needrestart` tool lists the services that need it after each upgrade; a new kernel needs a reboot, and Ubuntu creates the file `/var/run/reboot-required` to say so.

```python run
USES = {
    "sshd": {"openssh-server", "openssl"},
    "nginx": {"nginx", "openssl"},
    "mysqld": {"mysql-server", "openssl"},
    "cron": {"cron"},
}
upgraded = {"nginx", "openssh-server", "openssl", "sudo"}

restart = sorted(program for program, packages in USES.items() if packages & upgraded)
print("restart:", restart)
print("no restart needed:", sorted(set(USES) - set(restart)))
```

`packages & upgraded` is the **intersection** of two sets, the packages in both; an empty set counts as false. This map is simplified, but the real ones look the same: sshd, nginx and MySQL all load OpenSSL's code.

`sudo` is not on the list because it is not a running service: every `sudo` command starts a fresh copy, so its update takes effect the moment it is installed.

%% redteam The window after the notice
When a security notice comes out, attackers read it too, and compare the old and new code to see exactly what was fixed. The days between the notice and your patch are when an exploit is most likely to appear. That is why updates for internet-facing services are applied within days, and why an unpatched server six hundred days later is a gift.
%% end

## Checking that it worked

Here is the check, run on what the server should show after Chidi's patch run:

```python run
apt_after = ["Listing... Done"]
banner_after = "OpenSSH 8.9p1 Ubuntu 3ubuntu0.10 (Ubuntu Linux; protocol 2.0)"
running = {"sshd", "nginx", "mysqld", "cron"}

checks = {
    "no updates waiting": len(apt_after) == 1,
    "SSH reports the fixed version": "3ubuntu0.10" in banner_after,
    "services back up": {"sshd", "nginx"} <= running,
}
for name, passed in checks.items():
    print("PASS" if passed else "FAIL", name)
```

`{"sshd", "nginx"} <= running` asks whether the first set is contained in the second: are both services among the running ones?

## A baseline: proving it stays fixed

In Module 8's re-test, port 8080 was open again: the forgotten server came back after a restart. Fixes drift. A **baseline** is a written record of how the server should be, and the weekly check compares the real server with it. Files are recorded by their hash, from Module 6, so any change to them shows:

```python run
import hashlib

def short_hash(text):
    return hashlib.sha256(text.encode()).hexdigest()[:12]

today = "PermitRootLogin yes\nPasswordAuthentication yes\nMaxAuthTries 6\n"
planned = "PermitRootLogin no\nPasswordAuthentication no\nMaxAuthTries 3\n"
print("today:  ", short_hash(today))
print("planned:", short_hash(planned))
print("one character changed:", short_hash(planned.replace("3", "4")))
```

`hexdigest()[:12]` keeps the first 12 characters of the hash, enough to tell files apart by eye. Change one character and the hash is completely different, so a hash in the baseline catches any edit.

Put together, the baseline for web01 after this module might be:

```python run
baseline = {
    "listening": [22, 80, 443],
    "suid extra": [],
    "sshd_config": "22793edd53f5",
    "crontab jobs": 2,
    "updates waiting": 0,
}
next_week = dict(baseline, listening=[22, 80, 443, 8080])

for key, expected in baseline.items():
    if next_week.get(key) != expected:
        print(f"DRIFT {key}: expected {expected}, found {next_week.get(key)}")
```

`dict(baseline, listening=...)` copies the baseline and changes one value, which is a quick way to make test data. The comparison finds the one difference: something is listening on 8080 again, and the weekly check says so on the day it happens, not at the next assessment.

%% blueteam Configuration as code
Bigger teams go one step further: they describe each server's settings in files kept under version control, and a tool such as Ansible applies them. Then the baseline **is** the settings, every change is reviewed before it happens, and a drifted server is put back by running the tool again. TundeMart does not need that yet, but a weekly check against a written baseline is the same idea at a size one person can keep up.
%% end

%% question q-patch-running | choice
OpenSSL was upgraded at 10:00, but nginx has not restarted since 08:00. What is nginx using?
%% choice correct
The old OpenSSL code, still in its memory, until it restarts
%% choice
The new OpenSSL code, because the files on disk were replaced
%% choice
No OpenSSL at all, so HTTPS has stopped working
%% choice
Whichever version the next visitor's browser asks for
%% explain
A running program keeps the code it loaded when it started. The update replaced the files on disk, but nginx only reads them again when it restarts, which is why `needrestart` exists.
%% end

%% question q-patch-days | predict
What does this print?

```python
from datetime import date
print((date(2026, 3, 12) - date(2026, 3, 1)).days)
```
%% answer
11
%% explain
Subtracting two dates gives the time between them, and `.days` is that time in whole days: from 1 March to 12 March is 11 days.
%% end

%% question q-patch-safe | multi
Which of these belong in a safe patch run on the shop server?
%% choice correct
Install and test the update on staging first
%% choice correct
Take a backup or snapshot beforehand
%% choice correct
Restart the services that use the updated code, then check they are running
%% choice
Switch off automatic security updates so nothing changes without warning
%% choice
Patch during the Saturday morning rush, when Chidi is sure to be at work
%% explain
Testing first, a way back and a restart with a check are the core of a safe patch. Automatic security updates are what kept other servers patched while web01 fell 600 days behind, so keep them on; and a quiet time, agreed with Zainab, is safer than the busiest hour of the week.
%% end

## Your turn

%% exercise ex-patch-list | Read the waiting list
Write `upgradable(lines)`. Each line is from `apt list --upgradable`, such as `sudo/jammy-updates,jammy-security 1.9.9-1ubuntu2.4 amd64 [upgradable from: 1.9.9-1ubuntu2.1]`. Skip any line without `[upgradable from:`. Return a dictionary from each package name to a pair `(installed, new)`.
%% starter
def upgradable(lines):
    found = {}
    for line in lines:
        if "[upgradable from:" not in line:
            continue
        words = line.split()
        # The name is before the "/"; new is words[1]; installed is the last word
    return found
%% solution
def upgradable(lines):
    found = {}
    for line in lines:
        if "[upgradable from:" not in line:
            continue
        words = line.split()
        found[words[0].split("/")[0]] = (words[-1].rstrip("]"), words[1])
    return found
%% tests
APT = ["Listing... Done",
       "nginx/jammy-updates,jammy-security 1.18.0-6ubuntu14.6 amd64 [upgradable from: 1.18.0-6ubuntu14.4]",
       "openssh-server/jammy-updates,jammy-security 1:8.9p1-3ubuntu0.10 amd64 [upgradable from: 1:8.9p1-3ubuntu0.1]",
       "sudo/jammy-updates,jammy-security 1.9.9-1ubuntu2.4 amd64 [upgradable from: 1.9.9-1ubuntu2.1]"]
expect(upgradable(APT), {"nginx": ("1.18.0-6ubuntu14.4", "1.18.0-6ubuntu14.6"), "openssh-server": ("1:8.9p1-3ubuntu0.1", "1:8.9p1-3ubuntu0.10"), "sudo": ("1.9.9-1ubuntu2.1", "1.9.9-1ubuntu2.4")}, "web01")
expect(upgradable(["Listing... Done"]), {}, "nothing waiting")
expect(upgradable([]), {}, "no output at all")
%% hint
`words[0].split("/")[0]` is the package name. The new version is `words[1]` and the installed one is `words[-1]` without its `]`.
%% hint
`found[name] = (words[-1].rstrip("]"), words[1])` stores the pair in the order the exercise asks: installed first, then new.
%% end

%% exercise ex-patch-restart | What must restart?
Write `needs_restart(uses, upgraded)`. `uses` maps each running program to the set of packages whose code it loads; `upgraded` is a set of packages that have been updated. Return a sorted list of the programs that load at least one upgraded package.
%% starter
def needs_restart(uses, upgraded):
    # A program needs a restart if its packages and upgraded overlap
    pass
%% solution
def needs_restart(uses, upgraded):
    return sorted(program for program, packages in uses.items() if packages & upgraded)
%% tests
USES = {"sshd": {"openssh-server", "openssl"}, "nginx": {"nginx", "openssl"}, "mysqld": {"mysql-server", "openssl"}, "cron": {"cron"}}
expect(needs_restart(USES, {"openssl"}), ["mysqld", "nginx", "sshd"], "an OpenSSL update")
expect(needs_restart(USES, {"sudo"}), [], "sudo is not a running service")
expect(needs_restart(USES, {"nginx", "cron"}), ["cron", "nginx"], "two separate updates")
expect(needs_restart({}, {"openssl"}), [], "nothing running")
%% hint
`packages & upgraded` is the set of packages in both; it is empty, and so counts as false, when nothing overlaps.
%% hint
`sorted(program for program, packages in uses.items() if packages & upgraded)` builds and sorts the list in one line.
%% end

%% exercise ex-patch-drift | Challenge: report the drift
Write `drift(baseline, current)`. Both are dictionaries. Return a sorted list of strings describing every difference:

- a key in both with different values: `"listening: expected [22, 80, 443], found [22, 80, 443, 8080]"`
- a key only in `baseline`: `"missing: crontab jobs"`
- a key only in `current`: `"new: suid extra"`
%% starter
def drift(baseline, current):
    found = []
    for key, expected in baseline.items():
        # Missing, or different?
        pass
    for key in current:
        # New?
        pass
    return sorted(found)
%% solution
def drift(baseline, current):
    found = []
    for key, expected in baseline.items():
        if key not in current:
            found.append(f"missing: {key}")
        elif current[key] != expected:
            found.append(f"{key}: expected {expected}, found {current[key]}")
    for key in current:
        if key not in baseline:
            found.append(f"new: {key}")
    return sorted(found)
%% tests
BASE = {"listening": [22, 80, 443], "updates waiting": 0, "crontab jobs": 2}
expect(drift(BASE, dict(BASE)), [], "nothing changed")
expect(drift(BASE, dict(BASE, listening=[22, 80, 443, 8080])), ["listening: expected [22, 80, 443], found [22, 80, 443, 8080]"], "8080 is back")
expect(drift(BASE, {"listening": [22, 80, 443], "updates waiting": 3}), ["missing: crontab jobs", "updates waiting: expected 0, found 3"], "missing and different")
expect(drift({}, {"suid extra": ["/opt/tools/logviewer"]}), ["new: suid extra"], "a new key")
%% hint
For each baseline key, check `if key not in current` first, then `elif current[key] != expected`. A second loop over `current` finds the keys the baseline does not have.
%% hint
Write each line with an f-string, such as `f"{key}: expected {expected}, found {current[key]}"`, and return `sorted(found)`.
%% end

## What you learned

- `apt list --upgradable` shows what is waiting; Ubuntu's automatic security updates should keep it short, so a long wait means they are off or failing.
- Patch in a cycle: read, test on staging, schedule, prepare a way back, apply, restart, check, record.
- Running programs keep old code until they restart: use `needrestart`, and reboot when `/var/run/reboot-required` says so.
- Holds keep a package back on purpose; list them so none is forgotten.
- A **baseline**, with hashes for important files, turns "we fixed it" into a weekly check that catches drift.
