---
title: Integrity Vault
engine: judge
---
Welcome to **Integrity Vault**, the hands-on Cyber Lab for **Cryptography Basics**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | Digest Verifier
Read a message on line 1 and an expected SHA-256 hex digest on line 2. Print `MATCH` or `TAMPERED`.
%% config
mode: io
par: 4
%% in Valid
hello
2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824
%% out
MATCH
%% in Tampered
hello!
2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824
%% out
TAMPERED
%% in hidden
abc
ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad
%% out
MATCH
%% starter
import hashlib, hmac
# Read message and expected hash
%% solution
import hashlib, hmac
msg = input().encode()
exp = input().strip()
print("MATCH" if hmac.compare_digest(hashlib.sha256(msg).hexdigest(), exp) else "TAMPERED")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | HMAC Authenticator
Read key (line 1), message (line 2), and hex tag (line 3). Print `VALID` if HMAC-SHA256 matches, else `FORGED`.
%% config
mode: io
par: 5
%% in Valid
k
ok
45f267f06615c3486007e6d79b367b6a77ec543a41e5890e9f1ff9c6ca31e8d7
%% out
VALID
%% in Forged
k
ok
0000
%% out
FORGED
%% in hidden
s
msg
a2034531722b0dcbe6e84fcf4f110643308566e7b90bbecce64ab7073e86469d
%% out
VALID
%% starter
import hmac, hashlib
# Verify HMAC-SHA256
%% solution
import hmac, hashlib
k, m, tag = input().encode(), input().encode(), input().strip()
got = hmac.new(k, m, hashlib.sha256).hexdigest()
print("VALID" if hmac.compare_digest(got, tag) else "FORGED")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | Base64 Decoder
Read a Base64-encoded UTF-8 string and print the decoded text.
%% config
mode: io
par: 3
%% in Simple
Q3liZXJRdWVzdA==
%% out
CyberQuest
%% in Hello
aGVsbG8=
%% out
hello
%% in hidden
c2FmZQ==
%% out
safe
%% starter
import base64
# Decode base64 input
%% solution
import base64
print(base64.b64decode(input().strip()).decode())
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
