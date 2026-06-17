const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Admin = require('../models/Admin');
const User = require('../models/User');
const OtpVerification = require('../models/OtpVerification');
const generateToken = require('../utils/generateToken');
const { hashPassword, comparePassword } = require('../utils/hashPassword');

let mongoServer;

// Mock req/res helpers
function mockReq(body = {}, params = {}, userId = null) {
  return {
    body,
    params,
    user: userId ? { id: userId } : undefined,
  };
}

function mockRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

afterEach(async () => {
  await Admin.deleteMany({});
  await User.deleteMany({});
  await OtpVerification.deleteMany({});
});

describe('Auth Controller', () => {
  const authController = require('../controllers/authController');

  describe('registerAdmin', () => {
    it('should register a new admin successfully', async () => {
      const req = mockReq({
        name: 'Test Admin',
        email: 'admin@test.com',
        phone: '+1234567890',
        password: 'password123',
      });
      const res = mockRes();

      await authController.registerAdmin(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          token: expect.any(String),
          role: 'admin',
        })
      );
    });

    it('should return 400 if admin already exists', async () => {
      const hashed = await hashPassword('password123');
      await Admin.create({
        name: 'Existing Admin',
        email: 'admin@test.com',
        phone: '+1234567890',
        password: hashed,
      });

      const req = mockReq({
        name: 'Test Admin',
        email: 'admin@test.com',
        phone: '+1234567890',
        password: 'password123',
      });
      const res = mockRes();

      await authController.registerAdmin(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Admin already exists' });
    });

    it('should return 500 on server error', async () => {
      const req = mockReq({});
      const res = mockRes();
      jest.spyOn(Admin, 'findOne').mockRejectedValue(new Error('DB Error'));

      await authController.registerAdmin(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ message: 'DB Error' });

      Admin.findOne.mockRestore();
    });
  });

  describe('registerUser', () => {
    it('should register a new user successfully', async () => {
      const req = mockReq({
        name: 'Test User',
        email: 'user@test.com',
        phone: '+1234567890',
        password: 'password123',
      });
      const res = mockRes();

      await authController.registerUser(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          token: expect.any(String),
          role: 'user',
          message: expect.stringContaining('Registration successful'),
        })
      );
    });

    it('should sanitize phone numbers with spaces and dashes', async () => {
      const req = mockReq({
        name: 'Test User',
        email: 'user2@test.com',
        phone: '+1 (234) 567-890',
        password: 'password123',
      });
      const res = mockRes();

      await authController.registerUser(req, res);

      expect(res.json).toHaveBeenCalled();
      const user = await User.findOne({ email: 'user2@test.com' });
      expect(user.phone).toBe('+1234567890');
    });

    it('should return 400 if user already exists', async () => {
      const hashed = await hashPassword('password123');
      await User.create({
        name: 'Existing User',
        email: 'user@test.com',
        phone: '+1234567890',
        password: hashed,
      });

      const req = mockReq({
        name: 'Test User',
        email: 'user@test.com',
        phone: '+1234567890',
        password: 'password123',
      });
      const res = mockRes();

      await authController.registerUser(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'User already exists' });
    });
  });

  describe('login', () => {
    it('should login an admin successfully', async () => {
      const hashed = await hashPassword('password123');
      await Admin.create({
        name: 'Admin',
        email: 'admin@test.com',
        phone: '+1234567890',
        password: hashed,
      });

      const req = mockReq({ email: 'admin@test.com', password: 'password123' });
      const res = mockRes();

      await authController.login(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          token: expect.any(String),
          role: 'admin',
        })
      );
    });

    it('should login a verified user successfully', async () => {
      const hashed = await hashPassword('password123');
      await User.create({
        name: 'User',
        email: 'user@test.com',
        phone: '+1234567890',
        password: hashed,
        emailVerified: true,
      });

      const req = mockReq({ email: 'user@test.com', password: 'password123' });
      const res = mockRes();

      await authController.login(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          token: expect.any(String),
          role: 'user',
        })
      );
    });

    it('should return 400 for invalid credentials', async () => {
      const req = mockReq({ email: 'nonexistent@test.com', password: 'wrong' });
      const res = mockRes();

      await authController.login(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Invalid Credentials' });
    });

    it('should return 400 for wrong password', async () => {
      const hashed = await hashPassword('password123');
      await Admin.create({
        name: 'Admin',
        email: 'admin@test.com',
        phone: '+1234567890',
        password: hashed,
      });

      const req = mockReq({ email: 'admin@test.com', password: 'wrongpassword' });
      const res = mockRes();

      await authController.login(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Invalid Credentials' });
    });

    it('should block unverified user login', async () => {
      const hashed = await hashPassword('password123');
      await User.create({
        name: 'User',
        email: 'user@test.com',
        phone: '+1234567890',
        password: hashed,
        emailVerified: false,
      });

      const req = mockReq({ email: 'user@test.com', password: 'password123' });
      const res = mockRes();

      await authController.login(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: expect.stringContaining('verify your email'),
          emailVerified: false,
        })
      );
    });
  });
});
