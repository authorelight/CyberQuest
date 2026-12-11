---
title: "System Hardening and Least Privilege: cheat sheet"
---
## Words

| Word | Meaning |
| --- | --- |
| Hardening | closing the doors nobody needs and narrowing the ones that stay open |
| Least privilege | every account, program and job gets only the power its job needs |
| root, uid 0 | the account that can do anything; the number, not the name, gives the power |
| sudo | run one command as root after proving who you are; rules live in `/etc/sudoers` |
| SUID (setuid) | an `s` in the owner's run letter: the program runs as its owner, whoever starts it |
| Privilege escalation | gaining more power than your account should have |
| Key pair | a private key kept by its owner and a public key placed on the server |
| `authorized_keys` | the public keys allowed to log in to an account |
| Fingerprint | `SHA256:` plus the base64 hash of a key, for comparing keys by eye |
| Loopback | `127.0.0.1`: reachable only from the same machine |
| Attack surface | everything that can be reached and attacked: ports, accounts, jobs |
| Defence in depth | closing each door in more than one way, so one mistake is not enough |
| Patch cycle | read, test, schedule, prepare a way back, apply, restart, check, record |
| Baseline | a record of how a server should be, compared every week |
| Drift | settings that change back, or change without anyone deciding to |

## Roads to root

| Road | Check | Fix |
| --- | --- | --- |
| SSH as root | `grep PermitRootLogin /etc/ssh/sshd_config` | `PermitRootLogin no` |
| The `sudo` group | `grep sudo /etc/group` | as few members as possible, with keys and MFA |
| sudo rules | `sudo -l` | exact commands and arguments; beware wildcards and programs that start programs |
| SUID programs | `find / -perm -4000 -type f 2>/dev/null` | compare with a fresh install; `sudo chmod u-s FILE` |
| Writable things root runs | `find / -perm -o+w 2>/dev/null` | owned by root, `755` or `700` |
| Accounts that can log in | `grep -v nologin /etc/passwd` | lock leavers: `nologin`, then remove |
| A second uid 0 | third field `0` in `/etc/passwd` | only `root` |

Give people the narrowest group for their job, such as `adm` for reading logs.

## SSH

```
# /etc/ssh/sshd_config.d/10-tundemart.conf (read first, so it wins)
PermitRootLogin no
PasswordAuthentication no
KbdInteractiveAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 30
X11Forwarding no
AllowUsers chidi analyst
```

- Make a key with `ssh-keygen -t ed25519` (RSA: 3,072 bits or more) and install it with `ssh-copy-id`.
- `~/.ssh` is `700` and `authorized_keys` is `600`; SSH refuses keys whose files others can change.
- Change safely: check who still uses passwords (`grep Accepted /var/log/auth.log`), keep a session open, run `sudo sshd -t` and `sudo sshd -T`, then `sudo systemctl reload ssh`, and test from a new terminal.
- After a break-in, check every `authorized_keys` file for keys nobody recognises.

## Services and scheduled jobs

| Command | What it shows or does |
| --- | --- |
| `ss -tlnp` | what is listening; `0.0.0.0` and `[::]` mean every network |
| `ps -ef` | every process, its owner, parent and start time |
| `systemctl list-units --type=service` | services that are running |
| `sudo systemctl disable --now NAME` | stop a service now and at every boot |
| `bind-address = 127.0.0.1` | MySQL listens to this machine only |

A scheduled job is safe when its script can be changed only by root or the job's account, lives outside `/tmp`, runs with the least power that works, and writes private output.

## Patching

| Command | What it does |
| --- | --- |
| `apt list --upgradable` | the updates waiting |
| `sudo apt update` then `sudo apt upgrade` | refresh the list, then install everything |
| `sudo apt install --only-upgrade NAME` | update one package |
| `apt changelog NAME` | what changed |
| `sudo apt-mark hold NAME`, `apt-mark showhold` | keep a package back on purpose; list holds |
| `needrestart`, `/var/run/reboot-required` | what still runs old code; whether a reboot is needed |

Keep automatic security updates (`unattended-upgrades`) switched on, and read their log in `/var/log/unattended-upgrades/`.

## Lab commands

```shell sim label="Web server" host="web01"
sudo -l
find / -perm -4000 -type f 2>/dev/null
grep Accepted /var/log/auth.log
ss -tlnp
cat /etc/crontab
apt list --upgradable
```

## Python patterns

```python
import base64, hashlib

def is_suid(perms):                                 # "-rwsr-xr-x" -> True
    return perms[3] in "sS"

def to_octal(perms):                                # "-rwxr-x---" -> "750"
    return "".join(str((perms[i] == "r") * 4 + (perms[i + 1] == "w") * 2 + (perms[i + 2] not in "-ST"))
                   for i in (1, 4, 7))

def effective(texts):                               # SSH: the first value wins
    settings = {}
    for text in texts:
        for line in text.splitlines():
            line = line.strip()
            if line and not line.startswith("#"):
                key, value = line.split(maxsplit=1)
                settings.setdefault(key.lower(), value)
    return settings

def fingerprint(line):                              # as ssh-keygen -lf shows it
    digest = hashlib.sha256(base64.b64decode(line.split()[1])).digest()
    return "SHA256:" + base64.b64encode(digest).decode().rstrip("=")

print(is_suid("-rwsr-xr-x"), to_octal("-rwxr-x---"))                          # True 750
print(effective(["PasswordAuthentication yes", "PasswordAuthentication no"]))  # {'passwordauthentication': 'yes'}
print(fingerprint("ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIAABAgMEBQYHCAkKCwwNDg8QERITFBUWFxgZGhscHR4f"))

USES = {"sshd": {"openssh-server", "openssl"}, "nginx": {"nginx", "openssl"}, "cron": {"cron"}}
print(sorted(p for p, packages in USES.items() if packages & {"openssl"}))    # ['nginx', 'sshd']

baseline = {"listening": [22, 80, 443], "updates waiting": 0}
current = {"listening": [22, 80, 443, 8080], "updates waiting": 0}
print([key for key in baseline if current.get(key) != baseline[key]])         # ['listening']
```
