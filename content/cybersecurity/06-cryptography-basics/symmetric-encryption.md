---
title: Symmetric Encryption & HMAC
---
**Symmetric encryption** (such as AES-GCM) uses the same secret key to encrypt and decrypt. **HMAC** combines a secret key with a hash so receivers can verify both integrity and authenticity.

In this lesson you will examine how **Symmetric Encryption & HMAC** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Comparing secrets or HMAC tags with `==` can leak information via subtle timing differences.
%% end

%% blueteam Blue Team · Defensive Engineering
Always use `hmac.compare_digest(a, b)` for constant-time comparison of hashes, tokens, and signatures.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
cat notes.md
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import hmac, hashlib
tag = hmac.new(b"secret-key", b"pay=100", hashlib.sha256).hexdigest()
print(hmac.compare_digest(tag, tag))
```

%% question q-symmetric-encryption-check | choice
Which defensive principle best applies to **Symmetric Encryption & HMAC**?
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

%% exercise ex-hmac-verify | Verify an HMAC tag
Compute HMAC-SHA256 of `b'ok'` with key `b'k'` and compare to `expected` using `hmac.compare_digest`.
%% starter
import hmac, hashlib
expected = hmac.new(b"k", b"ok", hashlib.sha256).hexdigest()
# Recompute and verify with compare_digest
%% solution
import hmac, hashlib
expected = hmac.new(b"k", b"ok", hashlib.sha256).hexdigest()
got = hmac.new(b"k", b"ok", hashlib.sha256).hexdigest()
print(hmac.compare_digest(got, expected))
%% tests
expect_output("True")
check(calls("compare_digest"), "uses hmac.compare_digest")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Protect confidentiality with shared keys and authenticity with HMAC.
- **Red Team view:** Comparing secrets or HMAC tags with `==` can leak information via subtle timing differences.
- **Blue Team view:** Always use `hmac.compare_digest(a, b)` for constant-time comparison of hashes, tokens, and signatures.
- Automated verification in Python turns manual security checks into repeatable controls.
