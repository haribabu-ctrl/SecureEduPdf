const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Admin = require('../models/Admin');
const User = require('../models/User');
const Material = require('../models/Material');
const Payment = require('../models/Payment');
const { hashPassword } = require('../utils/hashPassword');

let mongoServer;
let testAdmin;
let testMaterial;

function mockReq(body = {}, params = {}, userId = null) {
  return { body, params, user: userId ? { id: userId } : undefined };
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

  testAdmin = await Admin.create({
    name: 'Test Admin',
    email: 'admin@test.com',
    phone: '+1234567890',
    password: await hashPassword('password123'),
  });

  testMaterial = await Material.create({
    title: 'Test Material',
    pdfUrl: '/uploads/pdfs/test.pdf',
    price: 200,
    createdBy: testAdmin._id,
  });

  testAdmin.material = testMaterial._id;
  await testAdmin.save();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('Admin Controller', () => {
  const adminController = require('../controllers/adminController');

  describe('getProfile', () => {
    it('should return admin profile with member count', async () => {
      await User.create({
        name: 'Member',
        email: 'member@test.com',
        password: await hashPassword('pass'),
        purchasedMaterial: testMaterial._id,
        paymentStatus: 'verified',
      });

      const req = mockReq({}, {}, testAdmin._id.toString());
      const res = mockRes();

      await adminController.getProfile(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          admin: expect.objectContaining({ name: 'Test Admin' }),
          memberCount: 1,
        })
      );
    });

    it('should return 404 if admin not found', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const req = mockReq({}, {}, fakeId.toString());
      const res = mockRes();

      await adminController.getProfile(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('getDashboard', () => {
    it('should return dashboard stats', async () => {
      await Payment.create({
        user: (await User.create({
          name: 'User1', email: 'u1@test.com', password: await hashPassword('pass'),
          purchasedMaterial: testMaterial._id, paymentStatus: 'verified',
        }))._id,
        material: testMaterial._id,
        screenshotPath: '/uploads/screenshots/s.png',
        transactionId: 'TXN_001',
        verified: true,
        verifiedAt: new Date(),
      });

      const req = mockReq({}, {}, testAdmin._id.toString());
      const res = mockRes();

      await adminController.getDashboard(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          admin: expect.objectContaining({ name: 'Test Admin' }),
          material: expect.objectContaining({ title: 'Test Material' }),
          stats: expect.objectContaining({
            totalMembers: expect.any(Number),
            verifiedPayments: expect.any(Number),
            totalRevenue: expect.any(Number),
            dailySales: expect.any(Array),
          }),
        })
      );
    });

    it('should return 404 if admin not found', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const req = mockReq({}, {}, fakeId.toString());
      const res = mockRes();

      await adminController.getDashboard(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('updateProfile', () => {
    it('should update admin profile', async () => {
      const req = mockReq(
        { name: 'Updated Admin', phonePeNumber: '9876543210' },
        {},
        testAdmin._id.toString()
      );
      const res = mockRes();

      await adminController.updateProfile(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Profile updated',
          admin: expect.objectContaining({ name: 'Updated Admin' }),
        })
      );
    });
  });
});
