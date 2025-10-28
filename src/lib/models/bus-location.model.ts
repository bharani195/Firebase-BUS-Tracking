export interface BusLocationDocument {
  _id?: string;
  busId: string;
  latitude: number;
  longitude: number;
  timestamp: Date;
}
