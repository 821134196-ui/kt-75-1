import express from 'express';
import multer from 'multer';
import { searchOrchestrator, galleryService } from '../services';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.post('/image', upload.single('image'), async (req, res) => {
  try {
    const file = req.file;
    const imageId = req.body.imageId as string;
    const topK = parseInt(req.body.topK as string) || 10;
    const threshold = req.body.threshold ? parseFloat(req.body.threshold as string) : undefined;
    const categoryId = req.body.categoryId as string;

    if (!file && !imageId) {
      return res.status(400).json({ error: 'Either image or imageId must be provided' });
    }

    const result = await searchOrchestrator.search({
      image: file,
      imageId,
      topK,
      threshold,
      categoryId,
    });

    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Search failed' });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const stats = searchOrchestrator.getIndexStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get index stats' });
  }
});

router.post('/rebuild', async (req, res) => {
  try {
    await searchOrchestrator.rebuildIndex();
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to rebuild index' });
  }
});

export default router;
