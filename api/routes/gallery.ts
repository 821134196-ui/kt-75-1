import express from 'express';
import multer from 'multer';
import { galleryService, searchOrchestrator } from '../services';
import { v4 as uuidv4 } from 'uuid';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

router.get('/images', async (req, res) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 20;
    const categoryId = req.query.categoryId as string;
    const tags = req.query.tags ? (req.query.tags as string).split(',') : undefined;

    const result = await galleryService.listImages({ page, pageSize, categoryId, tags });
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list images' });
  }
});

router.get('/images/:id', async (req, res) => {
  try {
    const image = await galleryService.getImage(req.params.id);
    if (!image) {
      return res.status(404).json({ error: 'Image not found' });
    }
    res.json(image);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get image' });
  }
});

router.post('/images', upload.array('images', 50), async (req, res) => {
  try {
    const files = req.files as Express.Multer.File[];
    const categoryId = req.body.categoryId as string;

    const results = [];
    const indexItems: { imageId: string; buffer: Buffer }[] = [];

    for (const file of files) {
      const imageId = uuidv4();
      const fileName = `${imageId}_${file.originalname}`;
      
      const image = await galleryService.addImage({
        originalName: file.originalname,
        fileName,
        filePath: `/uploads/${fileName}`,
        thumbnailPath: `/uploads/thumbs/${fileName}`,
        width: 800,
        height: 600,
        fileSize: file.size,
        mimeType: file.mimetype,
        categoryId: categoryId || 'default',
        tags: [],
        metadata: {},
      });

      indexItems.push({ imageId, buffer: file.buffer });
      results.push(image);
    }

    if (indexItems.length > 0) {
      await searchOrchestrator.indexImageBatch(indexItems);
    }

    res.json({ images: results, count: results.length });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Failed to upload images' });
  }
});

router.delete('/images/:id', async (req, res) => {
  try {
    const success = await galleryService.deleteImage(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Image not found' });
    }
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete image' });
  }
});

router.get('/categories', async (req, res) => {
  try {
    const categories = await galleryService.listCategories();
    res.json(categories);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list categories' });
  }
});

router.post('/categories', async (req, res) => {
  try {
    const { name, parentId } = req.body;
    const category = await galleryService.addCategory(name, parentId);
    res.json(category);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create category' });
  }
});

router.get('/stats', async (req, res) => {
  try {
    const stats = galleryService.getStats();
    const indexStats = searchOrchestrator.getIndexStats();
    res.json({
      ...stats,
      ...indexStats,
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get stats' });
  }
});

export default router;
