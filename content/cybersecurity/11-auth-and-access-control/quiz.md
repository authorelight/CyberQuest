---
title: "Authentication and Access Control: module quiz"
pass: 70
---
Twelve questions on the whole module: storing passwords, checking who owns what, sessions and tokens, second factors, roles and leavers. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
The shop stores each staff password as a plain SHA-256 hash. Why is that not enough?
%% choice
A SHA-256 hash can be turned back into the password with the right tool
%% choice correct
SHA-256 is fast, so an attacker with a stolen table can test billions of guesses a second, and equal passwords give equal hashes
%% choice
SHA-256 hashes are too short to store safely in a database
%% choice
Hashes stop working when a user changes their password
%% explain
Nobody reverses the hash: attackers hash guesses and compare. Speed is what makes that work, so password storage uses a deliberately slow function such as Argon2id, scrypt or PBKDF2, and a unique salt so that two people with the same password get different results.
%% end

%% question q2 | predict
What does this program print?

```python
stored = "pbkdf2_sha256$600000$5f1c9a2e$9a8b7c6d"
algorithm, rounds, salt, digest = stored.split("$")
print(algorithm, int(rounds) // 1000, len(bytes.fromhex(salt)))
```
%% answer
pbkdf2_sha256 600 4
%% explain
`split("$")` cuts the stored text into its four fields. The rounds are text until `int()` turns them into a number, and `// 1000` gives 600. Each pair of hexadecimal characters is one byte, so the eight characters of the salt are 4 bytes (a real salt should be 16 bytes or more).
%% end

%% question q3 | multi
Which of these follow NIST's 2025 password guidance?
%% choice correct
At least 15 characters when a password is the only factor
%% choice correct
Check new passwords against a list of common and leaked passwords
%% choice correct
Allow passwords of at least 64 characters
%% choice
Make everyone change their password every 90 days
%% choice
Require a capital letter, a digit and a symbol in every password
%% explain
Length and a blocklist stop the guesses attackers try first, and long limits let people use passphrases. Scheduled changes and composition rules push people towards `Lagos2026!` and its predictable successors, so NIST now says not to use them; change a password when there is evidence it was stolen.
%% end

%% question q4 | choice
A signed-in customer changes `/api/orders/10471` to `/api/orders/10472` and sees a stranger's order. What fixes it?
%% choice correct
The server checks that the order's owner is the signed-in user, and answers 404 if not
%% choice
The page stops showing order numbers in the address bar
%% choice
The shop switches to long random order numbers and changes nothing else
%% choice
The server checks that the request came from the shop's own pages
%% explain
This is an IDOR, a form of broken access control, and only a check on the server fixes it. Hidden numbers can still be read from the traffic, and random numbers make guessing harder but still give anyone who learns a number the order. Answering 404 instead of 403 also avoids telling a stranger that the order exists.
%% end

%% question q5 | order
Put the lines in order so the program prints `True 128`. One line does not belong.
%% lines
import secrets
sid = secrets.token_hex(16)
bits = 4 * len(sid)
print(bits >= 64, bits)
%% distractors
sid = "3388" + "1773303300"
%% expected
True 128
%% explain
The module must be imported before it is used, the ID must exist before it is measured, and the result before it is printed. The line that joins the customer number to the time makes an ID that looks long, but anyone who knows a customer number and roughly when they signed in can work it out.
%% end

%% question q6 | predict
What does this program print?

```python
import base64, json
claims = {"user": "3388", "role": "customer"}
text = json.dumps(claims, separators=(",", ":"))
print(base64.urlsafe_b64encode(text.encode()).decode()[:3])
```
%% answer
eyJ
%% explain
Every JSON object starts with `{"`, and those two characters always come out of base64 as `eyJ`. That is why every JSON Web Token, and every part of one that holds JSON, starts the same way, and why anyone can read the claims: base64 is an encoding, not encryption.
%% end

%% question q7 | choice
A customer's JSON Web Token says `"role": "customer"`. What stops the customer editing it to say `"staff"`?
%% choice
Base64 hides the payload, so the customer cannot find the role
%% choice correct
The signature: changing the payload makes it wrong, and making a new one needs the server's secret key
%% choice
The `exp` claim makes the token expire before it can be edited
%% choice
Browsers do not allow cookies to be changed
%% explain
Anyone can read and change the payload, and the browser's developer tools edit cookies freely. What they cannot do is produce a matching HMAC without the key, so a server that verifies the signature, with the algorithm it chose itself, refuses the edited token.
%% end

%% question q8 | fill
Fill in the blank so the program prints the number of the 30-second step that a one-time code app uses at this moment.

```python
now = 1773303300
step = now ___ 30
print(step)
```
%% answer
//
%% expected
59110110
%% explain
`//` divides and drops any remainder, so every second within the same 30-second window gives the same step, and the same code. A plain `/` would print `59110110.0`, a decimal number, which is not what the code calculation expects.
%% end

%% question q9 | multi
A fake login page passes on everything you type to the real site within seconds. Which of these still protect you?
%% choice correct
A FIDO2 security key
%% choice correct
A passkey
%% choice
A six-digit code from an authenticator app
%% choice
A code sent by text message
%% choice
A second, different password
%% explain
Security keys and passkeys sign an answer tied to the origin the browser is really on, so an answer collected by a fake site is refused by the real one. That is how Cloudflare survived the 2022 campaign. A code, from an app or by text, is something a person reads and types, so a fake page can relay it while it is still valid, and two passwords are still one factor.
%% end

%% question q10 | choice
Emeka left TundeMart in January. What should have happened on his last day?
%% choice
His password written down for the dispatch team, so they could keep working
%% choice
His shop account disabled; the web server is separate and can wait
%% choice correct
His accounts disabled on every system, his sessions and SSH keys removed, any shared passwords he knew changed, and the dispatch team given their own accounts
%% choice
Nothing until the next quarterly account review
%% explain
Access must leave with the person, everywhere, on the last day. The quarterly review catches what the checklist missed; it is not the checklist. Passing his account on is what put his password on a strip of tape, and his server account is what the attacker used on Thursday.
%% end

%% question q11 | fill
Fill in the blank with the `hmac` function that compares two secrets safely.

```python
import hmac
print(hmac.___("287082", "287082"))
```
%% answer
compare_digest
%% expected
True
%% explain
`hmac.compare_digest()` takes the same time whether the first difference is at the start or the end, so an attacker cannot learn a code or signature one character at a time by measuring how fast `==` gives up. Use it for passwords, tokens, signatures and one-time codes.
%% end

%% question q12 | multi
Which of these make the shop's sessions safer?
%% choice correct
Session IDs of 128 bits from the `secrets` module
%% choice correct
A brand-new session ID when someone logs in
%% choice correct
Deleting the session's record on the server at logout
%% choice correct
An idle timeout, such as 30 minutes on staff pages
%% choice
Session IDs built from the customer number and the time
%% choice
The session ID in the web address, so it survives without cookies
%% explain
Unguessable IDs, a new ID at login (against session fixation), and a short life all limit what a stolen or guessed ticket can do. Predictable IDs can be worked out, and an ID in the address ends up in logs, browser history and Referer headers.
%% end
