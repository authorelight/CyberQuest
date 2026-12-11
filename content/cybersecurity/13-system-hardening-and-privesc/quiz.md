---
title: "System Hardening and Least Privilege: module quiz"
pass: 70
---
Twelve questions on the whole module: roads to root, SSH keys and settings, services and scheduled jobs, patching and baselines. Several show a short program; work out what each line does before you answer.

%% question q1 | multi
Which of these give **every** account on web01 a way to borrow root's power?
%% choice correct
`/opt/tools/logviewer`, a SUID program owned by root that opens any file you name
%% choice correct
`/usr/local/bin/backup.sh`, which anyone can change and root runs every night
%% choice
Chidi's membership of the `sudo` group
%% choice
The `adm` group, which may read the logs
%% choice
The mail service listening on `127.0.0.1:25`
%% explain
Any account can run `logviewer`, which runs as root, and any account can add a line to `backup.sh`, which root then runs. Chidi's group gives root's power only to Chidi, `adm` only grants reading logs, and a service on the loopback address is not a road to root on its own.
%% end

%% question q2 | predict
What does this print?

```python
perms = "-rwsr-xr-x"
print(perms[3], perms[3] in "sS", perms[8] == "w")
```
%% answer
s True False
%% explain
`perms[3]` is the owner's run letter, here `s`: the setuid bit. `perms[8]` is everyone else's write letter, here `-`, so others cannot change the file.
%% end

%% question q3 | choice
A line in `/etc/passwd` reads `backup2:x:0:0::/root:/bin/bash`. What does it mean?
%% choice correct
`backup2` is a second root account: user number 0 has root's power, whatever the name
%% choice
`backup2` has no password, because the second field is `x`
%% choice
`backup2` can only run backups
%% choice
Nothing, because only the account named `root` is special
%% explain
Linux grants root's power to user number 0, the third field, not to the name. The `x` means the password hash is kept in `/etc/shadow`. A second account with uid 0 is a classic back door, so "one account with uid 0" belongs in every baseline.
%% end

%% question q4 | choice
Musa typed Emeka's password into a fake login page. Why could an SSH key not be stolen the same way?
%% choice correct
The private key never leaves the laptop: the server checks a signature over a fresh challenge, so there is nothing to type into a page
%% choice
Keys are longer than passwords, so they do not fit in a web form
%% choice
Fake pages cannot be reached from a tablet
%% choice
The server sends the key to the laptop each time, so it changes every login
%% explain
With a key pair, only the public key is on the server and the private key stays with its owner. Each login signs a new challenge, so even a recorded login cannot be replayed, and there is no secret for a person to type anywhere.
%% end

%% question q5 | fill
Fill the gap so the **first** value of each setting wins, as in SSH.

```python
settings = {}
for line in ["PermitRootLogin no", "PermitRootLogin yes"]:
    key, value = line.split()
    settings.___(key, value)
print(settings)
```
%% answer
setdefault
%% expected
{'PermitRootLogin': 'no'}
%% explain
`setdefault(key, value)` stores the value only if the key is not there yet, so later lines cannot change it. That is how SSH reads its settings, and why a drop-in file read first can quietly overrule the main file.
%% end

%% question q6 | order
Put these lines in order to print the fingerprint of the made-up key from Lesson 2, as `ssh-keygen -lf` would. One line is not needed.
%% lines
import base64, hashlib
blob = base64.b64decode("AAAAC3NzaC1lZDI1NTE5AAAAIAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZGhscHR4f")
digest = hashlib.sha256(blob).digest()
print("SHA256:" + base64.b64encode(digest).decode().rstrip("="))
%% distractors
digest = hashlib.sha256(blob).hexdigest()
%% expected
SHA256:ZkAslGjFiUHdGf/WUL8rQvkib4PTvQatUV0OUQSncCA
%% explain
Each line needs the one before: the modules, then the key's bytes, then their SHA-256 hash, then the hash in base64 without padding. The unused line makes the hash as hexadecimal text, which `b64encode()` cannot take and which is not the form SSH shows.
%% end

%% question q7 | multi
`ss -tln` shows these listening addresses. Which can be reached from other machines, if the firewall allows it?
%% choice correct
`0.0.0.0:3306`
%% choice correct
`0.0.0.0:8080`
%% choice correct
`[::]:22`
%% choice
`127.0.0.1:25`
%% choice
`127.0.0.53:53`
%% explain
`0.0.0.0` and `[::]` mean every network, for IPv4 and IPv6. Anything in `127.0.0.0/8` is the loopback range, reachable only from the server itself, whatever the firewall says.
%% end

%% question q8 | choice
What does `sudo systemctl disable --now mysql` do that `sudo systemctl stop mysql` does not?
%% choice correct
It also stops MySQL from starting again at the next boot
%% choice
It deletes MySQL and its data
%% choice
It blocks port 3306 in the firewall
%% choice
Nothing: the two commands do the same thing
%% explain
`stop` ends the service now; `disable` removes it from the list of services started at boot; `--now` does both at once. Neither deletes anything, and the firewall is a separate layer.
%% end

%% question q9 | predict
What does this print?

```python
line = "*/5  *  *   *   *    www-data  /tmp/.cache/update.sh"
fields = line.split()
print(fields[5], fields[6].startswith("/tmp/"))
```
%% answer
www-data True
%% explain
The first five fields of a crontab line are the schedule, so the sixth, `fields[5]`, is the account and the seventh is the command. The script lives in `/tmp/`, where every account may create files: a job should never run from there.
%% end

%% question q10 | choice
`nmap -sV` shows staging running OpenSSH `3ubuntu0.10` and the shop still on `3ubuntu0.1`. What does that suggest?
%% choice correct
The update was tested on staging but never carried through to the real server: the patch process needs a checklist that ends on the shop
%% choice
Staging is less secure than the shop
%% choice
The shop cannot be updated, because it is a different version of Ubuntu
%% choice
`nmap` is wrong, because both servers update automatically
%% explain
Testing on staging first is right; stopping there is the gap. A written cycle (read, test, schedule, back up, apply, restart, check, record) makes sure the last steps happen on the server that matters.
%% end

%% question q11 | fill
Fill the gap so the program lists the programs that load an upgraded package.

```python
USES = {"sshd": {"openssh-server", "openssl"}, "nginx": {"nginx", "openssl"}, "cron": {"cron"}}
upgraded = {"openssl", "sudo"}
print(sorted(p for p, packages in USES.items() if packages ___ upgraded))
```
%% answer
&
%% expected
['nginx', 'sshd']
%% explain
`&` gives the intersection of two sets, the packages in both. It is empty, and so counts as false, for `cron`. Both sshd and nginx load OpenSSL, so they keep running the old code until they restart.
%% end

%% question q12 | multi
Which of these belong in web01's weekly baseline check?
%% choice correct
The ports listening on every network
%% choice correct
The list of SUID programs
%% choice correct
A hash of `/etc/ssh/sshd_config` and of the crontab
%% choice correct
The number of updates waiting in `apt list --upgradable`
%% choice
The number of customers who visited the shop
%% explain
A baseline records how the server should be set up, so each week's check can show what has changed: new doors, new roads to root, edited settings and missed updates. Visitor numbers say nothing about the server's settings.
%% end
