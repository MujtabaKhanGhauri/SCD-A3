# IT Support Ticket System

A small FastAPI + PostgreSQL application prepared for DevOps Assignment 03.

## Features

- Submit an IT support ticket.
- View all submitted tickets.
- Update a ticket status: `Pending`, `In Progress`, or `Completed`.
- Store tickets in PostgreSQL.
- Run the application and database as separate Docker Compose services.
- Persist database files in a named Docker volume.

## Requirements

- Docker Engine
- Docker Compose plugin

## Run on CachyOS / Linux

1. Open a terminal in this project directory.
2. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

3. Build and start both services:

   ```bash
   docker compose up -d --build
   ```

4. Check the services:

   ```bash
   docker compose ps
   ```

5. Open the API documentation:

   http://localhost:8000/docs

The `.env` file is for local configuration. Do not publish it or include its password in screenshots.

## Test the application

Use the interactive Swagger page at `http://localhost:8000/docs`.

### Submit a ticket

Choose `POST /tickets`, click **Try it out**, and use:

```json
{
  "requester_name": "Mujtaba",
  "title": "Wi-Fi is not working",
  "description": "The office Wi-Fi disconnects repeatedly."
}
```

### View tickets

Run `GET /tickets`.

### Update a ticket status

For ticket ID `1`, run `PATCH /tickets/1/status` with:

```json
{
  "status": "In Progress"
}
```

Valid statuses are `Pending`, `In Progress`, and `Completed`.

## Useful Compose commands

```bash
docker compose logs
docker compose logs app
docker compose exec app sh
docker compose ps
docker compose down
docker compose up -d
```

To recreate containers while preserving database data:

```bash
docker compose down
docker compose up -d
```

Then open `/docs` and run `GET /tickets` again. The named volume `it-support-ticket-data` is deliberately retained.

**Do not run `docker compose down -v` before capturing the persistence evidence.** The `-v` option removes the named volume.

## Assignment evidence reminder

The assignment requires genuine screenshots and the exact commands actually executed on your machine. Record each command chronologically in Section 8 of the supplied Word template. Capture the ten evidence items listed in Section 9. Do not claim a task is complete until you have performed it and captured its output.

Suggested initial commands to document (record the exact commands you actually run):

```bash
docker version
docker info
docker run --rm hello-world
docker compose config
docker compose up -d --build
docker compose ps
```

Continue with the lifecycle, network, volume persistence, environment configuration, inspection, resource usage, and safe-cleanup evidence required by your assignment.

## Project files

- `app/main.py`: API routes and database model.
- `Dockerfile`: builds the application image.
- `compose.yaml`: defines the app, PostgreSQL, network, and named volume.
- `.env.example`: sample configuration; copy it to `.env`.
