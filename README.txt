PINOY SUPER LIGA WEBSITE, WITH ITS OWN SERVER
=============================================

This version runs entirely on your own server. It doesn't need Claude, and nobody needs
a Claude account:
- Visitors see the schedule, scores, standings, teams, news and gallery.
- Players register, join a roster with their team code, or sign up as free agents.
  Each browser remembers its own registration.
- Admins open /admin and sign in with the league's admin password.

It needs Node.js 18 or newer. No other software or packages are needed.


WHAT'S IN THIS FOLDER
server.js           The server: website, database, photo storage and admin login
package.json        Tells hosts how to start it ("npm start")
public/             The website pages (one HTML file per page), css, js and images
  js/server.js      Connects the pages to the server
  js/app.js         The public pages
  js/admin.js       The admin page
starter-data/       Your league data and images from the Claude version (seasons, teams,
                    games, news, partners, settings, team codes). They're loaded
                    automatically the very first time the server starts.
data/               Made by the server when it runs. ALL league data, photos and backups
                    live here. Never delete it.


SETTINGS (set these on your host as "environment variables")
ADMIN_PASSWORD   The admin password (at least 8 characters). Required for the first start.
                 Forgot the password? Change this value on your host and restart: the
                 admin password becomes the new value.
DATA_DIR         Where to keep the data folder. On a host, point this at the persistent
                 disk/volume (for example /var/data) so nothing is lost when it restarts.
PORT             Set automatically by most hosts. Defaults to 3000.


PUT IT ONLINE: RENDER (render.com)
1. Put this folder in a GitHub repository (private is fine).
2. On Render: New > Web Service > choose the repository.
     Runtime: Node    Build command: npm install    Start command: npm start
     Instance type: Starter or higher. A paid instance is needed to add a disk.
3. Add a Disk: Mount path /var/data, size 1 GB (plenty for a league).
4. Environment: DATA_DIR = /var/data   and   ADMIN_PASSWORD = your password
5. Deploy. Open the address Render gives you, then add your own domain under Settings
   > Custom Domains if you have one.

PUT IT ONLINE: RAILWAY (railway.app)
1. New Project > Deploy from GitHub repo (this folder).
2. Add a Volume to the service, mounted at /var/data.
3. Variables: DATA_DIR = /var/data   and   ADMIN_PASSWORD = your password
4. Settings > Networking > Generate Domain (or add your own domain).

ANY OTHER SERVER (a VPS, or a computer that stays on)
  ADMIN_PASSWORD="your password" node server.js
Keep it running with a process manager such as pm2 or systemd, and put it behind HTTPS
(for example Caddy or nginx).

Basic shared web hosting that only serves HTML files (many cPanel/GoDaddy plans) can't
run the server. It needs a host that runs Node.js.

TRY IT ON YOUR OWN COMPUTER FIRST (optional)
Install Node.js from nodejs.org, open a terminal in this folder and run:
  Mac/Linux:  ADMIN_PASSWORD="choose-one" node server.js
  Windows:    set ADMIN_PASSWORD=choose-one && node server.js
Then open http://localhost:3000 and http://localhost:3000/admin


PAGE ADDRESSES (no ".html")
/  /schedule  /standings  /playoffs  /teams  /free-agents  /register  /gallery
/past-seasons  /rules  /admin


KEEPING DATA SAFE
- Every change an admin makes is saved straight away to data/db.json. Photos and logos
  are saved in data/uploads.
- Once a day the server keeps a copy of the database in data/backups. The last 30 days
  are kept.
- Admin > Settings > "Download full backup" saves everything to your computer as well.
- To load a backup file into the server:  node server.js import "League backup.json"
  (Put a folder named "uploads" beside the file to bring photos along.) The current data
  is copied to data/backups first.
- Your host's disk/volume backups (if offered) add one more layer.
- The data folder holds players' contact details. Keep it and any backups private.


SECURITY, IN SHORT
- The admin password is stored only as a salted hash. Signing in gives that browser a
  30-day admin session. Changing the password (Admin > Settings) signs out every other
  admin. "Sign out of admin" ends the session on that browser.
- Too many wrong passwords from one address are slowed down.
- Only signed-in admins can change league data or upload images, and only they can see
  registrations, contact details and team codes.
- Visitors can only change their own registration. Joining a roster is checked on the
  server against the team code.


GOOD TO KNOW
- Player registrations made on the Claude version are kept for admins. Players see them as
  "their own" only in the browser where they registered on the new site.
- Your schedule from the Claude version has some games entered twice (for example
  TEAM 2 1 vs TEAM A, Week 3). Delete the extras in Admin > Schedule and scores if they
  weren't meant to be there.
