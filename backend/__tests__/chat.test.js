const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const User = require('../models/User');
const Material = require('../models/Material');
const ChatSession = require('../models/ChatSession');
const { hashPassword } = require('../utils/hashPassword');

let mongoServer;
let testUser;
let testMaterial;

function mockReq(body = {}, userId = null) {
  return { body, user: userId ? { id: userId } : undefined };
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
  testUser = await User.create({
    name: 'Test User',
    email: 'user@test.com',
    phone: '+1234567890',
    password: hashed,
    emailVerified: true,
    paymentStatus: 'verified',
  });

  testMaterial = await Material.create({
    title: 'Test Material',
    description: 'A test material for unit testing',
    pdfUrl: '/uploads/pdfs/test.pdf',
    price: 100,
    expiryDays: 30,
    createdBy: testUser._id,
  });

  testUser.purchasedMaterial = testMaterial._id;
  await testUser.save();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

afterEach(async () => {
  await ChatSession.deleteMany({});
});

describe('Chat Controller', () => {
  const chatController = require('../controllers/chatController');

  describe('sendMessage', () => {
    it('should return 400 if message is empty', async () => {
      const req = mockReq({ message: '' }, testUser._id.toString());
      const res = mockRes();

      await chatController.sendMessage(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Message is required' });
    });

    it('should return 400 if message is whitespace only', async () => {
      const req = mockReq({ message: '   ' }, testUser._id.toString());
      const res = mockRes();

      await chatController.sendMessage(req, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ message: 'Message is required' });
    });

    it('should return 403 if user payment is not verified', async () => {
      const unverifiedUser = await User.create({
        name: 'Unverified',
        email: 'unverified@test.com',
        password: await hashPassword('pass123'),
        paymentStatus: 'pending',
      });

      const req = mockReq({ message: 'Hello' }, unverifiedUser._id.toString());
      const res = mockRes();

      await chatController.sendMessage(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ message: expect.stringContaining('Access denied') })
      );
    });

    it('should create a new chat session and return response', async () => {
      const req = mockReq(
        { message: 'Hello' },
        testUser._id.toString()
      );
      const res = mockRes();

      await chatController.sendMessage(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          response: expect.any(String),
          sessionId: expect.any(mongoose.Types.ObjectId),
        })
      );

      const sessions = await ChatSession.find({ user: testUser._id });
      expect(sessions.length).toBe(1);
      expect(sessions[0].messages.length).toBe(1);
      expect(sessions[0].messages[0].question).toBe('Hello');
    });

    it('should append messages to existing session', async () => {
      const session = await ChatSession.create({
        user: testUser._id,
        messages: [{ question: 'Hello', answer: 'Hi there!' }],
      });

      const req = mockReq(
        { message: 'What is the price?', sessionId: session._id.toString() },
        testUser._id.toString()
      );
      const res = mockRes();

      await chatController.sendMessage(req, res);

      expect(res.json).toHaveBeenCalled();
      const updatedSession = await ChatSession.findById(session._id);
      expect(updatedSession.messages.length).toBe(2);
    });

    it('should return 403 if user does not exist', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const req = mockReq({ message: 'Hello' }, fakeId.toString());
      const res = mockRes();

      await chatController.sendMessage(req, res);

      expect(res.status).toHaveBeenCalledWith(403);
    });
  });

  describe('getChatHistory', () => {
    it('should return all chat sessions for the user', async () => {
      await ChatSession.create({
        user: testUser._id,
        messages: [{ question: 'Hello', answer: 'Hi!' }],
      });

      const req = mockReq({}, testUser._id.toString());
      const res = mockRes();

      await chatController.getChatHistory(req, res);

      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          sessions: expect.arrayContaining([
            expect.objectContaining({
              messages: expect.arrayContaining([
                expect.objectContaining({ question: 'Hello', answer: 'Hi!' }),
              ]),
            }),
          ]),
        })
      );
    });

    it('should return empty array when no sessions exist', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const req = mockReq({}, fakeId.toString());
      const res = mockRes();

      await chatController.getChatHistory(req, res);

      expect(res.json).toHaveBeenCalledWith({ sessions: [] });
    });
  });

  describe('clearChatHistory', () => {
    it('should delete all chat sessions for the user', async () => {
      await ChatSession.create({
        user: testUser._id,
        messages: [{ question: 'Hello', answer: 'Hi!' }],
      });

      const req = mockReq({}, testUser._id.toString());
      const res = mockRes();

      await chatController.clearChatHistory(req, res);

      expect(res.json).toHaveBeenCalledWith({ message: 'Chat history cleared' });
      const sessions = await ChatSession.find({ user: testUser._id });
      expect(sessions.length).toBe(0);
    });
  });
});
