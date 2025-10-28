import { WithId } from 'mongodb';
import { getDatabase } from '../mongodb';

const STUDENT_LOCATIONS_COLLECTION = 'student_locations';

type StudentLocationInput = {
  studentId: string;
  latitude: number;
  longitude: number;
  busId?: string | null;
  timestamp?: Date | string | number;
};

export type StudentLocationDocument = {
  _id?: string;
  studentId: string;
  latitude: number;
  longitude: number;
  busId?: string | null;
  timestamp: Date;
};

function convert(raw: WithId<any>): StudentLocationDocument {
  return {
    _id: raw._id?.toString(),
    studentId: raw.studentId,
    latitude: raw.latitude,
    longitude: raw.longitude,
    busId: raw.busId ?? null,
    timestamp: raw.timestamp instanceof Date ? raw.timestamp : new Date(raw.timestamp),
  };
}

export async function recordStudentLocation(input: StudentLocationInput): Promise<StudentLocationDocument> {
  const db = await getDatabase();
  const collection = db.collection(STUDENT_LOCATIONS_COLLECTION);

  const timestamp = input.timestamp
    ? input.timestamp instanceof Date
      ? input.timestamp
      : new Date(input.timestamp)
    : new Date();

  await collection.deleteMany({ studentId: input.studentId });

  const document = {
    studentId: input.studentId,
    latitude: input.latitude,
    longitude: input.longitude,
    busId: input.busId ?? null,
    timestamp,
  };

  const result = await collection.insertOne(document);

  return {
    ...document,
    _id: result.insertedId.toString(),
  };
}

export async function deleteStudentLocation(studentId: string): Promise<number> {
  const db = await getDatabase();
  const collection = db.collection(STUDENT_LOCATIONS_COLLECTION);
  const result = await collection.deleteMany({ studentId });
  return result.deletedCount ?? 0;
}

export async function getStudentLocation(studentId: string): Promise<StudentLocationDocument | null> {
  const db = await getDatabase();
  const collection = db.collection(STUDENT_LOCATIONS_COLLECTION);
  const doc = await collection.findOne({ studentId });
  return doc ? convert(doc as WithId<any>) : null;
}
