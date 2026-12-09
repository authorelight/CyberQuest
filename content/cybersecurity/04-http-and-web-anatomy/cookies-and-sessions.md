---
title: Cookies & Sessions
---
Because HTTP is stateless, apps issue **session cookies**. Three attributes protect them: `HttpOnly` blocks JavaScript from reading the cookie, `Secure` restricts it to HTTPS, and `SameSite=Lax` or `Strict` curbs cross-site forgery.

In this lesson you will examine how **Cookies & Sessions** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
A session cookie without `HttpOnly` can be stolen in one line of JavaScript if an XSS bug exists anywhere on the site.
%% end

%% blueteam Blue Team · Defensive Engineering
Always set `HttpOnly; Secure; SameSite=Lax` (or `Strict`) on every authentication cookie and rotate session IDs upon login.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
curl -I https://lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
cookie = "sid=abc123; HttpOnly; Secure; SameSite=Lax"
print("Hardened?", all(flag in cookie for flag in ("HttpOnly", "Secure", "SameSite")))
```

%% question q-cookies-and-sessions-check | choice
Which defensive principle best applies to **Cookies & Sessions**?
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

%% exercise ex-cookie-flags | Audit cookie flags
Print `HARDENED` if `cookie` contains both `HttpOnly` and `Secure`, else `WEAK`.
%% starter
cookie = "sid=9f8e; Path=/; Secure"
# Check for HttpOnly and Secure
%% solution
cookie = "sid=9f8e; Path=/; Secure"
print("HARDENED" if ("HttpOnly" in cookie and "Secure" in cookie) else "WEAK")
%% tests
expect_output("WEAK")
check(uses("If", "IfExp"), "checks both flags")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Harden session cookies with HttpOnly, Secure, and SameSite flags.
- **Red Team view:** A session cookie without `HttpOnly` can be stolen in one line of JavaScript if an XSS bug exists anywhere on the site.
- **Blue Team view:** Always set `HttpOnly; Secure; SameSite=Lax` (or `Strict`) on every authentication cookie and rotate session IDs upon login.
- Automated verification in Python turns manual security checks into repeatable controls.
