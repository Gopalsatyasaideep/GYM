/**
 * setupAdmin.js â€” Upsert gym staff accounts without touching any other data.
 *
 * Usage (from backend/ directory):
 *   node seeds/setupAdmin.js
 *
 * Accounts created / reset:
 *   SuperAdmin    admin@equinoxx.com       Admin@2026
 *   BranchManager manager@equinoxx.com     Manager@2026
 *   Trainer       trainer@equinoxx.com     Trainer@2026
 *   FrontDesk     frontdesk@equinoxx.com   FrontDesk@2026
 */

const mongoose = require('mongoose');
const bcrypt   = require('bcryptjs');
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

/* â”€â”€ inline minimal schema (avoids importing the full User model with hooks that
      would re-hash the already-hashed password on findOneAndUpdate) â”€â”€â”€â”€â”€â”€â”€ */
const UserSchema = new mongoose.Schema({
  firstName :  String,
  lastName  :  String,
  email     :  { type: String, unique: true },
  phone     :  String,
  password  :  String,
  role      :  String,
  isActive  :  { type: Boolean, default: true },
  joinDate  :  Date,
  otpHash   :  String,
  otpExpiry :  Date,
}, { timestamps: true, strict: false });

// Use a separate model name to avoid OverwriteModelError if models were cached
const RawUser = mongoose.models.RawUser || mongoose.model('RawUser', UserSchema, 'users');

/* â”€â”€ staff definitions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const STAFF = [
  {
    firstName : 'Gopal',
    lastName  : 'Satyasaideep',
    email     : 'gopalsatyasaideep@gmail.com',
    phone     : '9000000001',
    role      : 'SuperAdmin',
    password  : 'Admin@2026',
  },
  {
    firstName : 'Priya',
    lastName  : 'Reddy',
    email     : 'manager@equinoxx.com',
    phone     : '9000000002',
    role      : 'BranchManager',
    password  : 'Manager@2026',
  },
  {
    firstName : 'Arjun',
    lastName  : 'Kumar',
    email     : 'trainer@equinoxx.com',
    phone     : '9000000003',
    role      : 'Trainer',
    password  : 'Trainer@2026',
  },
  {
    firstName : 'Kavya',
    lastName  : 'Nair',
    email     : 'frontdesk@equinoxx.com',
    phone     : '9000000004',
    role      : 'FrontDesk',
    password  : 'FrontDesk@2026',
  },
];

/* â”€â”€ helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
const RESET  = '\x1b[0m';
const GREEN  = '\x1b[32m';
const YELLOW = '\x1b[33m';
const CYAN   = '\x1b[36m';
const BOLD   = '\x1b[1m';

function pad(str, n) { return String(str).padEnd(n); }

/* â”€â”€ main â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
async function main() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/gopal_bro_gym';
  console.log(`\n${BOLD}${CYAN}EQUINOXX UNISEX â€” Staff Setup${RESET}`);
  console.log(`Connecting to ${uri} ...\n`);

  await mongoose.connect(uri);

  const results = [];

  for (const staff of STAFF) {
    const hashed = await bcrypt.hash(staff.password, 12);

    const doc = await RawUser.findOneAndUpdate(
      { email: staff.email },
      {
        $set: {
          firstName : staff.firstName,
          lastName  : staff.lastName,
          phone     : staff.phone,
          role      : staff.role,
          password  : hashed,
          isActive  : true,
          joinDate  : new Date(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    results.push({
      status : doc.createdAt === doc.updatedAt ? 'CREATED' : 'UPDATED',
      role   : staff.role,
      email  : staff.email,
      pass   : staff.password,
    });
  }

  /* â”€â”€ print summary table â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
  console.log(
    `${BOLD}${pad('Status', 9)}${pad('Role', 16)}${pad('Email', 34)}Password${RESET}`
  );
  console.log('â”€'.repeat(75));

  for (const r of results) {
    const color = r.status === 'CREATED' ? GREEN : YELLOW;
    console.log(
      `${color}${pad(r.status, 9)}${RESET}` +
      `${pad(r.role, 16)}${pad(r.email, 34)}${r.pass}`
    );
  }

  console.log('\n' + 'â”€'.repeat(75));
  console.log(`${BOLD}${GREEN}âœ“ Done â€” ${results.length} staff accounts ready.${RESET}\n`);
  console.log(`${CYAN}Admin panel: http://localhost:3000/login${RESET}\n`);

  await mongoose.disconnect();
}

main().catch(err => {
  console.error('\x1b[31mSetup failed:\x1b[0m', err.message);
  process.exit(1);
});
