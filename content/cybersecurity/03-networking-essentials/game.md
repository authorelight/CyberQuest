---
title: Packet Router
engine: judge
---
Welcome to **Packet Router**, the hands-on Cyber Lab for **Networking Essentials**. Write clean Python solutions to pass every visible and hidden security verification test.

%% level l1 | Subnet Match
Read a CIDR subnet on line 1 and an IPv4 address on line 2. Print `IN` if the IP is inside the subnet, else `OUT`.
%% config
mode: io
par: 4
%% in Inside
10.0.0.0/24
10.0.0.42
%% out
IN
%% in Outside
10.0.0.0/24
10.0.1.5
%% out
OUT
%% in hidden
192.168.1.0/28
192.168.1.14
%% out
IN
%% starter
import ipaddress
# Read CIDR and IP
%% solution
import ipaddress
net = ipaddress.ip_network(input().strip())
ip = ipaddress.ip_address(input().strip())
print("IN" if ip in net else "OUT")
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l2 | Protocol Classifier
Read a port number. Print `HTTPS` for 443, `SSH` for 22, `DNS` for 53, `HTTP` for 80, or `OTHER`.
%% config
mode: io
par: 4
%% in 443
443
%% out
HTTPS
%% in 22
22
%% out
SSH
%% in hidden
8443
%% out
OTHER
%% starter
# Map port number to protocol name
%% solution
m = {443: "HTTPS", 22: "SSH", 53: "DNS", 80: "HTTP"}
print(m.get(int(input()), "OTHER"))
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end

%% level l3 | Usable Host Count
Read a CIDR subnet (e.g. `10.20.30.0/26`). Print the number of usable host addresses (`num_addresses - 2`).
%% config
mode: io
par: 3
%% in /26
10.20.30.0/26
%% out
62
%% in /24
192.168.1.0/24
%% out
254
%% in hidden
10.0.0.0/28
%% out
14
%% starter
import ipaddress
# Print usable hosts
%% solution
import ipaddress
print(ipaddress.ip_network(input().strip()).num_addresses - 2)
%% hint
Read the input format and expected output in the visible test cases carefully.
%% hint
Keep your solution concise and test edge cases like empty strings or boundary values.
%% end
