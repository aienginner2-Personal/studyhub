const bcrypt = require('bcryptjs');
const db = require('../src/config/db');

async function createAdmin() {
  await db.initDatabase();

  const username = process.argv[2] || 'admin';
  const password = process.argv[3] || 'AdminPassword123';
  const email = process.argv[4] || 'admin@studyhub.edu';
  const fullName = 'System Administrator';

  try {
    const existing = await db.get('SELECT id, username FROM administrators WHERE username = ?', [username]);
    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    if (existing) {
      await db.run(
        'UPDATE administrators SET password_hash = ?, email = ?, is_active = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [hash, email, existing.id]
      );
      console.log(`✅ Administrator account "${username}" updated with new password.`);
    } else {
      await db.run(
        `INSERT INTO administrators (username, email, full_name, password_hash, role, is_active)
         VALUES (?, ?, ?, ?, 'super_admin', 1)`,
        [username, email, fullName, hash]
      );
      console.log(`✅ Administrator account created successfully!`);
    }

    console.log('----------------------------------------------------');
    console.log(`👤 Username: ${username}`);
    console.log(`🔑 Password: ${password}`);
    console.log(`📧 Email:    ${email}`);
    console.log(`🛡️ Role:     super_admin`);
    console.log('----------------------------------------------------');
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to create administrator:', err);
    process.exit(1);
  }
}

createAdmin();
