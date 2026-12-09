---
title: Session & JWT Safety
---
JSON Web Tokens (**JWTs**) carry signed claims (`header.payload.signature`). Servers must explicitly specify the expected signing algorithm (e.g. `HS256` or `RS256`) and verify the `exp` timestamp.

In this lesson you will examine how **Session & JWT Safety** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Accepting `alg: none` or trusting the token header's algorithm lets an attacker forge arbitrary admin tokens.
%% end

%% blueteam Blue Team · Defensive Engineering
Enforce a server-side algorithm allowlist, verify the signature first, and reject expired tokens.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
whoami
```

Now run the live Python example below to see how security engineers automate this check:

```python run
header = {"alg": "none"}
allowed_algs = {"HS256", "RS256"}
print("Token accepted?", header.get("alg") in allowed_algs)
```

%% question q-session-and-jwt-safety-check | choice
Which defensive principle best applies to **Session & JWT Safety**?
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

%% exercise ex-jwt-alg | Reject unsafe JWT algorithm
Print `REJECT` if `alg` is not in `{'HS256', 'RS256'}`, else `ACCEPT`.
%% starter
alg = "none"
# Check against allowed algorithms
%% solution
alg = "none"
print("ACCEPT" if alg in {"HS256", "RS256"} else "REJECT")
%% tests
expect_output("REJECT")
check(uses("If", "IfExp"), "checks algorithm allowlist")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Reject `alg: none` tokens and always verify expiry (`exp`).
- **Red Team view:** Accepting `alg: none` or trusting the token header's algorithm lets an attacker forge arbitrary admin tokens.
- **Blue Team view:** Enforce a server-side algorithm allowlist, verify the signature first, and reject expired tokens.
- Automated verification in Python turns manual security checks into repeatable controls.
