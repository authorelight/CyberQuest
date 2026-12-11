---
title: Baseline Verifier
engine: judge
---
Welcome to **Baseline Verifier**, where you write the checks that prove web01 has been hardened, and that it stays that way. Each level is one check from the module: reading permission letters, turning them into the numbers `chmod` uses, planning a patch run, finding who could become root, working out which SSH settings really apply, reporting open doors, auditing scheduled jobs and, last, the weekly check against a baseline. Your program is tested on several inputs, some of them hidden and full of tricks, so make it work in general and not only for the examples.

%% level l1 | SUID, writable or both?
Read one line: a file's permission letters, such as `-rwsr-xr-x`. Print `SUID` if the owner's run letter (the fourth character) is `s` or `S`, `WORLD-WRITABLE` if everyone else's write letter (the ninth character) is `w`, `BOTH` if both are true, and `OK` otherwise. Ignore spaces around the letters.
%% config
mode: io
par: 3
%% in logviewer
-rwsr-xr-x
%% out
SUID
%% in backup.sh
-rwxrwxrwx
%% out
WORLD-WRITABLE
%% in hidden Both at once
-rwsrwxrwx
%% out
BOTH
%% in hidden An ordinary file
-rw-r--r--
%% out
OK
%% in hidden The group may write, everyone else may not
-rw-rw-r--
%% out
OK
%% in hidden A capital S still means the bit is set
-rwSr--r--
%% out
SUID
%% in hidden An s in the group's place is setgid, not setuid
-rwxr-sr-x
%% out
OK
%% in hidden The /tmp folder
drwxrwxrwt
%% out
WORLD-WRITABLE
%% in hidden Spaces around the letters
   -rwsr-xr-x  
%% out
SUID
%% starter
perms = input().strip()
# Check perms[3] and perms[8]
%% solution
perms = input().strip()
suid, world = perms[3] in "sS", perms[8] == "w"
print("BOTH" if suid and world else "SUID" if suid else "WORLD-WRITABLE" if world else "OK")
%% hint
`perms[3] in "sS"` tells you about the setuid bit and `perms[8] == "w"` about everyone's write letter. Work both out first.
%% hint
Check `BOTH` first, because a file with both would otherwise stop at the first single answer that fits.
%% end

%% level l2 | Letters to numbers
Read one line of permission letters and print the three digits `chmod` uses, such as `750`. For each group of three letters, `r` is worth 4, `w` 2 and the run letter 1. The special run letters `s` and `t` count as run; `S` and `T` do not. Ignore spaces around the letters.
%% config
mode: io
par: 5
%% in A private script
-rwxr-x---
%% out
750
%% in backup.sh today
-rwxrwxrwx
%% out
777
%% in hidden The backup file
-rw-------
%% out
600
%% in hidden logviewer
-rwsr-xr-x
%% out
755
%% in hidden The /tmp folder
drwxrwxrwt
%% out
777
%% in hidden A capital S does not run
-rwSr--r--
%% out
644
%% in hidden No permissions at all
----------
%% out
000
%% in hidden A capital T does not run either
drwxr-x--T
%% out
750
%% starter
perms = input().strip()
digits = ""
# Add one digit for each group of three letters
print(digits)
%% solution
perms = input().strip()
digits = ""
for i in (1, 4, 7):
    digits += str((perms[i] == "r") * 4 + (perms[i + 1] == "w") * 2 + (perms[i + 2] not in "-ST"))
print(digits)
%% hint
The three groups start at positions 1, 4 and 7. In each, the letters are `perms[i]`, `perms[i + 1]` and `perms[i + 2]`.
%% hint
`True` counts as 1, so `(perms[i] == "r") * 4` is 4 or 0. The run letter counts when it is **not** one of `-`, `S` or `T`.
%% end

%% level l3 | Plan the patch run
Write `patch_plan(apt_lines, uses)`. `apt_lines` is the output of `apt list --upgradable`; only lines containing `[upgradable from:` are updates, and each package's name is the text before the first `/`. `uses` maps each running program to the set of packages whose code it loads. Return a dictionary with two sorted lists: `"upgrade"`, the packages to update, and `"restart"`, the programs that load at least one of them. `APT` and `USES` hold web01's.
%% config
mode: function
function: patch_plan
par: 4
%% prelude
APT = ["Listing... Done",
       "nginx/jammy-updates,jammy-security 1.18.0-6ubuntu14.6 amd64 [upgradable from: 1.18.0-6ubuntu14.4]",
       "openssh-server/jammy-updates,jammy-security 1:8.9p1-3ubuntu0.10 amd64 [upgradable from: 1:8.9p1-3ubuntu0.1]",
       "openssl/jammy-updates,jammy-security 3.0.2-0ubuntu1.15 amd64 [upgradable from: 3.0.2-0ubuntu1.10]",
       "sudo/jammy-updates,jammy-security 1.9.9-1ubuntu2.4 amd64 [upgradable from: 1.9.9-1ubuntu2.1]"]
USES = {"sshd": {"openssh-server", "openssl"}, "nginx": {"nginx", "openssl"},
        "mysqld": {"mysql-server", "openssl"}, "cron": {"cron"}}
%% call web01's four updates
patch_plan(APT, USES)
%% returns
{"upgrade": ["nginx", "openssh-server", "openssl", "sudo"], "restart": ["mysqld", "nginx", "sshd"]}
%% call Only sudo waiting
patch_plan([APT[0], APT[4]], USES)
%% returns
{"upgrade": ["sudo"], "restart": []}
%% call hidden Nothing waiting
patch_plan(["Listing... Done"], USES)
%% returns
{"upgrade": [], "restart": []}
%% call hidden No programs listed
patch_plan(APT, {})
%% returns
{"upgrade": ["nginx", "openssh-server", "openssl", "sudo"], "restart": []}
%% call hidden Library names with numbers and plus signs
patch_plan(["libssl3/jammy-updates,jammy-security 3.0.2-0ubuntu1.15 amd64 [upgradable from: 3.0.2-0ubuntu1.10]", "g++-12/jammy-updates 12.3.0-1ubuntu1~22.04 amd64 [upgradable from: 12.1.0-2ubuntu1~22.04]"], {"nginx": {"libssl3"}, "cron": {"cron"}})
%% returns
{"upgrade": ["g++-12", "libssl3"], "restart": ["nginx"]}
%% call hidden A program that loads nothing upgraded
patch_plan([APT[1]], {"sshd": {"openssh-server", "openssl"}})
%% returns
{"upgrade": ["nginx"], "restart": []}
%% starter
def patch_plan(apt_lines, uses):
    upgraded = set()
    # Collect the package names, then the programs that load them
    return {"upgrade": sorted(upgraded), "restart": []}
%% solution
def patch_plan(apt_lines, uses):
    upgraded = {line.split("/")[0] for line in apt_lines if "[upgradable from:" in line}
    restart = [program for program, packages in uses.items() if packages & upgraded]
    return {"upgrade": sorted(upgraded), "restart": sorted(restart)}
%% hint
`line.split("/")[0]` is the package name. A set comprehension, `{... for line in apt_lines if ...}`, collects them without repeats.
%% hint
`packages & upgraded` is the set of packages in both, and an empty set counts as false, so it can go straight into the `if` of a list comprehension.
%% end

%% level l4 | Who could become root?
Write `root_capable(passwd_text, group_text)`. Return a sorted list of the accounts that can log in (their shell, the last field of `/etc/passwd`, does not end in `nologin` or `false`) **and** either have user number `0` (the third field) or are members of the `sudo`, `admin` or `wheel` group. In `/etc/group`, the last field lists a group's members, separated by commas, and may be empty. `PASSWD` and `GROUP` hold web01's files.
%% config
mode: function
function: root_capable
par: 12
%% prelude
PASSWD = """root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin
backup:x:34:34:backup:/var/backups:/usr/sbin/nologin
syslog:x:104:110::/home/syslog:/usr/sbin/nologin
mysql:x:112:118:MySQL Server,,,:/nonexistent:/bin/false
chidi:x:1000:1000:Chidi Okafor,,,:/home/chidi:/bin/bash
analyst:x:1001:1001:CyberQuest analyst,,,:/home/analyst:/bin/bash
emeka:x:1002:1002:Emeka Eze (left Jan 2026),,,:/home/emeka:/bin/bash"""
GROUP = """root:x:0:
adm:x:4:syslog,analyst
www-data:x:33:
sudo:x:27:chidi
shadow:x:42:
chidi:x:1000:
analyst:x:1001:
emeka:x:1002:"""
%% call web01 today
root_capable(PASSWD, GROUP)
%% returns
["chidi", "root"]
%% call A second account with user number 0
root_capable(PASSWD + "\nbackup2:x:0:0::/root:/bin/bash", GROUP)
%% returns
["backup2", "chidi", "root"]
%% call hidden A sudo member who cannot log in does not count
root_capable(PASSWD.replace("/home/chidi:/bin/bash", "/home/chidi:/usr/sbin/nologin"), GROUP)
%% returns
["root"]
%% call hidden wheel and admin count too
root_capable(PASSWD, GROUP + "\nwheel:x:10:analyst\nadmin:x:11:emeka")
%% returns
["analyst", "chidi", "emeka", "root"]
%% call hidden adm is not admin
root_capable("analyst:x:1001:1001::/home/analyst:/bin/bash", "adm:x:4:analyst")
%% returns
[]
%% call hidden User number 0 with no shell
root_capable("toor:x:0:0::/root:/usr/sbin/nologin", "")
%% returns
[]
%% call hidden No groups file
root_capable(PASSWD, "")
%% returns
["root"]
%% call hidden Several sudo members
root_capable(PASSWD, GROUP.replace("sudo:x:27:chidi", "sudo:x:27:chidi,analyst"))
%% returns
["analyst", "chidi", "root"]
%% call hidden A /bin/false shell cannot log in either
root_capable(PASSWD, GROUP.replace("sudo:x:27:chidi", "sudo:x:27:chidi,mysql"))
%% returns
["chidi", "root"]
%% starter
def root_capable(passwd_text, group_text):
    admins = set()
    for line in group_text.splitlines():
        name, _, gid, members = line.split(":")
        # Collect the members of sudo, admin and wheel
    found = []
    # Accounts that can log in and have uid 0 or are admins
    return sorted(found)
%% solution
def root_capable(passwd_text, group_text):
    admins = set()
    for line in group_text.splitlines():
        name, _, gid, members = line.split(":")
        if name in ("sudo", "admin", "wheel") and members:
            admins.update(members.split(","))
    found = []
    for line in passwd_text.splitlines():
        fields = line.split(":")
        if not fields[-1].endswith(("nologin", "false")) and (fields[2] == "0" or fields[0] in admins):
            found.append(fields[0])
    return sorted(found)
%% hint
`admins.update(members.split(","))` adds every member of a group to the set at once. Check that `members` is not empty first, or you add an empty name.
%% hint
For each passwd line, keep `fields[0]` when the shell allows login **and** (`fields[2] == "0"` **or** the name is in `admins`). Compare the user number as text, `"0"`.
%% end

%% level l5 | What will SSH really use?
Write `ssh_problems(texts)`. `texts` is a list of SSH settings files in the order the server reads them. As in SSH, the **first** value of a setting wins, names ignore capitals, and blank lines and lines starting with `#` are skipped. A setting that no file mentions takes OpenSSH's default: `PermitRootLogin prohibit-password`, `PasswordAuthentication yes`, `MaxAuthTries 6`, `X11Forwarding no`.

Return a sorted list of the names, written as here, of the settings that fail web01's baseline: `PermitRootLogin`, `PasswordAuthentication` and `X11Forwarding` must be `no` (in any capitals), and `MaxAuthTries` must be at most 3. `WEB01_SSHD` holds today's file, `PLAN` the hardening file from Lesson 2 and `CLOUD` a cloud provider's file.
%% config
mode: function
function: ssh_problems
par: 13
%% prelude
WEB01_SSHD = """# TundeMart web01: SSH server settings
Port 22
PermitRootLogin yes
PasswordAuthentication yes
PubkeyAuthentication yes
MaxAuthTries 6
X11Forwarding yes
AllowUsers chidi analyst emeka
"""
PLAN = """# /etc/ssh/sshd_config.d/10-tundemart.conf
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 30
X11Forwarding no
AllowUsers chidi analyst
"""
CLOUD = "PasswordAuthentication yes\n"
%% call web01 today
ssh_problems([WEB01_SSHD])
%% returns
["MaxAuthTries", "PasswordAuthentication", "PermitRootLogin", "X11Forwarding"]
%% call The plan, read first
ssh_problems([PLAN, WEB01_SSHD])
%% returns
[]
%% call hidden A cloud file read before the plan undoes one setting
ssh_problems([CLOUD, PLAN, WEB01_SSHD])
%% returns
["PasswordAuthentication"]
%% call hidden The plan read last changes nothing
ssh_problems([WEB01_SSHD, PLAN])
%% returns
["MaxAuthTries", "PasswordAuthentication", "PermitRootLogin", "X11Forwarding"]
%% call hidden Nothing set: OpenSSH's defaults
ssh_problems([""])
%% returns
["MaxAuthTries", "PasswordAuthentication", "PermitRootLogin"]
%% call hidden Capitals in names and values
ssh_problems(["permitrootlogin No\nPASSWORDAUTHENTICATION no\nmaxauthtries 2"])
%% returns
[]
%% call hidden Three tries are allowed, four are not
ssh_problems(["PermitRootLogin no\nPasswordAuthentication no\nMaxAuthTries 4"])
%% returns
["MaxAuthTries"]
%% call hidden Ten tries is more than three
ssh_problems(["PermitRootLogin no\nPasswordAuthentication no\nMaxAuthTries 10"])
%% returns
["MaxAuthTries"]
%% call hidden Comments and blank lines
ssh_problems(["# PermitRootLogin no\n\n   \nPermitRootLogin yes"])
%% returns
["MaxAuthTries", "PasswordAuthentication", "PermitRootLogin"]
%% call hidden prohibit-password is not no
ssh_problems(["PermitRootLogin prohibit-password\nPasswordAuthentication no\nMaxAuthTries 3"])
%% returns
["PermitRootLogin"]
%% starter
DEFAULTS = "PermitRootLogin prohibit-password\nPasswordAuthentication yes\nMaxAuthTries 6\nX11Forwarding no"

def ssh_problems(texts):
    settings = {}
    # Read texts, then DEFAULTS last: the first value wins
    problems = []
    return sorted(problems)
%% solution
DEFAULTS = "PermitRootLogin prohibit-password\nPasswordAuthentication yes\nMaxAuthTries 6\nX11Forwarding no"

def ssh_problems(texts):
    settings = {}
    for text in texts + [DEFAULTS]:
        for line in text.splitlines():
            line = line.strip()
            if line and not line.startswith("#"):
                key, value = line.split(maxsplit=1)
                settings.setdefault(key.lower(), value.lower())
    problems = [name for name in ("PermitRootLogin", "PasswordAuthentication", "X11Forwarding") if settings[name.lower()] != "no"]
    if int(settings["maxauthtries"]) > 3:
        problems.append("MaxAuthTries")
    return sorted(problems)
%% hint
Read the defaults as one more file, after all the others: `for text in texts + [DEFAULTS]:`. Because the first value wins, a default only fills a gap.
%% hint
`settings.setdefault(key.lower(), value.lower())` keeps the first value of each setting. Then compare three settings with `"no"`, and `int(settings["maxauthtries"])` with 3.
%% end

%% level l6 | Open doors
Write `door_report(ss_lines, firewall)`. In each `ss -tln` line, the fifth word is the local address and port, such as `0.0.0.0:3306` or `[::]:22`; split it at the **last** colon. A listener is local if its address starts with `127.` or is `[::1]`; any other address can be reached from outside. `firewall` is a set of ports the firewall allows in. Return a dictionary from each port, as a number, to:

- `"open"` if some listener on it can be reached from outside and the firewall allows the port
- `"firewall only"` if some listener can be reached from outside but the firewall blocks the port
- `"local"` if every listener on it is local

`SS` holds web01's listeners today and `SS_AFTER` the plan's.
%% config
mode: function
function: door_report
par: 16
%% prelude
SS = ["tcp LISTEN 0 128 0.0.0.0:22 0.0.0.0:*", "tcp LISTEN 0 511 0.0.0.0:80 0.0.0.0:*",
      "tcp LISTEN 0 511 0.0.0.0:443 0.0.0.0:*", "tcp LISTEN 0 151 0.0.0.0:3306 0.0.0.0:*",
      "tcp LISTEN 0 5 0.0.0.0:8080 0.0.0.0:*", "tcp LISTEN 0 100 127.0.0.1:25 0.0.0.0:*"]
SS_AFTER = ["tcp LISTEN 0 128 0.0.0.0:22 0.0.0.0:*", "tcp LISTEN 0 511 0.0.0.0:80 0.0.0.0:*",
            "tcp LISTEN 0 511 0.0.0.0:443 0.0.0.0:*", "tcp LISTEN 0 151 127.0.0.1:3306 0.0.0.0:*",
            "tcp LISTEN 0 100 127.0.0.1:25 0.0.0.0:*"]
%% call Before Module 12
door_report(SS, {22, 80, 443, 3306, 8080})
%% returns
{22: "open", 80: "open", 443: "open", 3306: "open", 8080: "open", 25: "local"}
%% call After Module 12's firewall change
door_report(SS, {22, 80, 443})
%% returns
{22: "open", 80: "open", 443: "open", 3306: "firewall only", 8080: "firewall only", 25: "local"}
%% call hidden After this module's fixes
door_report(SS_AFTER, {22, 80, 443})
%% returns
{22: "open", 80: "open", 443: "open", 3306: "local", 25: "local"}
%% call hidden Local on IPv4 but open on IPv6
door_report(["tcp LISTEN 0 151 127.0.0.1:3306 0.0.0.0:*", "tcp LISTEN 0 151 [::]:3306 [::]:*"], set())
%% returns
{3306: "firewall only"}
%% call hidden Open on IPv6, listed before the local one
door_report(["tcp LISTEN 0 151 [::]:3306 [::]:*", "tcp LISTEN 0 151 127.0.0.1:3306 0.0.0.0:*"], {3306})
%% returns
{3306: "open"}
%% call hidden One office address can still be reached
door_report(["tcp LISTEN 0 5 10.10.0.21:8080 0.0.0.0:*"], {8080})
%% returns
{8080: "open"}
%% call hidden IPv6 loopback
door_report(["tcp LISTEN 0 5 [::1]:631 [::]:*"], {631})
%% returns
{631: "local"}
%% call hidden The whole 127 range is local
door_report(["tcp LISTEN 0 4096 127.0.0.53:53 0.0.0.0:*"], {53})
%% returns
{53: "local"}
%% call hidden Nothing listening
door_report([], {22})
%% returns
{}
%% starter
def door_report(ss_lines, firewall):
    reachable = {}
    for line in ss_lines:
        address, port = line.split()[4].rsplit(":", 1)
        # Remember, for each port, whether any listener can be reached from outside
    report = {}
    return report
%% solution
def door_report(ss_lines, firewall):
    reachable = {}
    for line in ss_lines:
        address, port = line.split()[4].rsplit(":", 1)
        port = int(port)
        local = address.startswith("127.") or address == "[::1]"
        reachable[port] = reachable.get(port, False) or not local
    report = {}
    for port, outside in reachable.items():
        if not outside:
            report[port] = "local"
        elif port in firewall:
            report[port] = "open"
        else:
            report[port] = "firewall only"
    return report
%% hint
Keep one `True` or `False` per port: `reachable[port] = reachable.get(port, False) or not local`. Once any listener on the port can be reached, it stays `True`.
%% hint
Then go through `reachable.items()`: not reachable is `"local"`; reachable and in `firewall` is `"open"`; otherwise `"firewall only"`.
%% end

%% level l7 | Risky jobs
Write `cron_audit(crontab, files)`. Skip blank lines and lines starting with `#`. In each job line, the sixth word is the account and the seventh the command. `files` maps a script's path to a pair `(owner, perms)`; commands not in `files` are checked for the first reason only. A job is risky for each of these reasons, in this order:

- `in /tmp`: the command starts with `/tmp/`
- `writable by everyone`: the ninth permission letter is `w`
- `owned by OWNER`: the script's owner is neither `root` nor the job's account

Return a list, in crontab order, with one string per risky job, such as `"www-data /tmp/.cache/update.sh: in /tmp, writable by everyone, owned by chidi"`. `CRON` and `FILES` hold web01's today.
%% config
mode: function
function: cron_audit
par: 18
%% prelude
CRON = """# /etc/crontab: system-wide jobs
# m  h  dom mon dow  user      command
17   *  *   *   *    root      cd / && run-parts --report /etc/cron.hourly
30   2  *   *   *    root      /usr/local/bin/backup.sh
*/5  *  *   *   *    www-data  /tmp/.cache/update.sh
"""
FILES = {"/usr/local/bin/backup.sh": ("root", "-rwxrwxrwx"), "/tmp/.cache/update.sh": ("chidi", "-rwxrwxrwx")}
FIXED_CRON = CRON.replace("/tmp/.cache/update.sh", "/usr/local/sbin/clean-cache")
FIXED_FILES = {"/usr/local/bin/backup.sh": ("root", "-rwx------"), "/usr/local/sbin/clean-cache": ("root", "-rwxr-xr-x")}
%% call web01 today
cron_audit(CRON, FILES)
%% returns
["root /usr/local/bin/backup.sh: writable by everyone", "www-data /tmp/.cache/update.sh: in /tmp, writable by everyone, owned by chidi"]
%% call After the fixes
cron_audit(FIXED_CRON, FIXED_FILES)
%% returns
[]
%% call hidden The job's own account may own its script
cron_audit("*/5 * * * * www-data /usr/local/sbin/clean-cache", {"/usr/local/sbin/clean-cache": ("www-data", "-rwxr-xr-x")})
%% returns
[]
%% call hidden Someone else's script
cron_audit("*/5 * * * * www-data /usr/local/sbin/clean-cache", {"/usr/local/sbin/clean-cache": ("chidi", "-rwxr-xr-x")})
%% returns
["www-data /usr/local/sbin/clean-cache: owned by chidi"]
%% call hidden A command with no file record
cron_audit("17 * * * * root cd / && run-parts --report /etc/cron.hourly", {})
%% returns
[]
%% call hidden In /tmp, even when tidy
cron_audit("0 3 * * * root /tmp/job.sh", {"/tmp/job.sh": ("root", "-rwx------")})
%% returns
["root /tmp/job.sh: in /tmp"]
%% call hidden In /tmp with no file record
cron_audit("0 3 * * * root /tmp/job.sh", {})
%% returns
["root /tmp/job.sh: in /tmp"]
%% call hidden Only comments and blank lines
cron_audit("# m h dom mon dow user command\n\n   \n", FILES)
%% returns
[]
%% starter
def cron_audit(crontab, files):
    found = []
    for line in crontab.splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        fields = line.split()
        user, command = fields[5], fields[6]
        reasons = []
        # Add the reasons that apply, in order
    return found
%% solution
def cron_audit(crontab, files):
    found = []
    for line in crontab.splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        fields = line.split()
        user, command = fields[5], fields[6]
        owner, perms = files.get(command, (user, "----------"))
        reasons = []
        if command.startswith("/tmp/"):
            reasons.append("in /tmp")
        if perms[8] == "w":
            reasons.append("writable by everyone")
        if owner not in ("root", user):
            reasons.append(f"owned by {owner}")
        if reasons:
            found.append(f"{user} {command}: {', '.join(reasons)}")
    return found
%% hint
`files.get(command, (user, "----------"))` gives a harmless default for commands with no record: owned by the job's own account, writable by nobody. Then all three checks can run on every job.
%% hint
Collect the reasons in a list, in the order given, and when there is at least one, add `f"{user} {command}: {', '.join(reasons)}"`.
%% end

%% level l8 | Boss: the weekly check
Write `weekly_check(baseline, current)`, which compares this week's server with its baseline. Both are dictionaries whose values are lists (such as listening ports), strings (such as a file's hash) or whole numbers (such as updates waiting). Return a sorted list of strings describing every difference:

- a key only in `baseline`: `"missing: crontab"`
- a key only in `current`: `"new: users with uid 0"`
- a list: one `"listening: added 8080"` for each item in `current` but not in `baseline`, and one `"listening: removed 443"` for each item the other way round; order inside a list does not matter
- a string that differs: `"sshd_config: changed"`
- a number that differs: `"updates waiting: 0 -> 4"`

`BASELINE` holds web01 after this module's fixes, and `THURSDAY` holds web01 as you found it.
%% config
mode: function
function: weekly_check
par: 16
%% prelude
UBUNTU_SUID = ["/usr/bin/chsh", "/usr/bin/gpasswd", "/usr/bin/mount", "/usr/bin/newgrp",
               "/usr/bin/passwd", "/usr/bin/su", "/usr/bin/sudo", "/usr/bin/umount"]
BASELINE = {"listening": [22, 80, 443], "suid": UBUNTU_SUID, "login accounts": ["analyst", "chidi", "root"],
            "sshd_config": "22793edd53f5", "crontab": "5f1d0c4a9e2b", "updates waiting": 0}
THURSDAY = {"listening": [22, 80, 443, 3306, 8080], "suid": ["/opt/tools/logviewer"] + UBUNTU_SUID,
            "login accounts": ["analyst", "chidi", "emeka", "root"], "sshd_config": "8bdc9dd88adb",
            "crontab": "c7e93b1f08d2", "updates waiting": 4}
%% call Thursday against the baseline
weekly_check(BASELINE, THURSDAY)
%% returns
["crontab: changed", "listening: added 3306", "listening: added 8080", "login accounts: added emeka", "sshd_config: changed", "suid: added /opt/tools/logviewer", "updates waiting: 0 -> 4"]
%% call Next week, all as planned
weekly_check(BASELINE, dict(BASELINE))
%% returns
[]
%% call hidden Port 8080 came back
weekly_check(BASELINE, dict(BASELINE, listening=[22, 80, 443, 8080]))
%% returns
["listening: added 8080"]
%% call hidden A port that should be open has gone
weekly_check(BASELINE, dict(BASELINE, listening=[22, 80]))
%% returns
["listening: removed 443"]
%% call hidden Order inside a list does not matter
weekly_check(BASELINE, dict(BASELINE, listening=[443, 80, 22]))
%% returns
[]
%% call hidden A missing key and a new one
weekly_check(BASELINE, dict({k: v for k, v in BASELINE.items() if k != "crontab"}, **{"users with uid 0": ["root"]}))
%% returns
["missing: crontab", "new: users with uid 0"]
%% call hidden More updates waiting
weekly_check(BASELINE, dict(BASELINE, **{"updates waiting": 2}))
%% returns
["updates waiting: 0 -> 2"]
%% call hidden Added and removed in one list
weekly_check(BASELINE, dict(BASELINE, **{"login accounts": ["chidi", "root", "zainab"]}))
%% returns
["login accounts: added zainab", "login accounts: removed analyst"]
%% call hidden An empty baseline
weekly_check({}, {"listening": [22]})
%% returns
["new: listening"]
%% starter
def weekly_check(baseline, current):
    found = []
    for key, expected in baseline.items():
        if key not in current:
            found.append(f"missing: {key}")
            continue
        now = current[key]
        # Compare lists, strings and numbers
    # Then the keys only in current
    return sorted(found)
%% solution
def weekly_check(baseline, current):
    found = []
    for key, expected in baseline.items():
        if key not in current:
            found.append(f"missing: {key}")
            continue
        now = current[key]
        if isinstance(expected, list):
            found += [f"{key}: added {item}" for item in now if item not in expected]
            found += [f"{key}: removed {item}" for item in expected if item not in now]
        elif isinstance(expected, str) and now != expected:
            found.append(f"{key}: changed")
        elif isinstance(expected, int) and now != expected:
            found.append(f"{key}: {expected} -> {now}")
    found += [f"new: {key}" for key in current if key not in baseline]
    return sorted(found)
%% hint
`isinstance(expected, list)` is `True` when the value is a list, and `isinstance(expected, str)` when it is a string, so you can treat each kind its own way.
%% hint
For a list, `[f"{key}: added {item}" for item in now if item not in expected]` gives the additions, and the same the other way round gives the removals. Finish with the keys of `current` that are not in `baseline`, then sort everything.
%% end
