# Run PackSport locally without Docker

This guide is for trying the app on your own computer (Windows or macOS) without Docker, for example to review a feature before it ships. You install three tools once, then two commands start everything: the API (the server) and the player app (in your browser).

Developers use `make api` and `make app` instead (see the [README](../README.md#getting-started)); they need Docker.

**Time needed:** about 30 minutes the first time, then 2 minutes to start.

## What runs where

| Part | Address | What it is |
|---|---|---|
| PostgreSQL | `localhost:5432` | The database. Installed once, runs in the background |
| API | `http://localhost:8080` | The Java server. Started in a terminal, stays open while you test |
| Player app | `http://localhost:8081` | The web app. Started in a second terminal, opened in your browser |

## 1. Install the tools (once)

| Tool | Version | Download | Check it worked (in a new terminal) |
|---|---|---|---|
| Git | any | [git-scm.com](https://git-scm.com/downloads) | `git --version` |
| Java (JDK) | **25** | [Eclipse Temurin 25](https://adoptium.net/temurin/releases/?version=25) (`.msi` on Windows, `.pkg` on macOS) | `java -version` shows `25` |
| Node.js | **24** | [nodejs.org, v24](https://nodejs.org/en/download) (choose version 24) | `node --version` shows `v24` |
| PostgreSQL | **17** | Windows: [EDB installer](https://www.postgresql.org/download/windows/). macOS: [Postgres.app](https://postgresapp.com/) | see step 2 |

On Windows, in the Temurin installer, turn on **Set JAVA_HOME variable** and **Add to PATH**. Open a new terminal after each install, so it sees the new tools.

Use **PowerShell** on Windows and **Terminal** on macOS for every command below.

## 2. Create the database (once)

The API expects a database named `app`, owned by a user `app` with the password `app`. This password only protects a database on your own computer.

**Windows.** The EDB installer asks for a password for the `postgres` superuser: note it. Then open **SQL Shell (psql)** from the Start menu, press Enter at each prompt to keep the defaults, type that password, and run:

```sql
CREATE USER app WITH PASSWORD 'app';
CREATE DATABASE app OWNER app;
```

**macOS (Postgres.app).** Start Postgres.app and click **Initialize**. Click a database in the window to open a SQL shell, then run the same two lines.

Type `\q` to leave the shell. PostgreSQL then starts by itself with your computer.

## 3. Get the code (once)

You need read access to the GitHub repository. In the folder of your choice:

```bash
git clone https://github.com/VanciaC/packsport.git
cd packsport
```

## 4. Start the API (terminal 1)

```bash
cd backend
```

Windows:

```powershell
$env:PACKSPORT_STORAGE_TYPE="local"; .\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=dev"
```

macOS:

```bash
PACKSPORT_STORAGE_TYPE=local ./mvnw spring-boot:run -Dspring-boot.run.profiles=dev
```

The first start downloads the dependencies and takes a few minutes. The API is ready when the log shows `Started BackendApplication`. Leave this terminal open: closing it stops the API.

The `dev` profile fills the empty database with demo data: 12 players, 2 teams and 3 rated matches. It creates the tables by itself too.

`PACKSPORT_STORAGE_TYPE=local` keeps uploaded images (profile photos) in the `backend/var/images` folder. Without it, the API sends them to an image server that developers run in Docker, and uploading a photo fails.

## 5. Start the player app (terminal 2)

Open a second terminal in the `packsport` folder:

```bash
cd app
npm ci
npm run web
```

`npm ci` installs the app's dependencies: run it the first time and after each update (step 6). When the terminal shows `Waiting on http://localhost:8081`, open **http://localhost:8081** in your browser.

Log in with a demo account: **alice@packsport.dev**, password **packsport-dev1**. Eleven other players exist, from `bruno@packsport.dev` to `lea@packsport.dev`, all with the same password.

## 6. Get the latest version

Stop both terminals (Ctrl+C), then from the `packsport` folder:

```bash
git pull
```

Start again from step 4, and run `npm ci` before `npm run web`. Database changes apply by themselves when the API starts.

To try a feature before it is merged, switch to its branch first, for example `git switch feat/113-ten-point-scale`, then start again from step 4.

## Emails

Sign-up and password reset send emails. Developers catch them in Mailpit, which runs in Docker. Without it, the API logs a warning (`Could not send ...`) and goes on, so the email is lost. The demo accounts don't need emails, so this only matters when you create a new account: you can use it straight away without confirming the email.

To read those emails too, download [Mailpit](https://mailpit.axllent.org/docs/install/) (one file, no installation), run it, and open `http://localhost:8025`.

## Start again from a clean database

To get the demo data back as it was, recreate the database in the SQL shell of step 2, with the API stopped:

```sql
DROP DATABASE app;
CREATE DATABASE app OWNER app;
```

The next start of the API fills it again.

## When something goes wrong

| What you see | Why | What to do |
|---|---|---|
| `java` or `node` is not recognized | The terminal was open before the install | Open a new terminal. On Windows, check that Temurin added Java to PATH |
| API log: `password authentication failed for user "app"` | The `app` user is missing or has another password | Run step 2 again |
| API log: `Connection refused` on port 5432 | PostgreSQL is not running | Windows: start the `postgresql-x64-17` service (Services app). macOS: open Postgres.app |
| API log: `Port 8080 was already in use` | An API is already running | Close the other terminal, or restart the computer |
| API log: `release version 25 not supported` | An older Java is used | `java -version` must show 25: reinstall Temurin 25 with PATH and JAVA_HOME ticked |
| The app cannot log in, or shows no data | The API is not running, or still starting | Check terminal 1, wait for `Started BackendApplication`, reload the page |
| The app asks to use another port than 8081 | Something else uses 8081 | Answer no, close it, and start again. The API only accepts the app on port 8081 |

Your own PostgreSQL user instead of `app`: before step 4, set it for the session. Windows: `$env:SPRING_DATASOURCE_USERNAME="me"; $env:SPRING_DATASOURCE_PASSWORD="secret"`. macOS: `export SPRING_DATASOURCE_USERNAME=me SPRING_DATASOURCE_PASSWORD=secret`.
