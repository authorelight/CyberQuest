---
title: Clickjacking Protections
---
**Clickjacking** overlays a transparent iframe of a trusted site over a decoy button, tricking users into clicking sensitive actions.

In this lesson you will examine how **Clickjacking Protections** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Pages without framing protections can be embedded invisibly on third-party sites.
%% end

%% blueteam Blue Team · Defensive Engineering
Send `Content-Security-Policy: frame-ancestors 'none'` (or `'self'`) to stop unauthorized framing.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
curl -I https://lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
csp = "default-src 'self'; frame-ancestors 'none'"
print("Framing blocked?", "frame-ancestors 'none'" in csp)
```

%% question q-clickjacking-protections-check | choice
Which defensive principle best applies to **Clickjacking Protections**?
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

%% exercise ex-frame-check | Check anti-framing directive
Print `PROTECTED` if `frame-ancestors` appears in `csp`, else `EXPOSED`.
%% starter
csp = "default-src 'self'; frame-ancestors 'none'"
# Check for frame-ancestors
%% solution
csp = "default-src 'self'; frame-ancestors 'none'"
print("PROTECTED" if "frame-ancestors" in csp else "EXPOSED")
%% tests
expect_output("PROTECTED")
check(uses("If", "IfExp"), "checks CSP string")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Block unauthorized framing with `frame-ancestors 'none'`.
- **Red Team view:** Pages without framing protections can be embedded invisibly on third-party sites.
- **Blue Team view:** Send `Content-Security-Policy: frame-ancestors 'none'` (or `'self'`) to stop unauthorized framing.
- Automated verification in Python turns manual security checks into repeatable controls.
