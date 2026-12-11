---
title: "How Computers Talk: Layers and Packets"
---
Amara is on the office Wi-Fi, ordering two bags of garri from TundeMart's website on her phone. She taps **Order**, and a second later the order is on the shop server across the room. What happened in that second?

Her phone did not send one big message. It cut the order into small pieces, wrapped each piece in several labels, and sent them across the network, where the server checked them, put them back in order and unwrapped them. Every attack and every defence in networking happens somewhere in that process: an attacker forges a label, a defender reads one. This lesson follows Amara's order from her phone to the server, so that later modules can talk about "packets", "ports" and "handshakes" without losing you.

## Messages travel in packets

Networks carry data in small pieces called **packets**. Think of moving house: instead of one enormous lorry that blocks the road, you send many numbered boxes, each with the address written on it. Boxes can travel by different routes, share the road with everyone else, and if one goes missing, only that box needs sending again.

Each packet has a **header**, the label with the addresses and the box number, and a **payload**, the piece of the message inside.

```python run
message = "ORDER 4471: 2 bags of garri, deliver to Yaba"
size = 12
number = 1
for start in range(0, len(message), size):
    print("Packet", number, ":", message[start:start + size])
    number = number + 1
```

`range(0, len(message), size)` counts 0, 12, 24, 36: the starting position of each piece. On a real network a packet holds up to about 1,500 characters, not 12.

Packets do not always arrive in the order they were sent, because they can take different routes. The numbers in the headers let the receiver put them back together.

```python run
arrived = [(3, "garri, "), (1, "ORDER 4471: "), (4, "deliver to Yaba"), (2, "2 bags of ")]
arrived.sort()
order = ""
for number, text in arrived:
    order = order + text
print(order)
```

`sort()` orders the pairs by their first item, the packet number, so the pieces line up before they are joined.

## Layers: envelopes inside envelopes

Getting a packet across a network involves several separate jobs, and each job is handled by a **layer**. The model the internet uses, called **TCP/IP**, has four:

| Layer | Its job | Examples | Address it uses |
| --- | --- | --- | --- |
| Application | what the message means | HTTP (web), DNS, SSH | names such as `shop.tundemart.internal` |
| Transport | which program, and whether delivery is checked | TCP, UDP | **ports**, such as 443 |
| Internet | which computer, across networks | IP | **IP addresses**, such as `10.10.0.21` |
| Link | the next hop on this local network | Ethernet, Wi-Fi | **MAC addresses**, such as `02:42:0a:0a:00:15` |

Each layer wraps the layer above it, like a letter put in an envelope, the envelope put in a courier's bag and the bag loaded into a van. This wrapping is called **encapsulation**. On arrival, each layer opens its own wrapping and passes the contents up.

You will also hear people talk about the older **OSI model**, which splits the same jobs into seven layers, and security people use its numbers as shorthand. "Layer 2" means the link layer (MAC addresses), "layer 3" means IP, "layer 4" means TCP and UDP, and "layer 7" means the application.

```python run
data = "POST /cart/add HTTP/1.1"
segment = {"src_port": 53122, "dst_port": 443, "data": data}
packet = {"src_ip": "10.10.0.9", "dst_ip": "10.10.0.21", "data": segment}
frame = {"src_mac": "3c:22:fb:91:4e:07", "dst_mac": "02:42:0a:0a:00:15", "data": packet}

print("Link:       ", frame["src_mac"], "->", frame["dst_mac"])
print("Internet:   ", frame["data"]["src_ip"], "->", frame["data"]["dst_ip"])
print("Transport:  ", "port", frame["data"]["data"]["dst_port"])
print("Application:", frame["data"]["data"]["data"])
```

Each dictionary holds the one inside it under `"data"`, so reading the order means opening `["data"]` once per layer, exactly as the server does.

%% question q-net-layer | choice
A firewall rule says "block anything going to port 3306". Which layer's information does the firewall need to read?
%% choice
Link: the MAC address
%% choice
Internet: the IP address
%% choice correct
Transport: the port number
%% explain
Ports belong to the transport layer, where TCP and UDP decide which program on a machine gets the data. That is why security people sometimes call this a "layer 4" rule. A rule that blocks a whole computer would use its IP address, at layer 3.
%% end

## Your machine on the network

Your workstation has an address at each layer. `ip addr` shows them; `ip route` shows where packets go.

```shell sim label="Analyst workstation"
ip addr
ip route
ping -c 2 shop.tundemart.internal
traceroute shop.tundemart.internal
```

In `ip addr`, `link/ether` is your **MAC address**, the link layer's address, burned into the network card. `inet 10.10.0.5/24` is your **IP address** (the next lesson explains the `/24`). `ip route` says that addresses in `10.10.0.0/24` are reached directly, and everything else goes to `10.10.0.1`, the **gateway**: the router that connects the office to the internet.

`ping` asks a machine "are you there?" and times the answer: about 0.4 milliseconds here, because the server is on the same network. `traceroute` lists every router a packet passes on its way; to the shop server there is only one hop, the server itself.

## TCP: the careful courier

The transport layer offers two ways to send. **TCP** is the careful courier. Before sending anything, the two machines agree to talk with a **three-way handshake**:

1. **SYN**: "Can we talk?"
2. **SYN-ACK**: "Yes. Can you hear me?"
3. **ACK**: "Yes."

After that, every packet is numbered, the receiver acknowledges what arrives, and anything that is not acknowledged is sent again. Data arrives complete and in order, which is why the web, email, SSH and file transfers all use TCP.

```python run
packets = ["ORDER 4471: ", "2 bags of ", "garri, ", "deliver to Yaba"]
lost_once = {2}
received = []
for number, text in enumerate(packets, start=1):
    if number in lost_once:
        print("Packet", number, "not acknowledged, so TCP sends it again")
    received.append(text)
print("Server got:", "".join(received))
```

`enumerate(packets, start=1)` gives each item together with its number, counting from 1.

## UDP: the quick postcard

**UDP** is the postcard: no handshake, no acknowledgements, nothing resent. That makes it lighter and faster, which suits jobs where speed matters more than perfection: DNS lookups (one small question, one small answer), voice and video calls, and online games. When a UDP packet is lost, it is gone, and you hear a glitch in the call.

```python run
packets = ["ORDER 4471: ", "2 bags of ", "garri, ", "deliver to Yaba"]
lost = {2}
received = []
for number, text in enumerate(packets, start=1):
    if number in lost:
        continue
    received.append(text)
print("Receiver got:", "".join(received))
```

`continue` skips the rest of the loop for that packet. Two bags of what? With UDP, nobody asks.

```shell sim label="Analyst workstation"
dig tundemart.example
```

The last lines of `dig` show which server answered and how: `(UDP)`. Name lookups are the most common UDP traffic on almost every network.

%% question q-net-udp | multi
Select every job that would normally use UDP rather than TCP.
%% choice correct
Looking up the address of `tundemart.example`
%% choice correct
A video call between Tunde and a supplier
%% choice
Downloading an invoice as a PDF
%% choice
Logging in to the shop server with SSH
%% explain
DNS lookups and live calls care about speed: a lost packet is better skipped than waited for. A PDF must arrive complete and SSH must not lose a single keystroke, so both use TCP, with its handshake and resending.
%% end

## Watching real packets

A **packet capture** records packets as they pass, and `tcpdump` is the standard tool for it. Capturing traffic can expose other people's data, so it needs administrator rights; on the shop server you are allowed it through `sudo`.

```shell sim label="Shop web server" host="web01"
sudo tcpdump -c 6
```

Each line shows the time, then `source > destination`, where the last number after the dots is the port. `Flags [S]` is a SYN, `[S.]` a SYN-ACK (the dot means ACK) and `[P.]` a packet carrying data. Half of them are ordinary: your own SSH session, and a phone (`10.10.0.9`) starting a handshake with the website. The other three are not. The **server itself** asks `198.51.100.23` for a file called `/x.sh`, receives it, and then sends a SYN to the same address on port **4444**, a port that attack tools often use for remote control.

```python run
line = "09:16:02.004512 IP 10.10.0.21.51544 > 198.51.100.23.4444: Flags [S], seq 2015, win 64240, length 0"
fields = line.split()
dst_ip, dst_port = fields[4].rstrip(":").rsplit(".", 1)
print("From:", fields[2])
print("To:", dst_ip, "port", dst_port)
print("Flags:", fields[6].strip("[],"))
```

`rstrip(":")` removes the colon at the end, and `rsplit(".", 1)` splits once, starting from the right, because the address has dots of its own. `strip("[],")` removes those characters from both ends.

%% question q-net-rsplit | predict
What does this program print?

```python
print("10.10.0.21.443".rsplit(".", 1))
```
%% answer
['10.10.0.21', '443']
%% explain
`rsplit(".", 1)` makes one split only, at the last dot, so the IP address stays whole and the port comes out on its own. A plain `split(".")` would give five pieces.
%% end

%% redteam How scanners use the handshake
A scanner sends a SYN to a port. A SYN-ACK back means the door is open; a refusal means closed. It never sends the final ACK, and it can knock on thousands of doors a second.
%% end

%% blueteam Servers that start conversations
A web server answers connections; it rarely needs to start them. A server opening connections to an unknown internet address, especially on an unusual port such as 4444, deserves an alert. Module 12 shows how to write that rule.
%% end

## Your turn

%% exercise ex-net-chunks | Cut a message into packets
Print `message` in packets of 10 characters, one packet per line.

```output
ORDER 4471
: 2 bags o
f garri
```
%% starter
message = "ORDER 4471: 2 bags of garri"
# Print the message 10 characters at a time
%% solution
message = "ORDER 4471: 2 bags of garri"
for start in range(0, len(message), 10):
    print(message[start:start + 10])
%% tests
expect_output("ORDER 4471\n: 2 bags o\nf garri")
check(uses("For"), "uses a loop")
%% hint
`range(0, len(message), 10)` gives the start of each packet: 0, 10, 20.
%% hint
Inside the loop, print the slice `message[start:start + 10]`.
%% end

%% exercise ex-net-reassemble | Put the packets back together
Write a function `reassemble(packets)` that takes a list of `(number, text)` pairs in any order and returns the full message, with the pieces joined in number order.

For example, `reassemble([(2, "world"), (1, "hello ")])` returns `"hello world"`.
%% starter
def reassemble(packets):
    # Sort the packets by number, then join the text
    pass
%% solution
def reassemble(packets):
    message = ""
    for number, text in sorted(packets):
        message = message + text
    return message
%% tests
expect(reassemble([(2, "world"), (1, "hello ")]), "hello world", "two packets")
expect(reassemble([(3, "garri, "), (1, "ORDER 4471: "), (4, "deliver to Yaba"), (2, "2 bags of ")]), "ORDER 4471: 2 bags of garri, deliver to Yaba", "Amara's order")
expect(reassemble([(1, "only one")]), "only one", "a single packet")
expect(reassemble([]), "", "no packets")
%% hint
`sorted(packets)` returns the pairs in number order, because pairs are compared by their first item.
%% hint
Start with an empty string and add each piece of text in turn.
%% end

%% exercise ex-net-halfopen | Challenge: spot the scanner
Write a function `half_open(events)` that takes a list of `(source, flag)` pairs, where the flag is `"SYN"` or `"ACK"`. Return a sorted list of the sources that sent at least one `SYN` but never an `ACK`: they knocked but never finished a handshake, which is what a scanner does. List each source once.
%% starter
def half_open(events):
    # Find sources that sent SYN but never ACK
    pass
%% solution
def half_open(events):
    syn = set()
    ack = set()
    for source, flag in events:
        if flag == "SYN":
            syn.add(source)
        elif flag == "ACK":
            ack.add(source)
    return sorted(syn - ack)
%% tests
events = [("10.10.0.9", "SYN"), ("10.10.0.9", "ACK"), ("203.0.113.45", "SYN"), ("203.0.113.45", "SYN"), ("203.0.113.45", "SYN")]
expect(half_open(events), ["203.0.113.45"], "the scanner, listed once")
expect(half_open([("10.10.0.7", "SYN"), ("10.10.0.7", "ACK")]), [], "a normal connection")
expect(half_open([("b", "SYN"), ("a", "SYN")]), ["a", "b"], "sorted result")
expect(half_open([]), [], "no traffic")
%% hint
Keep two sets: sources seen sending `SYN`, and sources seen sending `ACK`.
%% hint
Set subtraction, `syn - ack`, keeps the sources in the first set that are not in the second. `sorted()` turns the set into a sorted list.
%% end

## What you learned

- Data travels in **packets**: a **header** with addresses and a number, and a **payload**. Numbers let the receiver put them back in order.
- The **TCP/IP** model has four layers: application, transport (ports), internet (IP addresses) and link (MAC addresses). Each wraps the one above: **encapsulation**. "Layer 2, 3, 4, 7" come from the OSI model.
- `ip addr` shows your MAC and IP addresses, `ip route` your **gateway**, and `ping` and `traceroute` whether and how a machine can be reached.
- **TCP** starts with a three-way handshake (SYN, SYN-ACK, ACK) and resends lost packets; **UDP** sends without checking, for speed.
- `tcpdump` captures packets; a server starting connections to an unknown address and port deserves attention.
- In Python, `range()` with a step, `sort()`, nested dictionaries, `enumerate()`, `rsplit()` and sets model how networks carry data.
