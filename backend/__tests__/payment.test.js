const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Payment = require('../models/Payment');
const User = require('../models/User');
const Material = require('../models/Material');
const Admin = require('../models/Admin');
const { hashPassword } = require('../utils/hashPassword');

let mongoServer;
let testAdmin;
let testUser;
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

  const hashed = await hashPassword('password123');
  testAdmin = await Admin.create({
    name: 'Test Admin',
    email: 'admin@test.com',
    phone: '+1234567890',
    password: hashed,
  });

  testUser = await User.create({
    name: 'Test User',
    email: 'user@test.com',
    phone: '+1987654321',
    password: hashed,
    emailVerified: true,
    paymentStatus: 'pending',
  });

  testMaterial = await Material.create({
    title: 'Test Material',
    description: 'Test description',
    pdfUrl: '/uploads/pdfs/test.pdf',
    price: 200,
    expiryDays: 30,
    createdBy: testAdmin._id,
  });

  testAdmin.material = testMaterial._id;
  await testAdmin.save();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

afterEach(async () => {
  await Payment.deleteMany({});
});

describe('Payment Controller', () => {
  const paymentController = require('../controllers/paymentController');

  describe('getPendingPayments', () => {
    it('should return pending payments for admin material', async () => {
      await Payment.create({
        user: testUser._id,
        material: testMaterial._id,
        screenshotPath: '/uploads/screenshots/test.png',
        transactionId: 'TXN_001',
      });

      const req = mockReq({}, {}, testAdmin._id.toString());
      const res = mockRes();

      await paymentController.getPendingPayments(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          payments: expect.arrayContaining([
            expect.objectContaining({
              user: expect.objectContaining({ name: 'Test User' }),
            }),
          ]),
        })
      );
    });

    it('should return 404 if admin has no material', async () => {
      const adminNoMaterial = await Admin.create({
        name: 'No Material Admin',
        email: 'nomat@test.com',
        phone: '+1111111111',
        password: await hashPassword('pass'),
      });

      const req = mockReq({}, {}, adminNoMaterial._id.toString());
      const res = mockRes();

      await paymentController.getPendingPayments(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('verifyPayment', () => {
    it('should verify a payment successfully', async () => {
      const payment = await Payment.create({
        user: testUser._id,
        material: testMaterial._id,
        screenshotPath: '/uploads/screenshots/test.png',
        transactionId: 'TXN_002',
      });

      const req = mockReq({}, { paymentId: payment._id.toString() }, testAdmin._id.toString());
      const res = mockRes();

      await paymentController.verifyPayment(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Payment verified successfully' })
      );

      const updatedPayment = await Payment.findById(payment._id);
      expect(updatedPayment.verified).toBe(true);

      const updatedUser = await User.findById(testUser._id);
      expect(updatedUser.paymentStatus).toBe('verified');
    });

    it('should return 403 if payment does not belong to admin', async () => {
      const otherAdmin = await Admin.create({
        name: 'Other Admin',
        email: 'other@test.com',
        phone: '+2222222222',
        password: await hashPassword('pass'),
      });
      const otherMaterial = await Material.create({
        title: 'Other Material',
        pdfUrl: '/uploads/pdfs/other.pdf',
        price: 100,
        createdBy: otherAdmin._id,
      });
      otherAdmin.material = otherMaterial._id;
      await otherAdmin.save();

      const payment = await Payment.create({
        user: testUser._id,
        material: otherMaterial._id,
        screenshotPath: '/uploads/screenshots/test.png',
        transactionId: 'TXN_003',
      });

      const req = mockReq({}, { paymentId: payment._id.toString() }, testAdmin._id.toString());
      const res = mockRes();

      await paymentController.verifyPayment(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
    });

    it('should return 404 if payment not found', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const req = mockReq({}, { paymentId: fakeId.toString() }, testAdmin._id.toString());
      const res = mockRes();

      await paymentController.verifyPayment(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('rejectPayment', () => {
    it('should reject a payment successfully', async () => {
      const payment = await Payment.create({
        user: testUser._id,
        material: testMaterial._id,
        screenshotPath: '/uploads/screenshots/test.png',
        transactionId: 'TXN_004',
      });

      const req = mockReq({}, { paymentId: payment._id.toString() }, testAdmin._id.toString());
      const res = mockRes();

      await paymentController.rejectPayment(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Payment rejected' })
      );

      const updatedPayment = await Payment.findById(payment._id);
      expect(updatedPayment.rejected).toBe(true);

      const updatedUser = await User.findById(testUser._id);
      expect(updatedUser.paymentStatus).toBe('rejected');
    });
  });

  describe('getMyPaymentStatus', () => {
    it('should return user payment status', async () => {
      const req = mockReq({}, {}, testUser._id.toString());
      const res = mockRes();

      await paymentController.getMyPaymentStatus(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          paymentStatus: expect.any(String),
        })
      );
    });
  });

  describe('getSalesStats', () => {
    it('should return sales statistics', async () => {
      await Payment.create({
        user: testUser._id,
        material: testMaterial._id,
        screenshotPath: '/uploads/screenshots/test.png',
        transactionId: 'TXN_005',
        verified: true,
        verifiedAt: new Date(),
      });

      const req = mockReq({}, {}, testAdmin._id.toString());
      const res = mockRes();

      await paymentController.getSalesStats(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          totalPayments: expect.any(Number),
          verifiedPayments: expect.any(Number),
          revenue: expect.any(Number),
          dailySales: expect.any(Array),
        })
      );
    });

    it('should return 404 if admin has no material', async () => {
      const adminNoMaterial = await Admin.create({
        name: 'No Material Admin',
        email: 'nomat2@test.com',
        phone: '+3333333333',
        password: await hashPassword('pass'),
      });

      const req = mockReq({}, {}, adminNoMaterial._id.toString());
      const res = mockRes();

      await paymentController.getSalesStats(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });
});
