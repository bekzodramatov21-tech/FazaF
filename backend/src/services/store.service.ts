import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import mongoose, { Model } from 'mongoose';
import { isMongoConnected } from '../config/db';

const LOCAL_DB_PATH = path.join(process.cwd(), '.local-data.json');

type CollectionStore = Record<string, Record<string, unknown>[]>;

function readLocalStore(): CollectionStore {
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      return JSON.parse(fs.readFileSync(LOCAL_DB_PATH, 'utf-8')) as CollectionStore;
    }
  } catch {
    // ignore corrupt local file
  }
  return {};
}

function writeLocalStore(data: CollectionStore): void {
  try {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch {
    // ignore write error
  }
}

export async function createRecord<T extends mongoose.Document>(
  model: Model<T>,
  collectionName: string,
  payload: Record<string, unknown>
): Promise<Record<string, unknown>> {
  if (isMongoConnected()) {
    const doc = await model.create(payload);
    return doc.toObject() as unknown as Record<string, unknown>;
  }

  const store = readLocalStore();
  const list = store[collectionName] || [];
  const now = new Date().toISOString();
  const record: Record<string, unknown> = {
    _id: crypto.randomUUID(),
    ...payload,
    createdAt: now,
    updatedAt: now,
  };
  list.unshift(record);
  store[collectionName] = list;
  writeLocalStore(store);
  return record;
}

export async function listRecords<T extends mongoose.Document>(
  model: Model<T>,
  collectionName: string,
  filter: Record<string, unknown> = {}
): Promise<Record<string, unknown>[]> {
  if (isMongoConnected()) {
    return (await model.find(filter).sort({ createdAt: -1 }).lean()) as unknown as Record<
      string,
      unknown
    >[];
  }

  const store = readLocalStore();
  const list = store[collectionName] || [];
  return list.filter((item) =>
    Object.entries(filter).every(([k, v]) => (v === undefined ? true : item[k] === v))
  );
}

export async function getRecordById<T extends mongoose.Document>(
  model: Model<T>,
  collectionName: string,
  id: string
): Promise<Record<string, unknown> | null> {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return (await model.findById(id).lean()) as unknown as Record<string, unknown> | null;
  }

  const store = readLocalStore();
  const list = store[collectionName] || [];
  return list.find((item) => item._id === id) || null;
}

export async function updateRecordById<T extends mongoose.Document>(
  model: Model<T>,
  collectionName: string,
  id: string,
  updates: Record<string, unknown>
): Promise<Record<string, unknown> | null> {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return null;
    return (await model
      .findByIdAndUpdate(id, updates, { new: true })
      .lean()) as unknown as Record<string, unknown> | null;
  }

  const store = readLocalStore();
  const list = store[collectionName] || [];
  const idx = list.findIndex((item) => item._id === id);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...updates, updatedAt: new Date().toISOString() };
  store[collectionName] = list;
  writeLocalStore(store);
  return list[idx];
}

export async function deleteRecordById<T extends mongoose.Document>(
  model: Model<T>,
  collectionName: string,
  id: string
): Promise<boolean> {
  if (isMongoConnected()) {
    if (!mongoose.Types.ObjectId.isValid(id)) return false;
    const res = await model.findByIdAndDelete(id);
    return Boolean(res);
  }

  const store = readLocalStore();
  const list = store[collectionName] || [];
  const next = list.filter((item) => item._id !== id);
  if (next.length === list.length) return false;
  store[collectionName] = next;
  writeLocalStore(store);
  return true;
}
