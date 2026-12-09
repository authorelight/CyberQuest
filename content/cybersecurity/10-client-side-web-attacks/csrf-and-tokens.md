---
title: CSRF & Anti-Forgery Tokens
---
**CSRF** tricks a logged-in user's browser into sending an unwanted state-changing request (like changing an email or transferring funds) because browsers attach cookies automatically.

In this lesson you will examine how **CSRF & Anti-Forgery Tokens** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
If an endpoint relies solely on session cookies without `SameSite` or a CSRF token, any external webpage can submit a hidden form to it.
%% end

%% blueteam Blue Team · Defensive Engineering
Combine `SameSite=Lax` cookies with a cryptographically random CSRF token checked via `hmac.compare_digest` on every POST/PUT/DELETE.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
curl -I https://lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
import hmac
session_tok = "9f8e7d6c"
form_tok = "9f8e7d6c"
print("CSRF OK?", hmac.compare_digest(session_tok, form_tok))
```

%% question q-csrf-and-tokens-check | choice
Which defensive principle best applies to **CSRF & Anti-Forgery Tokens**?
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

%% exercise ex-csrf-check | Verify CSRF token
Compare `expected` and `received` with `hmac.compare_digest` and print `ACCEPT` or `REJECT`.
%% starter
import hmac
expected = "tok_abc"
received = "tok_xyz"
# Verify with hmac.compare_digest
%% solution
import hmac
expected = "tok_abc"
received = "tok_xyz"
print("ACCEPT" if hmac.compare_digest(expected, received) else "REJECT")
%% tests
expect_output("REJECT")
check(calls("compare_digest"), "uses constant-time comparison")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Verify unpredictable per-session CSRF tokens on state-changing requests.
- **Red Team view:** If an endpoint relies solely on session cookies without `SameSite` or a CSRF token, any external webpage can submit a hidden form to it.
- **Blue Team view:** Combine `SameSite=Lax` cookies with a cryptographically random CSRF token checked via `hmac.compare_digest` on every POST/PUT/DELETE.
- Automated verification in Python turns manual security checks into repeatable controls.
