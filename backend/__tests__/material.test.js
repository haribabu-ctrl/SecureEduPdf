const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Material = require('../models/Material');
const Admin = require('../models/Admin');
const { hashPassword } = require('../utils/hashPassword');

let mongoServer;
let testAdmin;

function mockReq(body = {}, params = {}, userId = null, files = null) {
  return { body, params, user: userId ? { id: userId } : undefined, files };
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
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

afterEach(async () => {
  await Material.deleteMany({});
});

describe('Material Controller', () => {
  const materialController = require('../controllers/materialController');

  describe('uploadMaterial', () => {
    it('should upload material successfully', async () => {
      const req = mockReq(
        { title: 'Test Material', price: 100, expiryDays: 30 },
        {},
        testAdmin._id.toString(),
        { pdf: [{ filename: 'test.pdf' }], qr: [{ filename: 'qr.png' }] }
      );
      const res = mockRes();

      await materialController.uploadMaterial(req, res);

      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Material uploaded successfully',
          material: expect.objectContaining({ title: 'Test Material', price: 100 }),
        })
      );
    });

    it('should return 400 if title is missing', async () => {
      const req = mockReq({ price: 100 }, {}, testAdmin._id.toString());
      const res = mockRes();

      await materialController.uploadMaterial(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Title and price are required' });
    });

    it('should return 400 if PDF is not provided', async () => {
      const req = mockReq(
        { title: 'Test', price: 100 },
        {},
        testAdmin._id.toString(),
        null
      );
      const res = mockRes();

      await materialController.uploadMaterial(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'PDF file is required' });
    });

    it('should link material to admin', async () => {
      const req = mockReq(
        { title: 'Linked Material', price: 50 },
        {},
        testAdmin._id.toString(),
        { pdf: [{ filename: 'test.pdf' }] }
      );
      const res = mockRes();

      await materialController.uploadMaterial(req, res);

      const updatedAdmin = await Admin.findById(testAdmin._id);
      expect(updatedAdmin.material).toBeDefined();
    });
  });

  describe('getMaterial', () => {
    it('should return material by id', async () => {
      const material = await Material.create({
        title: 'Findable Material',
        pdfUrl: '/uploads/pdfs/test.pdf',
        price: 100,
        createdBy: testAdmin._id,
      });

      const req = mockReq({}, { id: material._id.toString() });
      const res = mockRes();

      await materialController.getMaterial(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          material: expect.objectContaining({ title: 'Findable Material' }),
        })
      );
    });

    it('should return 404 if material not found', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const req = mockReq({}, { id: fakeId.toString() });
      const res = mockRes();

      await materialController.getMaterial(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });

  describe('getAllMaterials', () => {
    it('should return all materials', async () => {
      await Material.create([
        { title: 'Material 1', pdfUrl: '/a.pdf', price: 50, createdBy: testAdmin._id },
        { title: 'Material 2', pdfUrl: '/b.pdf', price: 100, createdBy: testAdmin._id },
      ]);

      const req = mockReq();
      const res = mockRes();

      await materialController.getAllMaterials(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          materials: expect.arrayContaining([
            expect.objectContaining({ title: 'Material 1' }),
            expect.objectContaining({ title: 'Material 2' }),
          ]),
        })
      );
    });
  });

  describe('updateMaterial', () => {
    it('should update material successfully', async () => {
      const material = await Material.create({
        title: 'Old Title',
        pdfUrl: '/uploads/pdfs/old.pdf',
        price: 50,
        createdBy: testAdmin._id,
      });
      testAdmin.material = material._id;
      await testAdmin.save();

      const req = mockReq({ title: 'New Title', price: 75 }, {}, testAdmin._id.toString());
      const res = mockRes();

      await materialController.updateMaterial(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Material updated',
          material: expect.objectContaining({ title: 'New Title', price: 75 }),
        })
      );
    });

    it('should return 404 if admin has no material', async () => {
      const adminNoMaterial = await Admin.create({
        name: 'No Material',
        email: 'nomat@test.com',
        phone: '+9999999999',
        password: await hashPassword('pass'),
      });

      const req = mockReq({ title: 'Test' }, {}, adminNoMaterial._id.toString());
      const res = mockRes();

      await materialController.updateMaterial(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });
  });
});
