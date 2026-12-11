# Inventory & Production Controlling System – GST

Modern multi-user Windows desktop ERP built with Electron, React, Node.js, Express, and PostgreSQL.

## Architecture
- `desktop/`: Electron main/preload process for the Windows desktop shell.
- `frontend/`: React + Vite user interface.
- `backend/`: Express API and business logic. In network deployment, this runs on a central server.
- `database/`: Prisma schema, migrations, seed scripts, backups, and database notes.
- `docs/`: requirements, module specifications, workflows, and API documentation.

## Important deployment note
For multi-user use, install the desktop client on each workstation, but run the backend API and PostgreSQL database on a secured central server. Workstations must not connect directly to PostgreSQL.

## Initial setup
This repository is a structural scaffold. Add dependencies and environment values before running it. See each package's README or package file as implementation progresses.
