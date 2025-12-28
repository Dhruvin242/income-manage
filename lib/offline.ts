// Offline storage and sync utilities using IndexedDB

const DB_NAME = 'expense-tracker-db'
const DB_VERSION = 1
const STORE_NAME = 'pending-transactions'

interface PendingTransaction {
  id?: number
  type: 'income' | 'expense'
  category_id: number
  amount: number
  description: string
  date: string
  timestamp: number
  synced?: boolean
}

let db: IDBDatabase | null = null

export async function initDB(): Promise<IDBDatabase> {
  if (db) return db

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      db = request.result
      resolve(db)
    }

    request.onupgradeneeded = (event) => {
      const database = (event.target as IDBOpenDBRequest).result
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        const store = database.createObjectStore(STORE_NAME, {
          keyPath: 'id',
          autoIncrement: true,
        })
        store.createIndex('timestamp', 'timestamp', { unique: false })
        store.createIndex('synced', 'synced', { unique: false })
      }
    }
  })
}

export async function saveTransactionOffline(
  transaction: Omit<PendingTransaction, 'id' | 'timestamp' | 'synced'>
): Promise<number> {
  const database = await initDB()
  const transactionObj: PendingTransaction = {
    ...transaction,
    timestamp: Date.now(),
    synced: false,
  }

  return new Promise((resolve, reject) => {
    const store = database.transaction([STORE_NAME], 'readwrite').objectStore(STORE_NAME)
    const request = store.add(transactionObj)

    request.onsuccess = () => resolve(request.result as number)
    request.onerror = () => reject(request.error)
  })
}

export async function getPendingTransactions(): Promise<PendingTransaction[]> {
  const database = await initDB()

  return new Promise((resolve, reject) => {
    const store = database.transaction([STORE_NAME], 'readonly').objectStore(STORE_NAME)
    const index = store.index('synced')
    const request = index.getAll(false)

    request.onsuccess = () => resolve(request.result || [])
    request.onerror = () => reject(request.error)
  })
}

export async function markTransactionSynced(id: number): Promise<void> {
  const database = await initDB()

  return new Promise((resolve, reject) => {
    const store = database.transaction([STORE_NAME], 'readwrite').objectStore(STORE_NAME)
    const getRequest = store.get(id)

    getRequest.onsuccess = () => {
      const transaction = getRequest.result
      if (transaction) {
        transaction.synced = true
        const updateRequest = store.put(transaction)
        updateRequest.onsuccess = () => resolve()
        updateRequest.onerror = () => reject(updateRequest.error)
      } else {
        resolve()
      }
    }
    getRequest.onerror = () => reject(getRequest.error)
  })
}

export async function deletePendingTransaction(id: number): Promise<void> {
  const database = await initDB()

  return new Promise((resolve, reject) => {
    const store = database.transaction([STORE_NAME], 'readwrite').objectStore(STORE_NAME)
    const request = store.delete(id)

    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error)
  })
}

export async function syncPendingTransactions(): Promise<{ success: number; failed: number }> {
  const pending = await getPendingTransactions()
  let success = 0
  let failed = 0

  for (const transaction of pending) {
    try {
      const response = await fetch('/api/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: transaction.type,
          category_id: transaction.category_id,
          amount: transaction.amount,
          description: transaction.description,
          date: transaction.date,
        }),
      })

      if (response.ok) {
        await markTransactionSynced(transaction.id!)
        success++
      } else {
        failed++
      }
    } catch (error) {
      console.error('Failed to sync transaction:', error)
      failed++
    }
  }

  // Clean up synced transactions older than 7 days
  const database = await initDB()
  const store = database.transaction([STORE_NAME], 'readwrite').objectStore(STORE_NAME)
  const index = store.index('synced')
  const request = index.getAll(true)

  request.onsuccess = () => {
    const synced = request.result || []
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000

    synced.forEach((t) => {
      if (t.timestamp < sevenDaysAgo) {
        deletePendingTransaction(t.id!)
      }
    })
  }

  return { success, failed }
}

export function isOnline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine
}

export function onOnlineStatusChange(callback: (online: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => {}

  const handleOnline = () => callback(true)
  const handleOffline = () => callback(false)

  window.addEventListener('online', handleOnline)
  window.addEventListener('offline', handleOffline)

  return () => {
    window.removeEventListener('online', handleOnline)
    window.removeEventListener('offline', handleOffline)
  }
}

