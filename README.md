# PackSport

> Play. Debrief. Progress.

A multi-sport performance tracking app. After each match, players rate each other by category, and every player gets a card with a radar chart that compares how others see them with how they see themselves. The MVP covers 5-a-side football; the data model is multisport from the start.

## Status

Early development. The web version comes first, mobile after V1.

| Part | State |
|---|---|
| Backend | Spring Boot scaffold, JWT authentication (`account` module), `player` module with handles, `sport` module (multisport configuration, football scoring rules), `match` module (pickup matches, score, player stats), `team` module (teams, their crest, colour, captains and season), `media` module (uploaded images: profile photo, in a local folder or S3) |
| Player app (`app/`) | Account, rating, card, profile and match screens, on phones and on a desktop layout: see [What the player app does](#what-the-player-app-does) |
| Back office (`backoffice/`) | Not started |

### What the player app does

**Account**
- Sign-up: email, password (its rules checked while typing) typed twice (the confirmation is outlined in red while the two differ), nickname and/or real name, sex (Homme / Femme / Non défini, #183).
- Self-assessment right after ("Comment tu te vois ?"): one slider per category, skippable, redone later from "Réglages".
- Login, forgotten password, and the email links (confirm the email, reset the password).

**Navigation**
- Phone: a floating, rounded tab bar (#233): "Accueil", "Matchs", the raised "Noter" button, "Mon Pack" and "Social". The other tabs show their icon alone; the active one is a slanted pill in the brand colour with its icon and its name (#242), which widens with a spring and bounces its icon (no motion with reduced motion); the tabs on each side of "Noter" share two equal halves, so the button stays in the middle (#254). The avatar in a screen header opens "Réglages", which also leads to the self-assessment.
- An unconfirmed email shows a notice on the home page with "Renvoyer l’email" inside it.
- Badges: "Noter" counts the players left to rate; "Matchs" ("Mes matchs" on a wide window) the challenges and match invitations to answer, like "Du nouveau !"; "Mon Pack" gets a beating "NEW" sticker when a new card or new ratings arrived since you last looked at it (#188).
- "Mes équipes" and "Mes amis" (#86, #233): on a wide window two pages, each with its entry right above your profile in the sidebar, counting what waits there. On a phone one "Social" tab gathers them: on top "À traiter", the team invitations and the friend requests received; then two segments, "Équipes" and "Amis", switched by a tap or a sideways swipe. The segment is in the URL (`/social?tab=amis`); `/teams`, `/friends` and `/social` open whichever exists at the width, so every link works. Each friend has "Inviter dans une équipe" and a red "Retirer" (small buttons, beside the name on a wide window, under it on a phone): the first opens the teams you captain or manage, where they stand in each ("Déjà dans l'équipe", "Déjà invité") and "Inviter" in the one you pick. "Ajouter des amis", when inviting into a team or a match without friends yet, opens the friends with a "Retour" to where you were.
- Wide window (1024 px and more): the desktop layout of the mock-ups. A sidebar holds the sport under the logo, the player at the bottom (opens "Réglages") and, apart, a red logout button that asks for a confirmation. Every screen uses the same two columns.

**Home**
- The invitations waiting for an answer (#86): to a match ("Je viens" puts you on the side, "Pas dispo" frees the spot) and into a team ("Rejoindre", "Refuser").
- The card, its overall rating as a ring, which opens "Mon Pack" (#254), and "Du nouveau !" (#221): only what is new or waiting (teammates to rate, a new card or new ratings, challenges, match and team invitations, friend requests), each row opening the page where it is answered, at the section to look at, outlined in yellow for a moment (#232), or "Rien à signaler". "Ma progression" links to the card history.
- "Ma progression" (#52): a chart of your ratings match after match over all matches, the season or 30 days, with a scale and the dates under it. The legend is the control: tap a category (VIT, TEC, FRA...) to draw its line next to the overall rating, in its own colour, tap again to take it away; each entry shows its value at the picked match. Tap the chart to pick a match (the latest by default): the leading line's value is shown big with its change over the period. Locked matches and values under 3 raters are left out.

**"Noter" (rate the teammates, US-20)**
- The tab shows how many teammates are left to rate.
- The open matches, as match cards of the same size: score in boxes (winning number in green, losing one in red), teammates left (or, once all rated, how many players the match still waits for), time left as a red badge (filled and beating under 12 h).
- Rating a match, on one screen with three tabs, "Noter les joueurs", "MVP du match" and "Note d’équipe" (on a phone: "Joueurs", "MVP", "Équipe", the icon above):
  - the match as a scoreboard ("Victoire / Défaite / Match nul"); on a phone each crest sits above its team's name, which gets two lines;
  - under it, how many players rating still waits for (#244), a number and never who ("Encore 2 joueurs à finir", "Encore toi et 2 joueurs"); ratings are validated as soon as nobody is left, otherwise at the end of the countdown;
  - the squad as tiles with each status in words ("Noté", "À noter", "Passé"); a tile cuts a long name, so hovering it or holding it down writes the full name over its group's title; then, after a divider, the opponents (US-22): rated with the same grid if the player wishes, "Facultatif" otherwise, never counted as left to rate;
  - the teammate's sheet: one line per category (name and verdict, slider from 1 to 10 by half points, value) and a live radar whose tips can be dragged on a wide window; on a phone the radar, the name and the average share one band at the top, so the sheet holds in one screen. Arrows on both sides of the sheet (on a phone, small ones next to "Joueur 1/5"), a swipe or, on the web, the left and right arrow keys (not while typing or on a slider) change teammate (#228);
  - "Signer ma note" (US-58), off by default: the rated player then sees your name and your rating on that match's card; it can be switched until rating closes;
  - "Pas assez vu" skips a teammate (US-21): they get no rating from the player and stop counting as left to rate, remembered by the API until the player rates them after all; "Valider" sends that rating and moves on, "Valider toutes mes notes" ends the rating (beside the tiles on a wide window, under the sheet on a phone). A validated player's sliders are locked behind "Modifier"; once unlocked, "Valider" waits for a slider or the signature to move (#245). Both buttons stay on one line, so they keep their size when one turns into the other.
- Man of the match (US-25): the candidates as cards (on a phone, compact rows) with their goals, assists and votes; the leaders wear the trophy. "Valider mon vote" shows only once a candidate other than your current vote is picked (on a phone, inside the chosen row); otherwise a line says where your vote stands.
- "Note d’équipe" (US-55): a third tab rates how each side played together, on four criteria (cohésion, communication, état d’esprit, organisation), your side first and the other one if you wish (its form closes again with "Refermer"); the two sides sit side by side on a wide window. The match page shows both sides' results, and "Mes équipes" each team's, over the matches it played as a side (US-53). Each criterion shows its median from three voters (RG-09), never who gave what, as "Équipe", next to your own value, "Toi", which follows the slider live (#246): one line per criterion, its slider in the middle (or, when not rating, a bar of the team's median). Like a player's sheet, "Valider ma note d’équipe" locks the sliders behind "Modifier".

**"Mon Pack"** (the card; "Ma carte" before #223, still at `/card`)
- The card (#281), a trading card that turns over, the same on a phone, a desktop, a match card and a player's profile; the big yellow card is kept for the new-card ceremony. Front: the overall rating in a slanted yellow block with a gauge, position and strong foot, the photo, the name and handle, the chosen atout as a signature between two gold lines, and the six ratings in two columns, the best one starred.
- The trend (RG-17): a badge on the overall block, green when the rating went up, red when it went down, and a legend at the foot of the card that repeats it and says what it is compared with ("▲ 0.7 de mieux qu’il y a 30 jours", "que les 30 jours d’avant" for "30 jours", "qu’au match d’avant" for one match), that the rating is steady, or why there is nothing to compare.
- A tap or a swipe left or right turns the card: it follows the finger or the mouse, lifts, catches the light and settles on the nearest face (a cross-fade with reduced motion); on the web, Escape or a click beside the card turns it back. Back: fair-play, voters, matches rated, then on your own card "Mon suivi" (US-36, #57), and on one match "Avis du vestiaire", the signed ratings: your own one-match card shows both behind two tabs, the signers first. "Mon suivi" holds at most three remarks, which scroll inside the card. The category that went up the most (+0.3 or more), the one to work on (going down by 0.3 or more, or 0.5 under the overall) with a concrete tip that changes after each debrief, and the stat that stands out against the matches the card is compared with (man of the match titles, goals, assists, a winning record). On one match, the categories are compared with the match before, and the stat is what stood out in that match (the title, goals, assists, a win). The tips are written in the app for now (`coachingTips.ts`), until the admin library (US-37). Last, "Ton meilleur match" over several matches, a ticket with the day and its year, the place, the result, goals, assists and title, which opens that match's card.
- "Mon profil": the radar, with the player's own view over it; tapping a branch shows its details (the strongest is selected at first). On a phone, it folds under one line with the strong point and the one to work on; on a wide window it is open, next to the card. The radar sits on bands like a mown pitch, its shape glowing like a neon tube (#254); grows out of its center when it opens and glides to the new values when the period changes; each tip shows its category and value, and the selected value pulses (no motion with reduced motion, #252). The avatar of the page headers stays at the same place on every page (`PageHeader`), "Note tes potes" included, with a small cog on its corner: it opens the profile and its settings (#254).
- Under the card, the season on one line: matches played, goals (ball), assists (boot) and MVP titles (trophy, unless hidden), counting up.
- "Bilan": win rate, wins / draws / losses bar, goals and assists per match; folded under its win rate and record on a phone.
- A period selector: all, this season (1 September to 31 August), the last 30 days, the last match; its dates show under it. A branch's details give its evolution over 30 days, against the 30 days before for "30 jours", or since the previous match.
- Under it, a "Historique des cartes" row with the period's match count (#37) opens the card history on the same period (every match from "Dernier match"). On top, a panel: the matches, the average and best match rating, and the rating match after match as a line (the latest point in yellow, the average dashed). Then every match you were rated in, latest first, as the same match card as in "Mes matchs", its footer giving that match's card rating and its change against the match before (two columns on a wide window). Tapping one opens that match's card: the match card on top, then the card laid out like "Mon Pack". A locked match (RG-04) says "Tes notes t’attendent" and leads to "Noter".
- Signed ratings (US-58), on a match card and on "Dernier match": on the back of the card, "Avis du vestiaire" lists each signer with the rating they gave per category and overall, next to the number of anonymous votes. The card keeps its size: a long list scrolls inside, with a fine scrollbar in its margin. RG-05: next to signed ratings, a lone anonymous rating would be recognisable from the median, so it counts nowhere until a second anonymous one comes, and the card says so.
- New card (#188): a new match card arrives on its own stage, face down, floating in a halo with turning rays, a glint crossing its back. Tap it: it shakes, a flash bursts with sparks and a shockwave, the card turns over with a bounce, a foil shine sweeps across it, the overall ring fills up on its face, the rating lands like a glowing stamp that a glint crosses now and then, and a "Nouvelle carte" banner slides in ("Voir ma carte", or a tap beside the card once it is turned over, goes back). Reduced motion: the card is simply shown. Looking at it, or at "Dernier match" when only new ratings came, clears the news on every device (stored by the API).
- RG-04 (#43): while rating is open, a match you have rated fewer than 2 players in counts in no period; a notice under the selector says so ("Tes notes du 1 déc. t’attendent", players left, time before rating closes) with a "Noter" button.

**"Réglages"** ("Mon profil" before #223, still at `/profile`)
- Profile photo: phone gallery, or a file on the web (JPEG, PNG or WebP, 5 MB at most), framed in the round avatar (drag, zoom slider) before saving; can be removed.
- Identity: nickname, real name and tag (the handle must stay free), and the sex: "Femme" or "Homme" once set, never changed; while not defined, it can be set here, once.
- Under the sport's name ("Football"; one such block per sport later, #223): favourite position, strong foot and atout (US-56: one of the five starter atouts, one per position, open to everyone; achievements will unlock more), each with a "show on my card" switch, on by default.
- "Enregistrer" saves (a toast confirms), "Annuler les modifications" drops the changes. On a wide window: a save bar on top and three dense columns from 1280 px.
- "Mes données" (US-06, #23): "Télécharger mes données" saves a JSON file of everything the app keeps (account, profile, matches and stats, the cards as shown, ratings and votes given, self-assessments, teams, friends; never a rating received one by one). "Supprimer mon compte" asks for the password in place and says what happens, then deletes at once and for good, and opens the login page. In the played matches of the others, the player becomes "Joueur supprimé": the score, their stats and the ratings they gave stay, without their name, so no other card changes. Their card, friends, invitations and places in teams and upcoming matches go; an upcoming match they created is cancelled; a team they captained passes to a manager, or else to the member who joined first, or is deleted if only guests are left.

**"Matchs"**
- "Mes matchs": the matches the player played in or created, as scoreboards of the same size (date, place, both sides with their faces, score in coloured boxes, the result for the player, "Score définitif" or "Score à saisir"). The player's side is always on the left. They are grouped by month, latest first: each month is a title with its match count and record ("2 V", "1 N", "1 D") that folds or opens its matches; the latest month is open. Chips above filter by result ("Tous", "Sans score", "Victoires", "Nuls", "Défaites", with their counts); with a filter on, every month opens.
- A match's result page: the scoreboard, the status ("Score à saisir", a red "Validation auto dans 48 h" badge, "Score définitif"), a note on what validation locks, then each team's stats side by side. For its creator, "Invités sans l'app" lists the match's guests, each with a short "Lien" button (then "Partager"), so the name keeps its room on a phone; it makes a "Lien de récupération" (US-52, #82): a link to share, valid 7 days and once, so the guest takes back their profile.
  - The manager of a side (its referent, or the creator) enters the final score, then each player's goals and assists with − / + counters that stop at what the side's score allows.
  - The creator validates the match (otherwise it validates itself 72 h after its creation), which opens rating, or deletes it with its stats and ratings. A player put in it by a friend sees "Me retirer de ce match" until then (#269). Both ask for a confirmation whose buttons say what they do.
- "Inviter un ami" on a match not played yet (US-54, #86): pick a side (its free spots shown), then one of your friends, behind "Choisir parmi mes amis (N)" like every friend picker (#227). The friend answers in "Mes matchs" (the home page lists it under "Du nouveau !"). An invitation holds a spot until they answer; the ones waiting are listed, and the player who sent one, or the creator, can cancel it. Once the match is played, they expire.
- "Composition" on a match to come (#210): the manager of a side (its referent, or the creator) adds a guest, someone without the app, by name, or takes out a player who won't come ("Retirer", never the side's referent). It shows how many starters are still missing; nothing changes after kickoff.
- "Enregistrer un match" (#269): two tabs, "Loisir" and "Officiel", with what tells them apart (only the verification: the score, stats, ratings and vote work the same); the official match comes with #271, its tab says so. The sides read "Ton équipe" and "Adversaire"; your teams are not offered for the opponent. A player picked who is neither your friend, nor in the team the side was filled with, nor a guest shows "À confirmer": they get "As-tu joué ce match ?" and join only if they accept, within 2 days. Then date ("Aujourd'hui" / "Hier"), time, place in free text, format, then each side, under "Choix de l’équipe": a list of your teams (crest, name, size) and "À la main"; past three teams it folds into the current choice, "Changer" opens it (a search field past five teams, a scroll past five rows). A team fills the side at once (members and guests) and gives it its name, so the name field only shows for a side composed by hand (#207); the players stay editable either way. Its players picked among your friends and the members of your teams, their guests included (US-60, US-52): closed behind "Choisir parmi mes amis et coéquipiers (12)", open with a search field and a list that scrolls past five (#227); another player of the app by full handle, or someone new as a guest; side sizes are checked while filling. On a phone, "Enregistrer le match" comes after both sides. The form is kept as a draft on the device (SecureStore on a phone, localStorage on the web), offered again, deletable, and dropped after 3 days or once the match is created.
- "Défier une équipe" (US-53, #85): one of your teams invites another team to a match to come. The other team is found by a full handle, its own (`Les Bleus#X4K`, shown on "Mes équipes") or one of its players' (`Hugo#K7Q`), never by a part of its name; then the date, the place and the format. Any member of the challenged team accepts or declines it in "Mes matchs" (the home page lists it under "Du nouveau !"); accepting creates the match with both teams, each side managed by the one who sent or accepted, and opens it. A challenge nobody answered expires at kickoff. "Mes matchs" also lists the challenges your teams sent and what became of them.

**"Mes amis" (#86)**
- The requests received come first (in "À traiter" on a phone), to accept or decline; then the requests sent ("Annuler"). Then add a player of the app by their full handle (`Hugo#K7Q`, shown under their name on their profile) and send a request: there is no search by name, so "Hugo" alone finds nobody (US-60). Then your friends, with "Retirer": past five, a search by name or nickname among them (no `#` tag needed) and the list scrolls inside its panel (#226).

**"Mes équipes" (US-07, US-11, #86)**
- "Créer une équipe" on top opens its own page (`/new-team`): the crest (tapped, then framed square), the name and the colour, and who to invite, friends, players by full handle and guests by name, gathered in "Ta sélection". One button ("Créer l'équipe et inviter 3 joueurs") creates the team with you as captain, sends the crest and the invitations, adds the guests and opens its page; what failed is named, to do again from "Gérer".
- The invitations received, each with the team's crest, then the teams in two groups, "Capitaine ou responsable" and "Membre", each team as a card: a band of its colour, its crest, name and handle, your role ("Capitaine" in yellow, "Responsable", "Membre"), its players' faces, its form over the last five matches and its record ("3V · 1N · 2D"), then "Voir l'équipe", "Gérer" for its captain and managers, and "Défier une autre équipe".
- A team has one captain and may have managers ("responsables", US-10). The captain and the managers run the team: roster, invitations, crest, name, colour. Only the captain names or demotes a manager, passes the armband ("Passer le brassard": the member becomes captain, the former captain a manager) and deletes the team. A guest is neither.
- The team's page (`/team?id=`, members only): the team on top (colour, crest, its whole name and handle, your role, faces), then "Gérer l’équipe" (captain and managers) and "Défier une autre équipe" under it; the captain and managers who also tap the crest to change it (#175): the gallery, or a file on the web, then a square framing over the page. Then "Saison" over the matches where a side is the team (a challenge, or a side filled with the team): wins, draws, losses, goals for and against and the difference as tiles, the form as V/N/D squares, the top scorers and the men of the match (the first in yellow), the five latest matches (each opens its page) and the team rating (US-55); and "Effectif", read only: the captain, the managers, the players, the guests, each with their position as their card shows it. "Quitter l'équipe" at the bottom keeps your past matches; the captain passes the armband first.
- "Gérer" (`/team?id=&view=manage`). On the left, the team itself: "Identité de l'équipe" (the crest, the name with the tag staying, the colour among ten or none) and "Dans l'équipe", where each member's "Options" opens what you may do to them (name or demote a manager, pass the armband, take them out). A guest's "Lien de récupération" is one tap away, on the page too: tap or long-press the guest, or their "Lien" button. On the right, who is not in it yet: "En attente de réponse" (the invitations sent, to cancel), "Inviter" (a friend, another player by full handle (US-60), a guest by name (US-52), the team's invitation link (US-08, #25), renewed or turned off), and for the captain, at the end, "Supprimer l'équipe", confirmed: its challenges and invitations go, played matches stay under the side's name.
- A team's crest and colour show wherever it plays (#175): next to its side on the match cards, on the scoreboards of the match page and of "Noter", in the challenges and the opponent search, in the invitations and on the invitation link's page.
- The invitation link opens `/join/<token>`, with or without an account: the team, its captain and its size, then "Rejoindre l'équipe", or "Créer mon compte" / "J'ai déjà un compte", which come back to the link (`?next=`) to join. A link turned off or replaced says so.
- The captain and the managers send each guest of the team a "Lien de récupération" (US-52, #82). It opens `/claim/<token>`: whose profile it is and who sent it. "Créer mon compte" signs up on the guest's profile (their name offered, editable): the matches, stats and ratings follow without a copy. An existing account never takes a guest (no merge: it could overwrite data): someone logged in is offered to log out and create the account. A link used, expired or replaced says so.

**Look and feel**
- Texts agree with the player's sex (#183): "Notée", "Pas assez vue" for a woman (the match's best player is "MVP" for everyone, #254); a group is feminine only when every one is a woman ("5 joueuses"), masculine otherwise and when the sex is not defined. The sex is never shown on the card; anonymous raters ("Noté par 4 joueurs") stay masculine.
- Buttons are slanted blocks in condensed capitals with an arrow that darts forward; screens rise into place when they open.
- Light animations (pressed buttons, sliding selector, card values coming in, pages sliding in from the side of the tab pressed) follow the system's "reduce motion" setting.

The backlog, by theme and version (MVP, V1.1, V1.2, V2), lives in the [PackSport GitHub Project](https://github.com/users/VanciaC/projects/1). Each user story from the specification is an issue (`US-xx · ...`).

## Stack

- **Backend:** Java 25, Spring Boot 4, Spring Modulith, Spring Data JPA, PostgreSQL, Flyway, Maven (`backend/`)
- **Tests:** JUnit 5, AssertJ, Testcontainers (real PostgreSQL in Docker)
- **Player app:** Expo (React Native + TypeScript), web target first (`app/`)
- **Back office:** React + Refine (`backoffice/`)

## Repository layout

```
backend/     Spring Boot API (modular monolith)
app/         Expo player app (Expo Router, NativeWind, generated API client)
backoffice/  Refine back office (placeholder)
docs/postman/  Postman collection for manual API testing
docker-compose.yml  Local PostgreSQL, Mailpit (emails) and RustFS (S3-compatible image storage)
```

### Backend modules

The backend is a modular monolith. Each direct sub-package of `com.packsport` is a Spring Modulith module:

- The module root holds its public API (facades, events).
- Everything else goes in `internal/`: `model/`, `repository/`, `service/`, `web/`, and `dev/` for dev-only demo data seeders.
- `ModularityTest` fails the build if a module reaches into another module's `internal` package.

| Module | Responsibility |
|---|---|
| `account` | Sign-up, login and tokens (JWT access token, refresh token); `@CurrentPlayer` gives controllers the logged-in player, and refuses a deleted one; the data export and the deletion of the account (US-06) |
| `player` | Players and their identity (nickname, real name, tag, sex set once), photo, strong foot and favourite position per sport, including guests (players without an account); the links that let a guest take back their profile by signing up (US-52) |
| `sport` | Sports and their configuration (rating categories, collective criteria of a side, stats, positions) stored as data and served to the apps; scoring rules per sport behind `SportRules` |
| `match` | Matches: format, sides and the players present on each side, the center they are played at (#89), and the friends invited to a side (US-54); `MatchDirectory` gives other modules a read-only `MatchSummary` |
| `team` | Teams of one sport, their members and captains (one captain, and managers who run it with them), crest and colour; a captain invites friends, who join on accepting, or shares an invitation link, which anyone with an account can join by; a team's season (record, form, scorers, men of the match) over the matches it played as a side |
| `friend` | Friend requests and friendships; `FriendDirectory` tells the other modules who are friends, since only friends can be invited to a team or a match |
| `media` | Uploaded images: checked, cropped and re-encoded (`ImageProcessor`), stored in a local folder or an S3 bucket behind `ImageStorage`, served at a public URL. Other modules keep an image id through `ImageLibrary` |
| `center` | Sports centers where matches are played, imported every week from Data ES, the census of sports facilities of the French sports ministry (Licence Ouverte 2.0), and searched by name, city or postal code; `CenterDirectory` gives other modules a `CenterSummary` |
| `rating` | Ratings players give each other after a match, the collective rating of a side (US-55), self-assessments, the player card, and the rating rules in one place (`RatingCalculator`): 1 to 10 scale by half points, median per match, card value as the mean of the match medians from 3 distinct raters, overall rating as the mean of the radar categories |

## Getting started

Prerequisites: Docker, `make`, `curl` and `unzip` (Linux, macOS or WSL). That's all: `make api` and `make app` set up the rest on their first run, without sudo:

- **JDK 25** (`<java.version>` of `backend/pom.xml`): `scripts/with-java.sh` looks for it in `JAVA_HOME`, on the `PATH`, in [SDKMAN](https://sdkman.io) and in `/usr/lib/jvm`; when it finds none, it installs SDKMAN (if missing), then Eclipse Temurin 25 through it, in `~/.sdkman`.
- **Node 24** (`app/.node-version`): `scripts/with-node.sh` uses the `node` of the `PATH` when it has that version, otherwise switches with [nvm](https://github.com/nvm-sh/nvm) or [fnm](https://github.com/Schniz/fnm), installing Node 24 through it; with neither, it installs nvm in `~/.nvm` first. Windows' Node, reachable from WSL, is never used: it is too slow and unreliable for an Expo project on the Linux filesystem.
- **The player app's dependencies**: `make app` runs `npm ci` when `app/node_modules` doesn't match `app/package-lock.json` (first run, or after a pull that changed it).

Each `make` command runs with those versions whatever your terminal has, so a terminal opened before the install, or whose default Node is another version, works too.

**No Docker?** To try the app on Windows or macOS without Docker (installed PostgreSQL, no `make`), follow [Run PackSport locally without Docker](docs/run-without-docker.md).

Enable the versioned Git hooks once per clone. The `pre-push` hook refuses direct pushes to `main`, since every change goes through a pull request:

```bash
git config core.hooksPath .githooks
```

Common commands are in the root `Makefile` (run `make` to list them):

| Command | What it does |
|---|---|
| `make api` | Starts PostgreSQL, Mailpit and RustFS, waits until the database is healthy, then runs the API on `http://localhost:8080` with demo data |
| `make mail` | Starts Mailpit, a fake SMTP server: every email the API sends shows up on `http://localhost:8025` |
| `make storage` | Starts RustFS, the S3-compatible image storage; its console is on `http://localhost:9001` (`packsport` / `packsport-dev-secret`) |
| `make api-fresh` | Runs the API on a throwaway database (Testcontainers) and a throwaway image folder, without docker compose |
| `make test` | Builds and runs all backend tests (`./mvnw verify`, like the CI). Docker must be running |
| `make app-install` | Reinstalls the player app's dependencies (`npm ci`). Rarely needed: `make app` and `make app-test` install them when a package is missing or at another version (`app/scripts/check-deps.js`); `npm run web`, run by hand in `app/`, stops with a reminder instead |
| `make app` | Runs the player app on `http://localhost:8081` (open it in your browser), against the API of `make api` |
| `make app-test` | Lints, type checks, format checks and tests the player app, like the CI |
| `make api-client` | Regenerates the app's typed API client (`app/src/shared/api/schema.d.ts`) from the running API: run it after changing a controller or a request/response record |
| `make db` / `make stop` | Starts PostgreSQL / stops PostgreSQL, Mailpit and RustFS (data is kept) |
| `make db-reset` | Deletes the database and image volumes and starts again from an empty database |
| `make psql` | Opens a SQL shell in the database container |

PostgreSQL listens on `localhost:5432` (database `app`, user `app`, password `app`). Flyway applies the migrations when the API starts. Health check: `GET /actuator/health`.

### Player app

The player app lives in `app/`: Expo (React Native + TypeScript), run in the browser first, then on phones. Log in with a demo account (`alice@packsport.dev` / `packsport-dev1`).

- **Structure**, mirroring the backend modules (rules in `CLAUDE.md`, checked by `npm run lint`):
  - `src/app/`: routes only (Expo Router): `(public)/login.tsx` is `/login` and just points to a feature's screen. Folders in parentheses are groups that never show in the URL: `(public)` for pages open to everyone (login, email links, a player's profile `players/[id]`, US-61, which sends a logged-in player to `(signed-in)/player?id=`, the same screen inside the tabs), `(signed-in)` for the rest, whose layout redirects to `/login` without a session and draws the bottom tab bar (Expo Router's headless tabs, `expo-router/ui`, styled by `TabBar` in `shared/ui`). On a wide window (`useWideLayout()`, 1024 px and more), the same layout draws the sidebar of the desktop mock-up (`SideNav`) instead, and `Screen` widens its column; phones and the installed PWA stay below that width. A new section is a route file in `(signed-in)/` plus a `TabTrigger` in both branches of that layout.
  - `src/features/<name>/` (`account`, `sport`, `home`, then `rating`...): `api/` hooks, `model/` pure logic, `components/`, `screens/`, and `index.ts`, the feature's public API.
  - `src/shared/`: API client, UI kit, config, grammar (`agree` / `agreeAll`: masculine or feminine from the players' sex); knows no feature.
- **Styles** use Tailwind classes through NativeWind (`className="bg-brand p-4"`). Colours are named by role (`canvas`, `ink`, `brand`...) and defined once, in a light and a dark version, in `app/src/shared/theme/palette.ts`; the app follows the device's theme live. The dark theme is the PackSport identity of the [mock-ups](https://claude.ai/artifact/VahfJuJfsSqNzxNXgcxfL7) (night blue, bright yellow); the light one keeps the same roles on a light page. A test checks that every text colour reaches a 4.5:1 contrast on its backgrounds in both themes.
- **Fonts**: Barlow Condensed for titles and numbers, Inter for text, shipped with the app (`@expo-google-fonts`) and loaded before the first screen. Use one class per weight (`font-body`, `font-body-bold`, `font-display`...), never `font-bold`: a custom font has no bold of its own on mobile. After changing `tailwind.config.js`, restart Metro with `npx expo start --clear`.
- **API calls** go through `app/src/shared/api/client.ts`, typed from the OpenAPI description: `api.GET('/api/players/{playerId}/card', ...)` fails to compile if the path, a parameter or a field is wrong. Screens never call it directly: each feature wraps its calls in hooks (`useMe`, `useSport`...). `app/src/shared/api/schema.d.ts` is generated (`make api-client`) and committed, so the app builds without a running API.
- **Session**: the access token stays in memory and is refreshed before it expires; the refresh token is kept in SecureStore on phones and in `localStorage` on the web (`app/src/features/account/model/`).
- **Email links** (`/confirm-email?token=...`, `/reset-password?token=...`) open the app, which sends the token to the API: click them in Mailpit (`http://localhost:8025`).
- The API URL defaults to `http://localhost:8080`; set `EXPO_PUBLIC_API_URL` for another one.
- **Installable web app (PWA)**: on a phone, the web version can be added to the home screen and opens full screen, like a native app, before the store apps exist. The pieces are plain files in `app/public/`, copied as they are into the build: `index.html` (the page template: manifest link, iOS meta tags, theme colours), `manifest.webmanifest`, `icons/` (temporary ball icons until the logo exists) and `sw.js`, the service worker. It caches the page (network first, so an online player always gets the latest deployment) and the hashed static files (cache first), so the app opens offline; it never touches API calls, so ratings and tokens are never cached. It is registered by `src/shared/pwa/` in production builds only: in development (`npm run web`) it is removed, so Metro's live reload is never served from a cache. A test keeps the manifest and the template in line with the palette and the icon sizes. To try it, build and serve the production version on the port the API accepts (stop `npm run web` first):

  ```bash
  cd app
  npm run build:web   # writes dist/
  npm run serve:web   # http://localhost:8081
  ```

  Open `http://localhost:8081/` in Chrome: the install icon shows in the address bar, and DevTools > Application lists the manifest and the active service worker. Tick "Offline" in the Network tab and reload: the app still opens (API calls then fail, as expected). `expo serve` has no fallback to the page for deep links (`/card` answers 404 on reload): start from `/`. The real hosting must send `index.html` for every unknown path, serve `sw.js` without long-term caching, and use HTTPS: service workers only run on `https` or `localhost`, so a phone on your network can't install the app from your computer before the deployment (#71).

### Demo data

`make api` and `make api-fresh` run the API with the Spring profile `dev`. At startup, dev-only seeders (`internal/dev/` in each module) fill an empty database with 12 players who can log in (`alice@packsport.dev` to `lea@packsport.dev`, password `packsport-dev1`), 2 teams and 7 past 5v5 football matches: six with a score over about three months (one 100 days ago, last season; two in the last 30 days; one also with its goals and a referent on side B), and the latest one, completed by 2 guests, still waiting for its score. Alice, the demo login, played all six. In the matches with a score, every player rates every other one, so player cards are filled from the start; the ratings rise from match to match with a dip, each category a little apart, so the progress curve and the card history have a shape (#52). Except Bob in the latest scored match: he still has it to rate, and his card leaves it out until he rates two players (RG-04, #43), then shows it as a new card. One rater in three signs their ratings (US-58), so the match cards show signed ratings. Alice is friends with the next six players, has a friend request to answer and one sent (#86); Farid, captain of FC Boulot, has invited her into his team, and she, captain of Les Bleus (with two of her friends and a guest, Tonton), has invited Bob. Alice last looked at her card before that match, so she logs in to the "NEW" sticker and a new card to reveal (#188). They go through the domain services, so the demo data follows the same rules as the API. Each seeder does nothing if its data already exists; if your database predates a change to the demo data (players created before accounts existed, for instance), `make db-reset` gives you a clean demo. Nineteen made-up demo centers in real cities, several with names alike ("Urban Five", "Five Arena", "Le Cinq") so the search has something to rank (#292), fill the center list without calling Data ES (#89); the ones a database seeded before is missing are added at startup. Tests and production never activate the `dev` profile.

`docker-compose.yml` pins the Compose project name (`packsports`), so `make api` from a git worktree reuses the same containers and database instead of clashing with them.

Each target is a plain command you can also run by hand, e.g. `docker compose up -d --wait postgres`, then `cd backend && ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev` (drop the flag for an API without demo data).

### Database schema

Flyway migrations in `backend/src/main/resources/db/migration` are the source of truth. An entity-relationship diagram of the current tables, grouped by module, is kept up to date here: [PackSport database schema](https://claude.ai/artifact/8zJt4ZVqBWfFvBrnLrEqBH) (private page, ask the owner for access).

## API

Every route needs `Authorization: Bearer <access token>`, except sign-up, login, refresh, logout, email confirmation, password reset, reading an image (`GET /api/images/{id}`), `GET /actuator/health` and the API description.

The API describes itself (OpenAPI 3.1, generated by springdoc from the controllers): **Swagger UI** at http://localhost:8080/swagger-ui.html to read and try every route (click *Authorize* and paste an access token), and the JSON description at http://localhost:8080/v3/api-docs, from which the apps generate their TypeScript client.

Browsers only let the web player app call the API from an allowed origin (CORS): `PACKSPORT_CORS_ALLOWED_ORIGINS`, comma-separated, defaults to `PACKSPORT_APP_BASE_URL` (`http://localhost:8081`, where Expo serves the web app). Native apps are not concerned.

| Method | Path | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Sign up with `email`, `password` (8 to 64 characters, with a letter, a digit and a special character), `nickname` and/or `fullName` (one is required), optional `claimToken` (a guest's link, US-52: the account takes back that guest's profile, same player id; a dead link: `400`; an email that already has an account: `409`, the link stays usable). Returns the tokens: the player is logged in |
| `GET` | `/api/public/guest-claims/{token}` | The guest a link takes back (US-52), open without an account: `guestName`, `invitedByName`, `expiresAt`. Used, expired (7 days) or replaced: `404` |
| `POST` | `/api/auth/login` | Log in with `email` and `password`. After 5 failures in 15 minutes, the email is blocked for the rest of the window (`429` with `Retry-After`) |
| `POST` | `/api/auth/refresh` | Exchange a `refreshToken` for a new pair. Each refresh token works once; replaying an old one closes the whole session |
| `POST` | `/api/auth/logout` | Close the session of a `refreshToken` |
| `GET` | `/api/me` | The logged-in player, their email, `emailVerified`, `photoUrl`, `strongFoot`, `positions` (sport code to favourite position), and `atouts` (sport code to atout), and whether the card shows them (`showPosition`, `showStrongFoot`, `showAtout`) |
| `PUT` | `/api/me/photo` | Set your profile photo: a JPEG, PNG or WebP of at most 5 MB in the `file` part of a `multipart/form-data` body. Optional `cropX`, `cropY`, `cropWidth`, `cropHeight` query parameters: the area the player framed, as fractions of the upright picture from its top left corner (all four or none). Cropped square around that area, else around the center (512 x 512 at most); replaces and deletes the previous one. Returns `photoUrl` |
| `DELETE` | `/api/me/photo` | Remove your profile photo |
| `PUT` | `/api/me/identity` | Change your nickname, real name and tag: `{"nickname": "Zizou", "fullName": "Zinedine Zidane", "tag": "K7Q"}`. Sign-up rules (a nickname or a name; tag of 3 letters or digits, written in capitals); `400` otherwise, `409` if another player has this name with this tag (case ignored). Returns the new `handle` |
| `GET` | `/api/me/data-export` | Everything the app keeps about you (US-06), as a JSON file (`Content-Disposition: attachment`): `account`, `profile`, `matches`, `ratings` (your cards as shown, the ratings and man-of-the-match votes you gave, your self-assessments), `teams`, `friends`. Never your password, never a rating received one by one (RG-05) |
| `POST` | `/api/me/deletion` | Delete your account at once and for good (US-06): `{"password": "..."}`. `204`; every session ends, and your access token stops working. In the played matches you become "Joueur supprimé", with your stats and the ratings you gave (no longer signed); your card, friends, invitations, places in teams and upcoming matches go (V36 `deleted_at`). Wrong password: `403`; too many failures: `429`, like the login |
| `GET` | `/api/centers?query=` | Sports centers (#89) for `query`, accents and case ignored (`urban toulouse`, `evry`, `31400`), typos forgiven (`socer lyon`): up to 20, the likeliest first (#292, see [Sports centers](#sports-centers)). Under 3 characters: an empty list. Centers gone from the source are no longer offered |
| `PUT` | `/api/me/strong-foot` | Set your strong foot: `{"strongFoot": "LEFT"}` (`RIGHT`, `LEFT`, `BOTH`; `null` removes it). `204` |
| `PUT` | `/api/me/positions/{sportCode}` | Set your favourite position in a sport: `{"positionCode": "MIDFIELDER"}`, one of the sport's `positions`; `400` otherwise. Shown on the card. `204` |
| `DELETE` | `/api/me/positions/{sportCode}` | Remove your favourite position in a sport |
| `PUT` | `/api/me/atouts/{sportCode}` | Set the atout of your card in a sport: `{"atoutCode": "WALL"}`, one of the sport's `atouts` you unlocked (the `starter` ones for now); `400` otherwise. `204` |
| `DELETE` | `/api/me/atouts/{sportCode}` | Remove the atout of your card in a sport |
| `PUT` | `/api/me/card-display` | What your card shows: `{"showPosition": true, "showStrongFoot": false, "showAtout": true, "showManOfTheMatch": true}`, the first three required, `showManOfTheMatch` optional (left out, unchanged). Hiding keeps the choice. `204` |
| `GET` | `/api/images/{id}` | A stored image, without a token (see [Images](#images)). The players, `/api/me` and the card give its path as `photoUrl`, relative to the API |
| `POST` | `/api/auth/confirm-email` | Confirm the email with the `token` of the confirmation link (valid 48 hours, once) |
| `POST` | `/api/auth/confirm-email/resend` | Send a new confirmation email to the logged-in player |
| `POST` | `/api/auth/password-reset` | Forgotten password: send a reset link to `email`. Always `202`, whether the email has an account or not |
| `POST` | `/api/auth/password-reset/confirm` | Set `newPassword` with the `token` of the reset link (valid 1 hour, once). Logs the player out of every device |
| `GET` | `/api/players` | List players |
| `GET` | `/api/players/by-handle?handle=Zizou%23K7Q` | The player with an account with exactly this handle, case and spaces around the parts ignored, or `404`. A name or a partial handle finds nobody (US-60): no search lists every player with the same name. Guests are never found |
| `GET` | `/api/players/{id}` | Get one player |
| `POST` | `/api/matches` | Create a pickup match (players chosen directly, no team). The logged-in player is its creator. Your friends, the members of the team a side came from and guests are registered at once; any other player is invited to their side instead and counts towards its size until they answer (#269). Each side lists existing `playerIds`, can add `guestNames` and can name a `referentId`. Where: `centerId`, a center of `GET /api/centers` (#89), whose label ("Le Five, Créteil") becomes the `location`; or `location` alone, as free text. Unknown center: `400` |
| `GET` | `/api/matches/{id}` | Get one match |
| `POST` | `/api/teams` | Create a team: `sportCode`, `name` (30 characters at most, like a match side, so a team keeps its whole name in a match), optional `color` from a fixed palette (`RED`, `BLUE`...). The logged-in player becomes captain |
| `GET` | `/api/teams/{id}` | Get one team with its members and their role |
| `PUT` | `/api/teams/{id}` | The captain or a manager renames the team and picks its colour, `{"name": "FC Boulot", "color": "PURPLE"}` (`null`: none); the tag stays (US-07). Answers the team. Name and tag taken: `400`; neither captain nor manager: `403` |
| `PUT` | `/api/teams/{id}/crest` | The captain or a manager sends the crest (#175): multipart `file` (JPEG, PNG or WebP, 5 MB), cropped square around `cropX`, `cropY`, `cropWidth`, `cropHeight` or the center. Answers the team with `crestUrl` |
| `DELETE` | `/api/teams/{id}/crest` | The captain or a manager takes the crest off (#175) |
| `GET` | `/api/teams/{id}/stats` | A team's season (US-11), members only: `wins`, `draws`, `losses`, `goalsFor`, `goalsAgainst`, `form` (latest first, 5 at most), `recent` matches, `topScorers` and `menOfTheMatch` (3 at most), over the matches where a side is the team. Not a member: `403` |
| `PUT` | `/api/teams/{id}/members/{playerId}/role` | The captain names a member manager or makes a manager a member again, `{"role": "MANAGER"}` (US-10). A guest, `CAPTAIN` or the captain's own role: `400`; not the captain: `403` |
| `PUT` | `/api/teams/{id}/captain` | The captain hands the armband over, `{"playerId": "..."}` (US-10): the member becomes captain, the former captain a manager. A guest: `400`; not the captain: `403` |
| `DELETE` | `/api/teams/{id}` | The captain deletes the team (US-07): its members, invitations, link and challenges go; played matches stay under the side's name. Not the captain: `403` |
| `PUT` | `/api/teams/{id}/invitations/{playerId}` | The captain or a manager invites one of their friends (#86); answers the team as the captain sees it (`members` with names, `invited`). Twice changes nothing. Not a friend or already in: `400`; neither captain nor manager: `403` |
| `POST` | `/api/teams/{id}/invitations` | The captain or a manager invites a player who is not a friend by their full handle, `{"handle": "Hugo#K7Q"}` (US-60); same answer. Unknown handle or already in: `400`; neither captain nor manager: `403` |
| `DELETE` | `/api/teams/{id}/invitations/{playerId}` | The captain or a manager takes an invitation back |
| `POST` | `/api/teams/{id}/guests` | The captain or a manager adds a guest by name, `{"name": "Tonton"}` (US-52): no invitation, the guest joins as a member at once; answers the team. Blank name: `400`; neither captain nor manager: `403` |
| `POST` | `/api/teams/{id}/guests/{guestId}/claim-link` | The captain or a manager makes the link a guest of the team uses to take back their profile (US-52): `token` (shown once; the app opens `/claim/{token}`) and `expiresAt` (7 days, single use). A new one kills the old. Not a guest of the team: `400`; neither captain nor manager: `403` |
| `POST` | `/api/matches/{matchId}/guests/{guestId}/claim-link` | Same, by the match's creator for a guest of the match. Not the creator: `403` |
| `DELETE` | `/api/teams/{id}/members/{playerId}` | The captain or a manager takes a member out (US-10); the player keeps their past matches. The captain: `400`; a manager, unless by the captain: `403`; not in the team: `404` |
| `GET` | `/api/teams/by-handle?handle=Les Bleus%23X4K` | The teams a full handle leads to (US-53): the team with that handle, then the teams of the player with that handle (`Hugo#K7Q`), each with `id`, `name`, `handle`, `color`, `memberCount`. Never a part of a name; nothing matches: `[]`. Encode the `#` (`%23`) in a URL |
| `POST` | `/api/teams/{id}/challenges` | A member of the team challenges another one to a match to come (US-53): `opponentTeamId`, `playedAt`, optional `centerId` (a center of the list, #89, which the match keeps) or free-text `location`, and `playersPerSide` (the sport's default). `201` with the challenge (`status` `PENDING`). Not a member: `403`; same team, a date already past, another sport or a format the sport has not: `400`; unknown team: `404` |
| `GET` | `/api/me/challenges` | Your teams' challenges: `received` (not answered yet, soonest first) and `sent` (whatever became of them, until a week after kickoff). Each has `challenger` and `challenged` (as in `by-handle`), `sentByName`, `playedAt`, `location`, `playersPerSide`, `status` (`PENDING`, `ACCEPTED`, `DECLINED`, or `EXPIRED` once kickoff passed without an answer) and `matchId` once accepted |
| `PUT` | `/api/me/challenges/{id}` | A member of the challenged team accepts: the match is created, side A from the challenging team managed by the sender, side B from yours managed by you, each named after its team (`sideA.teamId`, `sideB.teamId` in the match). Members fill each side up to the format plus substitutes: the sender or you first, then the captains, then the others by arrival; a side may miss players until kickoff, and the score needs full sides. Not a member: `403`; answered already or past kickoff: `409` |
| `DELETE` | `/api/me/challenges/{id}` | Declined by a member of the challenged team, or taken back by a member of the challenging team while nobody answered. `204`; neither team: `403`; answered already: `409` |
| `GET` | `/api/me/teams` | Your teams by name: `handle` (`Les Bleus#X4K`, US-53), `myRole`, `members` (`displayName`, `photoUrl`, `role`, `guest`...), and for a captain the players `invited` |
| `GET` | `/api/me/team-invitations` | The invitations into a team you have not answered: `teamName`, `memberCount`, `invitedByName` |
| `DELETE` | `/api/me/teams/{id}` | You leave the team (US-10) and keep your past matches. The captain: `409`, they hand the armband over first; not in the team: `404` |
| `PUT` / `DELETE` | `/api/me/team-invitations/{teamId}` | Accept (join as a member; answers the team) or decline |
| `POST` | `/api/teams/{id}/invite-link` | The captain or a manager makes the team's invitation link (US-08), or a new one: the old link stops working. Answers the team as the captain sees it, with `inviteToken` (the app opens `/join/{inviteToken}`); only the captain and managers see it in `/api/me/teams`. Neither captain nor manager: `403` |
| `DELETE` | `/api/teams/{id}/invite-link` | The captain or a manager turns the link off. `204`, even if the team had none; neither captain nor manager: `403` |
| `GET` | `/api/public/team-links/{token}` | The team behind a link, open without an account: `name`, `handle`, `color`, `captainName`, `memberCount`, never its members. Unknown or turned off: `404` |
| `POST` | `/api/team-links/{token}/join` | The logged-in player joins the team as a member at once, no answer from the captain needed (the link is their consent); an invitation they had into it is used up. Already in: nothing changes. Answers the team. Unknown or turned off: `404` |
| `GET` | `/api/me/friends` | Your `friends`, the requests received (`incoming`) and sent (`outgoing`), each by name (#86) |
| `PUT` | `/api/me/friends/{playerId}` | Ask a player to be friends (`status`: `REQUESTED`), or accept their request (`FRIEND`). A guest, yourself or an unknown player: `400` |
| `DELETE` | `/api/me/friends/{playerId}` | Decline a request, cancel one sent, or end a friendship |
| `PUT` | `/api/matches/{id}/invitations/{playerId}` | Invite a friend to a side, `{"side": "B"}` (US-54): by the creator or a player of the match, not played yet. A pending invitation holds a spot, so a side never goes over its size. Not a friend, already playing, side full: `400`; played: `409` |
| `POST` | `/api/matches/{id}/invitations` | Invite a player who is not a friend by their full handle, `{"handle": "Hugo#K7Q", "side": "A"}` (US-54, US-60); same rules and answer. Unknown handle: `400` |
| `DELETE` | `/api/matches/{id}/invitations/{playerId}` | The player who invited, or the creator, takes it back |
| `POST` | `/api/matches/{id}/sides/{side}/guests` | The manager of side `A` or `B` adds a guest, `{"name": "Momo"}` (#210), until the match is validated (after kickoff too, #269: to complete a side after a refusal or a withdrawal); answers the match. Blank name or side full (invitations included): `400`; not its manager: `403`; validated: `409` |
| `DELETE` | `/api/matches/{id}/players/{playerId}` | The manager of the player's side takes them out before kickoff (#210); answers the match. Not in the match or the side's referent: `400`; not its manager: `403`; played: `409` |
| `GET` | `/api/me/match-invitations` | The invitations to a match you can still answer: date, place, `side`, `sideName`, who invited, `played` (sent once the match was played: "As-tu joué ce match ?", #269) and `expiresAt` (kickoff, or 2 days after it was sent for a played match); expired ones left out |
| `PUT` / `DELETE` | `/api/me/match-invitations/{matchId}` | Accept (join the side; answers the match) or decline (the spot is free again) |
| `PUT` | `/api/matches/{id}/score` | Enter or replace the final score, as periods (one in football). The logged-in player must manage a side |
| `POST` | `/api/matches/{id}/withdrawal` | "Me retirer de ce match" (#269): a player registered by a friend takes themselves out, with their stats, until the match is validated; answers the match. The creator or a player not in it: `400`; validated: `409` |
| `POST` | `/api/matches/{id}/validation` | The creator validates the score and the stats (US-16), which opens rating (#269): `400` for another player, without a score, with a side short of players or while an invited player has not answered, `409` if already validated. Without it, the match validates itself 72 h after its creation (`validatesAt`). A validated match answers `409` to any score or stats change |
| `DELETE` | `/api/matches/{id}` | The creator deletes a leisure match, validated or not, with its players present, their stats and the ratings given on it (the database cascades). `204`, `403` for another player |
| `GET` | `/api/matches/{id}/man-of-the-match` | The man-of-the-match vote as you see it (US-25): `open`, `closesAt` (the ratings' 72 h), `winner` (null after a draw), `myVote`, the `candidates` (the winning side's players, everyone after a draw, never you) with their stats in the match and their `votes`, and the `leaders` (all of them on a tie) |
| `PUT` | `/api/matches/{id}/man-of-the-match` | Vote, or change your vote: `{"playerId": "…"}`. `400` for yourself, a player outside the candidates or if you did not play; `409` before the score or once the vote is over |
| `GET` | `/api/matches/{id}/team-ratings` | The collective ratings of both sides (US-55): `open`, `closesAt` (the ratings' 72 h, or when everyone finished), `closedEarly` (#244: closed because every player had finished), `mySide`, `canRate`, the sport's `categories`, and per side `raterCount`, `scores` (per criterion the median, `null` below three voters, RG-09) and `given` (what you gave it, `null` if nothing). No unlock rule: the ratings are about the side, nobody's own |
| `PUT` | `/api/matches/{id}/team-ratings/{side}` | Rate side `A` or `B`, yours or the other one, `{"scores": {"COHESION": 7.5, "COMMUNICATION": 7, "SPIRIT": 8, "ORGANISATION": 6.5}}`; sending again replaces it. Answers as the `GET`. Did not play, a guest, a criterion missing or unknown, off the scale: `400`; before the score, after the 72 h or once everyone finished (#244): `409` |
| `GET` | `/api/teams/{id}/team-ratings` | A team's collective ratings over the matches it played as a side (US-53): `matchCount`, `raterCount`, and per criterion the mean of the per-match medians (RG-10), `null` below three voters; `scores` is empty before the first rating |
| `PUT` | `/api/matches/{id}/players/{playerId}/stats` | Enter or replace one player's stats, e.g. `{"stats": {"GOALS": 2, "ASSISTS": 1}}`, after the score. The logged-in player must manage the player's side |
| `PUT` | `/api/matches/{id}/ratings/{playerId}` | Rate a teammate or an opponent: `scores`, one value from 1 to 10 by half points (7, 7.5...) per category of the sport, and optional `signed` (US-58): `true` so the rated player sees your name, `false` for anonymous; left out, the choice already made stays (anonymous for a new rating). Sending again replaces the rating |
| `GET` | `/api/me/matches` | Your matches (played in or created), latest played first: date, place, format, each side with its players (`displayName`, `handle`, `photoUrl`, `guest`), `mySide` (null if you only created it), `canManage` (the sides whose score and stats you enter), `score` (null until entered), each side's `invited` friends waiting for an answer, `maxPlayersPerSide` and `canInvite` (US-54), each side's `referentId` and `canEditLineup` (the sides whose line-up you edit now, #210) |
| `GET` | `/api/me/matches-to-rate` | The matches you can still rate (validated with its score, window open: rating opens at the validation, #269), latest first: the score with your side first (`mine`, `other`), `closesAt`, `leftToRate`, your teammates with what you already gave them (`given`, `null` until rated; `signed`), `stillRating`, how many other players of the match have not finished yet (#244: a number, never who), and `finished`, whether you have |
| `GET` | `/api/matches/{id}/ratings/mine` | The ratings the logged-in player gave in this match, `closesAt` and whether rating is still `open` |
| `POST` | `/api/me/self-assessments` | Rate yourself in a sport: `sportCode`, `scores` (one value from 1 to 10 by half points per category) and an optional `comment` (200 characters at most). Each one is kept |
| `GET` | `/api/me/self-assessments?sportCode=FOOTBALL` | Your self-assessments in a sport, newest first; empty until the first one |
| `GET` | `/api/sports` | Active sports and their configuration: formats, rating categories (`inRadar: false` for fair play), stats, the positions a player can pick (`positions`: goalkeeper, defender, midfielder, forward, versatile in football), the atouts a card can show (`atouts`, with `title` and `starter`: open to everyone; in football one per position, e.g. "Le mur"), and the month a season starts (`seasonStartMonth`, 9 in football). The apps build their screens from it |
| `GET` | `/api/sports/{code}` | One sport, e.g. `FOOTBALL`; `404` if unknown or deactivated |
| `GET` | `/api/players/{id}/card?sportCode=FOOTBALL` | A player's card, everything out of 10: overall rating, radar categories and fair play rounded to one decimal (`rating`, `overall`), with the raw `value` for the radar chart, and the number of raters. A value stays `null` under 3 raters. Optional `period`: `ALL_TIME` (default), `SEASON` (since the 1st of the sport's season month, midnight in Paris) or `LAST_30_DAYS`: only the matches played since then count (`periodStart`); `LAST_MATCH`: only the latest match played in which the player was rated (`periodStart` is its date); `MATCH` with `matchId`: that match (#37), `404` if the player was not rated in it or it is still locked for them, `400` without `matchId` or with `matchId` and another period. Each value comes with its evolution (`change`, `overallChange`): over 30 days, the card minus the same card without the matches of the last 30 days; for `LAST_30_DAYS`, against the 30 days before them (days 31 to 60); for `LAST_MATCH` and `MATCH`, that match minus the previous one; `null` when either is hidden. `matchesPlayed` and `stats` (each stat of the sport added up over the matches of the period the player played in, rated or not: goals, assists; for `LAST_MATCH`, the match the card shows), `position`: the player's favourite position in that sport, `record` (`wins`, `draws`, `losses` of the period's matches for the player's side; a match without a score counts in none), `manOfTheMatch` (how many of the period's matches the player was man of the match in, ties included; `null` if they hide it), `strongFoot`, and `atout` (its title, e.g. "Le mur"); each `null` when not chosen or hidden by the player. RG-04: while its rating window is open, a match in which the player has rated fewer than 2 players (or all they can rate, if fewer; a skip does not count) counts in no period, whoever looks at the card; the player's own card then gives `lockedMatch` (`matchId`, `playedAt`, `closesAt`, `rated`, `required`) for the latest one, `null` otherwise. Guests are never locked. On your own `LAST_MATCH` or `MATCH` card, `signedRatings` lists the ratings their rater signed (US-58): `raterId`, `raterName`, `raterPhotoUrl`, `overall` (the mean of the radar categories they gave) and `scores` (`code`, `value`, fair play included); empty otherwise. RG-05: in a match with signed ratings, a lone anonymous rating counts nowhere until a second one comes, so the median never gives it away; `anonymousWaiting` is then `true` on your one-match card |
| `GET` | `/api/public/players/{id}/card?sportCode=FOOTBALL` | A player's profile through a shared link (US-61), **without a token**: the card's fields as anyone sees them (name, handle, photo, overall, categories, fair play, record, stats, and what the player shows of position, strong foot, atout and man of the match), never a rating of its own (no `signedRatings`, `anonymousWaiting` or `lockedMatch`). Optional `period`: `ALL_TIME` (default), `SEASON` or `LAST_30_DAYS`; one-match periods are a `400`. `404` for a guest or an unknown id. The app opens it at `/players/{id}` |
| `GET` | `/api/me/card/history?sportCode=FOOTBALL` | Your card history (#37): `matches`, one per match you were rated in, latest first, with `matchId`, `playedAt`, `location`, your `side`, `ownName` and `opponentName` (`null` for the default names), `score` (periods, side A first), `result` (`WIN`, `DRAW`, `LOSS`; `null` without a score), `overall` (that match only, out of 10; `null` under 3 raters or while locked), `locked` (RG-04) and `categories` (each radar category of that match, `code` and `rating`, in the sport's order; `null` likewise, #52). Optional `period`: `ALL_TIME` (default), `SEASON` or `LAST_30_DAYS`; another one is a `400` |
| `GET` | `/api/me/card/news?sportCode=FOOTBALL` | What reached your card since you last looked at it (#188): `newRatings` (ratings the card counts since then; a match that just unlocked counts too) and `newMatchCard` (whether "Dernier match" shows a match you have not seen). Never looked: everything is new |
| `PUT` | `/api/me/card/seen?sportCode=FOOTBALL` | You looked at your card: what it holds now is no longer news. `204` |
| `GET` | `/api/me/card/comparison?sportCode=FOOTBALL` | Your latest self-assessment next to the others' view, per radar category, with the `gap` (yours minus theirs: positive means you rate yourself higher). Only for yourself |

The format (`playersPerSide`) must be one the sport allows: 5 (default), 7, 8 or 11 in football. Each side needs at least the format's number of players (5 in 5v5) and at most that number plus the substitutes. Players who don't use the app join as **guests**: a guest is a player without an account (`"guest": true`), created from `guestNames` and reused by id in later matches. A guest can be rated but cannot rate, enter the score or be a referent.

Each side is **managed** by its referent, a player of that side chosen at creation, or by the match creator when it has none. Only managers enter the score and the stats, to limit cheating. In football, goals are required (zero is fine) and assists optional; a side's goals cannot exceed its score, nor can its assists, and a player's goals plus assists cannot either, since a goal has at most one assist and nobody assists their own goal (with 7 goals scored, a player can have 4 goals and 3 assists, not 7 and 7). So the score is entered first and cannot later drop below what was already entered. The app stops the − / + counters at what the score still allows.

**Rating** opens once the match is confirmed (#269): validated with its score, by its creator or by itself 72 h after its creation. It stays open for **72 hours**; the score no longer changes after the validation, so the window never restarts. It closes earlier once every player of the match with an account has finished (#244): rated or skipped each teammate, and rated their own side. Guests are not waited for, nor are the opponents, the other side or the man-of-the-match vote. Ratings, team ratings and the vote then close together, and the "Noter" page says the match's ratings are validated. Every player of the match with an account rates teammates and, optionally, opponents, on every category of the sport (fair play included, kept off the radar chart). Nobody rates themselves, and guests are rated but don't rate. A rating can be changed until the window closes. Values go from 1 to 10 by half points, the steps of the apps' sliders. The player card shows every value out of 10 with one decimal (7.55 shows as 7.6), fair play included; rounding happens at display time, so computed values keep their precision.

A **self-assessment** is how a player rates themselves in a sport, on the same form and scale, at sign-up and whenever they want. It is not tied to a match and never counts in the rating given by others: it is overlaid on the radar chart to compare both views, and only the player sees it. Each one is kept with its date and an optional comment ("Back to club football"), so the history tells how the player's view evolves.

### Images

Uploaded images (the profile photo for now; team logos and card backgrounds next) go through the `media` module:

- **Checked on their bytes**, never on the file name or the announced type: JPEG, PNG or WebP, at most 5 MB (bigger uploads get a `413` before reaching the controller) and 40 megapixels, read from the header before decoding, so a small file claiming a huge picture can't fill the memory. Anything else gets a `400` "Invalid image".
- **Turned upright** from the EXIF orientation phones write instead of rotating the pixels, **cropped** to the area the player framed (given in the upright picture, mapped back through the EXIF orientation), then around the center to the use's shape, **shrunk** if larger (never enlarged), and **re-encoded as JPEG**, which also drops the metadata a photo carries, GPS position included.
- **Served at a public URL**, `GET /api/images/{id}`, so a web page can show it with a plain `<img>`, which sends no token. The id is random and never listed. An image never changes: a new photo is a new image and the old one is deleted, so browsers keep an image for a year (`Cache-Control: immutable`).
- **Stored** behind `ImageStorage`, chosen by `packsport.storage.type`:

| Type | Where | Used by |
|---|---|---|
| `s3` | An S3 bucket: [RustFS](https://rustfs.com) locally (`docker-compose.yml`, console on `http://localhost:9001`), AWS S3 once deployed (#71) | The `dev` profile (`make api`). The API creates the local bucket on the first upload |
| `local` | A folder, `backend/var/images` by default (`PACKSPORT_STORAGE_LOCAL_DIR`) | The default, so the API runs without Docker; tests and `make api-fresh` use a throwaway folder |

Outside the `dev` profile, the bucket is set by `PACKSPORT_STORAGE_S3_BUCKET`, `PACKSPORT_STORAGE_S3_REGION` and, off AWS, `PACKSPORT_STORAGE_S3_ENDPOINT`. On AWS, leave the keys empty: the server's role gives access. RustFS replaces MinIO, which no longer publishes Docker images; both speak the same S3 API.

### Sports centers

The center list comes from [Data ES](https://equipements.sports.gouv.fr/), the census of sports facilities of the French sports ministry, under the Licence Ouverte 2.0 (free reuse, citing the source). The import keeps the pitches of type *Terrain de foot 5x5*, *Terrain de soccer* (indoor centers) and *Terrain de futsal extérieur*, groups them by installation (one center, its pitches counted: about 450 centers) and leaves out those out of service. It runs every Monday at 4:00, and at the first start with no imported center, when `PACKSPORT_CENTERS_IMPORT_ENABLED=true`; it updates centers by their Data ES number, so it never duplicates them, and a center gone from the source stays, inactive, for the matches played there. Off by default: tests and `make api` never call Data ES, and the `dev` profile seeds demo centers instead.

**Search** (#292). PostgreSQL's `pg_trgm` extension (V41, with a trigram index on the normalized name, postal code and city) picks up to 200 candidates: the centers containing the longest word typed, or close to the whole search despite a typo. `CenterRanking` then orders them, best first. Each word scores where it is found, times its letters: at the start of a word of the name, inside the name, at the start of the city or postal code, inside the city, then one letter off a word of the name or the city. A center where a word is found nowhere is left out, and a name starting with the whole search gets a bonus. So `urban s` gives the names starting with "Urban" before "Soccer Park Villeurbanne". The app asks from 3 letters and shows the suggestions in a list that scrolls past five, the letters typed in bold.

A match, or a team challenge, points to a center through `center_id` (V38), and copies its label into `location`: every screen that shows the location shows the center, and a place not in the list stays as free text.

### Players and handles

A player has a **nickname** and a **real name**, at least one of the two. The apps show the nickname, or the real name when there is none. Each player with an account also gets a random 3-character **tag**, like a game handle: `Zizou#K7Q`. Two players may share a nickname; the handle (name shown + tag) is unique, whatever the case. Guests only have a name and no tag.

### Emails

Sign-up sends a confirmation link; a forgotten password sends a reset link. Both open the player app (`PACKSPORT_APP_BASE_URL`, default `http://localhost:8081`), which posts the token to the API. A player can use the app before confirming their email. Each link works once, and an account receives at most 3 emails of each kind per hour.

With `make api`, emails go to Mailpit: open `http://localhost:8025`. Without an SMTP server (`make api-fresh`, tests), the API writes them to the log instead. Outside your machine, configure a real SMTP server with `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME` and `SPRING_MAIL_PASSWORD`.

### Tokens

Login returns a short-lived **access token** (a signed JWT, 15 minutes) and a long-lived **refresh token** (30 days, renewed at each use, stored hashed). Outside your machine, set `PACKSPORT_AUTH_JWT_SECRET` to a base64 key of at least 32 bytes (`openssl rand -base64 32`); without it, the API draws a random key at each start and every restart logs everybody out.

Errors are returned as RFC 9457 `application/problem+json`.

### Manual testing with Postman

`docs/postman/packsport.postman_collection.json` covers every route: login and token rotation, sign-up with email confirmation and password reset (it reads the links from the Mailpit API), players and their profile photo (uploads `docs/postman/photo.png`), teams, a pickup match with its score and stats, the errors the API must return, and logout. Each request checks its status code.

1. Start the API with `make api` (demo data and Mailpit).
2. In Postman, **Import** the file, then run the collection in order with the **Collection Runner**: each folder uses the tokens and ids stored by the previous ones. To send a single request instead, run **1. Auth / Log in** first.
3. Requests inherit `Authorization: Bearer {{accessToken}}` from the collection. The collection variables `baseUrl`, `mailpitUrl`, `demoEmail` and `demoPassword` hold the defaults; override them in a Postman environment.

The collection can be run again on the same database: it signs up a new account each time. From the command line, [Newman](https://github.com/postmanlabs/newman) runs it too (Docker cannot reach `localhost` on the host, hence `host.docker.internal`):

```bash
docker run --rm -v "$PWD/docs/postman:/etc/newman" postman/newman:6-alpine run packsport.postman_collection.json \
  --env-var baseUrl=http://host.docker.internal:8080 --env-var mailpitUrl=http://host.docker.internal:8025
```

## Workflow

1. Pick an issue from the project board and create a branch from `main`: `<type>/<issue>-<slug>` (e.g. `feat/16-multisport-model`).
2. Commit, push, and open a pull request with `Closes #<issue>` in its description.
3. [CI](.github/workflows/ci.yml) runs `./mvnw verify` on every pull request and every push to `main`. It must be green. Test results appear in the run summary and as a "Test results" check, with failing tests annotated on the pull request.
4. Review, then squash merge. The branch is deleted and the issue closes automatically.

## Conventions

- Everything in English: code, comments, commits, issues, docs.
- Commits follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `test:`, `refactor:`, `docs:`, `chore:`), scoped by module when relevant (`feat(player): ...`).
- Rating rules (median, thresholds) must be covered by tests.
