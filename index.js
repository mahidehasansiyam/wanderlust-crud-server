const express = require('express');
const cors = require("cors")
const dotenv = require('dotenv');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const { createRemoteJWKSet, jwtVerify } = require('jose-cjs');
dotenv.config();

const uri = process.env.MDB_URI;
const app = express();
const port = process.env.PORT || 5000;
app.use(cors())
app.use(express.json())

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

// Get jwt token from client and verify it
const verifyToken = async (req, res, next) => {
  const authHeader = req?.headers.authorization;
  console.log(authHeader);
  if (!authHeader) {
    return res.status(401).json({ message: 'Unauthorized' });
  }
  const token = authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  // find the JWKS endpoint and create a remote JWK set
  const JWKS = createRemoteJWKSet(new URL(`${process.env.CLIENT_URL}/api/auth/jwks`));
  try {
    const { payload } = await jwtVerify(token, JWKS);
    console.log(payload);
    next();
  } catch (error) {
    return res.status(403).json({ message: 'Forbidden' });
  }
};


async function run() {
  try {
    // it must be commented while deploy
    // await client.connect();

    const db = client.db('wanderlust');
    const collection = db.collection('destinations');
    const bookingsCollection = db.collection('bookings');

    // POST
    app.post('/data', async (req, res) => {
      const newData = await req.body;
      // console.log(newData);
      const result = await collection.insertOne(newData);
      res.json(result);
    });

    // GET
    app.get('/data', async (req, res) => {
      const result = await collection.find().toArray();
      res.json(result);
    });

    // GET details
    app.get('/data/:id', verifyToken, async (req, res) => {
      const { id } = req.params;
      const result = await collection.findOne({ _id: new ObjectId(id) });
      res.json(result);
    });

    // UPDATE
    app.patch('/data/:id', async (req, res) => {
      const { id } = req.params;
      const updateData = req.body;
      // console.log(updateData);
      const result = await collection.updateOne(
        { _id: new ObjectId(id) },
        { $set: updateData },
      );
      res.json(result);
    });

    // DELETE
    app.delete('/data/:id', async (req, res) => {
      const { id } = req.params;
      const result = await collection.deleteOne({ _id: new ObjectId(id) });
      res.json(result);
    });

    // Booking Api

    // POST
    app.post('/bookings', verifyToken, async (req, res) => {
      const bookingData = await req.body;
      // console.log(bookingData)
      const result = await bookingsCollection.insertOne(bookingData);
      res.json(result);
    });

    // GET
    app.get('/bookings/:userId', verifyToken, async (req, res) => {
      const { userId } = req.params;
      const result = await bookingsCollection
        .find({ userId: userId })
        .toArray();
      res.json(result);
    });

    // DELETE
    app.delete('/bookings/:bookingId', verifyToken, async (req, res) => {
      const { bookingId } = req.params;
      // console.log(bookingId);
      const result = await bookingsCollection.deleteOne({
        _id: new ObjectId(bookingId),
      });
      res.json(result);
    });

    // it must be commented while deploy
    // await client.db('admin').command({ ping: 1 });

    console.log(
      'Pinged your deployment. You successfully connected to MongoDB!',
    );
  } finally {
    // await client.close();
  }
}
run().catch(console.dir);

app.get('/', (req, res) => {
  res.send('This is home page of client server.');
});

app.listen(port, () => {
  console.log(`Example app listening on port ${port}`);
});
