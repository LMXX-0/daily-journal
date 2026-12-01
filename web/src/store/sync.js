/**
 * 全局同步状态（响应式），供 App 顶栏状态提示与列表页联动刷新。
 */
import { reactive } from 'vue'
import { syncWithServer } from './journal'

export const syncState = reactive({
  status: 'idle', // idle | syncing | synced | offline
  total: 0,
  version: 0,
})

/** 执行一次同步并更新全局状态；失败时抛错并标记离线。 */
export async function runSync() {
  syncState.status = 'syncing'
  try {
    const result = await syncWithServer()
    syncState.total = result.total
    syncState.status = 'synced'
    syncState.version += 1
    return result
  } catch (err) {
    syncState.status = 'offline'
    throw err
  }
}
