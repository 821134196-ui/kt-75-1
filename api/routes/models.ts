import express from 'express';
import { FeatureExtractorFactory } from '../modules/feature/FeatureExtractorFactory';
import { SimilarityFactory } from '../modules/vector/SimilarityFactory';
import { VectorIndexFactory } from '../modules/vector/VectorIndexFactory';

const router = express.Router();

router.get('/feature-extractors', (req, res) => {
  try {
    const extractors = FeatureExtractorFactory.list();
    res.json(extractors.map(e => ({
      modelId: e.modelId,
      modelName: e.modelName,
      version: e.version,
      dimension: e.dimension,
      inputShape: e.inputShape,
    })));
  } catch (error) {
    res.status(500).json({ error: 'Failed to list feature extractors' });
  }
});

router.get('/similarities', (req, res) => {
  try {
    const similarities = SimilarityFactory.listAvailable();
    res.json(similarities);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list similarities' });
  }
});

router.get('/index-types', (req, res) => {
  try {
    const indexTypes = VectorIndexFactory.listAvailable();
    res.json(indexTypes);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list index types' });
  }
});

export default router;
