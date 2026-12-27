import express from 'express';
import {
  getLocationMeta,
  listDestinations,
  getDestinationById,
  createDestination,
  updateDestination,
  deleteDestination,
} from '../controllers/destinationsController.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = express.Router();

// Static routes must precede parameterized /:id
router.get('/meta/locations', requireAuth, requirePermission('destinations:read'), getLocationMeta);

router.get('/', requireAuth, requirePermission('destinations:read'), listDestinations);
router.get('/:id', requireAuth, requirePermission('destinations:read'), getDestinationById);
router.post('/', requireAuth, requirePermission('destinations:create'), createDestination);
router.put('/:id', requireAuth, requirePermission('destinations:update'), updateDestination);
router.delete('/:id', requireAuth, requirePermission('destinations:delete'), deleteDestination);

export default router;
