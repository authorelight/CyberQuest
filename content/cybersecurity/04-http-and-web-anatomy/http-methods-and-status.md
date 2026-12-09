---
title: HTTP Methods & Status Codes
---
HTTP is a text-based request/response protocol. **GET** retrieves resources without changing state; **POST**, **PUT**, and **DELETE** modify state. Status codes group outcomes: `200` OK, `302` Redirect, `401` Unauthorized, `403` Forbidden, `500` Server Error.

In this lesson you will examine how **HTTP Methods & Status Codes** works from both offensive and defensive viewpoints, test commands in the simulated lab shell, and run Python verification code directly in your browser.

## Dual Perspective: Attack & Defend

%% redteam Red Team · Attacker Mindset
Verbose `500` error pages that leak stack traces or SQL queries give attackers free blueprints of backend internals.
%% end

%% blueteam Blue Team · Defensive Engineering
Return generic error messages to clients while logging detailed stack traces privately on the server.
%% end

## Hands-On Lab Inspection

Try running commands in the simulated security terminal below (type `help` to see all available diagnostic commands):

```shell sim label="cyber-lab-shell"
curl -I https://lab-web-01.internal
```

Now run the live Python example below to see how security engineers automate this check:

```python run
codes = [200, 302, 403, 500]
for c in codes:
    print(c, "ERROR" if c >= 400 else "OK")
```

%% question q-http-methods-and-status-check | choice
Which defensive principle best applies to **HTTP Methods & Status Codes**?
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

%% exercise ex-status-class | Classify HTTP status
Print `CLIENT_ERROR` for `404`, `SERVER_ERROR` for `>= 500`, else `OK`.
%% starter
code = 404
# Print CLIENT_ERROR, SERVER_ERROR, or OK
%% solution
code = 404
print("SERVER_ERROR" if code >= 500 else "CLIENT_ERROR" if code >= 400 else "OK")
%% tests
expect_output("CLIENT_ERROR")
check(uses("If", "IfExp"), "checks status range")
%% hint
Read the starter comments carefully and check what exact output the tests expect.
%% hint
Use the pattern shown in the live Python example earlier in this lesson.
%% end

## What you learned

- Understand GET vs. POST and what 2xx, 3xx, 4xx, and 5xx responses reveal.
- **Red Team view:** Verbose `500` error pages that leak stack traces or SQL queries give attackers free blueprints of backend internals.
- **Blue Team view:** Return generic error messages to clients while logging detailed stack traces privately on the server.
- Automated verification in Python turns manual security checks into repeatable controls.
