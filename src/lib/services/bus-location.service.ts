import { WithId } from 'mongodb';
import { getDatabase } from '../mongodb';
import { BusLocationDocument } from '../models/bus-location.model';

const BUS_LOCATIONS_COLLECTION = 'bus_locations';

function convertToBusLocationDocument(raw: WithId<any>): BusLocationDocument {
  return {
    _id: raw._id?.toString(),
    busId: raw.busId,
    latitude: raw.latitude,
    longitude: raw.longitude,
    timestamp: raw.timestamp instanceof Date ? raw.timestamp : new Date(raw.timestamp),
  };
}

export async function getLatestBusLocations(): Promise<BusLocationDocument[]> {
  const db = await getDatabase();
  const collection = db.collection(BUS_LOCATIONS_COLLECTION);

  const pipeline = [
    { $sort: { busId: 1, timestamp: -1 } },
    {
      $group: {
        _id: '$busId',
        doc: { $first: '$$ROOT' },
      },
    },
    { $replaceRoot: { newRoot: '$doc' } },
  ];

  const docs = await collection.aggregate(pipeline).toArray();
  return docs.map((doc) => convertToBusLocationDocument(doc as WithId<any>));
}

export async function getLatestBusLocationByBusId(busId: string): Promise<BusLocationDocument | null> {
  const db = await getDatabase();
  const collection = db.collection(BUS_LOCATIONS_COLLECTION);

  const doc = await collection.findOne({ busId }, { sort: { timestamp: -1 } });
  return doc ? convertToBusLocationDocument(doc as WithId<any>) : null;
}

type BusLocationInput = {
  busId: string;
  latitude: number;
  longitude: number;
  timestamp?: Date | string | number;
};

export async function recordBusLocation(input: BusLocationInput): Promise<BusLocationDocument> {
  const db = await getDatabase();
  const collection = db.collection(BUS_LOCATIONS_COLLECTION);

  const timestamp = input.timestamp
    ? input.timestamp instanceof Date
      ? input.timestamp
      : new Date(input.timestamp)
    : new Date();

  const document = {
    busId: input.busId,
    latitude: input.latitude,
    longitude: input.longitude,
    timestamp,
  };

  const result = await collection.insertOne(document);

  return {
    ...document,
    _id: result.insertedId.toString(),
  };
}

export async function deleteBusLocationsByBusId(busId: string): Promise<number> {
  const db = await getDatabase();
  const collection = db.collection(BUS_LOCATIONS_COLLECTION);
  const result = await collection.deleteMany({ busId });
  return result.deletedCount ?? 0;
}

export async function clearBusLocations(busId: string): Promise<number> {
  const db = await getDatabase();
  const collection = db.collection(BUS_LOCATIONS_COLLECTION);

  const result = await collection.deleteMany({ busId });
  return result.deletedCount ?? 0;
}
