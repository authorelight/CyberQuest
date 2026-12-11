---
title: Storing Passwords Safely
---
At 09:04 on Thursday, the attacker's tool sent this request to the shop's product API:

```
/api/products?id=3 UNION SELECT username,password FROM users
```

In Module 9 you saw why it failed: the shop answered with an error instead of data. Look at what it asked for, though: the user names and passwords of everyone who signs in to the shop's staff pages.

Chidi is relaxed about it. "Even if it had worked, the passwords are hashed," he says. "Module 6: you can't turn a hash back into the password."

He is half right. A hash cannot be reversed, but an attacker does not need to reverse it. In this lesson you find out what they do instead, and how to store passwords so that a stolen table is worth very little.

## What the shop stores

The shop keeps each staff password as a plain SHA-256 hash, the fingerprint you met in Module 6. Your rules of engagement say that if you find passwords you stop and do not use them, so you will not look at the real table. Chidi has made a practice copy with four invented accounts, stored exactly the way the shop stores them:

```python run
import hashlib

def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()

practice = {
    "ada": sha("sunshine"),
    "bayo": sha("Lagos2026!"),
    "chioma": sha("sunshine"),
    "dele": sha("Jollof&Plantain&Pepper7"),
}
for name, fingerprint in practice.items():
    print(f"{name:7} {fingerprint[:20]}...")
```

`.encode()` turns the text into bytes, because hash functions work on bytes, and `.hexdigest()` gives the result as hexadecimal text. `{name:7}` pads the name to seven characters so the columns line up.

Look at Ada and Chioma. Their fingerprints are identical, because they chose the same password, and SHA-256 always gives the same output for the same input. Anyone holding the table can see that two people share a password without knowing what it is. Crack one and you have both.

## Guessing, offline

To crack a hash, an attacker does not reverse it. They **guess**: take a likely password, hash it, and compare the result with the table. A match means the guess was right. This is a **dictionary attack**, and it happens **offline**, on the attacker's own computer, so the shop never sees a single failed login and nothing slows them down.

```python run
import hashlib

def sha(text):
    return hashlib.sha256(text.encode()).hexdigest()

stolen = {"ada": sha("sunshine"), "bayo": sha("Lagos2026!"),
          "chioma": sha("sunshine"), "dele": sha("Jollof&Plantain&Pepper7")}

wordlist = ["123456", "password", "qwerty", "sunshine", "iloveyou",
            "Lagos2025!", "Lagos2026!", "Tundemart1", "football", "admin123"]

lookup = {sha(word): word for word in wordlist}
for name, fingerprint in stolen.items():
    print(name, "->", lookup.get(fingerprint, "not cracked"))
```

`lookup` is a dictionary built in one line: for every word in the list, its hash is the key and the word is the value. After that, cracking each account is a single look-up with `.get()`, which returns `"not cracked"` when the hash is not there.

Three of the four accounts fall to a list of ten words. Real wordlists hold billions of passwords from earlier breaches, and attackers add **rules**: capitalise the first letter, add the year, put `!` on the end. That is how `Lagos2026!` falls, even though it looks complicated. Only Dele's long, unusual passphrase survives.

How fast can an attacker guess? Time it in your own browser:

```python run
import hashlib, time

start = time.perf_counter()
guesses = 0
while time.perf_counter() - start < 0.5:
    hashlib.sha256(b"guess %d" % guesses).digest()
    guesses += 1
print(f"About {guesses * 2:,} SHA-256 guesses per second in this browser")
```

`time.perf_counter()` reads a precise clock, so the loop runs for half a second and then the count is doubled. Your browser manages around a million guesses a second. A single gaming graphics card running the cracking tool hashcat manages about 21 billion SHA-256 guesses a second. SHA-256 was designed to be fast, which is exactly what you want for checking files and exactly what you do not want for passwords.

%% redteam Where the wordlists come from
In December 2009 an attacker used SQL injection against RockYou, a company that made apps for social networks, and found 32 million passwords stored as plain text. The list was published, and it is still shipped with security tools today because it shows how real people choose passwords. Every breach since has added more. When you hear that a password "was in a breach", this is why it matters: it is now one of the first guesses every cracking tool makes, against every site.
%% end

## Salt: same password, different hash

The first fix is a **salt**: a random value, different for every account, that is mixed into the password before hashing. The salt is stored next to the hash, in the open. It is not a secret.

Think of a pot of jollof rice. The same recipe gives the same taste every time, but if each cook adds a different pinch of spice, no two pots taste the same. The password is the recipe and the salt is the pinch of spice.

```python run
import hashlib, secrets

for name in ["ada", "chioma"]:
    salt = secrets.token_bytes(16)
    fingerprint = hashlib.sha256(salt + b"sunshine").hexdigest()
    print(name, salt.hex()[:8], fingerprint[:20])
```

`secrets.token_bytes(16)` makes 16 random bytes, the secure way you learned in Module 6. Run it twice: the salts and fingerprints change every time, and Ada and Chioma no longer match.

A salt does three things. Equal passwords no longer stand out. Tables of hashes calculated in advance (called **rainbow tables**) become useless, because nobody can calculate them for every possible salt. And the attacker must attack each account separately, because one guess now has to be hashed once per salt. What a salt cannot do is make `sunshine` a good password. With the salt in hand, the attacker hashes `salt + "sunshine"` and finds it on the first try.

## Slow on purpose

The second fix is to make each guess expensive. A **key derivation function** such as **PBKDF2** repeats the hash many thousands of times. One login waits a fraction of a second, which nobody notices. An attacker who needs a billion guesses waits a billion times longer.

```python run
import hashlib, secrets, time

salt = secrets.token_bytes(16)
start = time.perf_counter()
key = hashlib.pbkdf2_hmac("sha256", b"sunshine", salt, 600_000)
print(f"One check took {time.perf_counter() - start:.2f} seconds")
print(key.hex())
```

`hashlib.pbkdf2_hmac` takes the hash name, the password as bytes, the salt and the number of **rounds**; the underscores in `600_000` are only there to make the number readable. In a browser this takes a few seconds; on a server it is much quicker, but it is still hundreds of thousands of times slower than one SHA-256.

The OWASP Password Storage Cheat Sheet gives these choices, best first:

| Algorithm | Starting settings | Notes |
| --- | --- | --- |
| Argon2id | 19 MiB of memory, 2 passes | Best choice for new systems |
| scrypt | N = 2^17, r = 8, p = 1 | If Argon2id is not available |
| bcrypt | cost 10 or more | Older systems; ignores anything after 72 bytes |
| PBKDF2-HMAC-SHA256 | 600,000 rounds | When rules require approved (FIPS) algorithms |

Argon2id and scrypt are **memory-hard**: every guess needs a block of memory as well as time, and graphics cards have little memory per core, so they cannot run thousands of guesses side by side. Python's standard library includes PBKDF2; for Argon2id or bcrypt you install a library such as `argon2-cffi` or `bcrypt`. Never invent your own scheme.

Linux already does this for its own accounts. On Ubuntu 22.04 and later, the hashes in `/etc/shadow` use **yescrypt**, a memory-hard design based on scrypt, and the file is readable only by `root` and the `shadow` group:

```shell sim label="Web server" host="web01"
ls -l /etc/shadow
cat /etc/shadow
```

A line in that file looks like `ada:$y$j9T$PaFRwZ6DrQ...$XRLvSnHJk9...:20450:0:99999:7:::`. `$y$` names the algorithm, `j9T` holds its cost settings, then come the salt and the hash. The server's own passwords are stored well. The shop's table is the weak spot.

## Storing and checking

A stored password needs everything required to check it later: the algorithm, the rounds, the salt and the hash. Put them in one string, separated by `$`:

```python run
import hashlib, hmac, secrets

ROUNDS = 1_000  # far too few for real use; it keeps these examples quick

def make_hash(password, rounds=ROUNDS):
    salt = secrets.token_bytes(16)
    key = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, rounds)
    return f"pbkdf2_sha256${rounds}${salt.hex()}${key.hex()}"

def check_password(password, stored):
    algorithm, rounds, salt, expected = stored.split("$")
    key = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(rounds))
    return hmac.compare_digest(key.hex(), expected)

stored = make_hash("Jollof&Plantain&Pepper7")
print(stored)
print(check_password("Jollof&Plantain&Pepper7", stored), check_password("sunshine", stored))
```

`.split("$")` cuts the string into its four parts, `bytes.fromhex()` turns the salt text back into bytes, and `hmac.compare_digest` compares the two results in constant time, as in Module 10, so the time taken gives away nothing about how close a guess was.

Storing the rounds with each hash means Chidi can raise the number later without breaking old accounts. When someone logs in successfully, the server has their real password for a moment, so it can check it against the old hash and immediately store a new, stronger one. For the shop's existing SHA-256 hashes there is an even quicker step: run PBKDF2 over each old hash today, so no account waits for its owner to log in before it is protected.

%% blueteam Hashing is the last line, not the first
Good hashing only matters after the database has been stolen. Keep the layers in front of it: limit login attempts, add a second factor (Lesson 4), and never write passwords into log files. In 2019 Facebook found that hundreds of millions of passwords had been logged as plain text on its internal systems; in September 2024 Ireland's data protection regulator fined its owner Meta €91 million over it.
%% end

## Rules that help people

Storage protects the table. The password rules decide how good the passwords inside it are. For years, sites forced a mix of capitals, digits and symbols and a change every 90 days, and people answered with `Password1!`, then `Password2!`. The US standards body NIST rewrote its advice in 2025 (SP 800-63B-4) based on how passwords are really attacked:

- A password used on its own, with no second factor, must be at least **15 characters**; with a second factor, at least 8.
- Allow long passwords, at least 64 characters, and spaces, so passphrases such as `correct horse staple` work.
- Do **not** demand particular mixtures of character types.
- Do **not** force changes on a schedule. Force a change when there is evidence the password was stolen.
- Check every new password against a **blocklist** of common, expected and breached passwords.

```python run
blocklist = {"password", "123456", "sunshine", "tundemart2026", "lagos2026!"}

for pw in ["sunshine", "Lagos2026!", "Ada-loves-garri-1", "correct horse staple"]:
    problems = []
    if len(pw) < 15:
        problems.append("too short")
    if pw.lower() in blocklist:
        problems.append("on the blocklist")
    print(f"{pw!r:24} {problems or 'fine'}")
```

`{pw!r:24}` prints the password with quotes (the `!r` asks for its `repr`) and pads it to 24 characters. `problems or 'fine'` prints the list, or `'fine'` when the list is empty, because an empty list counts as false.

Notice that `Ada-loves-garri-1` passes these checks but contains the account name. Your final exercise adds that rule too.

%% question q-pw-salt | choice
Chidi changes the shop to add a random salt to every password before hashing. What does the salt achieve?
%% choice correct
Two people with the same password get different hashes, and tables of hashes calculated in advance stop working
%% choice
A weak password such as `sunshine` becomes hard to guess
%% choice
The hash is encrypted, so it can be decrypted if a user forgets their password
%% choice
The salt must be kept secret, so an attacker without it cannot test guesses
%% explain
A salt makes every hash unique and forces the attacker to work on each account separately. It is stored in the open beside the hash, so it does not stop guessing: `sunshine` is still found on the first try. Slow hashing and good password rules deal with weak passwords.
%% end

%% question q-pw-two-salts | predict
What does this print?

```python
import hashlib
a = hashlib.pbkdf2_hmac("sha256", b"sunshine", b"salt-1", 1000).hex()
b = hashlib.pbkdf2_hmac("sha256", b"sunshine", b"salt-2", 1000).hex()
print(a == b, len(a))
```
%% answer
False 64
%% explain
The password is the same but the salts differ, so the results differ. PBKDF2 with SHA-256 gives 32 bytes, which is 64 hexadecimal characters.
%% end

%% question q-pw-rules | multi
Zainab is rewriting TundeMart's password rules. Which of these match NIST's 2025 advice?
%% choice correct
A password used without a second factor must have at least 15 characters
%% choice correct
Check new passwords against a list of common and breached passwords
%% choice correct
Allow passphrases of at least 64 characters, spaces included
%% choice
Make everyone change their password every 90 days
%% choice
Require a capital letter, a digit and a symbol in every password
%% explain
NIST now asks for length and blocklists, and allows long passphrases. Scheduled changes and composition rules are out: they push people towards predictable patterns such as `Password1!`. A change is still required when there is evidence that a password was stolen.
%% end

## Your turn

%% exercise ex-pw-hash | Salt and stretch
Write `hash_password(password, salt, rounds)` that returns the PBKDF2-HMAC-SHA256 hash of the text `password` as hexadecimal text. `salt` is already bytes; `rounds` is the number of rounds.
%% starter
import hashlib

def hash_password(password, salt, rounds):
    # Encode the password, then call hashlib.pbkdf2_hmac
    pass
%% solution
import hashlib

def hash_password(password, salt, rounds):
    return hashlib.pbkdf2_hmac("sha256", password.encode(), salt, rounds).hex()
%% tests
import hashlib
expect(hash_password("sunshine", b"ab", 1000), hashlib.pbkdf2_hmac("sha256", b"sunshine", b"ab", 1000).hex(), "sunshine with the salt ab")
check(hash_password("sunshine", b"ab", 1000) != hash_password("sunshine", b"cd", 1000), "a different salt gives a different hash")
check(hash_password("sunshine", b"ab", 1000) != hash_password("sunshine", b"ab", 2000), "more rounds give a different hash")
expect(len(hash_password("x", b"s", 10)), 64, "the result is 64 hexadecimal characters")
check(calls("pbkdf2_hmac"), "use hashlib.pbkdf2_hmac")
%% hint
`password.encode()` turns the text into bytes. The first argument to `hashlib.pbkdf2_hmac` is the name of the hash, `"sha256"`.
%% hint
`hashlib.pbkdf2_hmac("sha256", password.encode(), salt, rounds)` returns bytes; add `.hex()` to turn them into text.
%% end

%% exercise ex-pw-check | Check a stored password
Write `check_password(password, stored)`. `stored` looks like `pbkdf2_sha256$ROUNDS$SALT$HASH`, with the salt and hash in hexadecimal. Return `True` if `password` matches. Return `False` if it does not, or if the first part is not `pbkdf2_sha256`. Read the rounds from the string, and compare with `hmac.compare_digest()`.
%% starter
import hashlib, hmac

def check_password(password, stored):
    algorithm, rounds, salt, expected = stored.split("$")
    # Refuse other algorithms, then hash the password the same way and compare
    pass
%% solution
import hashlib, hmac

def check_password(password, stored):
    algorithm, rounds, salt, expected = stored.split("$")
    if algorithm != "pbkdf2_sha256":
        return False
    key = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(rounds))
    return hmac.compare_digest(key.hex(), expected)
%% tests
import hashlib
def stored_for(pw, salt, rounds, name="pbkdf2_sha256"):
    return f"{name}${rounds}${salt.hex()}$" + hashlib.pbkdf2_hmac("sha256", pw.encode(), salt, rounds).hex()
s = stored_for("Jollof&Plantain&Pepper7", b"0123456789abcdef", 1000)
expect(check_password("Jollof&Plantain&Pepper7", s), True, "the right password")
expect(check_password("sunshine", s), False, "a wrong password")
expect(check_password("jollof&plantain&pepper7", s), False, "capital letters matter")
expect(check_password("Lagos2026!", stored_for("Lagos2026!", b"another-salt", 2500)), True, "the rounds come from the string")
expect(check_password("Lagos2026!", stored_for("Lagos2026!", b"x", 1000, "sha256")), False, "another algorithm is refused")
check(calls("compare_digest"), "compare with hmac.compare_digest()")
%% hint
After the `if algorithm != "pbkdf2_sha256": return False` check, turn the parts back into the right types: `bytes.fromhex(salt)` and `int(rounds)`.
%% hint
Hash with `hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(rounds))`, then `return hmac.compare_digest(key.hex(), expected)`.
%% end

%% exercise ex-pw-rules | Challenge: TundeMart's password rules
Write `password_problems(password, username, blocklist)` that returns a list of problems, in this order:

- `"shorter than 15 characters"` if the password has fewer than 15 characters
- `"contains the user name"` if the user name appears anywhere in it, ignoring capitals
- `"on the blocklist"` if the password, ignoring capitals, matches a word in `blocklist`

A good password gives an empty list.
%% starter
def password_problems(password, username, blocklist):
    problems = []
    # Three checks, in order
    return problems
%% solution
def password_problems(password, username, blocklist):
    problems = []
    if len(password) < 15:
        problems.append("shorter than 15 characters")
    if username.lower() in password.lower():
        problems.append("contains the user name")
    if password.lower() in [word.lower() for word in blocklist]:
        problems.append("on the blocklist")
    return problems
%% tests
bl = ["password", "sunshine", "PasswordPassword"]
expect(password_problems("sunshine", "ada", bl), ["shorter than 15 characters", "on the blocklist"], "sunshine")
expect(password_problems("Ada-loves-garri-1", "ada", bl), ["contains the user name"], "the name inside the password")
expect(password_problems("correct horse staple", "chidi", bl), [], "a good passphrase")
expect(password_problems("passwordpassword", "bayo", bl), ["on the blocklist"], "the blocklist ignores capitals")
expect(password_problems("Bayo2026Bayo2026", "BAYO", []), ["contains the user name"], "the name check ignores capitals")
expect(password_problems("short", "zainab", []), ["shorter than 15 characters"], "only too short")
%% hint
Lower-case both sides before comparing: `username.lower() in password.lower()`.
%% hint
For the blocklist, build a lower-case copy first: `[word.lower() for word in blocklist]`, then test `password.lower() in` that list.
%% end

## What you learned

- A hash cannot be reversed, but it can be **guessed**: attackers hash likely passwords offline and compare, billions of times a second against a fast hash like SHA-256.
- Identical unsalted hashes reveal shared passwords. A random, per-account **salt**, stored openly beside the hash, makes every hash unique and stops tables calculated in advance.
- **Slow, memory-hard** functions make each guess expensive: Argon2id first, then scrypt, bcrypt for older systems, and PBKDF2-HMAC-SHA256 with at least 600,000 rounds where approved algorithms are required.
- Store the algorithm, rounds, salt and hash together, compare with `hmac.compare_digest`, and upgrade old hashes when people log in.
- Good rules are about length and blocklists, not symbols and forced changes: at least 15 characters for a password used alone, and no breached or common passwords.
