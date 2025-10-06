"use client"

import { useState } from "react"
import { 
  Bell, 
  Check, 
  CheckCheck, 
  X, 
  MessageSquare, 
  Ticket, 
  AtSign,
  Clock
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuItem,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useNotifications } from "@/hooks/use-notifications"
import { formatDistanceToNow } from "date-fns"

interface NotificationDropdownProps {
  className?: string
  onNavigateToTickets?: (filters?: { status?: string; priority?: string; category?: string }, ticketId?: string) => void
  onNavigateToChannel?: (channelId: string) => void
  onNavigateToMentions?: () => void
}

export function NotificationDropdown({ className, onNavigateToTickets, onNavigateToChannel, onNavigateToMentions }: NotificationDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const { 
    notifications, 
    stats, 
    isLoading, 
    markAsRead, 
    markAllAsRead, 
    deleteNotification 
  } = useNotifications()

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'mention':
        return <AtSign className="h-4 w-4 text-blue-500" />
      case 'ticket_comment':
        return <MessageSquare className="h-4 w-4 text-green-500" />
      case 'ticket_status_change':
        return <Ticket className="h-4 w-4 text-orange-500" />
      default:
        return <Bell className="h-4 w-4 text-gray-500" />
    }
  }

  const handleMarkAsRead = async (notificationId: string) => {
    try {
      await markAsRead([notificationId])
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
    }
  }

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead()
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error)
    }
  }

  const handleDeleteNotification = async (notificationId: string) => {
    try {
      await deleteNotification(notificationId)
    } catch (error) {
      console.error('Failed to delete notification:', error)
    }
  }

  const handleNotificationClick = async (notification: any) => {
    try {
      // Mark as read first
      await handleMarkAsRead(notification.id)
      
      // Close dropdown
      setIsOpen(false)
      
      // Navigate based on notification type and entity data
      switch (notification.type) {
        case 'ticket_comment':
        case 'ticket_status_change':
          if (notification.entityId && onNavigateToTickets) {
            // Navigate to specific ticket
            onNavigateToTickets(undefined, notification.entityId)
          } else if (onNavigateToTickets) {
            // Navigate to tickets view
            onNavigateToTickets()
          }
          break
          
        case 'channel_member_added':
          if (notification.channelId && onNavigateToChannel) {
            // Navigate to the channel
            onNavigateToChannel(notification.channelId)
          }
          break
          
        case 'mention':
          if (onNavigateToMentions) {
            // Navigate to mentions view
            onNavigateToMentions()
          }
          break
          
        default:
          // For other notification types, try to navigate based on entity type
          if (notification.entityType === 'ticket' && notification.entityId && onNavigateToTickets) {
            onNavigateToTickets(undefined, notification.entityId)
          } else if (notification.entityType === 'channel' && notification.channelId && onNavigateToChannel) {
            onNavigateToChannel(notification.channelId)
          }
          break
      }
    } catch (error) {
      console.error('Failed to handle notification click:', error)
    }
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={`relative ${className}`}
          aria-label="Notifications"
        >
          <Bell className="h-5 w-5" />
          {stats.unread > 0 && (
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center text-xs"
            >
              {stats.unread > 99 ? '99+' : stats.unread}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent className="w-80" align="end">
        <div className="flex items-center justify-between p-2">
          <DropdownMenuLabel className="text-sm font-semibold">Notifications</DropdownMenuLabel>
          {stats.unread > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleMarkAllAsRead}
              className="text-xs"
            >
              <CheckCheck className="h-3 w-3 mr-1" />
              Mark all read
            </Button>
          )}
        </div>
        
        <DropdownMenuSeparator />
        
        <ScrollArea className="h-96">
          {isLoading ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              Loading notifications...
            </div>
          ) : notifications.length === 0 ? (
            <div className="p-4 text-center text-sm text-muted-foreground">
              No notifications yet
            </div>
          ) : (
            <div className="space-y-1">
              {notifications.map((notification) => (
                <DropdownMenuItem
                  key={notification.id}
                  className={`p-3 cursor-pointer ${!notification.isRead ? 'bg-blue-50 border-l-2 border-l-blue-500' : ''}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className="flex items-start space-x-3 w-full">
                    <div className="flex-shrink-0 mt-0.5">
                      {getNotificationIcon(notification.type)}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-foreground truncate">
                          {notification.title}
                        </p>
                        <div className="flex items-center space-x-1">
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true })}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={(e) => {
                              e.stopPropagation()
                              handleDeleteNotification(notification.id)
                            }}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                      
                      <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                        {notification.message}
                      </p>
                      
                      {!notification.isRead && (
                        <div className="flex items-center mt-1">
                          <div className="h-2 w-2 bg-blue-500 rounded-full" />
                          <span className="text-xs text-blue-600 ml-1">Unread</span>
                        </div>
                      )}
                    </div>
                  </div>
                </DropdownMenuItem>
              ))}
            </div>
          )}
        </ScrollArea>
        
        {notifications.length > 0 && (
          <>
            <DropdownMenuSeparator />
            <div className="p-2">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-center text-xs"
                onClick={() => {
                  // Navigate to Mentions & Reactions screen
                  if (onNavigateToMentions) {
                    onNavigateToMentions()
                  }
                  setIsOpen(false)
                }}
              >
                View all notifications
              </Button>
            </div>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
