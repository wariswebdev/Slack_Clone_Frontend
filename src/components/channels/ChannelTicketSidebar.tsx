"use client"

import { useState, useEffect } from "react"
import { 
  ChevronUp, 
  ChevronDown, 
  Ticket as TicketIcon, 
  Clock, 
  AlertCircle,
  Eye,
  ExternalLink
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { useApiClient, type Ticket } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { safeLength } from "@/lib/safe-access"

interface ChannelTicketSidebarProps {
  channelId: string;
  workspaceId: string;
  onTicketClick?: (ticketId: string) => void;
  className?: string;
}

export function ChannelTicketSidebar({ 
  channelId, 
  workspaceId, 
  onTicketClick,
  className = "" 
}: ChannelTicketSidebarProps) {
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [isExpanded, setIsExpanded] = useState(false)
  const apiClient = useApiClient()
  const { toast } = useToast()

  // Load tickets for this channel
  const loadChannelTickets = async () => {
    try {
      setIsLoading(true)
      const response = await apiClient.getTickets({
        workspace_id: workspaceId,
        channel_id: channelId,
        page: 1,
        size: 50
      })
      
      // Filter to show pending, in_progress, submitted, and approved tickets
      const filteredTickets = response.tickets.filter(ticket => 
        ticket.status === 'pending' || 
        ticket.status === 'in_progress' || 
        ticket.status === 'submitted' || 
        ticket.status === 'approved'
      )
      
      setTickets(filteredTickets)
    } catch (error) {
      console.error('Failed to load channel tickets:', error)
      toast({
        title: "Error",
        description: "Failed to load channel tickets",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    if (channelId && workspaceId) {
      loadChannelTickets()
    }
  }, [channelId, workspaceId])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-3 w-3" />
      case 'in_progress':
        return <AlertCircle className="h-3 w-3" />
      case 'submitted':
        return <Eye className="h-3 w-3" />
      case 'approved':
        return <TicketIcon className="h-3 w-3" />
      default:
        return <TicketIcon className="h-3 w-3" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
      case 'in_progress':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300'
      case 'submitted':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-300'
      case 'approved':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-300'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-300'
      case 'high':
        return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-300'
      case 'urgent':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-300'
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-300'
    }
  }

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const now = new Date()
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60)
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit'
      })
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric'
      })
    }
  }

  const handleTicketClick = (ticketId: string) => {
    if (onTicketClick) {
      onTicketClick(ticketId)
    }
  }

  const toggleCollapse = () => {
    setIsCollapsed(!isCollapsed)
  }

  const toggleExpand = () => {
    setIsExpanded(!isExpanded)
  }

  if (isCollapsed) {
    return (
      <div className={`w-12 bg-sidebar border-l border-sidebar-border flex flex-col items-center py-2 ${className}`}>
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleCollapse}
          className="h-8 w-8 p-0"
        >
          <ChevronDown className="h-4 w-4" />
        </Button>
        <div className="mt-2 flex flex-col items-center space-y-2">
          <TicketIcon className="h-4 w-4 text-sidebar-foreground" />
          <span className="text-xs text-sidebar-foreground font-medium">
            {safeLength(tickets)}
          </span>
        </div>
      </div>
    )
  }

  return (
    <div className={`w-80 bg-sidebar border-l border-sidebar-border flex flex-col ${className}`}>
      {/* Header */}
      <div className="p-4 border-b border-sidebar-border">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <TicketIcon className="h-4 w-4 text-sidebar-foreground" />
            <h3 className="text-sm font-semibold text-sidebar-foreground">
              Channel Tickets
            </h3>
            <Badge variant="secondary" className="h-5 text-xs">
              {safeLength(tickets)}
            </Badge>
          </div>
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleExpand}
              className="h-6 w-6 p-0"
            >
              {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleCollapse}
              className="h-6 w-6 p-0"
            >
              <ChevronUp className="h-3 w-3" />
            </Button>
          </div>
        </div>
        <p className="text-xs text-sidebar-foreground/70 mt-1">
          Active tickets in this channel
        </p>
      </div>

      {/* Tickets List */}
      {isExpanded && (
        <ScrollArea className="flex-1">
          <div className="p-4 space-y-3">
            {isLoading ? (
              <div className="space-y-2">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="h-16 bg-muted rounded animate-pulse"></div>
                ))}
              </div>
            ) : safeLength(tickets) === 0 ? (
              <div className="text-center py-8">
                <TicketIcon className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">
                  No active tickets in this channel
                </p>
              </div>
            ) : (
              tickets.map((ticket) => (
                <Card 
                  key={ticket.id} 
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => handleTicketClick(ticket.id)}
                >
                  <CardContent className="p-3">
                    <div className="space-y-2">
                      <div className="flex items-start justify-between">
                        <h4 className="text-sm font-medium line-clamp-2">
                          {ticket.title}
                        </h4>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </Button>
                      </div>
                      
                      <div className="flex items-center space-x-2">
                        <Badge className={`text-xs ${getStatusColor(ticket.status)}`}>
                          {getStatusIcon(ticket.status)}
                          <span className="ml-1 capitalize">{ticket.status.replace('_', ' ')}</span>
                        </Badge>
                        <Badge className={`text-xs ${getPriorityColor(ticket.priority)}`}>
                          {ticket.priority.toUpperCase()}
                        </Badge>
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{ticket.creator_name}</span>
                        <span>{formatDate(ticket.created_at)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}
