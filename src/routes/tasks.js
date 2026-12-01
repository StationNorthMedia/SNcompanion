const { readTasks, writeTasks } = require('../services/task_scheduler');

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

function handleTasksRoutes(req, res, { storageDir, sessionKeys, taskScheduler }) {
  const urlObj = new URL(req.url, 'http://localhost');

  if (urlObj.pathname === '/api/tasks/stream' && req.method === 'GET') {
    const sid = sessionKeys ? sessionKeys.getSessionId(req) : 'default';
    taskScheduler.addSseClient(res, sid);
    return true;
  }

  if (urlObj.pathname !== '/api/tasks') return false;

  if (req.method === 'GET') {
    const sid = sessionKeys ? (sessionKeys.getSessionId(req) || 'default') : 'default';
    const tasks = readTasks(storageDir).filter(t => !t.sessionId || t.sessionId === sid || sid === 'default');
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ tasks }));
    return true;
  }

  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const sid = sessionKeys ? sessionKeys.ensureSessionId(req, res) : 'default';
        const payload = JSON.parse(body || '{}');
        const tasks = readTasks(storageDir);

        if (payload.action === 'toggle' && payload.id) {
          const t = tasks.find(x => x.id === payload.id);
          if (t) t.done = !t.done;
          writeTasks(storageDir, tasks);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify({ status: 'ok', tasks }));
          return;
        }

        if (payload.action === 'toggle_item' && payload.id && typeof payload.itemIndex === 'number') {
          const t = tasks.find(x => x.id === payload.id);
          if (t && Array.isArray(t.checklist) && t.checklist[payload.itemIndex]) {
            t.checklist[payload.itemIndex].done = !t.checklist[payload.itemIndex].done;
          }
          writeTasks(storageDir, tasks);
          res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify({ status: 'ok', tasks }));
          return;
        }

        const checklist = Array.isArray(payload.checklist)
          ? payload.checklist.map(it => ({ text: String(it.text || it || '').trim(), done: Boolean(it.done) })).filter(it => it.text)
          : [];
        const prompt = String(payload.prompt || '').trim();
        const computedType = prompt ? 'prompt' : (checklist.length && payload.scheduleMode === 'none' ? 'checklist' : 'reminder');

        const task = {
          id: payload.id || `task_${Date.now()}`,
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
        if (!task.title) throw new Error('Task title required');
        tasks.push(task);
        writeTasks(storageDir, tasks);
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
        res.end(JSON.stringify({ status: 'ok', task, tasks }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: err.message }));
      }
    });
    return true;
  }

  if (req.method === 'DELETE') {
    const id = urlObj.searchParams.get('id');
    const tasks = readTasks(storageDir).filter(t => t.id !== id);
    writeTasks(storageDir, tasks);
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ status: 'ok', tasks }));
    return true;
  }

  return false;
}

module.exports = { handleTasksRoutes };
