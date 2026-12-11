---
title: "Network Defence and Traffic Analysis: module quiz"
pass: 70
---
Twelve questions on the whole module: reading traffic, firewall rules, detecting and blocking attacks, and data going out. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
On Saturday 7 March about two in three customer requests failed for an hour and a half. What caused it?
%% choice correct
One address asking for pages that did not exist, 28 times a second, when each "not found" page made the shop run a slow database search
%% choice
Thousands of customers arriving at once for a rice sale
%% choice
A flood from thousands of different addresses all over the world
%% choice
The database server failing by itself at 08:12
%% explain
The traffic summary shows one source, `203.0.113.52`, sending about 96% of all requests during the outage, with the `python-requests` user agent. Each "Did you mean...?" page ran a 400 ms product search and the shop could manage about 25 of those a second, so the scanner's 28 a second used everything up, and customers waited in the same queue.
%% end

%% question q2 | predict
The four windows before the scan had 412, 446, 489 and 531 requests. What does this print?

```python
normal = [412, 446, 489, 531]
baseline = sum(normal) / len(normal)
print(baseline, round(17462 / baseline))
```
%% answer
469.5 37
%% explain
The four windows add up to 1,878, and 1,878 / 4 is 469.5 requests in a normal ten minutes. The 09:10 window had 17,462, about 37 times as many. Comparing with a baseline turns "it feels busy" into a number you can act on.
%% end

%% question q3 | multi
Which of these suggest a scan rather than real customers?
%% choice correct
One address sends almost all of the requests
%% choice correct
The user agent is `python-requests/2.31.0` rather than a web browser
%% choice correct
Thousands of requests ask for pages such as `/backup.zip` and `/.git/config`, and most get "not found"
%% choice
Requests come from about 60 different addresses, as on a normal morning
%% choice
Most requests ask for product pages, a few a minute from each address
%% explain
A scanner works through a list of likely file names, far faster than a person and from one place, so it shows up as one loud address, a scripting library's user agent and a pile of 404s. Many addresses at a normal rate, each looking at real products, is what customers look like.
%% end

%% question q4 | choice
A month later, a supplier asks to read stock levels straight from the database, and Chidi types `sudo ufw allow 3306/tcp` on web01. What has he done?
%% choice correct
Opened the database port to every address on the internet, not only the supplier's
%% choice
Let only the supplier connect, because default deny still blocks everyone else
%% choice
Nothing, because default deny overrides any allow rule
%% choice
Blocked the database, because rules for port 3306 always deny
%% explain
An allow rule with no `from` matches every source, and the default policy only decides packets that no rule matches. If the supplier must connect, the rule should name its address, `sudo ufw allow from <address> to any port 3306`, and a small stock page that never exposes the database is safer still.
%% end

%% question q5 | order
Put these lines in order so the program checks whether a connection beats like a clock and prints `True`. One line is not needed.
%% lines
times = [0, 301, 599, 902]
gaps = [b - a for a, b in zip(times, times[1:])]
average = sum(gaps) / len(gaps)
print(all(abs(g - average) <= 5 for g in gaps))
%% distractors
average = sum(times) / len(times)
%% expected
True
%% explain
Each line needs the one before it: the gaps come from the times, the average comes from the gaps, and the check compares each gap with that average. The gaps are 301, 298 and 303, all within 5 of their average of about 300.7. The unused line averages the times themselves, about 450, which says nothing about the rhythm.
%% end

%% question q6 | predict
What does this print?

```python
rules = [("allow", 80), ("deny", None), ("allow", 22)]

def decide(port):
    for action, rule_port in rules:
        if rule_port is None or rule_port == port:
            return action
    return "deny"

print(decide(80), decide(22))
```
%% answer
allow deny
%% explain
Rules are checked from the top and the first match wins. Port 80 matches the first rule. Port 22 does not, but the second rule has no port, so it matches everything and denies; the rule allowing 22 is never reached. That is why a catch-all rule belongs at the end and a block that must win goes at the top with `ufw insert 1`.
%% end

%% question q7 | choice
fail2ban is set to ban an address after 5 failed passwords in 10 minutes. What would it have done about `198.51.100.77` on Thursday?
%% choice correct
Nothing: it failed once, then logged in with Emeka's real password
%% choice
Banned it at 09:05:44, when it logged in
%% choice
Banned it after its first failure, because the account belongs to a leaver
%% choice
Locked Emeka's account for ten minutes
%% explain
fail2ban counts failed passwords from each address and knows nothing about leavers. `198.51.100.77` failed once and then succeeded, so it never came close to five. Rate limits stop guessing; they cannot stop someone who already has the password. That is the job of a second factor, and of closing accounts when people leave.
%% end

%% question q8 | fill
Fill the gap so this token bucket never holds more than `burst` tokens.

```python
tokens, last, burst, rate = 3, 0, 3, 2
answers = []
for t in [0, 0, 0, 0, 1]:
    tokens = ___(burst, tokens + (t - last) * rate)
    last = t
    if tokens >= 1:
        tokens -= 1
        answers.append("ok")
    else:
        answers.append("429")
print(answers)
```
%% answer
min
%% expected
['ok', 'ok', 'ok', '429', 'ok']
%% explain
Each request first refills the bucket by `rate` tokens for every second since the last one, and `min()` keeps the total from going above `burst`. The first three requests at time 0 use the three tokens, the fourth finds none and gets `429`, and by time 1 two tokens have come back.
%% end

%% question q9 | multi
nginx allows each address 5 requests a second, with a burst of 20. Which of these does it slow down or stop?
%% choice correct
Saturday's scanner, at 28 requests a second
%% choice correct
A script trying passwords on a login page 50 times a second
%% choice
A customer clicking through ten product pages in a minute
%% choice
The attacker signing in once with Emeka's real password
%% choice
A patient scanner sending two requests a minute
%% explain
A rate limit only notices speed. The scanner and the password script go far above 5 a second, so after their first 20 requests most of theirs get `429`. A customer never empties the bucket, and neither a single sign-in nor a slow scan comes close: those need other defences, such as a second factor, signatures and baselines.
%% end

%% question q10 | predict
What does this print?

```python
flows = [("10.10.0.7", "10.10.0.21"), ("10.10.0.21", "10.10.0.31"),
         ("10.10.0.21", "198.51.100.23"), ("10.10.0.21", "198.51.100.23")]
started = {dst for src, dst in flows if src == "10.10.0.21"}
print(len(started), sorted(started)[-1])
```
%% answer
2 198.51.100.23
%% explain
The curly brackets build a set of the places web01 itself connected to, and a set holds each value once, so the two flows to `198.51.100.23` count as one. The first flow does not count, because there web01 was answering. Sorted as text, `198...` comes after `10.10...`, so it is last.
%% end

%% question q11 | fill
Fill the gap to remove base32's padding so the label can go into a DNS name.

```python
import base64
label = base64.b32encode(b"hi").decode().lower().___("=")
print(label, len(label))
```
%% answer
rstrip|strip
%% expected
nbuq 4
%% explain
`b32encode(b"hi")` gives `NBUQ====`, because base32 pads its output with `=` to a multiple of eight characters. `.lower()` makes it `nbuq====`, and `.rstrip("=")` removes the padding from the end, leaving a four-character label. A DNS tunnel cuts a whole file into labels like this, one lookup each.
%% end

%% question q12 | choice
At 09:12 the shop server starts sending data to an address you have never seen. What should you do first?
%% choice correct
Write down what you see, with times, and tell Zainab, who is running the response
%% choice
Unplug the server at once
%% choice
Block the address yourself and tell nobody, so the attacker does not notice
%% choice
Delete the server's logs so the attacker cannot read them
%% explain
Hasty changes destroy evidence and can warn an attacker who may have other ways in. Record what you saw and hand it to the person running the response. Blocking the address with `sudo ufw insert 1 deny out to 198.51.100.23` is a containment decision, made with everyone who needs to know, as Module 14 shows.
%% end
