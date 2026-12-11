---
title: "Least Privilege: Who Can Become Root?"
---
By Thursday afternoon the assessment has found most of what is wrong with the shop server. Tunde asks a question that sounds simple: "If someone gets into one account on that server, how far can they get?"

On Linux the answer is a question about **root**, the account that can do anything. Every way to become root is a door to the whole server. **Hardening** means closing the doors that nobody needs and narrowing the ones that stay open, so each person, program and scheduled job has only the power its job needs. That idea, **least privilege**, is the one from Module 11, now applied to a machine.

This module plans the fixes and the checks that prove them. Chidi will make the changes himself, and only once the incident response in Module 14 says the server can be touched: changing it now could destroy evidence and warn the attacker, who is still logged in. Your lab account can read most of the system but change nothing, which is itself least privilege.

## Every road to root

| Road | On web01 | Covered in |
| --- | --- | --- |
| Log in as root over SSH | `PermitRootLogin yes` | Lesson 2 |
| Be in the `sudo` group | `chidi` | this lesson |
| A narrower `sudo` rule | your account, for three commands | this lesson |
| A program that runs as root for anyone | one unusual one | this lesson |
| Change something root runs | `backup.sh`, writable by everyone | Module 2, Lesson 3 |
| An account that should not exist | `emeka` | Module 11 |

## Accounts that can log in

The last field of each line in `/etc/passwd` is the account's **shell**, the program that runs when it logs in. `/usr/sbin/nologin` and `/bin/false` refuse to give a prompt, which is right for accounts that only exist to run services.

```shell sim label="Web server" host="web01"
grep -v nologin /etc/passwd
```

`grep -v` shows the lines that do **not** match. Python can make the same list and say why each account matters:

```python run
PASSWD = """root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin
backup:x:34:34:backup:/var/backups:/usr/sbin/nologin
syslog:x:104:110::/home/syslog:/usr/sbin/nologin
mysql:x:112:118:MySQL Server,,,:/nonexistent:/bin/false
chidi:x:1000:1000:Chidi Okafor,,,:/home/chidi:/bin/bash
analyst:x:1001:1001:CyberQuest analyst,,,:/home/analyst:/bin/bash
emeka:x:1002:1002:Emeka Eze (left Jan 2026),,,:/home/emeka:/bin/bash"""

for line in PASSWD.splitlines():
    name, _, uid, _, about, home, shell = line.split(":")
    if not shell.endswith(("nologin", "false")):
        print(f"{name:8} uid {uid:5} {shell:10} {about}")
```

`line.split(":")` cuts the line into its seven fields, and `_` is the usual name for a value you do not need. `endswith()` accepts a tuple, so it checks both endings at once.

Four people-accounts can log in: root, Chidi, you, and Emeka, who left in January. User number `0` is what makes root powerful, not the name; a second account with uid `0` would be a second root, and is worth checking for.

## sudo: borrowed power

**sudo** lets an account run a command as root after proving who it is. Who may do what is written in `/etc/sudoers`, which only root can read, but you can still see two parts of the picture: members of the `sudo` group may run anything, and `sudo -l` lists your own rules.

```shell sim label="Web server" host="web01"
grep sudo /etc/group
id chidi
sudo -l
```

```python run
GROUP = """root:x:0:
adm:x:4:syslog,analyst
www-data:x:33:
sudo:x:27:chidi
shadow:x:42:
chidi:x:1000:
analyst:x:1001:
emeka:x:1002:"""

members = {}
for line in GROUP.splitlines():
    name, _, gid, users = line.split(":")
    members[name] = users.split(",") if users else []
print("may run anything as root:", members["sudo"])
print("may read the logs:       ", members["adm"])
```

The last field of each `/etc/group` line lists the group's members, separated by commas; `users.split(",") if users else []` gives an empty list for a group with none.

Chidi's group membership means his password is, in effect, root's password. That is normal for the one administrator of a small server, but it makes his account the most valuable on the machine: it should log in only with a key (Lesson 2) and a second factor.

Your own rules are least privilege done well: three commands the assessment needs, and nothing else. Even narrow rules need care, though. Some programs can start other programs: pagers, editors, and `tcpdump`, which has an option to run a program on each capture file it finishes. With sudo, that other program runs as root too, so a rule for one of these can be a rule for everything. Wildcards need care as well:

```python run
RULES = """(root) NOPASSWD: /usr/sbin/ufw
(root) NOPASSWD: /usr/bin/tcpdump
(root) NOPASSWD: /usr/bin/systemctl status *"""

CAN_START_PROGRAMS = {"tcpdump", "less", "vim", "find", "python3"}
for rule in RULES.splitlines():
    command = rule.split(": ", 1)[1]
    program = command.split()[0].split("/")[-1]
    notes = []
    if "*" in command:
        notes.append("wildcard: any arguments allowed")
    if program in CAN_START_PROGRAMS:
        notes.append("can start other programs")
    if len(command.split()) == 1:
        notes.append("no arguments fixed")
    print(f"{command:32} {'; '.join(notes) or 'ok'}")
```

`split(": ", 1)` splits only at the first `": "`, and `split("/")[-1]` keeps the last part of a path, the program's name. `'; '.join(notes) or 'ok'` prints the notes, or `ok` when there are none, because an empty string counts as false.

The `ufw` and `tcpdump` rules let the analyst add any options at all, and sudo's own manual warns that a `*` in a rule's arguments can match more than you expect. The safest rule names an exact command with exact arguments, or a small script owned by root that does one job. For a short assessment account these rules are a reasonable trade, as long as the account is removed when the assessment ends.

%% redteam The first five minutes
Right after getting into an account, attackers run the same checks you are running: `sudo -l`, a search for programs that run as root, and a search for files they can change. Public lists such as GTFOBins record, for hundreds of ordinary programs, how a sudo rule or a root-owned copy can be turned into a root shell. Defenders use the same lists to review their rules.
%% end

## Programs that run as their owner

Look at the permissions of `passwd`, the command people use to change their own password:

```shell sim label="Web server" host="web01"
ls -l /usr/bin/passwd /opt/tools/logviewer /var/log/auth.log
```

The `s` where the owner's `x` would be is the **setuid** bit, usually called **SUID**. Whoever starts a SUID program, it runs with its owner's power. `passwd` needs that: it must write your new password into `/etc/shadow`, which only root can change. Its code is small, well tested and refuses to change anyone else's password.

```python run
for perms in ["-rwsr-xr-x", "-rwxr-xr-x", "-rwSr--r--", "drwxrwxrwt"]:
    owner_run = perms[3]
    if owner_run in "sS":
        note = "SUID: runs as its owner" + (" (but not executable)" if owner_run == "S" else "")
    else:
        note = "runs as whoever starts it"
    print(perms, note)
```

`perms[3]` is the fourth character, the owner's "run" letter. A capital `S` means the bit is set on a file that cannot be run, which is usually a mistake rather than a danger. The `t` at the end of the last example is a different bit, the one that lets everyone create files in `/tmp` without deleting each other's.

Now search the whole server for SUID programs, and compare the list with the ones Ubuntu itself installs:

```shell sim label="Web server" host="web01"
find / -perm -4000 -type f 2>/dev/null
```

```python run
found = """/opt/tools/logviewer
/usr/bin/chsh
/usr/bin/gpasswd
/usr/bin/mount
/usr/bin/newgrp
/usr/bin/passwd
/usr/bin/su
/usr/bin/sudo
/usr/bin/umount""".splitlines()

UBUNTU = {"/usr/bin/chsh", "/usr/bin/gpasswd", "/usr/bin/mount", "/usr/bin/newgrp",
          "/usr/bin/passwd", "/usr/bin/su", "/usr/bin/sudo", "/usr/bin/umount"}
print("not from Ubuntu:", sorted(set(found) - UBUNTU))
```

`set(found) - UBUNTU` keeps the paths that are in the first set and not in the second.

`/opt/tools/logviewer` is Chidi's. He installed it in November so staff could read the logs without sudo. A program that opens any file you name, running as root, will open `/etc/shadow` or the database backup as readily as a log. You do **not** test that: rule 5 of your rules of engagement says to stop at passwords and personal data. Its permissions are enough to report it as a privilege-escalation risk.

The fix is to remove the bit, `sudo chmod u-s /opt/tools/logviewer`, or the program, and to give log readers the right group instead. Look at `/var/log/auth.log` again: it belongs to the group `adm`, which may read it, and nobody else may. Your own account reads the logs that way:

```shell sim label="Web server" host="web01"
id
```

Membership of `adm` lets someone read logs and nothing more: least privilege, already built into Ubuntu.

%% blueteam A list to compare against
Save the list of SUID programs on a freshly installed server, and compare against it every week. A new name on the list is a question for whoever installed it. Do the same for the `sudo` group and for accounts with uid `0`: short lists that should change rarely, and only on purpose.
%% end

## Proving the fix

A hardening plan is only finished when you can check it. Here are the same checks run on what web01 should look like afterwards: Emeka's account locked with `nologin`, the SUID bit gone and the sudo group unchanged.

```python run
AFTER_PASSWD = ["root:x:0:0:root:/root:/bin/bash",
                "chidi:x:1000:1000:Chidi Okafor,,,:/home/chidi:/bin/bash",
                "emeka:x:1002:1002:Emeka Eze (left Jan 2026),,,:/home/emeka:/usr/sbin/nologin"]
AFTER_SUID = {"/usr/bin/chsh", "/usr/bin/gpasswd", "/usr/bin/mount", "/usr/bin/newgrp",
              "/usr/bin/passwd", "/usr/bin/su", "/usr/bin/sudo", "/usr/bin/umount"}
UBUNTU = set(AFTER_SUID)
PEOPLE = {"root", "chidi", "analyst"}

checks = {
    "only expected accounts can log in":
        all(l.split(":")[0] in PEOPLE or l.endswith("nologin") for l in AFTER_PASSWD),
    "no second root account": [l.split(":")[2] for l in AFTER_PASSWD].count("0") == 1,
    "no unexpected SUID programs": not (AFTER_SUID - UBUNTU),
}
for name, passed in checks.items():
    print("PASS" if passed else "FAIL", name)
```

`all()` is `True` only if every account passes: either it belongs to someone who should log in, or its shell is `nologin`. `not (AFTER_SUID - UBUNTU)` is `True` when the difference is empty. Run against today's server, the first and third checks fail; after Chidi's changes, all three pass, and running them every week keeps them that way.

%% question q-lp-suid | choice
What does the `s` in `-rwsr-xr-x root root logviewer` mean?
%% choice correct
Whoever runs the program, it runs with root's power, because root owns it
%% choice
The file is secret and only root can see it
%% choice
The program can only be started by root
%% choice
The file is a shortcut to another program
%% explain
The setuid bit makes a program run as its owner, whoever starts it. That is why `passwd` can change `/etc/shadow`, and why an unusual SUID program owned by root, such as `logviewer`, is a way for any account to borrow root's power.
%% end

%% question q-lp-shells | predict
What does this print?

```python
lines = ["www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin",
         "emeka:x:1002:1002:Emeka Eze:/home/emeka:/bin/bash",
         "mysql:x:112:118:MySQL Server:/nonexistent:/bin/false"]
print([l.split(":")[0] for l in lines if not l.endswith(("nologin", "false"))])
```
%% answer
['emeka']
%% explain
Only `emeka` has a shell that gives a prompt, `/bin/bash`. The service accounts end in `nologin` and `false`, so they cannot be used to log in, which is right for accounts that only exist to run a program.
%% end

%% question q-lp-fix | multi
Staff need to read the shop's logs. Which of these follow least privilege?
%% choice correct
Add each person who needs it to the `adm` group, which may read the logs and nothing else
%% choice correct
Remove the SUID bit from `/opt/tools/logviewer` with `sudo chmod u-s`
%% choice
Put the staff in the `sudo` group so they can read anything they need
%% choice
Make the log files readable by everyone with `chmod 644`
%% choice
Give everyone Chidi's password so he can approve each request
%% explain
The `adm` group grants exactly one power, reading logs, to exactly the people who need it, and removing the SUID bit closes a road to root. The `sudo` group grants everything; logs readable by everyone leak whatever the logs contain; and a shared password makes it impossible to tell who did what.
%% end

## Your turn

%% exercise ex-lp-suid | Spot the bit
Write `is_suid(perms)` that returns `True` if the permission letters, such as `"-rwsr-xr-x"`, have the setuid bit: an `s` or `S` as the owner's run letter, the fourth character. Otherwise return `False`.
%% starter
def is_suid(perms):
    # The owner's run letter is perms[3]
    pass
%% solution
def is_suid(perms):
    return perms[3] in "sS"
%% tests
expect(is_suid("-rwsr-xr-x"), True, "logviewer")
expect(is_suid("-rwxr-xr-x"), False, "an ordinary program")
expect(is_suid("-rwSr--r--"), True, "a capital S still means the bit is set")
expect(is_suid("drwxrwxrwt"), False, "the t on /tmp is a different bit")
expect(is_suid("-rwxr-sr-x"), False, "an s in the group's place is setgid, not setuid")
%% hint
Strings can be indexed: `perms[3]` is the fourth character, because counting starts at 0.
%% hint
`perms[3] in "sS"` is `True` for either letter, and that is already the answer to return.
%% end

%% exercise ex-lp-logins | Who can log in?
Write `login_accounts(passwd_text)` that takes the text of `/etc/passwd` and returns a list of the account names whose shell does **not** end in `nologin` or `false`, in the order they appear.
%% starter
def login_accounts(passwd_text):
    names = []
    for line in passwd_text.splitlines():
        fields = line.split(":")
        # fields[0] is the name, fields[-1] the shell
    return names
%% solution
def login_accounts(passwd_text):
    names = []
    for line in passwd_text.splitlines():
        fields = line.split(":")
        if not fields[-1].endswith(("nologin", "false")):
            names.append(fields[0])
    return names
%% tests
WEB01 = """root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin
mysql:x:112:118:MySQL Server,,,:/nonexistent:/bin/false
chidi:x:1000:1000:Chidi Okafor,,,:/home/chidi:/bin/bash
emeka:x:1002:1002:Emeka Eze (left Jan 2026),,,:/home/emeka:/bin/bash"""
expect(login_accounts(WEB01), ["root", "chidi", "emeka"], "web01")
expect(login_accounts("zainab:x:1003:1003::/home/zainab:/bin/zsh"), ["zainab"], "another shell still logs in")
expect(login_accounts("emeka:x:1002:1002::/home/emeka:/usr/sbin/nologin"), [], "Emeka after the fix")
expect(login_accounts(""), [], "an empty file")
%% hint
`fields[-1]` is the last field, the shell. `endswith(("nologin", "false"))` checks both endings at once.
%% hint
Append `fields[0]` when the shell does **not** end that way: `if not fields[-1].endswith(("nologin", "false")):`.
%% end

%% exercise ex-lp-unexpected | Challenge: unexpected SUID programs
Write `unexpected_suid(listing, expected)`. `listing` is the text of `ls -l` for some files, one per line, such as `-rwsr-xr-x 1 root root 18744 Nov  4  2025 /opt/tools/logviewer`. Return a sorted list of the paths that have the setuid bit and are **not** in the set `expected`. The path is the last word on each line; ignore blank lines.
%% starter
def unexpected_suid(listing, expected):
    found = []
    for line in listing.splitlines():
        words = line.split()
        # Skip blank lines; check words[0][3] and words[-1]
    return sorted(found)
%% solution
def unexpected_suid(listing, expected):
    found = []
    for line in listing.splitlines():
        words = line.split()
        if words and words[0][3] in "sS" and words[-1] not in expected:
            found.append(words[-1])
    return sorted(found)
%% tests
LS = """-rwsr-xr-x 1 root root 18744 Nov  4  2025 /opt/tools/logviewer
-rwsr-xr-x 1 root root 59976 Mar 10 14:22 /usr/bin/passwd
-rwxr-xr-x 1 root root 1396520 Jan  8  2024 /usr/bin/bash
-rw-r----- 1 syslog adm 1411 Mar 12 09:10 /var/log/auth.log"""
expect(unexpected_suid(LS, {"/usr/bin/passwd"}), ["/opt/tools/logviewer"], "web01's odd one out")
expect(unexpected_suid(LS, {"/usr/bin/passwd", "/opt/tools/logviewer"}), [], "everything expected")
expect(unexpected_suid(LS, set()), ["/opt/tools/logviewer", "/usr/bin/passwd"], "nothing expected yet")
expect(unexpected_suid("\n" + LS + "\n\n", {"/usr/bin/passwd"}), ["/opt/tools/logviewer"], "blank lines")
expect(unexpected_suid("-rwSr--r-- 1 chidi chidi 120 Mar  1 10:00 /home/chidi/notes", set()), ["/home/chidi/notes"], "a capital S counts")
%% hint
A blank line splits into an empty list, so check `if words` before looking inside it. `words[0][3]` is the owner's run letter and `words[-1]` the path.
%% hint
Keep the path when `words[0][3] in "sS" and words[-1] not in expected`, then return `sorted(found)`.
%% end

## What you learned

- **Least privilege** for a server: every account, program and job gets only the power its job needs. List every road to root and close the ones nobody needs.
- Accounts with a real shell can log in; services should have `nologin`. Uid `0`, not the name, makes root.
- Members of the `sudo` group can do anything. Narrow sudo rules are better, but wildcards and programs that start other programs widen them.
- **SUID** programs run as their owner. Compare the list with a fresh install; an extra one owned by root, such as `logviewer`, is a road to root.
- Give people the narrowest group for their job, such as `adm` for reading logs, and prove each fix with a check you can run again.
