/**
 * Role-Based Access Control (RBAC) Middleware
 * Implements Principle of Least Privilege
 * 
 * Role Hierarchy:
 *   SuperAdmin > RegionalManager > BranchManager > Trainer > FrontDesk > Member
 * 
 * Permission Matrix:
 *   SuperAdmin:       Full system access, all CRUD, financial analytics, system config
 *   RegionalManager:  Multi-branch oversight, financial reports, staff management
 *   BranchManager:    Single branch operations, member CRUD, class management, billing
 *   Trainer:          View assigned members, class management, workout logs
 *   FrontDesk:        Check-ins, POS, member lookup, booking assistance
 *   Member:           Own profile, bookings, workout logs, payment history
 */

const ROLE_HIERARCHY = {
  SuperAdmin: 6,
  RegionalManager: 5,
  BranchManager: 4,
  Trainer: 3,
  FrontDesk: 2,
  Member: 1,
};

// Permission definitions
const PERMISSIONS = {
  // Member management
  'members:read': ['SuperAdmin', 'RegionalManager', 'BranchManager', 'Trainer', 'FrontDesk'],
  'members:create': ['SuperAdmin', 'RegionalManager', 'BranchManager', 'FrontDesk'],
  'members:update': ['SuperAdmin', 'RegionalManager', 'BranchManager', 'FrontDesk'],
  'members:delete': ['SuperAdmin', 'RegionalManager', 'BranchManager'],
  'members:own': ['Member'], // Members can access their own data

  // Subscription & Billing
  'billing:read': ['SuperAdmin', 'RegionalManager', 'BranchManager', 'FrontDesk'],
  'billing:create': ['SuperAdmin', 'RegionalManager', 'BranchManager', 'FrontDesk'],
  'billing:modify': ['SuperAdmin', 'RegionalManager', 'BranchManager'],
  'billing:refund': ['SuperAdmin', 'RegionalManager', 'BranchManager'],
  'billing:own': ['Member'],

  // Plans
  'plans:read': ['SuperAdmin', 'RegionalManager', 'BranchManager', 'Trainer', 'FrontDesk', 'Member'],
  'plans:manage': ['SuperAdmin', 'RegionalManager', 'BranchManager'],

  // Classes & Scheduling
  'classes:read': ['SuperAdmin', 'RegionalManager', 'BranchManager', 'Trainer', 'FrontDesk', 'Member'],
  'classes:manage': ['SuperAdmin', 'RegionalManager', 'BranchManager', 'Trainer'],
  'classes:book': ['SuperAdmin', 'BranchManager', 'FrontDesk', 'Member'],

  // Check-ins & Access Control
  'checkins:read': ['SuperAdmin', 'RegionalManager', 'BranchManager', 'FrontDesk'],
  'checkins:create': ['SuperAdmin', 'BranchManager', 'FrontDesk'],
  'checkins:own': ['Member'],

  // Dashboard & Analytics
  'dashboard:admin': ['SuperAdmin', 'RegionalManager', 'BranchManager'],
  'dashboard:analytics': ['SuperAdmin', 'RegionalManager'],
  'dashboard:financial': ['SuperAdmin', 'RegionalManager', 'BranchManager'],
  'dashboard:own': ['Member'],

  // Staff management
  'staff:manage': ['SuperAdmin', 'RegionalManager', 'BranchManager'],
  'staff:payroll': ['SuperAdmin', 'RegionalManager'],

  // System Configuration
  'system:config': ['SuperAdmin'],
  'system:audit': ['SuperAdmin', 'RegionalManager'],

  // Dunning
  'dunning:manage': ['SuperAdmin', 'RegionalManager', 'BranchManager'],
  'dunning:view': ['SuperAdmin', 'RegionalManager', 'BranchManager', 'FrontDesk'],

  // Workout logs
  'workouts:own': ['Member', 'Trainer'],
  'workouts:manage': ['Trainer', 'BranchManager', 'SuperAdmin'],
};

/**
 * Middleware: Authorize based on required permissions
 * @param  {...string} requiredPermissions - One or more permission keys
 */
const authorize = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    const userRole = req.user.role;

    // SuperAdmin bypasses all permission checks
    if (userRole === 'SuperAdmin') {
      return next();
    }

    const hasPermission = requiredPermissions.some(permission => {
      const allowedRoles = PERMISSIONS[permission];
      return allowedRoles && allowedRoles.includes(userRole);
    });

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: 'Insufficient permissions for this action',
        required: requiredPermissions,
        yourRole: userRole,
      });
    }

    next();
  };
};

/**
 * Middleware: Restrict to specific roles
 * @param  {...string} roles - Allowed roles
 */
const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Access restricted to: ${roles.join(', ')}`,
      });
    }

    next();
  };
};

/**
 * Middleware: Check minimum role level
 * @param {string} minimumRole - The minimum role required
 */
const requireMinRole = (minimumRole) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Authentication required' });
    }

    const userLevel = ROLE_HIERARCHY[req.user.role] || 0;
    const requiredLevel = ROLE_HIERARCHY[minimumRole] || 0;

    if (userLevel < requiredLevel) {
      return res.status(403).json({
        success: false,
        error: `Minimum role of ${minimumRole} required`,
      });
    }

    next();
  };
};

/**
 * Check if user is admin (BranchManager or above)
 */
const isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  const adminRoles = ['SuperAdmin', 'RegionalManager', 'BranchManager'];
  if (!adminRoles.includes(req.user.role)) {
    return res.status(403).json({ success: false, error: 'Admin access required' });
  }
  next();
};

/**
 * Check if user is staff (FrontDesk or above)
 */
const isStaff = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'Authentication required' });
  }
  const staffRoles = ['SuperAdmin', 'RegionalManager', 'BranchManager', 'Trainer', 'FrontDesk'];
  if (!staffRoles.includes(req.user.role)) {
    return res.status(403).json({ success: false, error: 'Staff access required' });
  }
  next();
};

module.exports = { authorize, restrictTo, requireMinRole, isAdmin, isStaff, PERMISSIONS, ROLE_HIERARCHY };
