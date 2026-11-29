const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

async function testAuthLogic() {
  console.log('Testing Password Hashing and JWT token logic...');

  // 1. Bcrypt test
  const password = 'Password123';
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(password, salt);
  const isMatch = await bcrypt.compare(password, hash);
  const isWrong = await bcrypt.compare('WrongPass', hash);

  console.log(`- Password hashing: ${isMatch ? 'PASSED ✅' : 'FAILED ❌'}`);
  console.log(`- Wrong password rejection: ${!isWrong ? 'PASSED ✅' : 'FAILED ❌'}`);

  // 2. JWT test
  const secret = 'campus_lost_and_found_dev_secret_key_s24cseu0683';
  const payload = { id: 1, email: 'jai.gupta@campus.edu', role: 'STUDENT', name: 'Jai Gupta' };
  const token = jwt.sign(payload, secret, { expiresIn: '1h' });
  const decoded = jwt.verify(token, secret);

  console.log(`- JWT token issuance and decoding: ${decoded.email === payload.email ? 'PASSED ✅' : 'FAILED ❌'}`);
  console.log(`- Decoded User: ${decoded.name} (${decoded.role})`);
}

testAuthLogic();
