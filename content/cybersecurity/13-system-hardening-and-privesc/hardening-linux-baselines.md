---
title: "Locking the Front Door: SSH Keys and Safe Changes"
---
SSH is how Chidi looks after the shop server, and it is how the attacker walked in on Thursday, with Emeka's password. In Module 8 you compared web01's SSH settings with a good baseline and found them wanting: root may log in, passwords are accepted and six guesses are allowed per connection. This lesson fixes them, and fixes them without locking Chidi out of his own server, which is the mistake that makes people afraid to harden anything.

## Who uses a password today?

Before turning passwords off, find out who would notice. Every successful login is in the SSH log, with the method it used:

```shell sim label="Web server" host="web01"
grep Accepted /var/log/auth.log
```

%% file auth.log
Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2
Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:16 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:21 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:24 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:30 web01 sshd[1255]: Failed password for invalid user test from 203.0.113.45 port 40124 ssh2
Mar 12 09:02:33 web01 sshd[1255]: Failed password for invalid user oracle from 203.0.113.45 port 40124 ssh2
Mar 12 09:02:37 web01 sshd[1257]: Failed password for chidi from 203.0.113.45 port 40130 ssh2
Mar 12 09:03:02 web01 sshd[1260]: Failed password for invalid user admin from 203.0.113.46 port 51001 ssh2
Mar 12 09:05:40 web01 sshd[1290]: Failed password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:06:02 web01 sudo:    emeka : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/emeka ; USER=root ; COMMAND=/bin/bash
Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2
%% end

```python run
import re

methods = {}
for line in open("auth.log"):
    m = re.search(r"Accepted (\S+) for (\S+) from (\S+)", line)
    if m:
        method, user, address = m.groups()
        print(f"{user:8} {method:10} from {address}")
        methods[method] = methods.get(method, 0) + 1
print(methods)
```

`m.groups()` returns everything the brackets in the pattern captured, in order, so it can be unpacked into three names at once.

Chidi and you log in with **keys**. The one password login this morning was the attacker's. Turning passwords off would have stopped Thursday's break-in at the door and inconvenienced nobody, and it also ends password guessing for good: the eight guesses from `203.0.113.45` would have had nothing to guess.

## How a key login works

A key login uses a **key pair**, the public-key cryptography from Module 6. The **private key** stays on Chidi's laptop, protected by a passphrase. The **public key** is copied to the server, into a file called `~/.ssh/authorized_keys`. When Chidi connects, the server sends a fresh challenge, his laptop signs it with the private key, and the server checks the signature with the public key. Nothing that crosses the network can be replayed, and there is no password for a fake page to collect: Musa could not have typed a key into the phishing site.

Making and installing a key takes two commands on the laptop:

```
ssh-keygen -t ed25519 -C "chidi@laptop"
ssh-copy-id chidi@web01
```

`ed25519` keys are short, fast and strong; if an older system needs RSA, use at least 3,072 bits. Each line of `authorized_keys` holds a key type, the key itself in base64 and a comment. Here is a made-up key, built the way SSH builds the real thing:

```python run
import base64, struct

def ssh_string(data):
    return struct.pack(">I", len(data)) + data

blob = ssh_string(b"ssh-ed25519") + ssh_string(bytes(range(32)))
line = "ssh-ed25519 " + base64.b64encode(blob).decode() + " chidi@laptop"
print(line)
print(len(blob), "bytes")
```

`struct.pack(">I", n)` writes a number as four bytes, biggest first, as in Module 11's one-time codes; SSH puts the length in front of each piece. `bytes(range(32))` is 32 bytes counting from 0 to 31: a made-up key, not a real one.

Long base64 is hard to compare by eye, so SSH shows keys as a short **fingerprint**: the SHA-256 hash of the key's bytes, in base64 without the `=` padding. `ssh-keygen -lf` prints it, and so does Python:

```python run
import base64, hashlib

line = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZGhscHR4f chidi@laptop"
kind, data, comment = line.split(maxsplit=2)
digest = hashlib.sha256(base64.b64decode(data)).digest()
print("SHA256:" + base64.b64encode(digest).decode().rstrip("="), comment, f"({kind})")
```

`split(maxsplit=2)` splits at the first two runs of spaces only, so a comment containing spaces stays in one piece. The first time you connect to a server, SSH shows the **server's** fingerprint and asks whether to trust it; compare it with one the administrator gave you another way, such as by phone, before you type `yes`.

## Files that SSH trusts

The server reads `authorized_keys` to decide who may log in, so anyone who can change that file can add their own key. SSH protects itself: with its `StrictModes` setting, on by default, it refuses keys when the home folder, `~/.ssh` or `authorized_keys` can be changed by other people.

```python run
listing = [
    "drwxr-x--- chidi chidi /home/chidi",
    "drwx------ chidi chidi /home/chidi/.ssh",
    "-rw------- chidi chidi /home/chidi/.ssh/authorized_keys",
    "drwxrwxr-x deploy deploy /home/deploy/.ssh",
]
for entry in listing:
    perms, owner, group, path = entry.split()
    others_can_write = perms[5] == "w" or perms[8] == "w"
    print(f"{path:36} {'REFUSED: others can change it' if others_can_write else 'ok'}")
```

The last line is an invented example of the mistake: a `deploy` account whose `.ssh` folder its whole group can change. `perms[5]` is the group's write letter and `perms[8]` everyone else's. The safe settings are `700` for `~/.ssh` and `600` for `authorized_keys`, owned by the user.

%% redteam A key as a back door
Attackers who get into an account often add their own public key to its `authorized_keys`. Then, when the password is changed, they still get in. So when Emeka's account is dealt with in Module 14, changing the password is not enough: lock the account, and check every `authorized_keys` file on the server for keys nobody recognises.
%% end

## The settings to change

Here is the plan for web01, as a separate file of settings:

```
# /etc/ssh/sshd_config.d/10-tundemart.conf
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 30
X11Forwarding no
AllowUsers chidi analyst
```

| Setting | Now | Plan | Why |
| --- | --- | --- | --- |
| `PermitRootLogin` | `yes` | `no` | log in as yourself, then use sudo, so the log says who did what |
| `PasswordAuthentication` | `yes` | `no` | keys only: nothing to guess or phish |
| `KbdInteractiveAuthentication` | not set | `no` | another route by which a password can be asked for |
| `MaxAuthTries` | `6` | `3` | fewer guesses per connection |
| `LoginGraceTime` | 2 minutes | 30 seconds | less time to hold a half-open login |
| `X11Forwarding` | `yes` | `no` | nobody runs graphical programs here; switch off what you do not use |
| `AllowUsers` | `chidi analyst emeka` | `chidi analyst` | the leaver goes; the analyst goes when the assessment ends |

Why a separate file? On a fresh Ubuntu server, `sshd_config` starts with `Include /etc/ssh/sshd_config.d/*.conf`, so those files are read first, in name order. Remember from Module 8 that the **first** value of a setting wins. Some cloud servers ship a file such as `50-cloud-init.conf` that says `PasswordAuthentication yes`, and a change typed at the bottom of the main file then does nothing:

```python run
files = [
    ("sshd_config.d/50-cloud-init.conf", "PasswordAuthentication yes"),
    ("sshd_config", "PermitRootLogin yes\nPasswordAuthentication no"),
]
settings = {}
for name, text in files:
    for line in text.splitlines():
        key, value = line.split(maxsplit=1)
        if key.lower() not in settings:
            settings[key.lower()] = (value, name)
for key, (value, name) in settings.items():
    print(f"{key:24} {value:4} from {name}")
```

Each setting keeps the first value seen, and remembers which file it came from. Name the hardening file so it sorts first, such as `10-tundemart.conf`, and check what the server will really use instead of what you think you wrote.

## Changing it without locking yourself out

1. Check that everyone who needs SSH can log in with a key. The log shows Chidi and you already do.
2. Keep one SSH session open while you work. If the change goes wrong, that session is your way back.
3. Run `sudo sshd -t`, which checks the files for mistakes, and `sudo sshd -T`, which prints every setting the server will really use.
4. Apply with `sudo systemctl reload ssh`, which rereads the settings without dropping open sessions.
5. From a **new** terminal, log in with a key; then try a password and try root, and watch both be refused.

Here is step 3's output turned into the change list Chidi will attach to his change request:

```python run
before = {"permitrootlogin": "yes", "passwordauthentication": "yes", "maxauthtries": "6",
          "x11forwarding": "yes", "allowusers": "chidi analyst emeka", "pubkeyauthentication": "yes"}
after = {"permitrootlogin": "no", "passwordauthentication": "no", "maxauthtries": "3",
         "x11forwarding": "no", "allowusers": "chidi analyst", "pubkeyauthentication": "yes"}

changes = {key: (before[key], after[key]) for key in before if before[key] != after[key]}
for key, (old, new) in sorted(changes.items()):
    print(f"{key:24} {old} -> {new}")
print(len(changes), "changes,", len(before) - len(changes), "unchanged")
```

The dictionary comprehension keeps only the settings whose value changed, each with its old and new value. Five lines to review is a change request someone can approve with confidence.

%% blueteam A change request
Even on a small team, write down what will change, why, how to check it and how to undo it, and get a yes from someone else before you start. For SSH, "how to undo it" is the session you kept open. Zainab approves changes to the shop; Chidi makes them; you check them.
%% end

%% question q-ssh-stop | choice
Which of Thursday's logins would `PasswordAuthentication no` have stopped?
%% choice correct
`emeka` from `198.51.100.77` at 09:05:44
%% choice
`chidi` from `10.10.0.7` at 08:58:01
%% choice
`analyst` from `10.10.0.5` at 09:10:11
%% choice
None of them, because all three used keys
%% explain
The log says `Accepted password for emeka`: the only login that used a password. Chidi and the analyst used `publickey`, which keeps working when passwords are turned off.
%% end

%% question q-ssh-first | predict
What does this print?

```python
files = ["PasswordAuthentication yes", "PasswordAuthentication no\nMaxAuthTries 3"]
settings = {}
for text in files:
    for line in text.splitlines():
        key, value = line.split()
        settings.setdefault(key, value)
print(settings["PasswordAuthentication"], settings["MaxAuthTries"])
```
%% answer
yes 3
%% explain
`setdefault()` stores a value only if the key is not there yet, so the first value wins, as it does in SSH. The first file says `yes`, so the `no` that comes later is ignored. `MaxAuthTries` appears only once, so it is `3`.
%% end

%% question q-ssh-safe | multi
Which of these are safe habits when changing SSH settings on a remote server?
%% choice correct
Keep one session open until a new login has worked
%% choice correct
Run `sudo sshd -t` before applying the change
%% choice correct
Check with `sudo sshd -T` which values the server will really use
%% choice
Restart the server so the change is sure to take effect
%% choice
Turn off passwords first, then set up keys afterwards
%% explain
An open session is your way back, `sshd -t` catches typing mistakes, and `sshd -T` shows the settings the server will really use after the include files. Restarting the whole server risks losing your only way in, and turning off passwords before keys work locks everyone out.
%% end

## Your turn

%% exercise ex-ssh-methods | How did they log in?
Write `login_methods(lines)`. Each line is from an SSH log. For every line containing `Accepted <method> for <user>`, record the method for that user. Return a dictionary from each user to a **sorted** list of the different methods they used.
%% starter
import re

def login_methods(lines):
    found = {}
    for line in lines:
        m = re.search(r"Accepted (\S+) for (\S+)", line)
        # Record m.group(1) for user m.group(2)
    return {user: sorted(methods) for user, methods in found.items()}
%% solution
import re

def login_methods(lines):
    found = {}
    for line in lines:
        m = re.search(r"Accepted (\S+) for (\S+)", line)
        if m:
            found.setdefault(m.group(2), set()).add(m.group(1))
    return {user: sorted(methods) for user, methods in found.items()}
%% tests
log = open("auth.log").read().splitlines()
expect(login_methods(log), {"chidi": ["publickey"], "emeka": ["password"], "analyst": ["publickey"]}, "Thursday's log")
expect(login_methods(log + ["Mar 13 08:00:00 web01 sshd[1]: Accepted password for chidi from 10.10.0.7 port 1 ssh2"]), {"chidi": ["password", "publickey"], "emeka": ["password"], "analyst": ["publickey"]}, "two methods, sorted")
expect(login_methods([log[1]]), {}, "only failures")
expect(login_methods([]), {}, "an empty log")
%% hint
`found.setdefault(user, set())` gives the user's set of methods, creating it the first time, so `.add(method)` can follow directly. A set ignores repeats.
%% hint
Check `if m:` first, because lines without `Accepted` give `None`. `m.group(1)` is the method and `m.group(2)` the user.
%% end

%% exercise ex-ssh-effective | First value wins, across files
Write `effective(texts)`. `texts` is a list of settings files in the order SSH reads them. Return a dictionary from each setting name, in lower case, to its **first** value. Skip blank lines and lines starting with `#`, and keep the whole rest of a line as the value, spaces included.
%% starter
def effective(texts):
    settings = {}
    for text in texts:
        for line in text.splitlines():
            line = line.strip()
            # Skip blanks and comments; keep the first value
    return settings
%% solution
def effective(texts):
    settings = {}
    for text in texts:
        for line in text.splitlines():
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            key, value = line.split(maxsplit=1)
            settings.setdefault(key.lower(), value)
    return settings
%% tests
cloud = "# added by the cloud provider\nPasswordAuthentication yes\n"
main = "PermitRootLogin no\nPasswordAuthentication no\nAllowUsers chidi analyst\n"
expect(effective([cloud, main]), {"passwordauthentication": "yes", "permitrootlogin": "no", "allowusers": "chidi analyst"}, "the cloud file wins")
expect(effective([main, cloud])["passwordauthentication"], "no", "read the other way round")
expect(effective(["permitrootlogin no", "PermitRootLogin yes"]), {"permitrootlogin": "no"}, "capitals do not make a new setting")
expect(effective(["", "   ", "# only a comment"]), {}, "nothing set")
%% hint
`line.split(maxsplit=1)` gives the name and the rest of the line, so `AllowUsers chidi analyst` keeps both names in its value.
%% hint
`settings.setdefault(key.lower(), value)` stores the value only the first time a name is seen, which is exactly "first value wins".
%% end

%% exercise ex-ssh-fingerprint | Challenge: a key's fingerprint
Write `fingerprint(line)`. `line` is one `authorized_keys` line: a key type, the key in base64 and an optional comment. Return the fingerprint that `ssh-keygen -lf` shows: `"SHA256:"` followed by the base64 of the SHA-256 hash of the decoded key bytes, with the `=` padding removed.
%% starter
import base64, hashlib

def fingerprint(line):
    data = line.split()[1]
    # Decode the base64, hash it, encode the hash in base64 without "="
%% solution
import base64, hashlib

def fingerprint(line):
    data = line.split()[1]
    digest = hashlib.sha256(base64.b64decode(data)).digest()
    return "SHA256:" + base64.b64encode(digest).decode().rstrip("=")
%% tests
MADE_UP = "ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZGhscHR4f chidi@laptop"
expect(fingerprint(MADE_UP), "SHA256:ZkAslGjFiUHdGf/WUL8rQvkib4PTvQatUV0OUQSncCA", "the lesson's made-up key")
expect(fingerprint(MADE_UP.rsplit(" ", 1)[0]), "SHA256:ZkAslGjFiUHdGf/WUL8rQvkib4PTvQatUV0OUQSncCA", "no comment")
expect(fingerprint("ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIP////////////////////////////////////////// spare key"), "SHA256:48D9sC7DVJMSGpOHcSS3/AKz/VOmo26MOgXADP9uFHk", "another made-up key, with a comment of two words")
check(not fingerprint(MADE_UP).endswith("="), "no padding at the end")
%% hint
`base64.b64decode(data)` gives the key's bytes, and `hashlib.sha256(...).digest()` their hash as bytes.
%% hint
`base64.b64encode(digest).decode()` turns the hash into text; `.rstrip("=")` removes the padding. Put `"SHA256:"` in front.
%% end

## What you learned

- Check who uses a method before you turn it off: on Thursday only the attacker logged in with a password.
- A **key pair** keeps the private key on the laptop; the server checks a signature with the public key in `authorized_keys`. Nothing reusable crosses the network, and nothing can be typed into a phishing page.
- A **fingerprint** is a short hash of a key, for comparing keys by eye.
- SSH refuses keys whose files others can change; `authorized_keys` is also where attackers hide a way back in.
- Put hardening in an early drop-in file, since the first value wins, and change SSH safely: keep a session open, `sshd -t`, `sshd -T`, reload, and test from a new terminal.
