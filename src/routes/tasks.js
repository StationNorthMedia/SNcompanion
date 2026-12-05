const { readTasks, writeTasks } = require('../services/task_scheduler');
const { sendJson, readJsonBody } = require('../plugins/http_client');

function isTaskOwnedBySession(task, sid) {
  if (!task) return false;
  if (task.sessionId) return task.sessionId === sid;
  return sid === 'default';
}

function computeInitialTargetTime(payload) {
  if (payload.scheduleMode === 'none' || payload.type === 'checklist') return null;

  if (payload.scheduleMode === 'datetime' || (payload.dueDate || payload.timeOfDay)) {
    const now = new Date();
    const dateStr = payload.dueDate && /^\d{4}-\d{2}-\d{2}$/.test(payload.dueDate)
      ? payload.dueDate
      : now.toISOString().slice(0, 10);
    const timeStr = payload.timeOfDay && /^\d{2}:\d{2}$/.test(payload.timeOfDay)
      ? payload.timeOfDay
      : `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    const d = new Date(`${dateStr}T${timeStr}:00`);
    if (!isNaN(d.getTime())) {
      if (!payload.dueDate && d.getTime() <= Date.now()) {
        d.setDate(d.getDate() + 1);
      }
      if (payload.repeat === 'weekdays') {
        while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
      }
      return d.getTime();
    }
  }

  if (payload.targetTime) return Number(payload.targetTime);
  const mins = Number(payload.minutes || 10);
  return Date.now() + (isNaN(mins) ? 10 : mins) * 60000;
}

async function handleTasksRoutes(req, res, { storageDir, sessionKeys, taskScheduler }) {
  const urlObj = new URL(req.url, 'http://localhost');

  if (urlObj.pathname === '/api/tasks/stream' && req.method === 'GET') {
    const sid = sessionKeys ? sessionKeys.ensureSessionId(req, res) : 'default';
    taskScheduler.addSseClient(res, sid);
    return true;
  }

  if (urlObj.pathname !== '/api/tasks') return false;

  if (req.method === 'GET') {
    const sid = sessionKeys ? sessionKeys.ensureSessionId(req, res) : 'default';
    const tasks = readTasks(storageDir).filter(t => isTaskOwnedBySession(t, sid));
    sendJson(res, 200, { tasks });
    return true;
  }

  if (req.method === 'POST') {
    const sid = sessionKeys ? sessionKeys.ensureSessionId(req, res) : 'default';
    const parsed = await readJsonBody(req, res, 64 * 1024);
    if (!parsed.ok) return true;

    try {
      const payload = parsed.data || {};
      const allTasks = readTasks(storageDir);

      if (payload.action === 'toggle' && payload.id) {
        const t = allTasks.find(x => x.id === payload.id && isTaskOwnedBySession(x, sid));
        if (!t) {
          sendJson(res, 404, { error: 'Aufgabe nicht gefunden' });
          return true;
        }
        t.done = !t.done;
        writeTasks(storageDir, allTasks);
        sendJson(res, 200, { status: 'ok', tasks: allTasks.filter(x => isTaskOwnedBySession(x, sid)) });
        return true;
      }

      if (payload.action === 'toggle_item' && payload.id && typeof payload.itemIndex === 'number') {
        const t = allTasks.find(x => x.id === payload.id && isTaskOwnedBySession(x, sid));
        if (!t || !Array.isArray(t.checklist) || !t.checklist[payload.itemIndex]) {
          sendJson(res, 404, { error: 'Aufgabe oder Listenpunkt nicht gefunden' });
          return true;
        }
        t.checklist[payload.itemIndex].done = !t.checklist[payload.itemIndex].done;
        writeTasks(storageDir, allTasks);
        sendJson(res, 200, { status: 'ok', tasks: allTasks.filter(x => isTaskOwnedBySession(x, sid)) });
        return true;
      }

      const checklist = Array.isArray(payload.checklist)
        ? payload.checklist.map(it => ({ text: String(it.text || it || '').trim(), done: Boolean(it.done) })).filter(it => it.text)
        : [];
      const prompt = String(payload.prompt || '').trim();
      const computedType = prompt ? 'prompt' : (checklist.length && payload.scheduleMode === 'none' ? 'checklist' : 'reminder');

      const task = {
        id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: String(payload.title || '').trim(),
        type: computedType,
        scheduleMode: payload.scheduleMode || 'timer',
        repeat: payload.repeat || 'once',
        dueDate: payload.dueDate || '',
        timeOfDay: payload.timeOfDay || '',
        prompt,
        checklist,
        sceneKey: payload.sceneKey || 'persona_casual',
        targetTime: computeInitialTargetTime(payload),
        sessionId: sid,
        done: Boolean(payload.done)
      };
      if (!task.title) {
        sendJson(res, 400, { error: 'Task title required' });
        return true;
      }
      allTasks.push(task);
      writeTasks(storageDir, allTasks);
      sendJson(res, 200, { status: 'ok', task, tasks: allTasks.filter(x => isTaskOwnedBySession(x, sid)) });
    } catch (err) {
      sendJson(res, 400, { error: err.message });
    }
    return true;
  }

  if (req.method === 'DELETE') {
    const sid = sessionKeys ? sessionKeys.ensureSessionId(req, res) : 'default';
    const id = urlObj.searchParams.get('id');
    if (!id) {
      sendJson(res, 400, { error: 'Task ID fehlt' });
      return true;
    }
    const allTasks = readTasks(storageDir);
    const idx = allTasks.findIndex(t => t.id === id && isTaskOwnedBySession(t, sid));
    if (idx === -1) {
      sendJson(res, 404, { error: 'Aufgabe nicht gefunden' });
      return true;
    }
    allTasks.splice(idx, 1);
    writeTasks(storageDir, allTasks);
    sendJson(res, 200, { status: 'ok', tasks: allTasks.filter(x => isTaskOwnedBySession(x, sid)) });
    return true;
  }

  return false;
}

module.exports = { handleTasksRoutes };
