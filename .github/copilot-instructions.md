# TaskSync - AI Coding Agent Instructions

## Architecture Overview

This is a **real-time collaborative task management app** with a Django backend (WebSocket + REST API) and React frontend.

### Tech Stack
- **Backend**: Django 5.x + Django REST Framework + Django Channels (WebSockets)
- **Frontend**: React 19 + Material-UI + @hello-pangea/dnd (drag-and-drop)
- **Database**: PostgreSQL (production on AWS RDS), in-memory SQLite (tests)
- **Auth**: JWT via django-rest-framework-simplejwt
- **Deploy**: AWS — CloudFront fronts both S3 (static frontend) and an ALB → EC2/Docker running Daphne (`/api/*` and `/ws/*`)

### Key Components
- **WebSocket**: All users connect to a single `tasks_all` group ([consumers.py](backend/tasks/consumers.py)) - changes broadcast instantly
- **Permission System**: Fine-grained control in [permissions.py](backend/tasks/permissions.py) and [views.py](backend/tasks/views.py#L33-L38)
- **Slack Integration**: Task events trigger Slack webhook notifications ([slack_notifier.py](backend/tasks/slack_notifier.py))

## Critical Patterns & Conventions

### 1. Permission Model (DO NOT BREAK)
The app has **role-based restrictions** enforced server-side:

**Task Owners** (creator): Full control (edit, move, delete)
**Admins** (`is_staff=True`): Can reorder others' tasks within same column, cannot edit/delete
**Regular Users**: Can only view others' tasks

Example enforcement in [views.py](backend/tasks/views.py#L33-L38):
```python
if "title" in validated:
    if task.user != request_user:
        raise PermissionDenied("タスク名を変更できるのは作成者だけです。")
```

Frontend mirrors this in [TaskList.js](frontend/src/TaskList.js) - check `isOwner` before enabling edit/delete buttons.

### 2. WebSocket Communication Flow

**Never put the token in the URL.** Query strings end up in access logs and browser history, so the handshake carries no credentials and authentication happens in the first message instead.

1. Frontend opens `wss://task-sync.com/ws/tasks/` with no credentials, then sends `{"type": "auth", "token": ...}` as its first message ([TaskList.js](frontend/src/TaskList.js))
2. [middleware.py](backend/tasks/middleware.py) only sets `scope['user']` to `AnonymousUser` on connect — the real check happens in [consumers.py](backend/tasks/consumers.py) when that first message arrives, and the socket is closed after a 5-second timeout if it never does
3. `AllowedHostsOriginValidator` in [asgi.py](backend/core/asgi.py) rejects cross-origin handshakes
4. Authenticated users join the `tasks_all` group
5. Three message types:
   - `task_update` - single task created/edited
   - `task_delete` - task removed
   - `task_bulk_update` - batch reorder (sent from `reorder` endpoint)

**When modifying tasks**: Always call `self.broadcast_task_update(task)` in [views.py](backend/tasks/views.py#L27) to sync changes.

### 3. Task Reordering Logic
The `/tasks/reorder/` endpoint ([views.py](backend/tasks/views.py#L74-L170)) handles drag-and-drop:
- Uses `select_for_update()` for atomic operations
- Validates permission based on `is_owner` vs `is_admin` vs column change
- Updates `order` field for affected tasks in the target column
- Broadcasts full task list via `task_bulk_update`

**Frontend DnD**: [TaskList.js](frontend/src/TaskList.js) uses `@hello-pangea/dnd` - `onDragEnd` calls `/reorder/` with `task_id`, `status`, `order`.

### 4. Test Setup
- Tests run with **in-memory SQLite**, not Postgres ([conftest.py](backend/conftest.py#L5-L9))
- Use `@pytest.fixture` `auth_client` for authenticated requests
- Run: `cd backend && pytest` (no Docker needed)
- Settings: [test_settings.py](backend/core/test_settings.py) for isolated test config
- CI runs the same suite on every push ([.github/workflows/test.yml](.github/workflows/test.yml)); it only needs `SECRET_KEY` and `CORS_ALLOWED_ORIGINS`, both throwaway values
- Rate-limit counters live in the default cache, so `conftest.py` clears it between tests — otherwise a test starts part-way through another's allowance

## Development Workflows

### Local Development
```bash
# Start backend + database
docker-compose up

# Frontend (separate terminal)
cd frontend && npm install && npm start
```

Backend runs on http://localhost:8000 (Daphne ASGI), frontend on http://localhost:3000.

**Note**: Frontend service commented out in [docker-compose.yml](docker-compose.yml#L28-L39) - run manually for hot reload.

### Running Tests
```bash
cd backend
pytest                    # All tests
pytest tests/test_tasks.py -v  # Specific file
```

### Creating Demo Users
```bash
cd backend
python manage.py create_demo_users
```
Creates `admin` (staff) and `user1` (regular) - see [create_demo_users.py](backend/tasks/management/commands/create_demo_users.py).

## Deployment (AWS)

CloudFront is the single entry point. Its default behaviour serves the static build from S3; `/api/*` and `/ws/*` go to an ALB in front of a single EC2 instance running the backend with `docker-compose`.

- **Frontend**: `npm run build` → `aws s3 sync build/ s3://<bucket> --delete` → CloudFront invalidation. **The backend's `git pull` does not update it** — the frontend is a separate deploy.
- **Backend**: `git pull` on the instance, then `docker-compose down && docker-compose up -d`. The instance runs Compose **v1**, so it is `docker-compose`, not `docker compose`; `down` first avoids a `KeyError: 'ContainerConfig'` from v1 against newer Docker.
- Migrations run automatically from the `command:` in [docker-compose.yml](docker-compose.yml) at container start.
- `render.yaml` is kept only as a record of the pre-AWS setup. It is not used.

**IMPORTANT**: `ALLOWED_HOSTS` and `CORS_ALLOWED_ORIGINS` are comma-separated env vars. `ALLOWED_HOSTS` must include the instance's **private** IP, because ALB health checks send it as the `Host` header — without it the target stays permanently unhealthy. Do not put the public IP there; it changes on every stop/start.

## Common Tasks

### Adding a New Task Field
1. Update [models.py](backend/tasks/models.py) - add field
2. Generate migration: `python manage.py makemigrations`
3. Update [serializers.py](backend/tasks/serializers.py) - include field
4. Update [TaskList.js](frontend/src/TaskList.js) - display field
5. Test WebSocket sync - confirm new field broadcasts

### Modifying Permissions
- Server-side: [views.py](backend/tasks/views.py) - check `request.user` vs `task.user`
- Custom DRF permission: [permissions.py](backend/tasks/permissions.py)
- Frontend validation: [TaskList.js](frontend/src/TaskList.js) - use `me === task.username` and `isAdmin`

### Debugging WebSocket Issues
1. Check browser console for WebSocket errors
2. Backend logs show connection attempts ([consumers.py](backend/tasks/consumers.py#L8))
3. Verify `POST /api/token/refresh/` returns 200 (the access token is kept in memory only)
4. Test auth middleware: [middleware.py](backend/tasks/middleware.py) logs token validation

## Integration Points

- **Slack**: POST requests to `SLACK_WEBHOOK_URL` - disable by leaving env var empty
- **Auth**: JWT access token (60min), in memory; refresh token (1 day) in an HttpOnly cookie
- **CORS**: Backend allows origins in `CORS_ALLOWED_ORIGINS` (comma-separated)
- **Static Files**: Whitenoise serves in production ([settings.py](backend/core/settings.py#L62))

## Japanese Language Notes
User-facing error messages are in Japanese (e.g., `"タスク名を変更できるのは作成者だけです。"`). Maintain this convention for consistency.
