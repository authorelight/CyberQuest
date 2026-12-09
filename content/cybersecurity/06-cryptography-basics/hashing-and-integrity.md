---
title: Hashing & Integrity
---
A **cryptographic hash** (like SHA-256) turns any input into a fixed-length fingerprint. It is **one-way** and exhibits the **avalanche effect**: changing one character produces a completely different digest.

In this lesson you will examine how **Hashing & Integrity** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Base64 is **encoding**, not encryption—anyone can decode it instantly. Similarly, MD5 and SHA-1 are broken for collision resistance.
%% end

%% blueteam Blue Team · Defensive Engineering
Use SHA-256 or SHA-3 for file integrity, and use dedicated slow password hashes (`argon2`, `bcrypt`, `scrypt`) with unique salts for passwords.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat notes.md
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import hashlib
print(hashlib.sha256(b"cyberquest").hexdigest()[:16])
```

%% question q-hashing-and-integrity-check | choice
Which defensive principle best applies to **Hashing & Integrity**?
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

%% exercise ex-sha256 | Compute SHA-256 hex digest
Print the full lowercase SHA-256 hex digest of `b'hello'`.
%% starter
import hashlib
# Print sha256 hexdigest of b"hello"
%% solution
import hashlib
print(hashlib.sha256(b"hello").hexdigest())
%% tests
expect_output("2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824")
check(calls("sha256"), "uses hashlib.sha256")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Use SHA-256 to detect even a single-bit change in a file or message.
- **Red Team view:** Base64 is **encoding**, not encryption—anyone can decode it instantly. Similarly, MD5 and SHA-1 are broken for collision resistance.
- **Blue Team view:** Use SHA-256 or SHA-3 for file integrity, and use dedicated slow password hashes (`argon2`, `bcrypt`, `scrypt`) with unique salts for passwords.
- Automated verification in Python turns manual security checks into repeatable controls.
