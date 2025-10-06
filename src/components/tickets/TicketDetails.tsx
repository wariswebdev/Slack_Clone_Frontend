"use client"

import React, { useState, useCallback, useMemo, useEffect } from "react"
import { 
  X, 
  Edit, 
  MessageSquare, 
  Calendar, 
  User, 
  Clock, 
  AlertCircle,
  CheckCircle,
  XCircle,
  Paperclip,
  Send,
  MoreVertical
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"
import { MessageInputWithMentions } from "@/components/mentions/MessageInputWithMentions"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogPortal, DialogOverlay } from "@/components/ui/dialog"
import * as DialogPrimitive from "@radix-ui/react-dialog"
import { cn } from "@/lib/utils"
import { useApiClient, type Ticket } from "@/lib/api"
import { useAuth, useUser } from "@clerk/clerk-react"
import { useToast } from "@/hooks/use-toast"
import { safeLength, safeArray } from "@/lib/safe-access"

interface TicketDetailsProps {
  ticket: Ticket;
  onClose: () => void;
  onUpdate: (ticket: Ticket) => void;
}

// Separate component for comment input to prevent re-renders
interface CommentInputProps {
  ticketId: string;
  onCommentAdded: () => void;
}

const CommentInput = React.memo(({ ticketId, onCommentAdded }: CommentInputProps) => {
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  const { toast } = useToast()
  const apiClient = useApiClient()

  // Auto-save key for comment draft
  const AUTO_SAVE_KEY = `ticket-comment-draft-${ticketId}`

  const handleAddComment = useCallback(async (content: string) => {
    if (!content.trim()) return

    try {
      setIsSubmittingComment(true)
      
      const comment = await apiClient.addTicketComment(ticketId, {
        content: content,
        is_internal: false
      })
      
      // Clear draft after successful submission
      localStorage.removeItem(AUTO_SAVE_KEY)
      
      onCommentAdded() // Notify parent to refresh
      
      toast({
        title: "Comment added",
        description: "Your comment has been added successfully",
      })
    } catch (error) {
      console.error('Failed to add comment:', error)
      toast({
        title: "Error",
        description: "Failed to add comment",
        variant: "destructive"
      })
    } finally {
      setIsSubmittingComment(false)
    }
  }, [ticketId, onCommentAdded, apiClient, toast, AUTO_SAVE_KEY])

  return (
    <div className="space-y-2">
      <MessageInputWithMentions
        onSendMessage={handleAddComment}
        placeholder="Add a comment... (use @username to mention someone)"
        disabled={isSubmittingComment}
        showSendButton={true}
        autoSaveKey={AUTO_SAVE_KEY}
      />
    </div>
  )
})

CommentInput.displayName = "CommentInput"

export const TicketDetails = React.memo(function TicketDetails({ ticket, onClose, onUpdate }: TicketDetailsProps) {
  const [ticketData, setTicketData] = useState(ticket)
  const { user } = useUser()
  const { toast } = useToast()
  const apiClient = useApiClient()

  // ✅ Only update ticket data if the ticket ID actually changed to prevent flickering
  useEffect(() => {
    if (ticket.id !== ticketData.id) {
      setTicketData(ticket)
    }
  }, [ticket.id, ticketData.id])

  // Debug: Log ticket data to check assignee information
  useEffect(() => {
    console.log('🎫 TicketDetails - Ticket data:', {
      id: ticketData.id,
      title: ticketData.title,
      assigned_to: ticketData.assigned_to,
      assignee_names: ticketData.assignee_names,
      assignee_avatars: ticketData.assignee_avatars
    })
  }, [ticketData])

  // ✅ Memoized utility functions to prevent recreation on every render
  const getStatusIcon = useCallback((status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-500" />
      case 'in_progress':
        return <AlertCircle className="h-4 w-4 text-blue-500" />
      case 'submitted':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'approved':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'rejected':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'cancelled':
        return <XCircle className="h-4 w-4 text-gray-500" />
      default:
        return <Clock className="h-4 w-4 text-gray-500" />
    }
  }, [])

  const getStatusColor = useCallback((status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'in_progress':
        return 'bg-blue-100 text-blue-800 border-blue-200'
      case 'submitted':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'approved':
        return 'bg-green-100 text-green-800 border-green-200'
      case 'rejected':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'cancelled':
        return 'bg-gray-100 text-gray-800 border-gray-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }, [])

  const getPriorityColor = useCallback((priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-red-100 text-red-800 border-red-200'
      case 'high':
        return 'bg-orange-100 text-orange-800 border-orange-200'
      case 'medium':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200'
      case 'low':
        return 'bg-green-100 text-green-800 border-green-200'
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200'
    }
  }, [])

  const formatDate = useCallback((dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }, [])


  // Handle comment refresh
  const handleCommentAdded = useCallback(async () => {
    try {
      const refreshed = await apiClient.getTicket(ticket.id)
      setTicketData(refreshed)
      onUpdate(refreshed)
    } catch (error) {
      console.error('Failed to refresh ticket:', error)
    }
  }, [ticket.id, apiClient, onUpdate])

  // Custom DialogContent without built-in close button
  const CustomDialogContent = React.forwardRef<
    React.ElementRef<typeof DialogPrimitive.Content>,
    React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
  >(({ className, children, ...props }, ref) => (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={ref}
        className={cn(
          "fixed left-[50%] top-[50%] z-50 grid w-full max-w-4xl translate-x-[-50%] translate-y-[-50%] gap-4 border bg-background p-6 shadow-lg duration-200 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%] sm:rounded-lg",
          className,
        )}
        {...props}
      >
        {children}
      </DialogPrimitive.Content>
    </DialogPortal>
  ))
  CustomDialogContent.displayName = DialogPrimitive.Content.displayName

  // ✅ Memoized Dialog to prevent unnecessary re-renders
  const dialogContent = useMemo(() => (
    <CustomDialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <DialogTitle className="text-xl font-bold">{ticketData.title}</DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground mt-1">
                Ticket #{ticketData.id} • Created {new Date(ticketData.created_at).toLocaleDateString()}
              </DialogDescription>
              <div className="flex items-center space-x-2 mt-2">
                <Badge className={`text-xs ${getStatusColor(ticketData.status)}`}>
                  {getStatusIcon(ticketData.status)}
                  <span className="ml-1 capitalize">{ticketData.status.replace('_', ' ')}</span>
                </Badge>
                <Badge className={`text-xs ${getPriorityColor(ticketData.priority)}`}>
                  {ticketData.priority.toUpperCase()}
                </Badge>
                {ticketData.is_overdue && (
                  <Badge className="text-xs bg-red-100 text-red-800 border-red-200">
                    OVERDUE
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="ghost" size="sm" onClick={onClose} className="shrink-0">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6 overflow-y-auto pr-2 max-h-[60vh]">
              {/* Description */}
              <div>
                <h3 className="font-semibold mb-2">Description</h3>
                <div className="bg-muted/50 p-4 rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">{ticketData.description}</p>
                </div>
              </div>

              {/* Attachments */}
              {safeLength(ticketData.attachments) > 0 && (
                <div>
                  <h3 className="font-semibold mb-2">Attachments</h3>
                  <div className="space-y-2">
                    {safeArray.map(ticketData.attachments, (attachment: any) => (
                      <div key={attachment.id} className="flex items-center space-x-2 p-2 bg-muted/50 rounded">
                        <Paperclip className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium truncate">{attachment.original_filename}</span>
                        <span className="text-xs text-muted-foreground shrink-0">({attachment.mime_type})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Comments */}
              <div className="space-y-4">
                <h3 className="font-semibold">Comments ({safeLength(ticketData.comments)})</h3>
                <div className="border rounded-lg p-4 max-h-80 overflow-y-auto">
                  <div className="space-y-4">
                    {safeLength(ticketData.comments) === 0 ? (
                      <p className="text-sm text-muted-foreground text-center py-4">
                        No comments yet. Be the first to comment!
                      </p>
                    ) : (
                      safeArray.map(ticketData.comments, (comment: any) => (
                        <div key={comment.id} className="flex space-x-3">
                          <Avatar className="h-8 w-8 shrink-0">
                            <AvatarImage src={comment.user_avatar} />
                            <AvatarFallback className="text-xs">
                              {comment.user_name.split(' ').map(n => n[0]).join('')}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center space-x-2 mb-1">
                              <span className="text-sm font-medium">{comment.user_name}</span>
                              <span className="text-xs text-muted-foreground">
                                {formatDate(comment.created_at)}
                              </span>
                              {comment.is_internal && (
                                <Badge variant="secondary" className="text-xs">
                                  Internal
                                </Badge>
                              )}
                            </div>
                            <p className="text-sm whitespace-pre-wrap break-words">{comment.content}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Add Comment */}
                <CommentInput 
                  ticketId={ticket.id} 
                  onCommentAdded={handleCommentAdded} 
                />
              </div>
            </div>

            {/* Sidebar */}
            <div className="space-y-6 overflow-y-auto">
              {/* Ticket Info */}
              <div>
                <h3 className="font-semibold mb-3">Ticket Information</h3>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2 text-sm">
                    <User className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Created by:</span>
                    <span className="font-medium">{ticketData.creator_name}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-sm">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Created:</span>
                    <span className="font-medium">{formatDate(ticketData.created_at)}</span>
                  </div>
                  {ticketData.due_date && (
                    <div className="flex items-center space-x-2 text-sm">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Due:</span>
                      <span className={`font-medium ${ticketData.is_overdue ? 'text-red-600' : ''}`}>
                        {formatDate(ticketData.due_date)}
                      </span>
                    </div>
                  )}
                  {ticketData.assigned_to && ticketData.assigned_to.length > 0 && (
                    <div className="flex items-center space-x-2 text-sm">
                      <User className="h-4 w-4 text-muted-foreground" />
                      <span className="text-muted-foreground">Assigned to:</span>
                      <span className="font-medium">
                        {ticketData.assignee_names && ticketData.assignee_names.length > 0 
                          ? ticketData.assignee_names.join(', ') 
                          : `${ticketData.assigned_to.length} user(s)`}
                      </span>
                    </div>
                  )}
                  {ticketData.category && (
                    <div className="flex items-center space-x-2 text-sm">
                      <span className="text-muted-foreground">Category:</span>
                      <span className="font-medium">{ticketData.category}</span>
                    </div>
                  )}
                  {ticketData.tags && (
                    <div className="flex items-center space-x-2 text-sm">
                      <span className="text-muted-foreground">Tags:</span>
                      <span className="font-medium">{ticketData.tags}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* History */}
              {safeLength(ticketData.history) > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">History</h3>
                  <ScrollArea className="h-48">
                    <div className="space-y-3">
                      {safeArray.map(ticketData.history, (entry: any) => (
                        <div key={entry.id} className="text-sm">
                          <div className="flex items-center space-x-2">
                            <span className="font-medium">{entry.user_name || 'System'}</span>
                            <span className="text-muted-foreground">
                              {formatDate(entry.created_at)}
                            </span>
                          </div>
                          <p className="text-muted-foreground mt-1">{entry.description}</p>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                </div>
              )}
            </div>
          </div>
        </div>
      </CustomDialogContent>
  ), [onClose, ticketData, getStatusColor, getStatusIcon, getPriorityColor, formatDate, user])

  return dialogContent
})

TicketDetails.displayName = 'TicketDetails'
