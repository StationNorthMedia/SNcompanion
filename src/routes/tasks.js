const { readTasks, writeTasks } = require('../services/task_scheduler');

function computeInitialTargetTime(payload) {
  if (payload.type === 'checklist') return null;
  if (payload.timeOfDay && /^\d{2}:\d{2}$/.test(payload.timeOfDay)) {
    const [hh, mm] = payload.timeOfDay.split(':').map(Number);
    const d = new Date();
    d.setHours(hh, mm, 0, 0);
    if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
    if (payload.repeat === 'weekdays') {
      while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    }
    return d.getTime();
  }
  return payload.targetTime || (Date.now() + 10 * 60000);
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

        const task = {
          id: payload.id || `task_${Date.now()}`,
          title: String(payload.title || '').trim(),
          type: payload.type || 'reminder', // 'reminder' | 'checklist' | 'prompt'
          repeat: payload.repeat || 'once',   // 'once' | 'daily' | 'weekdays' | 'weekly'
          timeOfDay: payload.timeOfDay || '',
          prompt: String(payload.prompt || '').trim(),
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
