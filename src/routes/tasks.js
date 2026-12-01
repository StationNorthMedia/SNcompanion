const fs = require('fs');
const path = require('path');

function getTasksFile(storageDir) {
  const dir = path.join(storageDir, 'tasks');
  fs.mkdirSync(dir, { recursive: true });
  return path.join(dir, 'tasks.json');
}

function readTasks(storageDir) {
  const file = getTasksFile(storageDir);
  if (!fs.existsSync(file)) return [];
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    return [];
  }
}

function writeTasks(storageDir, tasks) {
  fs.writeFileSync(getTasksFile(storageDir), JSON.stringify(tasks, null, 2), 'utf8');
}

function handleTasksRoutes(req, res, storageDir) {
  const urlObj = new URL(req.url, 'http://localhost');
  if (urlObj.pathname !== '/api/tasks') return false;

  if (req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ tasks: readTasks(storageDir) }));
    return true;
  }

  if (req.method === 'POST') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const payload = JSON.parse(body || '{}');
        if (Array.isArray(payload.tasks)) {
          writeTasks(storageDir, payload.tasks);
          res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
          res.end(JSON.stringify({ status: 'ok', tasks: payload.tasks }));
          return;
        }
        const tasks = readTasks(storageDir);
        const task = {
          id: payload.id || `task_${Date.now()}`,
          title: String(payload.title || '').trim(),
          sceneKey: payload.sceneKey || 'persona_casual',
          targetTime: payload.targetTime || Date.now() + 60000,
          done: Boolean(payload.done)
        };
        if (!task.title) throw new Error('Task title required');
        tasks.push(task);
        writeTasks(storageDir, tasks);
        res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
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
    res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
    res.end(JSON.stringify({ status: 'ok', tasks }));
    return true;
  }

  return false;
}

module.exports = { handleTasksRoutes };
