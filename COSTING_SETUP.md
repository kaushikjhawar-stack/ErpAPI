# Costing module setup (SQL Server)

This update connects the existing Transaction > Costing screens to the Express API and SQL Server.

## 1. Back up the database

Take a backup of `Inventory_Production_DB` before applying the migration.

## 2. Run the costing migration

Open SQL Server Management Studio, select the `Inventory_Production_DB` database, open `database/migrations/003_costing_module.sql`, and execute it. The script creates the costing tables when they are missing and adds the newer costing detail columns to an earlier costing schema.

Tables created/used:
- `dbo.costing_headers`
- `dbo.costing_materials`
- `dbo.costing_packing_items`
- `dbo.costing_labour`
- `dbo.costing_charges`
- `dbo.costing_approval_history`

## 3. Check backend environment

Verify `backend/.env` points to the SQL Server instance and database on your machine. The project currently uses Windows trusted authentication and `ODBC Driver 17 for SQL Server`.

## 4. Install dependencies from the project root

```bash
npm install
```

## 5. Start the application

Terminal 1 (project root):

```bash
npm run dev:backend
```

Terminal 2 (project root):

```bash
npm run dev:frontend
```

Open the application and select **Transaction > Costing**, or navigate directly to `/transaction/costing`.

## 6. API endpoints

- `GET /api/costing` – register
- `POST /api/costing` – create header
- `GET /api/costing/:id` – load full costing sheet
- `PUT /api/costing/:id` – update header
- `DELETE /api/costing/:id` – delete costing
- `POST /api/costing/:id/materials` and `DELETE /api/costing/:id/materials/:materialId` – material rows
- `PUT /api/costing/:id/packing-items` – packing detail rows
- `PUT /api/costing/:id/labour` – labour breakdown
- `PUT /api/costing/:id/charges` – costing percentages and amounts
- `POST /api/costing/:id/calculate` – recalculate and persist totals
- `PATCH /api/costing/:id/approve` – approval status and history
- `GET /api/costing/:id/report` – costing report data

The browser-side costing preview and backend calculation service now use the same costing ladder formulas. SQL Server integration still needs to be verified against your local database after running the migration, because this environment cannot connect to your Windows SQL Server instance.
