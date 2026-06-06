import express from 'express';
import { deduplicationService, galleryService, searchOrchestrator } from '../services';

const router = express.Router();

router.get('/tasks', async (req, res) => {
  try {
    const tasks = await deduplicationService.listTasks();
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list tasks' });
  }
});

router.get('/tasks/:id', async (req, res) => {
  try {
    const task = await deduplicationService.getTask(req.params.id);
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get task' });
  }
});

router.post('/tasks', async (req, res) => {
  try {
    const { name, similarityThreshold, categoryIds } = req.body;
    
    const task = await deduplicationService.createTask(
      name || 'Deduplication Task',
      similarityThreshold || 0.9,
      categoryIds
    );

    res.json(task);

    setImmediate(async () => {
      try {
        const { images } = await galleryService.listImages({ pageSize: 10000 });
        const featureVectors = (searchOrchestrator as any).featureVectors as Map<string, number[]>;
        await deduplicationService.runTask(task.id, images, featureVectors);
      } catch (err) {
        console.error('Deduplication task failed:', err);
      }
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to create task' });
  }
});

router.delete('/tasks/:id', async (req, res) => {
  try {
    const success = await deduplicationService.deleteTask(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Task not found' });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

export default router;
