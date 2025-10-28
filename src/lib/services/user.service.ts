import { ObjectId } from 'mongodb';
import { getDatabase } from '../mongodb';
import { UserDocument, CreateUserInput } from '../models/user.model';

const USERS_COLLECTION = 'users';

function convertToUserDocument(raw: any): UserDocument {
  return {
    ...raw,
    _id: raw._id?.toString(),
  } as UserDocument;
}

export async function createUser(userData: CreateUserInput): Promise<UserDocument> {
  const db = await getDatabase();
  const usersCollection = db.collection(USERS_COLLECTION);

  const objectId = new ObjectId();
  const now = new Date();

  const record = {
    _id: objectId,
    uid: objectId.toHexString(),
    ...userData,
    createdAt: now,
    updatedAt: now,
  };

  await usersCollection.insertOne(record as any);

  return {
    uid: record.uid,
    name: record.name,
    email: record.email,
    role: record.role,
    passwordHash: record.passwordHash,
    photoUrl: record.photoUrl,
    busId: record.busId,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    _id: record._id.toHexString(),
  };
}

export async function getUserByUid(uid: string): Promise<UserDocument | null> {
  const db = await getDatabase();
  const usersCollection = db.collection(USERS_COLLECTION);

  const user = await usersCollection.findOne({ uid });
  return user ? convertToUserDocument(user) : null;
}

export async function getUserByEmail(email: string): Promise<UserDocument | null> {
  const db = await getDatabase();
  const usersCollection = db.collection(USERS_COLLECTION);

  const user = await usersCollection.findOne({ email });
  return user ? convertToUserDocument(user) : null;
}

export async function updateUser(uid: string, updates: Partial<UserDocument>): Promise<UserDocument | null> {
  const db = await getDatabase();
  const usersCollection = db.collection(USERS_COLLECTION);

  const { passwordHash, ...rest } = updates;

  const result = await usersCollection.findOneAndUpdate(
    { uid },
    {
      $set: {
        ...rest,
        ...(passwordHash ? { passwordHash } : {}),
        updatedAt: new Date(),
      },
    },
    { returnDocument: 'after' }
  );

  return result?.value ? convertToUserDocument(result.value) : null;
}
