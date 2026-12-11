---
title: "Client-Side Web Defence: module quiz"
pass: 70
---
Twelve questions on the whole module: cross-site scripting and escaping, forged requests, stolen clicks and Content Security Policy. Several show a short program; work out what each line does before you answer.

%% question q1 | choice
What is cross-site scripting (XSS)?
%% choice
Sending thousands of requests to a website until it stops answering
%% choice correct
Outside text included in a page as HTML, so the browser runs a stranger's script as if it were the site's own
%% choice
A website reading the cookies of another website
%% choice
Guessing a login form's password with a script
%% explain
XSS is injection into a web page. The browser cannot tell the site's own HTML from text a visitor supplied, so a `<script>` tag or an `onerror` attribute in that text runs with everything the page has: its content, its cookies (unless HttpOnly) and the visitor's session.
%% end

%% question q2 | predict
What does this program print?

```python
import html
name = "<b>Ngozi</b> & Femi"
print(f"<p>{html.escape(name)}</p>")
```
%% answer
<p>&lt;b&gt;Ngozi&lt;/b&gt; &amp; Femi</p>
%% explain
Only the outside text is escaped: the name's `<` and `>` become `&lt;` and `&gt;` and the `&` becomes `&amp;`. The `<p>` tags around it are Chidi's own HTML, written in the f-string, so they stay as they are.
%% end

%% question q3 | multi
Which of these are safe ways to put a customer's text into a page?
%% choice correct
`html.escape(text)` when the text goes between two tags
%% choice correct
`element.textContent = text` in the page's JavaScript
%% choice correct
For a link address, allowing only `http` and `https`, then escaping it
%% choice
Deleting every `<script>` from the text before showing it
%% choice
`element.innerHTML = text` in the page's JavaScript
%% explain
Escaping, `textContent` and an allowlist of address schemes all make the browser treat the text as text. Deleting `<script>` misses hundreds of other spellings, such as `<img src=x onerror=...>`, and `innerHTML` reads the text as HTML.
%% end

%% question q4 | fill
Fill in the blank with the directive a browser falls back to when a policy has no `script-src`, so the program prints the sources that apply to scripts.

```python
policy = {"default-src": ["'self'"], "img-src": ["'self'", "https://img.cdn.example"]}
sources = policy.get("script-src", policy.get("___"))
print(sources)
```
%% answer
default-src
%% expected
["'self'"]
%% explain
`default-src` is the fallback for scripts, styles, images, connections and plug-ins when they have no rule of their own. It is not a fallback for `form-action`, `frame-ancestors` or `base-uri`, which must be written out.
%% end

%% question q5 | choice
Which detail in Wednesday's log showed that the ₦7,800 rice price was not Zainab's own edit?
%% choice
The request came from Zainab's phone, `10.10.0.12`
%% choice
The request used `POST`
%% choice correct
Its Referer was `https://rice-prices-ng.example/`, not the shop's own product page
%% choice
The shop answered with `302 Found`
%% explain
Zainab's real edits were sent from the shop's admin page, so their Referer was a shop address. The rice change arrived while her browser was showing another website. Her phone and her cookie were used, which is exactly what CSRF does, so the address alone proves nothing.
%% end

%% question q6 | multi
Suppose Chidi's shop changed prices with a link, such as `GET /admin/price?id=7&price=7800`. Which statements are true?
%% choice correct
A link on another website could change a price, because `SameSite=Lax` cookies are sent when someone follows a link
%% choice correct
Price changes should use `POST`, protected by an anti-forgery token
%% choice
`SameSite=Lax` would stop this, because the link is on another website
%% choice
Browsers never attach cookies to `GET` requests
%% explain
`Lax` keeps cookies off cross-site form posts and background requests, but sends them when a visitor follows an ordinary link, so that customers arriving from a search engine stay logged in. A change made by a `GET` link is therefore still open to forgery. Changes belong in `POST` requests with a token.
%% end

%% question q7 | predict
What does this program print?

```python
import hmac

def token_ok(a, b):
    return bool(b) and hmac.compare_digest(a, b)

print(token_ok("x7Q", "x7Q"), token_ok("x7Q", ""), token_ok("", ""))
```
%% answer
True False False
%% explain
Matching tokens pass. An empty form token fails at `bool(b)`, before any comparison, which also stops two empty tokens from matching each other. `and` returns `False` as soon as its left side is false.
%% end

%% question q8 | choice
Which header stops other websites from showing the shop's admin page in a frame, and wins if `X-Frame-Options` says something different?
%% choice correct
`Content-Security-Policy: frame-ancestors 'none'`
%% choice
`X-Content-Type-Options: nosniff`
%% choice
`Referrer-Policy: no-referrer`
%% choice
`Strict-Transport-Security: max-age=31536000`
%% explain
`frame-ancestors` lists who may frame a page, and the standard says browsers follow it instead of `X-Frame-Options` when both are sent. The other headers stop file-type guessing, limit the Referer and enforce HTTPS.
%% end

%% question q9 | order
Put the lines in order so the program prints `default-src 'self'; frame-ancestors 'none'`. One line does not belong.
%% lines
needs = {"default-src": ["'self'"], "frame-ancestors": ["'none'"]}
parts = [name + " " + " ".join(sources) for name, sources in needs.items()]
policy = "; ".join(parts)
print(policy)
%% distractors
policy = ", ".join(parts)
%% expected
default-src 'self'; frame-ancestors 'none'
%% explain
The dictionary must exist before each directive is written out, and the directives must exist before they are joined. A Content Security Policy separates its directives with semicolons; a comma would make the browser read one long, broken directive.
%% end

%% question q10 | fill
Fill in the blank with a `secrets` function that makes a random **text** value suitable for a nonce.

```python
import secrets
nonce = secrets.___(16)
print(type(nonce).__name__, len(nonce) >= 16)
```
%% answer
token_urlsafe|token_hex
%% expected
str True
%% explain
`secrets.token_urlsafe(16)` and `secrets.token_hex(16)` both turn 16 random bytes into text that fits in a header and an HTML attribute. `secrets.token_bytes(16)` gives raw bytes, which would need encoding first. Whichever you use, make a new nonce for every response.
%% end

%% question q11 | multi
Which statements about Content Security Policy are true?
%% choice correct
`script-src 'self'` blocks `<script>alert(1)</script>` written inside the page
%% choice correct
A nonce must be new for every response
%% choice correct
`Content-Security-Policy-Report-Only` reports violations without blocking anything
%% choice
`'unsafe-inline'` is safe as long as the site also escapes its output
%% choice
`default-src 'none'` also stops other websites from framing the page
%% explain
`'self'` allows script files from the page's own origin, not inline scripts. A nonce that repeats can be copied by an attacker, and report-only mode is for testing a policy before enforcing it. `'unsafe-inline'` lets every injected inline script run, which removes the safety net for the escaping you missed, and `frame-ancestors` never falls back to `default-src`.
%% end

%% question q12 | choice
Why does a cross-site scripting hole on the shop defeat its anti-forgery tokens?
%% choice
Escaping removes the tokens from the forms
%% choice correct
A script running on the shop's own page can read the token from the page and send it with a same-origin request
%% choice
Tokens only work when the session cookie has no HttpOnly flag
%% choice
The browser sends the token to every website the visitor opens
%% explain
Tokens work because other websites cannot read the shop's pages. An injected script is not another website: it runs inside the shop's page, can read the hidden field and sends requests labelled `same-origin`. That is why XSS must be fixed first.
%% end
