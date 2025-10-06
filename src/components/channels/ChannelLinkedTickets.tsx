"use client"

import { useState, useEffect } from "react"
import { 
  Ticket, 
  Plus, 
  X, 
  ExternalLink,
  Clock,
  User,
  AlertCircle,
  CheckCircle,
  XCircle,
  Pause
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useApiClient } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"

interface LinkedTicket {
  id: string
  title: string
  description: string
  status: string
  priority: string
  category?: string
  created_by: string
  assigned_to?: string
  is_overdue: boolean
  created_at: string
  updated_at: string
}

interface ChannelLinkedTicketsProps {
  channelId: string
  onTicketClick?: (ticketId: string) => void
}

export function ChannelLinkedTickets({ channelId, onTicketClick }: ChannelLinkedTicketsProps) {
  const [tickets, setTickets] = useState<LinkedTicket[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<string>("")
  const [isLinkDialogOpen, setIsLinkDialogOpen] = useState(false)
  const [newTicketId, setNewTicketId] = useState("")
  const [isLinking, setIsLinking] = useState(false)
  
  const apiClient = useApiClient()
  const { toast } = useToast()

  const loadTickets = async () => {
    try {
      setIsLoading(true)
      const response = await apiClient.getChannelLinkedTickets(
        channelId, 
        1, 
        50, 
        statusFilter || undefined
      )
      setTickets(response.tickets)
    } catch (error) {
      console.error("Failed to load linked tickets:", error)
      toast({
        title: "Error",
        description: "Failed to load linked tickets",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (channelId) {
      loadTickets()
    }
  }, [channelId, statusFilter])

  const handleLinkTicket = async () => {
    if (!newTicketId.trim()) return

    try {
      setIsLinking(true)
      await apiClient.linkTicketToChannel(channelId, newTicketId.trim())
      toast({
        title: "Success",
        description: "Ticket linked to channel successfully"
      })
      setIsLinkDialogOpen(false)
      setNewTicketId("")
      loadTickets()
    } catch (error) {
      console.error("Failed to link ticket:", error)
      toast({
        title: "Error",
        description: "Failed to link ticket to channel",
        variant: "destructive"
      })
    } finally {
      setIsLinking(false)
    }
  }

  const handleUnlinkTicket = async (ticketId: string) => {
    try {
      await apiClient.unlinkTicketFromChannel(channelId, ticketId)
      toast({
        title: "Success",
        description: "Ticket unlinked from channel"
      })
      loadTickets()
    } catch (error) {
      console.error("Failed to unlink ticket:", error)
      toast({
        title: "Error",
        description: "Failed to unlink ticket from channel",
        variant: "destructive"
      })
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pending":
        return <Clock className="h-4 w-4 text-yellow-500" />
      case "in_progress":
        return <AlertCircle className="h-4 w-4 text-blue-500" />
      case "submitted":
        return <Pause className="h-4 w-4 text-purple-500" />
      case "approved":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "rejected":
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <Ticket className="h-4 w-4 text-gray-500" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-100 text-red-800 border-red-200"
      case "high":
        return "bg-orange-100 text-orange-800 border-orange-200"
      case "medium":
        return "bg-yellow-100 text-yellow-800 border-yellow-200"
      case "low":
        return "bg-green-100 text-green-800 border-green-200"
      default:
        return "bg-gray-100 text-gray-800 border-gray-200"
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (isLoading) {
    return (
      <div className="p-4">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="h-4 bg-gray-200 rounded w-5/6"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-2">
          <Ticket className="h-4 w-4" />
          Linked Tickets
        </h3>
        <Dialog open={isLinkDialogOpen} onOpenChange={setIsLinkDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline">
              <Plus className="h-4 w-4 mr-1" />
              Link Ticket
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Link Ticket to Channel</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Ticket ID</label>
                <input
                  type="text"
                  value={newTicketId}
                  onChange={(e) => setNewTicketId(e.target.value)}
                  placeholder="Enter ticket ID"
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex justify-end space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setIsLinkDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleLinkTicket}
                  disabled={!newTicketId.trim() || isLinking}
                >
                  {isLinking ? "Linking..." : "Link Ticket"}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="space-y-2">
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="">All Statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="submitted">Submitted</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="rejected">Rejected</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <ScrollArea className="h-96">
        <div className="space-y-2">
          {tickets.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <Ticket className="h-12 w-12 mx-auto mb-2 opacity-50" />
              <p>No tickets linked to this channel</p>
            </div>
          ) : (
            tickets.map((ticket) => (
              <Card key={ticket.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        {getStatusIcon(ticket.status)}
                        <h4 className="text-sm font-medium truncate">
                          {ticket.title}
                        </h4>
                        {ticket.is_overdue && (
                          <Badge variant="destructive" className="text-xs">
                            Overdue
                          </Badge>
                        )}
                      </div>
                      
                      <p className="text-xs text-gray-600 mb-2 line-clamp-2">
                        {ticket.description}
                      </p>
                      
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={`text-xs ${getPriorityColor(ticket.priority)}`}>
                          {ticket.priority}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {ticket.status}
                        </Badge>
                        {ticket.category && (
                          <Badge variant="secondary" className="text-xs">
                            {ticket.category}
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex items-center gap-4 text-xs text-gray-500">
                        <span>Created: {formatDate(ticket.created_at)}</span>
                        {ticket.assigned_to && (
                          <span className="flex items-center gap-1">
                            <User className="h-3 w-3" />
                            {ticket.assigned_to}
                          </span>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1 ml-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => onTicketClick?.(ticket.id)}
                        className="h-6 w-6 p-0"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleUnlinkTicket(ticket.id)}
                        className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
