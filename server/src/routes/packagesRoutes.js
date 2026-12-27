import express from 'express';
import {
  bulkPackages,
  createPackage,
  createPackageCategory,
  deletePackage,
  deletePackageCategory,
  duplicatePackage,
  getPackageById,
  getPackagesDashboardStats,
  listPackageCategories,
  listPackages,
  updatePackage,
  updatePackageCategory,
} from '../controllers/packagesController.js';
import { requireAuth, requirePermission } from '../middleware/auth.js';

const router = express.Router();

router.use(requireAuth);

// Static routes MUST be defined before parameterized /:id routes
router.get('/dashboard', requirePermission('packages:read'), getPackagesDashboardStats);

router.get('/categories', requirePermission('packages:read'), listPackageCategories);
router.post('/categories', requirePermission('packages:create'), createPackageCategory);
router.put('/categories/:id', requirePermission('packages:update'), updatePackageCategory);
router.delete('/categories/:id', requirePermission('packages:delete'), deletePackageCategory);

router.patch('/bulk', requirePermission('packages:update'), bulkPackages);

router.get('/', requirePermission('packages:read'), listPackages);
router.get('/:id', requirePermission('packages:read'), getPackageById);
router.post('/', requirePermission('packages:create'), createPackage);
router.post('/:id/duplicate', requirePermission('packages:create'), duplicatePackage);
router.put('/:id', requirePermission('packages:update'), updatePackage);
router.delete('/:id', requirePermission('packages:delete'), deletePackage);

export default router;
