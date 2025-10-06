/**
 * Stable tickets hook that prevents unnecessary re-renders
 * Uses memoization and refs to optimize performance
 */

import { useState, useRef, useCallback, useMemo } from 'react'
import { type Ticket } from '@/lib/api'

interface UseStableTicketsOptions {
  initialTickets?: Ticket[]
  onTicketUpdate?: (ticket: Ticket) => void
  onTicketCreate?: (ticket: Ticket) => void
}

export function useStableTickets(options: UseStableTicketsOptions = {}) {
  const [tickets, setTickets] = useState<Ticket[]>(options.initialTickets || [])
  const [processedIds, setProcessedIds] = useState<Set<string>>(new Set())
  
  // Use refs to prevent re-renders from background operations
  const ticketsRef = useRef(tickets)
  const processedIdsRef = useRef(processedIds)
  
  // Update refs when state changes
  ticketsRef.current = tickets
  processedIdsRef.current = processedIds

  // Memoized ticket operations to prevent unnecessary re-renders
  const addTicket = useCallback((newTicket: Ticket) => {
    setTickets(prev => {
      // Check if ticket already exists
      const exists = prev.some(ticket => ticket.id === newTicket.id)
      if (exists) {
        return prev
      }
      return [newTicket, ...prev]
    })
    
    // Mark as processed
    setProcessedIds(prev => new Set([...prev, newTicket.id]))
    
    // Call callback if provided
    options.onTicketCreate?.(newTicket)
  }, [options.onTicketCreate])

  const updateTicket = useCallback((updatedTicket: Ticket) => {
    setTickets(prev => 
      prev.map(ticket => 
        ticket.id === updatedTicket.id ? updatedTicket : ticket
      )
    )
    
    // Call callback if provided
    options.onTicketUpdate?.(updatedTicket)
  }, [options.onTicketUpdate])

  const removeTicket = useCallback((ticketId: string) => {
    setTickets(prev => prev.filter(ticket => ticket.id !== ticketId))
  }, [])

  const isTicketProcessed = useCallback((ticketId: string) => {
    return processedIdsRef.current.has(ticketId)
  }, [])

  // Memoized filtered tickets to prevent unnecessary recalculations
  const filteredTickets = useMemo(() => {
    return tickets
  }, [tickets])

  // Memoized ticket count
  const ticketCount = useMemo(() => {
    return tickets.length
  }, [tickets])

  // Memoized ticket by ID lookup
  const getTicketById = useCallback((ticketId: string) => {
    return ticketsRef.current.find(ticket => ticket.id === ticketId)
  }, [])

  // Clean up processed IDs periodically to prevent memory leaks
  const cleanupProcessedIds = useCallback(() => {
    setProcessedIds(prev => {
      const newSet = new Set<string>()
      // Keep only recent IDs (last 100)
      const recentIds = Array.from(prev).slice(-100)
      recentIds.forEach(id => newSet.add(id))
      return newSet
    })
  }, [])

  return {
    tickets: filteredTickets,
    ticketCount,
    addTicket,
    updateTicket,
    removeTicket,
    isTicketProcessed,
    getTicketById,
    cleanupProcessedIds,
    // Direct state setters for manual control
    setTickets,
    setProcessedIds
  }
}
