import {
  Channel,
  Comment,
  SponsorSegment,
  StorageConfig,
  TimestampNote,
  UserPreferences,
  Video,
} from '../types/video';
import {
  SEED_CHANNELS,
  SEED_COMMENTS,
  SEED_NOTES,
  SEED_VIDEOS,
} from '../data/seedData';

const DB_NAME = 'streamforge-db';
const DB_VERSION = 1;

const STORES = {
  VIDEOS: 'videos',
  CHANNELS: 'channels',
  NOTES: 'notes',
  COMMENTS: 'comments',
  BLOBS: 'blobs',
  KV: 'kv',
} as const;

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'night',
  autoSkipSegments: true,
  defaultPlaybackRate: 1,
  focusMode: false,
  captionsEnabled: false,
  sidebarCollapsed: false,
};

export interface StorageAdapter {
  readonly config: StorageConfig;
  init(): Promise<void>;
  getVideos(): Promise<Video[]>;
  getVideoById(id: string): Promise<Video | undefined>;
  saveVideo(video: Video, videoBlob?: Blob, thumbnailBlob?: Blob): Promise<Video>;
  updateVideo(video: Video): Promise<Video>;
  deleteVideo(id: string): Promise<void>;
  getChannels(): Promise<Channel[]>;
  getChannelById(id: string): Promise<Channel | undefined>;
  saveChannel(channel: Channel): Promise<Channel>;
  getNotes(videoId: string): Promise<TimestampNote[]>;
  getAllNotes(): Promise<TimestampNote[]>;
  saveNote(note: TimestampNote): Promise<TimestampNote>;
  deleteNote(noteId: string): Promise<void>;
  getComments(videoId: string): Promise<Comment[]>;
  addComment(comment: Comment): Promise<Comment>;
  addSponsorSegment(videoId: string, segment: SponsorSegment): Promise<Video | undefined>;
  getSubscriptions(): Promise<string[]>;
  toggleSubscription(channelId: string): Promise<string[]>;
  getWatchLater(): Promise<string[]>;
  toggleWatchLater(videoId: string): Promise<string[]>;
  getPreferences(): Promise<UserPreferences>;
  savePreferences(prefs: UserPreferences): Promise<UserPreferences>;
  resolveBlobUrl(blobId: string): Promise<string | undefined>;
  resetDemoData(): Promise<void>;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORES.VIDEOS)) {
        db.createObjectStore(STORES.VIDEOS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.CHANNELS)) {
        db.createObjectStore(STORES.CHANNELS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORES.NOTES)) {
        const noteStore = db.createObjectStore(STORES.NOTES, { keyPath: 'id' });
        noteStore.createIndex('videoId', 'videoId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.COMMENTS)) {
        const cmtStore = db.createObjectStore(STORES.COMMENTS, { keyPath: 'id' });
        cmtStore.createIndex('videoId', 'videoId', { unique: false });
      }
      if (!db.objectStoreNames.contains(STORES.BLOBS)) {
        db.createObjectStore(STORES.BLOBS);
      }
      if (!db.objectStoreNames.contains(STORES.KV)) {
        db.createObjectStore(STORES.KV);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function txPromise<T>(
  db: IDBDatabase,
  storeName: string,
  mode: IDBTransactionMode,
  executor: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const req = executor(store);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function getAllFromStore<T>(db: IDBDatabase, storeName: string): Promise<T[]> {
  return txPromise<T[]>(db, storeName, 'readonly', (store) => store.getAll());
}

/**
 * Local-First IndexedDB Storage Adapter.
 * Persists uploaded video binaries, frame-grabbed thumbnails, metadata, notes,
 * comments, subscriptions, and Watch Later queues locally with zero backend.
 */
class IndexedDBAdapter implements StorageAdapter {
  public readonly config: StorageConfig = { mode: 'indexeddb' };
  private dbPromise: Promise<IDBDatabase> | null = null;
  private initPromise: Promise<void> | null = null;
  private blobUrlCache = new Map<string, string>();

  private getDb(): Promise<IDBDatabase> {
    if (!this.dbPromise) {
      this.dbPromise = openDatabase();
    }
    return this.dbPromise;
  }

  async init(): Promise<void> {
    if (this.initPromise) return this.initPromise;
    this.initPromise = (async () => {
      const db = await this.getDb();
      const seeded = await txPromise<boolean | undefined>(
        db,
        STORES.KV,
        'readonly',
        (store) => store.get('seeded')
      );

      if (!seeded) {
        await this.seedDatabase(db);
      }
    })();
    return this.initPromise;
  }

  private async seedDatabase(db: IDBDatabase): Promise<void> {
    const tx = db.transaction(
      [STORES.CHANNELS, STORES.VIDEOS, STORES.NOTES, STORES.COMMENTS, STORES.KV],
      'readwrite'
    );

    const channelStore = tx.objectStore(STORES.CHANNELS);
    for (const ch of SEED_CHANNELS) {
      channelStore.put(ch);
    }

    const videoStore = tx.objectStore(STORES.VIDEOS);
    for (const vid of SEED_VIDEOS) {
      videoStore.put(vid);
    }

    const noteStore = tx.objectStore(STORES.NOTES);
    for (const note of SEED_NOTES) {
      noteStore.put(note);
    }

    const commentStore = tx.objectStore(STORES.COMMENTS);
    for (const comment of SEED_COMMENTS) {
      commentStore.put(comment);
    }

    const kvStore = tx.objectStore(STORES.KV);
    kvStore.put(['ch-systems-craft', 'ch-forge-academy'], 'subscriptions');
    kvStore.put(['vid-ergonomic-dark-ui'], 'watchLater');
    kvStore.put(DEFAULT_PREFERENCES, 'preferences');
    kvStore.put(true, 'seeded');

    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  }

  async resolveBlobUrl(blobId: string): Promise<string | undefined> {
    const existing = this.blobUrlCache.get(blobId);
    if (existing) return existing;

    const db = await this.getDb();
    const blob = await txPromise<Blob | undefined>(db, STORES.BLOBS, 'readonly', (store) =>
      store.get(blobId)
    );
    if (!blob) return undefined;
    const url = URL.createObjectURL(blob);
    this.blobUrlCache.set(blobId, url);
    return url;
  }

  private async hydrateVideo(video: Video): Promise<Video> {
    const copy = { ...video };
    if (copy.localBlobId) {
      const localUrl = await this.resolveBlobUrl(copy.localBlobId);
      if (localUrl) {
        copy.streamUrl = localUrl;
      }
    }
    if (copy.localThumbnailBlobId) {
      const thumbUrl = await this.resolveBlobUrl(copy.localThumbnailBlobId);
      if (thumbUrl) {
        copy.thumbnailUrl = thumbUrl;
      }
    }
    return copy;
  }

  async getVideos(): Promise<Video[]> {
    await this.init();
    const db = await this.getDb();
    const raw = await getAllFromStore<Video>(db, STORES.VIDEOS);
    const hydrated = await Promise.all(raw.map((v) => this.hydrateVideo(v)));
    return hydrated.sort(
      (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
  }

  async getVideoById(id: string): Promise<Video | undefined> {
    await this.init();
    const db = await this.getDb();
    const raw = await txPromise<Video | undefined>(db, STORES.VIDEOS, 'readonly', (store) =>
      store.get(id)
    );
    return raw ? this.hydrateVideo(raw) : undefined;
  }

  async saveVideo(video: Video, videoBlob?: Blob, thumbnailBlob?: Blob): Promise<Video> {
    await this.init();
    const db = await this.getDb();
    const toStore = { ...video };

    if (videoBlob) {
      const blobKey = `vid-blob-${video.id}`;
      await txPromise(db, STORES.BLOBS, 'readwrite', (store) => store.put(videoBlob, blobKey));
      toStore.localBlobId = blobKey;
      const url = URL.createObjectURL(videoBlob);
      this.blobUrlCache.set(blobKey, url);
      toStore.streamUrl = url;
    }

    if (thumbnailBlob) {
      const thumbKey = `thumb-blob-${video.id}`;
      await txPromise(db, STORES.BLOBS, 'readwrite', (store) => store.put(thumbnailBlob, thumbKey));
      toStore.localThumbnailBlobId = thumbKey;
      const url = URL.createObjectURL(thumbnailBlob);
      this.blobUrlCache.set(thumbKey, url);
      toStore.thumbnailUrl = url;
    }

    await txPromise(db, STORES.VIDEOS, 'readwrite', (store) => store.put(toStore));
    return this.hydrateVideo(toStore);
  }

  async updateVideo(video: Video): Promise<Video> {
    await this.init();
    const db = await this.getDb();
    await txPromise(db, STORES.VIDEOS, 'readwrite', (store) => store.put(video));
    return this.hydrateVideo(video);
  }

  async deleteVideo(id: string): Promise<void> {
    await this.init();
    const db = await this.getDb();
    const existing = await txPromise<Video | undefined>(db, STORES.VIDEOS, 'readonly', (store) =>
      store.get(id)
    );
    if (existing?.localBlobId) {
      const url = this.blobUrlCache.get(existing.localBlobId);
      if (url) URL.revokeObjectURL(url);
      this.blobUrlCache.delete(existing.localBlobId);
      await txPromise(db, STORES.BLOBS, 'readwrite', (store) =>
        store.delete(existing.localBlobId!)
      );
    }
    if (existing?.localThumbnailBlobId) {
      const url = this.blobUrlCache.get(existing.localThumbnailBlobId);
      if (url) URL.revokeObjectURL(url);
      this.blobUrlCache.delete(existing.localThumbnailBlobId);
      await txPromise(db, STORES.BLOBS, 'readwrite', (store) =>
        store.delete(existing.localThumbnailBlobId!)
      );
    }
    await txPromise(db, STORES.VIDEOS, 'readwrite', (store) => store.delete(id));
  }

  async getChannels(): Promise<Channel[]> {
    await this.init();
    const db = await this.getDb();
    return getAllFromStore<Channel>(db, STORES.CHANNELS);
  }

  async getChannelById(id: string): Promise<Channel | undefined> {
    await this.init();
    const db = await this.getDb();
    return txPromise<Channel | undefined>(db, STORES.CHANNELS, 'readonly', (store) =>
      store.get(id)
    );
  }

  async saveChannel(channel: Channel): Promise<Channel> {
    await this.init();
    const db = await this.getDb();
    await txPromise(db, STORES.CHANNELS, 'readwrite', (store) => store.put(channel));
    return channel;
  }

  async getNotes(videoId: string): Promise<TimestampNote[]> {
    await this.init();
    const db = await this.getDb();
    const all = await getAllFromStore<TimestampNote>(db, STORES.NOTES);
    return all
      .filter((n) => n.videoId === videoId)
      .sort((a, b) => a.timeSeconds - b.timeSeconds);
  }

  async getAllNotes(): Promise<TimestampNote[]> {
    await this.init();
    const db = await this.getDb();
    return getAllFromStore<TimestampNote>(db, STORES.NOTES);
  }

  async saveNote(note: TimestampNote): Promise<TimestampNote> {
    await this.init();
    const db = await this.getDb();
    await txPromise(db, STORES.NOTES, 'readwrite', (store) => store.put(note));
    return note;
  }

  async deleteNote(noteId: string): Promise<void> {
    await this.init();
    const db = await this.getDb();
    await txPromise(db, STORES.NOTES, 'readwrite', (store) => store.delete(noteId));
  }

  async getComments(videoId: string): Promise<Comment[]> {
    await this.init();
    const db = await this.getDb();
    const all = await getAllFromStore<Comment>(db, STORES.COMMENTS);
    return all
      .filter((c) => c.videoId === videoId)
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }

  async addComment(comment: Comment): Promise<Comment> {
    await this.init();
    const db = await this.getDb();
    await txPromise(db, STORES.COMMENTS, 'readwrite', (store) => store.put(comment));
    return comment;
  }

  async addSponsorSegment(
    videoId: string,
    segment: SponsorSegment
  ): Promise<Video | undefined> {
    const video = await this.getVideoById(videoId);
    if (!video) return undefined;
    const updated: Video = {
      ...video,
      sponsorSegments: [...video.sponsorSegments, segment].sort(
        (a, b) => a.startSeconds - b.startSeconds
      ),
    };
    return this.updateVideo(updated);
  }

  async getSubscriptions(): Promise<string[]> {
    await this.init();
    const db = await this.getDb();
    const subs = await txPromise<string[] | undefined>(db, STORES.KV, 'readonly', (store) =>
      store.get('subscriptions')
    );
    return subs ?? [];
  }

  async toggleSubscription(channelId: string): Promise<string[]> {
    const current = await this.getSubscriptions();
    const exists = current.includes(channelId);
    const next = exists
      ? current.filter((id) => id !== channelId)
      : [...current, channelId];
    const db = await this.getDb();
    await txPromise(db, STORES.KV, 'readwrite', (store) => store.put(next, 'subscriptions'));

    // Update subscriber count transparently
    const channel = await this.getChannelById(channelId);
    if (channel) {
      await this.saveChannel({
        ...channel,
        subscriberCount: Math.max(0, channel.subscriberCount + (exists ? -1 : 1)),
      });
    }
    return next;
  }

  async getWatchLater(): Promise<string[]> {
    await this.init();
    const db = await this.getDb();
    const list = await txPromise<string[] | undefined>(db, STORES.KV, 'readonly', (store) =>
      store.get('watchLater')
    );
    return list ?? [];
  }

  async toggleWatchLater(videoId: string): Promise<string[]> {
    const current = await this.getWatchLater();
    const exists = current.includes(videoId);
    const next = exists
      ? current.filter((id) => id !== videoId)
      : [videoId, ...current];
    const db = await this.getDb();
    await txPromise(db, STORES.KV, 'readwrite', (store) => store.put(next, 'watchLater'));
    return next;
  }

  async getPreferences(): Promise<UserPreferences> {
    await this.init();
    const db = await this.getDb();
    const prefs = await txPromise<UserPreferences | undefined>(
      db,
      STORES.KV,
      'readonly',
      (store) => store.get('preferences')
    );
    return { ...DEFAULT_PREFERENCES, ...(prefs ?? {}) };
  }

  async savePreferences(prefs: UserPreferences): Promise<UserPreferences> {
    await this.init();
    const db = await this.getDb();
    await txPromise(db, STORES.KV, 'readwrite', (store) => store.put(prefs, 'preferences'));
    return prefs;
  }

  async resetDemoData(): Promise<void> {
    const db = await this.getDb();
    for (const url of this.blobUrlCache.values()) {
      URL.revokeObjectURL(url);
    }
    this.blobUrlCache.clear();

    const stores = [
      STORES.VIDEOS,
      STORES.CHANNELS,
      STORES.NOTES,
      STORES.COMMENTS,
      STORES.BLOBS,
      STORES.KV,
    ];
    const tx = db.transaction(stores, 'readwrite');
    for (const name of stores) {
      tx.objectStore(name).clear();
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    await this.seedDatabase(db);
  }
}

/**
 * Production Cloud Storage Adapter (Supabase PostgreSQL + Cloudflare R2 / S3).
 * Activated automatically when VITE_SUPABASE_URL and VITE_R2_BUCKET_URL are defined,
 * while delegating local media caching/fallback cleanly to IndexedDB.
 */
class CloudStorageAdapter extends IndexedDBAdapter {
  public override readonly config: StorageConfig;
  private supabaseAnonKey: string;

  constructor(supabaseUrl: string, r2BucketUrl: string, anonKey: string) {
    super();
    this.config = {
      mode: 'cloud',
      supabaseUrl: supabaseUrl.replace(/\/$/, ''),
      r2BucketUrl: r2BucketUrl.replace(/\/$/, ''),
    };
    this.supabaseAnonKey = anonKey;
  }

  private get headers(): HeadersInit {
    return {
      apikey: this.supabaseAnonKey,
      Authorization: `Bearer ${this.supabaseAnonKey}`,
      'Content-Type': 'application/json',
    };
  }

  override async getVideos(): Promise<Video[]> {
    if (!this.config.supabaseUrl || !this.supabaseAnonKey) {
      return super.getVideos();
    }
    try {
      const res = await fetch(
        `${this.config.supabaseUrl}/rest/v1/videos?select=*&order=published_at.desc`,
        { headers: this.headers }
      );
      if (!res.ok) return super.getVideos();
      const rows = (await res.json()) as Video[];
      return rows.length > 0 ? rows : super.getVideos();
    } catch {
      return super.getVideos();
    }
  }

  override async saveVideo(
    video: Video,
    videoBlob?: Blob,
    thumbnailBlob?: Blob
  ): Promise<Video> {
    const cloudVideo = { ...video };
    if (this.config.r2BucketUrl && videoBlob) {
      const objectKey = `videos/${video.id}.mp4`;
      try {
        const putRes = await fetch(`${this.config.r2BucketUrl}/${objectKey}`, {
          method: 'PUT',
          body: videoBlob,
          headers: { 'Content-Type': videoBlob.type || 'video/mp4' },
        });
        if (putRes.ok) {
          cloudVideo.streamUrl = `${this.config.r2BucketUrl}/${objectKey}`;
          cloudVideo.streamType = 'mp4';
        }
      } catch {
        // Fallback to local IndexedDB persistence below
      }
    }

    if (this.config.supabaseUrl && this.supabaseAnonKey) {
      try {
        await fetch(`${this.config.supabaseUrl}/rest/v1/videos`, {
          method: 'POST',
          headers: { ...this.headers, Prefer: 'return=representation' },
          body: JSON.stringify(cloudVideo),
        });
      } catch {
        // Fallback to local IndexedDB persistence below
      }
    }

    return super.saveVideo(cloudVideo, videoBlob, thumbnailBlob);
  }
}

function createStorageService(): StorageAdapter {
  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
  const r2BucketUrl = import.meta.env.VITE_R2_BUCKET_URL?.trim();
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

  if (supabaseUrl || r2BucketUrl) {
    return new CloudStorageAdapter(supabaseUrl ?? '', r2BucketUrl ?? '', anonKey);
  }
  return new IndexedDBAdapter();
}

export const storageService: StorageAdapter = createStorageService();
