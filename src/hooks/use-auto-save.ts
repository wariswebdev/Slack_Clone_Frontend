import { useState, useEffect, useCallback, useRef } from 'react'

interface AutoSaveOptions<T> {
  /** Unique key for localStorage */
  key: string
  /** Data to save */
  data: T
  /** Debounce delay in milliseconds (default: 2000) */
  debounceDelay?: number
  /** Auto-save interval in milliseconds (default: 30000) */
  intervalDelay?: number
  /** Whether to enable auto-save (default: true) */
  enabled?: boolean
  /** Callback when data is saved */
  onSave?: (data: T) => void
  /** Callback when data is loaded */
  onLoad?: (data: T) => void
  /** Custom serialization function */
  serialize?: (data: T) => string
  /** Custom deserialization function */
  deserialize?: (serialized: string) => T
}

interface AutoSaveReturn<T> {
  /** Whether there are unsaved changes */
  hasUnsavedChanges: boolean
  /** Last saved timestamp */
  lastSaved: Date | null
  /** Manually trigger save */
  save: () => void
  /** Clear saved data */
  clear: () => void
  /** Load saved data */
  load: () => T | null
}

/**
 * Reusable auto-save hook for any component that needs draft persistence
 * 
 * @example
 * ```tsx
 * // Basic usage
 * const { hasUnsavedChanges, lastSaved, save, clear } = useAutoSave({
 *   key: 'my-form-draft',
 *   data: formData,
 *   onSave: (data) => console.log('Saved:', data)
 * })
 * 
 * // Advanced usage with custom serialization
 * const { hasUnsavedChanges, save, clear } = useAutoSave({
 *   key: 'ticket-form-draft',
 *   data: { title, description, priority },
 *   debounceDelay: 1000,
 *   intervalDelay: 15000,
 *   serialize: (data) => JSON.stringify(data),
 *   deserialize: (str) => JSON.parse(str)
 * })
 * ```
 */
export function useAutoSave<T>({
  key,
  data,
  debounceDelay = 2000,
  intervalDelay = 30000,
  enabled = true,
  onSave,
  onLoad,
  serialize = (data) => JSON.stringify(data),
  deserialize = (serialized) => JSON.parse(serialized)
}: AutoSaveOptions<T>): AutoSaveReturn<T> {
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [lastSaved, setLastSaved] = useState<Date | null>(null)
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const previousDataRef = useRef<T | null>(null)
  const hasLoadedRef = useRef(false)

  // Check if data has changed
  const hasDataChanged = useCallback(() => {
    if (!previousDataRef.current) return true
    return JSON.stringify(data) !== JSON.stringify(previousDataRef.current)
  }, [data])

  // Auto-save function
  const save = useCallback(() => {
    if (!enabled || !key) return

    try {
      const serializedData = serialize(data)
      localStorage.setItem(key, serializedData)
      setLastSaved(new Date())
      setHasUnsavedChanges(false)
      previousDataRef.current = data
      onSave?.(data)
      console.log('💾 Auto-saved draft:', key)
    } catch (error) {
      console.error('Failed to save draft:', error)
    }
  }, [enabled, key, data, serialize, onSave])

  // Clear saved data
  const clear = useCallback(() => {
    if (!key) return
    
    try {
      localStorage.removeItem(key)
      setLastSaved(null)
      setHasUnsavedChanges(false)
      previousDataRef.current = null
      console.log('🗑️ Cleared draft:', key)
    } catch (error) {
      console.error('Failed to clear draft:', error)
    }
  }, [key])

  // Load saved data
  const load = useCallback((): T | null => {
    if (!key) return null

    try {
      const savedData = localStorage.getItem(key)
      if (savedData) {
        const parsedData = deserialize(savedData)
        previousDataRef.current = parsedData
        onLoad?.(parsedData)
        console.log('📄 Loaded saved draft:', key)
        return parsedData
      }
    } catch (error) {
      console.error('Failed to load draft:', error)
    }
    return null
  }, [key, deserialize, onLoad])

  // Load saved data on mount (only once)
  useEffect(() => {
    if (!enabled || !key || hasLoadedRef.current) return

    try {
      const savedData = localStorage.getItem(key)
      if (savedData) {
        const parsed = JSON.parse(savedData)
        if (parsed.lastSaved) {
          setLastSaved(new Date(parsed.lastSaved))
        }
        // Call onLoad callback if provided
        if (onLoad) {
          onLoad(parsed)
        }
        hasLoadedRef.current = true
        console.log('📄 Loaded saved draft:', key)
      }
    } catch (error) {
      console.error('Failed to load draft:', error)
    }
  }, [enabled, key]) // Remove onLoad from dependencies to prevent infinite loop

  // Track changes and auto-save with debounce
  useEffect(() => {
    if (!enabled || !key) return

    if (hasDataChanged()) {
      setHasUnsavedChanges(true)
      
      // Clear existing timeout
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
      
      // Set new timeout for auto-save
      autoSaveTimeoutRef.current = setTimeout(() => {
        save()
      }, debounceDelay)
    }

    // Cleanup timeout on unmount
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
    }
  }, [enabled, key, hasDataChanged, debounceDelay, save])

  // Periodic auto-save interval
  useEffect(() => {
    if (!enabled || !key) return

    intervalRef.current = setInterval(() => {
      if (hasUnsavedChanges) {
        save()
      }
    }, intervalDelay)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [enabled, key, hasUnsavedChanges, intervalDelay, save])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current)
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  return {
    hasUnsavedChanges,
    lastSaved,
    save,
    clear,
    load
  }
}

/**
 * Specialized hook for form auto-save with common form patterns
 */
export function useFormAutoSave<T extends Record<string, any>>(
  formData: T,
  options: Omit<AutoSaveOptions<T>, 'data'> & {
    /** Workspace ID for scoped keys */
    workspaceId?: string
    /** Form type identifier */
    formType: string
  }
) {
  const key = options.workspaceId 
    ? `${options.formType}-draft-${options.workspaceId}`
    : options.key

  return useAutoSave({
    ...options,
    key: key!,
    data: formData
  })
}

/**
 * Specialized hook for message/chat auto-save
 */
export function useMessageAutoSave(
  content: string,
  mentions: Array<{ userId: string; username: string; start: number; end: number }> = [],
  options: Omit<AutoSaveOptions<{ content: string; mentions: any[] }>, 'data'> & {
    /** Channel or conversation ID */
    conversationId?: string
    /** Workspace ID */
    workspaceId?: string
  }
) {
  const key = options.conversationId && options.workspaceId
    ? `message-draft-${options.workspaceId}-${options.conversationId}`
    : options.key

  return useAutoSave({
    ...options,
    key: key!,
    data: { content, mentions }
  })
}
