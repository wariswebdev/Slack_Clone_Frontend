/**
 * Centralized WebSocket event handling hook
 * Prevents unnecessary re-renders by filtering background events
 */

import { useEffect, useRef, useCallback } from 'react'
import { useWebSocketClient } from '@/lib/websocket'
import { useToast } from '@/hooks/use-toast'

// Event types that should trigger re-renders (CRITICAL)
const CRITICAL_EVENTS = [
  'new_message',
  'ticket_created', 
  'ticket_updated',
  'ticket_status_change',
  'thread_reply_added'
] as const

// Event types that should only show notifications (BACKGROUND)
const BACKGROUND_EVENTS = [
  'user_typing',
  'user_status_change', 
  'mention_created',
  'notification'
] as const

type CriticalEventType = typeof CRITICAL_EVENTS[number]
type BackgroundEventType = typeof BACKGROUND_EVENTS[number]

interface WebSocketEventHandlers {
  // Critical events that trigger re-renders
  onNewMessage?: (data: any) => void
  onTicketCreated?: (data: any) => void
  onTicketUpdated?: (data: any) => void
  onTicketStatusChange?: (data: any) => void
  onThreadReplyAdded?: (data: any) => void
  
  // Background events that only show notifications
  onUserTyping?: (data: any) => void
  onUserStatusChange?: (data: any) => void
  onMentionCreated?: (data: any) => void
  onNotification?: (data: any) => void
}

export function useWebSocketEvents(handlers: WebSocketEventHandlers = {}) {
  const wsClient = useWebSocketClient()
  const { toast } = useToast()
  
  // Use refs to prevent re-renders from background events
  const handlersRef = useRef(handlers)
  handlersRef.current = handlers

  // Background event handlers that only show notifications
  const handleBackgroundEvent = useCallback((eventType: BackgroundEventType, data: any) => {
    console.log(`🔇 Background WebSocket event: ${eventType}`, {
      type: eventType,
      dataKeys: Object.keys(data.data || {}),
      timestamp: new Date().toISOString()
    })

    switch (eventType) {
      case 'user_typing':
        // Only log, no UI update to prevent re-renders
        break
        
      case 'user_status_change':
        // Only log, no UI update to prevent re-renders
        break
        
      case 'mention_created':
        // Show toast notification only
        toast({
          title: "You were mentioned!",
          description: "Someone mentioned you in a message",
        })
        break
        
      case 'notification':
        // Show toast notification only
        toast({
          title: data.data.title,
          description: data.data.message,
          variant: "default"
        })
        break
    }
  }, [toast])

  // Critical event handlers that trigger re-renders
  const handleCriticalEvent = useCallback((eventType: CriticalEventType, data: any) => {
    console.log(`✅ Critical WebSocket event: ${eventType}`, {
      type: eventType,
      dataKeys: Object.keys(data.data || {}),
      timestamp: new Date().toISOString()
    })

    const currentHandlers = handlersRef.current

    switch (eventType) {
      case 'new_message':
        currentHandlers.onNewMessage?.(data)
        break
      case 'ticket_created':
        currentHandlers.onTicketCreated?.(data)
        break
      case 'ticket_updated':
        currentHandlers.onTicketUpdated?.(data)
        break
      case 'ticket_status_change':
        currentHandlers.onTicketStatusChange?.(data)
        break
      case 'thread_reply_added':
        currentHandlers.onThreadReplyAdded?.(data)
        break
    }
  }, [])

  useEffect(() => {
    // Set up event listeners for critical events
    const criticalEventHandlers: Array<{ event: CriticalEventType; handler: (data: any) => void }> = []
    
    CRITICAL_EVENTS.forEach(eventType => {
      const handler = (data: any) => handleCriticalEvent(eventType, data)
      wsClient.on(eventType, handler)
      criticalEventHandlers.push({ event: eventType, handler })
    })

    // Set up event listeners for background events
    const backgroundEventHandlers: Array<{ event: BackgroundEventType; handler: (data: any) => void }> = []
    
    BACKGROUND_EVENTS.forEach(eventType => {
      const handler = (data: any) => handleBackgroundEvent(eventType, data)
      wsClient.on(eventType, handler)
      backgroundEventHandlers.push({ event: eventType, handler })
    })

    return () => {
      // Clean up critical event listeners
      criticalEventHandlers.forEach(({ event, handler }) => {
        wsClient.off(event, handler)
      })
      
      // Clean up background event listeners
      backgroundEventHandlers.forEach(({ event, handler }) => {
        wsClient.off(event, handler)
      })
    }
  }, [wsClient, handleCriticalEvent, handleBackgroundEvent])

  return {
    // Expose methods for manual event handling if needed
    triggerCriticalEvent: handleCriticalEvent,
    triggerBackgroundEvent: handleBackgroundEvent
  }
}
