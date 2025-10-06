import { useApiClient } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"

export interface StatusUpdateResult {
  success: boolean;
  error?: string;
}

/**
 * Centralized status update utility that handles all ticket status changes
 * using the same approach as TicketDetails component
 */
export const useTicketStatusUpdate = () => {
  const apiClient = useApiClient()
  const { toast } = useToast()

  const updateTicketStatus = async (
    ticketId: string, 
    newStatus: string, 
    onSuccess?: (updatedTicket: any) => void
  ): Promise<StatusUpdateResult> => {
    try {
      // Map status changes to backend actions (same as TicketDetails)
      if (newStatus === 'in_progress') {
        await apiClient.acknowledgeTicket(ticketId, { comment: undefined })
      } else if (newStatus === 'submitted') {
        await apiClient.submitTicket(ticketId, { comment: undefined, attachments: [] })
      } else if (newStatus === 'approved') {
        await apiClient.approveTicket(ticketId, { comment: undefined })
      } else if (newStatus === 'rejected') {
        await apiClient.rejectTicket(ticketId, { reason: "Rejected by admin", comment: undefined })
      } else {
        // For statuses without a direct endpoint, no-op
      }

      // Reload the ticket from backend to reflect the latest state
      const refreshed = await apiClient.getTicket(ticketId)
      
      if (onSuccess) {
        onSuccess(refreshed)
      }

      toast({
        title: "Status updated",
        description: `Ticket status changed to ${newStatus.replace('_', ' ')}`,
      })

      return { success: true }
    } catch (error) {
      console.error('Failed to update status:', error)
      const errorMessage = "Could not update ticket status"
      
      toast({
        title: "Failed to update status",
        description: errorMessage,
        variant: "destructive",
      })

      return { success: false, error: errorMessage }
    }
  }

  return { updateTicketStatus }
}
