---
title: What Security Protects
---
It is Saturday evening and Tunde Bakare has had a terrible week.

On Monday a customer called TundeMart, upset. A stranger had sent her a text message that listed exactly what she ordered last week, and where it was delivered. On Wednesday, for about an hour, the website sold 50 kg bags of rice for ₦7,800 instead of ₦78,000, and forty orders came in before anyone noticed. This morning, the busiest time of the week, the website would not load at all.

Tunde runs a grocery business, not a computer company. He has hired you, a trainee security analyst, and he wants one thing: "Tell me what is going on, in words I can follow, and tell me what to protect first."

By the end of this lesson you will be able to do that. You will learn the three things security protects, the words professionals use for danger and weakness, and a simple way to decide what matters most. You will also run your first Python programs and type your first commands into the lab terminal.

## Three things worth protecting

Look again at Tunde's three problems. They feel different, and they are.

**Confidentiality** means that information is seen only by the people who are allowed to see it. A sealed envelope protects confidentiality. The customer's order history reaching a stranger is a confidentiality failure.

**Integrity** means that information is correct and has not been changed by someone who should not change it. A receipt that nobody has scribbled on has integrity. A price that changed from ₦78,000 to ₦7,800 is an integrity failure, whether it was a mistake or an attack.

**Availability** means that a system works when the people who need it try to use it. A shop that is open when customers arrive is available. A website that will not load on a Saturday morning is an availability failure.

Together these three words are called the **CIA triad**. (Nothing to do with spies. The letters are the first letters of the three words.) Almost every security problem you will ever meet damages at least one of them, so they give you a short, clear way to describe what went wrong.

Throughout this course you will use small Python programs to check things for you. You do not need to know Python already. Press **Run** under the code below.

```python run
print("Confidentiality: only the right people can see it")
print("Integrity: it is correct and unchanged")
print("Availability: it works when people need it")
```

`print()` shows whatever is inside the brackets. Text inside quote marks is called a **string**. Try changing one of the sentences and press Run again. You cannot break anything: **Reset** puts the original code back.

Now let us label Tunde's week. A Python **dictionary** stores pairs: on the left of each colon a key (here, what happened), and on the right a value (the pillar it damaged).

```python run
week = {
    "Order details sent to a stranger": "Confidentiality",
    "Rice price changed to 7,800": "Integrity",
    "Website down on Saturday": "Availability",
}
for problem, pillar in week.items():
    print(pillar, "<-", problem)
```

The `for` line repeats the indented line once for every pair in the dictionary. You will see this pattern often: a list of things, and one action repeated for each.

%% question q-cia-invoice | choice
Someone changes the bank account number printed on TundeMart's invoices to their own account, so customers pay the wrong person. Which pillar is damaged first?
%% choice
Confidentiality, because the invoice is a private document
%% choice correct
Integrity, because the information on the invoice is no longer correct
%% choice
Availability, because customers cannot pay
%% explain
The invoice still exists and can still be paid, so availability is fine, and nothing secret was revealed. What failed is the **correctness** of the information: the account number was changed by someone who had no right to change it. That is integrity. Many real frauds start exactly like this.
%% end

## Assets: what are we protecting?

Before anyone can protect anything, they need to know what it is. An **asset** is anything valuable to the business that could be harmed. Most people think first of computers, but the list is wider than that.

For TundeMart the assets include the customer list (names, phone numbers, addresses), the website and its database, the payment records, Tunde's email account, the delivery riders' phones, and something you cannot touch at all: the shop's **reputation**. If customers stop trusting TundeMart with their details, they will buy their rice elsewhere.

```python run
assets = ["customer list", "website", "payment records",
          "Tunde's email", "riders' phones", "reputation"]
print("TundeMart has", len(assets), "assets on this list:")
for asset in assets:
    print("-", asset)
```

Square brackets make a **list**, an ordered collection. `len()` counts the items in it. Add another asset to the list (for example `"staff"`) and run it again: the count updates by itself.

Tunde has signed a letter that lists the systems you may examine this week. It lives on your analyst workstation. The panel below is a **terminal**: a window where you type commands instead of clicking. This one is a safe simulation, so nothing you type can harm anything real. Press **Run** (or Enter) to send the command that is already typed in.

```shell sim label="Analyst workstation"
cat scope.txt
whoami
```

`cat` prints a file, and `whoami` prints the name of the account you are using. Notice the machine names in the file: the shop's web server, a staging copy, a database and a file server. Those are assets too. You will learn what "in scope" and "out of scope" mean in the next lesson.

## Threats, weaknesses and risk

Security people use three more words, and mixing them up causes a lot of confusion.

A **threat** is anything that could cause harm: a thief, a criminal gang that steals card details, a careless employee, even a flood. A **vulnerability** is a weakness that a threat could take advantage of: an unlocked door, a password like `tundemart123`, software that has not been updated for two years. Using a vulnerability to cause harm is called **exploiting** it.

**Risk** is how worried you should be. It combines two questions: how **likely** is it that this happens, and how bad is the **impact** if it does?

Think of a market stall. Pickpockets are a threat. A cash box with no lock is a vulnerability. The risk is high on a crowded Saturday and low on a quiet Tuesday. The comparison stops working in one important way: online, the "crowd" is the whole internet, it never sleeps, and much of it is automated programs that try every door they can find.

A simple way to put a number on risk is to score likelihood and impact from 1 (very low) to 5 (very high) and multiply them.

```python run
likelihood = 4   # weak passwords are common, so this is quite likely
impact = 5       # every customer's details could be stolen
risk = likelihood * impact
print("Risk score:", risk, "out of 25")
```

The `=` sign stores a value under a name (a **variable**), and `*` multiplies. Everything after `#` is a **comment**: a note for humans that Python ignores. Change the likelihood to 2 and run it again.

A score is easier to act on when it becomes a word. The program below turns a score into a level using `if`, which runs its indented lines only when a condition is true.

```python run
def risk_level(score):
    if score >= 15:
        return "HIGH"
    elif score >= 8:
        return "MEDIUM"
    return "LOW"

print(risk_level(20))
print(risk_level(9))
print(risk_level(4))
```

`def` defines a **function**: a named, reusable recipe. `risk_level(20)` runs the recipe with 20 as the score, and `return` hands back the answer. These thresholds (15 and 8) are a choice that a team agrees on. There is no universal rule, and that is fine as long as everyone uses the same one.

%% question q-cia-vulnerabilities | multi
Select every item that is a **vulnerability** (a weakness), not a threat.
%% choice correct
The shop's Wi-Fi password is `tundemart123`
%% choice
A criminal gang that steals card details
%% choice correct
The web server has not been updated for two years
%% choice
Heavy rain that floods the office
%% choice correct
Every member of staff shares one login for the website
%% explain
Weaknesses are things **about TundeMart** that someone could take advantage of: a guessable password, old software, a shared login (nobody can tell who did what). The gang and the rain are threats: they come from outside and cause harm when they meet a weakness. Defenders usually cannot remove threats, so most security work is about removing weaknesses.
%% end

## Thinking like both sides

Throughout this course you will see two kinds of boxes. One shows how an attacker thinks about an idea, the other how a defender answers it. Good defenders need both views.

%% redteam How an attacker sees TundeMart
Attackers rarely break strong defences head on. They look for the cheapest way in: the reused password, the forgotten test page, the account of someone who left the company. One weak spot is enough for them.
%% end

%% blueteam How a defender answers
Defenders use **defence in depth**: several independent layers, so that one mistake does not lead to disaster. A strong password, a second login step, alerts on strange logins and tested backups each catch what the others miss.
%% end

Each pillar has its own kind of protection, which security people call a **control**. Here is one example control for each pillar.

```python run
controls = {
    "Confidentiality": "only staff who need customer data can open it",
    "Integrity": "price changes need a second person to approve",
    "Availability": "a tested backup and a spare server",
}
for pillar, control in controls.items():
    print(f"{pillar}: {control}")
```

The `f` before the quotes makes an **f-string**: names inside curly brackets are replaced by their values. It is the neatest way to build a sentence from pieces.

## A threat model in four questions

A **threat model** is a structured conversation about what could go wrong, held before it goes wrong. It does not need special software. Many teams use four questions:

1. What are we working on? (The TundeMart website.)
2. What can go wrong? (Customer data leaks, prices are changed, the site goes down.)
3. What are we going to do about it? (Controls, in order of risk.)
4. Did we do a good enough job? (Check, and check again later.)

The answers go into a **risk register**: a list of risks with their scores, owners and decisions. Here is a tiny one for TundeMart. Each risk is a small dictionary, and the program prints only the risks that score 15 or more.

```python run
register = [
    {"risk": "customer list leaked", "likelihood": 3, "impact": 5},
    {"risk": "prices changed", "likelihood": 3, "impact": 4},
    {"risk": "website down on Saturday", "likelihood": 4, "impact": 4},
    {"risk": "office flood", "likelihood": 1, "impact": 3},
]
for item in register:
    score = item["likelihood"] * item["impact"]
    if score >= 15:
        print("Deal with first:", item["risk"], score)
```

`item["impact"]` looks up the value stored under `"impact"` in that dictionary. Try raising the likelihood of the flood to 5 and see whether it joins the urgent list.

%% question q-cia-predict-register | predict
What does this program print?

```python
scores = {"leak": 3 * 5, "prices": 2 * 4, "flood": 1 * 3}
for name, score in scores.items():
    if score >= 8:
        print(name, score)
```
%% answer
leak 15
prices 8
%% explain
The scores are 15, 8 and 3. The condition is `score >= 8` ("at least 8"), so 8 itself passes and only the flood (3) is left out. Boundaries like this matter: `>` and `>=` give different answers exactly at the edge.
%% end

Your answer for Tunde is now taking shape: the leak is a confidentiality problem with high impact, the price change an integrity problem, the Saturday outage an availability problem with high likelihood. Over the next fourteen modules you will find out exactly how each one happened.

## Your turn

%% exercise ex-cia-saturday | Name the pillar
The TundeMart website would not load on Saturday morning. Print the name of the pillar that was damaged.

```output
Availability
```
%% starter
# Print the pillar damaged when the website will not load
%% solution
print("Availability")
%% tests
expect_output("Availability")
check(calls("print"), "uses print()")
%% hint
Which pillar is about a system working when people need it?
%% hint
Use `print("...")` with the pillar's name inside the quotes, starting with a capital letter.
%% end

%% exercise ex-cia-risk-score | Score a risk
Chidi thinks a stolen admin password is likely (4) and the damage would be severe (5). Calculate the risk score from the two variables and print it exactly like this:

```output
Risk score: 20
```

Use the variables: the tests check that your program multiplies.
%% starter
likelihood = 4
impact = 5
# Calculate the risk and print it
%% solution
likelihood = 4
impact = 5
risk = likelihood * impact
print("Risk score:", risk)
%% tests
expect_output("Risk score: 20")
check(uses("Mult"), "multiplies likelihood by impact")
%% hint
Multiply with `*` and store the result in a new variable.
%% hint
`print("Risk score:", risk)` puts a space between the two pieces for you.
%% end

%% exercise ex-cia-risk-level | Challenge: risk levels for the register
Write a function `risk_level(likelihood, impact)` that multiplies the two numbers and **returns** (not prints) a level:

- `"HIGH"` when the score is 15 or more
- `"MEDIUM"` when the score is 8 or more
- `"LOW"` otherwise

For example `risk_level(4, 4)` returns `"HIGH"` and `risk_level(2, 3)` returns `"LOW"`. The tests call your function with several numbers, including the exact boundaries.
%% starter
def risk_level(likelihood, impact):
    # Work out the score, then return HIGH, MEDIUM or LOW
    pass
%% solution
def risk_level(likelihood, impact):
    score = likelihood * impact
    if score >= 15:
        return "HIGH"
    elif score >= 8:
        return "MEDIUM"
    return "LOW"
%% tests
expect(risk_level(4, 4), "HIGH", "4 x 4 = 16 is HIGH")
expect(risk_level(3, 3), "MEDIUM", "3 x 3 = 9 is MEDIUM")
expect(risk_level(2, 3), "LOW", "2 x 3 = 6 is LOW")
expect(risk_level(5, 3), "HIGH", "exactly 15 is HIGH")
expect(risk_level(2, 4), "MEDIUM", "exactly 8 is MEDIUM")
%% hint
Start by storing `likelihood * impact` in a variable called `score`.
%% hint
Check the highest level first: `if score >= 15:`, then `elif score >= 8:`, and finally return `"LOW"`.
%% hint
Look back at the `risk_level` example in the lesson. The only change is that this one receives two numbers and multiplies them first.
%% end

## What you learned

- Security protects **confidentiality** (only the right people see it), **integrity** (it is correct and unchanged) and **availability** (it works when needed): the CIA triad.
- An **asset** is anything valuable that could be harmed, including people and reputation, not only computers.
- A **threat** could cause harm, a **vulnerability** is a weakness it could exploit, and **risk** combines likelihood and impact.
- Scoring likelihood and impact from 1 to 5 and multiplying them gives a simple, shared way to decide what to fix first.
- Attackers look for the cheapest way in, so defenders build **defence in depth**: several independent layers.
- A **threat model** asks four questions, and a **risk register** records the answers.
- In Python, `print()` shows text, lists and dictionaries hold collections, `for` repeats, `if` decides and `def` makes a reusable function.
