import mongoose from 'mongoose';
import { ContactSubmission } from '../models/ContactSubmission.js';
import { TravelPackage } from '../models/TravelPackage.js';
import { recordAudit } from '../services/auditService.js';

export async function submitContact(req, res, next) {
  try {
    const {
      name,
      email,
      phone,
      subject,
      message,
      sourcePage,
      honeypot,
      packageRef,
      packageSlug,
      preferredTravelDate,
      travelerCount,
    } = req.body;

    // Honeypot spam protection
    if (honeypot) {
      return res.status(200).json({ success: true, data: { message: 'Inquiry received.' } });
    }

    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: 'Name, email, and message are required fields.' },
      });
    }

    let resolvedPackage = null;
    if (packageRef || packageSlug) {
      const pkgQuery = { status: 'published', isDeleted: false };
      if (packageRef) {
        if (!mongoose.Types.ObjectId.isValid(String(packageRef))) {
          return res.status(400).json({
            success: false,
            error: { code: 'VALIDATION_ERROR', message: 'Invalid package reference.' },
          });
        }
        pkgQuery._id = packageRef;
      } else {
        pkgQuery.slug = String(packageSlug).trim().toLowerCase();
      }

      const candidate = await TravelPackage.findOne(pkgQuery)
        .populate({
          path: 'primaryDestination',
          match: { status: 'published', isDeleted: false },
          select: '_id status isDeleted',
        })
        .select('_id title slug primaryDestination')
        .lean();

      if (!candidate || !candidate.primaryDestination) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PACKAGE',
            message: 'Selected tour package is unavailable or no longer published.',
          },
        });
      }
      resolvedPackage = candidate;
    }

    let parsedTravelerCount = null;
    if (travelerCount !== undefined && travelerCount !== null && travelerCount !== '') {
      const n = Number(travelerCount);
      if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1 || n > 500) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message: 'Traveler count must be a whole number between 1 and 500.',
          },
        });
      }
      parsedTravelerCount = n;
    }

    const cleanTravelDate = preferredTravelDate ? String(preferredTravelDate).trim().slice(0, 80) : '';
    const defaultSubject = resolvedPackage
      ? `Package Enquiry: ${resolvedPackage.title}`
      : 'General Inquiry';

    await ContactSubmission.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? String(phone).trim() : '',
      subject: subject && String(subject).trim() ? String(subject).trim() : defaultSubject,
      message: message.trim(),
      sourcePage: sourcePage || (resolvedPackage ? `/packages/${resolvedPackage.slug}` : '/contact'),
      packageRef: resolvedPackage ? resolvedPackage._id : null,
      packageSlug: resolvedPackage ? resolvedPackage.slug : '',
      packageTitle: resolvedPackage ? resolvedPackage.title : '',
      preferredTravelDate: cleanTravelDate,
      travelerCount: parsedTravelerCount,
      status: 'new',
      ipAddress: req.ip || '',
    });

    res.status(201).json({
      success: true,
      data: { message: 'Thank you for reaching out! Your message has been received.' },
    });
  } catch (error) {
    next(error);
  }
}

export async function listSubmissions(req, res, next) {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit, 10) || 15));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.status && req.query.status !== 'all') {
      filter.status = req.query.status;
    }
    if (req.query.enquiryType === 'package') {
      filter.packageRef = { $ne: null };
    } else if (req.query.enquiryType === 'general') {
      filter.packageRef = null;
    }
    if (req.query.search) {
      filter.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { email: { $regex: req.query.search, $options: 'i' } },
        { subject: { $regex: req.query.search, $options: 'i' } },
        { packageTitle: { $regex: req.query.search, $options: 'i' } },
        { packageSlug: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    const [total, submissions] = await Promise.all([
      ContactSubmission.countDocuments(filter),
      ContactSubmission.find(filter)
        .populate('packageRef', 'title slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ]);

    res.status(200).json({
      success: true,
      data: submissions,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function updateSubmission(req, res, next) {
  try {
    const submission = await ContactSubmission.findById(req.params.id);
    if (!submission) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Contact submission not found.' },
      });
    }

    const { status, notes } = req.body;
    if (status) submission.status = status;
    if (notes !== undefined) submission.notes = notes;

    await submission.save();

    await recordAudit(req, {
      action: 'contact.update',
      resourceType: 'ContactSubmission',
      resourceId: submission._id,
      details: { status: submission.status },
    });

    res.status(200).json({ success: true, data: submission });
  } catch (error) {
    next(error);
  }
}

export async function deleteSubmission(req, res, next) {
  try {
    const submission = await ContactSubmission.findByIdAndDelete(req.params.id);
    if (!submission) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Contact submission not found.' },
      });
    }

    await recordAudit(req, {
      action: 'contact.delete',
      resourceType: 'ContactSubmission',
      resourceId: req.params.id,
      details: { email: submission.email },
    });

    res.status(200).json({ success: true, data: { message: 'Submission deleted.' } });
  } catch (error) {
    next(error);
  }
}

function escapeCsvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

export async function exportCsv(req, res, next) {
  try {
    const submissions = await ContactSubmission.find().sort({ createdAt: -1 });

    const headers = [
      'ID',
      'Name',
      'Email',
      'Phone',
      'Subject',
      'Package',
      'Travel Date',
      'Travelers',
      'Message',
      'Status',
      'Date',
    ];
    const rows = submissions.map((s) => [
      s._id,
      escapeCsvCell(s.name),
      escapeCsvCell(s.email),
      escapeCsvCell(s.phone),
      escapeCsvCell(s.subject),
      escapeCsvCell(s.packageTitle || s.packageSlug || ''),
      escapeCsvCell(s.preferredTravelDate || ''),
      s.travelerCount ?? '',
      escapeCsvCell(s.message),
      s.status,
      s.createdAt.toISOString(),
    ]);

    const csvContent = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="contact_submissions.csv"');
    res.status(200).send(csvContent);
  } catch (error) {
    next(error);
  }
}
