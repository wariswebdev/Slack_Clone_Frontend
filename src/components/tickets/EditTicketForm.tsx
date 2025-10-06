"use client"

import { useState, useEffect } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { MessageInputWithMentions } from "@/components/mentions/MessageInputWithMentions"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { MultiSelect, type MultiSelectOption } from "@/components/ui/multi-select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Hash, X, Loader2 } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { useApiClient, type Ticket, type Channel, type User } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { useTicketStatusUpdate } from "@/lib/ticket-status-utils"
import { useAutoSave } from "@/hooks/use-auto-save"

const editTicketSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be less than 200 characters"),
  status: z.enum(['pending', 'in_progress', 'submitted', 'approved', 'rejected', 'cancelled']),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  category: z.string().optional(),
  tags: z.string().optional(),
  due_date: z.date().optional(),
  assigned_to: z.array(z.string()).optional(),
})

type EditTicketFormData = z.infer<typeof editTicketSchema>

interface EditTicketFormProps {
  ticket: Ticket;
  onSuccess: (ticket: Ticket) => void;
  onCancel: () => void;
}

export function EditTicketForm({ ticket, onSuccess, onCancel }: EditTicketFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [dueDate, setDueDate] = useState<Date | undefined>(
    ticket.due_date ? new Date(ticket.due_date) : undefined
  )
  const [channels, setChannels] = useState<Channel[]>([])
  const [selectedChannels, setSelectedChannels] = useState<string[]>(
    ticket.linked_channels || []
  )
  const [isLoadingChannels, setIsLoadingChannels] = useState(false)
  const [users, setUsers] = useState<User[]>([])
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [description, setDescription] = useState(ticket.description)
  const [mentions, setMentions] = useState<Array<{ userId: string; username: string; start: number; end: number }>>([])
  const { toast } = useToast()
  const apiClient = useApiClient()
  const { updateTicketStatus } = useTicketStatusUpdate()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<EditTicketFormData>({
    resolver: zodResolver(editTicketSchema),
    defaultValues: {
      title: ticket.title,
      status: ticket.status,
      priority: ticket.priority,
      category: ticket.category || "",
      tags: ticket.tags || "",
      assigned_to: ticket.assigned_to || [],
    }
  })

  // Use auto-save hook for edit form
  const formData = watch()
  const { clear: clearDraft } = useAutoSave({
    key: `ticket-edit-draft-${ticket.id}`,
    data: {
      title: formData.title,
      status: formData.status,
      priority: formData.priority,
      category: formData.category,
      tags: formData.tags,
      assigned_to: formData.assigned_to,
      description: description,
      mentions: mentions,
      due_date: dueDate?.toISOString(),
    },
    onLoad: (data) => {
      if (data.title) setValue('title', data.title)
      if (data.status) setValue('status', data.status)
      if (data.priority) setValue('priority', data.priority)
      if (data.category) setValue('category', data.category)
      if (data.tags) setValue('tags', data.tags)
      if (data.assigned_to) setValue('assigned_to', data.assigned_to)
      if (data.description) setDescription(data.description)
      if (data.mentions) setMentions(data.mentions)
      if (data.due_date) setDueDate(new Date(data.due_date))
    }
  })

  const loadChannels = async () => {
    try {
      setIsLoadingChannels(true)
      const channelsData = await apiClient.getChannels(ticket.workspace_id)
      setChannels(channelsData)
    } catch (error) {
      console.error('Failed to load channels:', error)
      toast({
        title: "Error",
        description: "Failed to load channels",
        variant: "destructive"
      })
    } finally {
      setIsLoadingChannels(false)
    }
  }

  const loadUsers = async () => {
    try {
      setIsLoadingUsers(true)
      const usersData = await apiClient.getUsers()
      setUsers(usersData)
    } catch (error) {
      console.error('Failed to load users:', error)
      toast({
        title: "Error",
        description: "Failed to load users",
        variant: "destructive"
      })
    } finally {
      setIsLoadingUsers(false)
    }
  }

  useEffect(() => {
    loadChannels()
    loadUsers()
  }, [])

  // Handle description input with mentions
  const handleDescriptionInput = (content: string, extractedMentions: Array<{ userId: string; username: string; start: number; end: number }>) => {
    setDescription(content)
    setMentions(extractedMentions)
  }

  const onSubmit = async (data: EditTicketFormData) => {
    try {
      setIsLoading(true)
      
      // Clear draft on successful submission
      clearDraft()
      
      // Check if status has changed - if so, use centralized status update
      const statusChanged = data.status !== ticket.status
      
      if (statusChanged) {
        // Use centralized status update approach (same as TicketDetails)
        const statusResult = await updateTicketStatus(ticket.id, data.status, (updatedTicket) => {
          // Continue with other field updates after status update
          updateOtherFields(data, updatedTicket)
        })
        
        if (!statusResult.success) {
          return // Error already handled in updateTicketStatus
        }
      } else {
        // No status change, just update other fields
        await updateOtherFields(data, null)
      }
      
    } catch (error) {
      console.error('Failed to update ticket:', error)
      toast({
        title: "Error",
        description: "Failed to update ticket",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const updateOtherFields = async (data: EditTicketFormData, currentTicket: any) => {
    try {
      const updateData = {
        title: data.title,
        description: description, // Use the state with mentions
        priority: data.priority,
        category: data.category || undefined,
        tags: data.tags || undefined,
        due_date: dueDate ? dueDate.toISOString() : undefined,
        assigned_to: data.assigned_to || undefined,
        linked_channels: selectedChannels.length > 0 ? selectedChannels : undefined,
      }

      const updatedTicket = await apiClient.updateTicket(ticket.id, updateData)
      
      toast({
        title: "Success",
        description: "Ticket updated successfully"
      })
      
      onSuccess(updatedTicket)
    } catch (error) {
      console.error('Failed to update ticket fields:', error)
      toast({
        title: "Error",
        description: "Failed to update ticket fields",
        variant: "destructive"
      })
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            placeholder="Enter ticket title"
            {...register("title")}
            disabled={isLoading}
          />
          {errors.title && (
            <p className="text-sm text-red-500">{errors.title.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description *</Label>
          <MessageInputWithMentions
            onSendMessage={handleDescriptionInput}
            placeholder="Describe the ticket details... (use @username to mention someone)"
            disabled={isLoading}
            showSendButton={false}
            initialValue={description}
            autoSaveKey={`ticket-edit-description-draft-${ticket.id}`}
          />
          {!description.trim() && (
            <p className="text-sm text-red-500">Description is required</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="status">Status *</Label>
            <Select
              value={watch("status")}
              onValueChange={(value) => setValue("status", value as any)}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="in_progress">In Progress</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
            {errors.status && (
              <p className="text-sm text-red-500">{errors.status.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="priority">Priority *</Label>
            <Select
              value={watch("priority")}
              onValueChange={(value) => setValue("priority", value as any)}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
            {errors.priority && (
              <p className="text-sm text-red-500">{errors.priority.message}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              placeholder="e.g., Bug, Feature, Task"
              {...register("category")}
              disabled={isLoading}
            />
            {errors.category && (
              <p className="text-sm text-red-500">{errors.category.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="tags">Tags</Label>
            <Input
              id="tags"
              placeholder="e.g., frontend, backend, urgent"
              {...register("tags")}
              disabled={isLoading}
            />
            {errors.tags && (
              <p className="text-sm text-red-500">{errors.tags.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="assigned_to">Assign to</Label>
            <MultiSelect
              options={(users || []).map((user) => ({
                value: user.id,
                label: user.full_name || user.username || user.email,
                description: user.email
              }))}
              selected={watch("assigned_to") || []}
              onChange={(selected) => setValue("assigned_to", selected)}
              placeholder={isLoadingUsers ? "Loading users..." : "Select users (optional)"}
              disabled={isLoading || isLoadingUsers}
              maxSelections={10}
            />
            {errors.assigned_to && (
              <p className="text-sm text-red-500">{errors.assigned_to.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label>Due Date</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !dueDate && "text-muted-foreground"
                )}
                disabled={isLoading}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {dueDate ? format(dueDate, "PPP") : <span>Pick a date</span>}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dueDate}
                onSelect={(date) => setDueDate(date)}
                disabled={(date) => date < new Date()}
                initialFocus
              />
            </PopoverContent>
          </Popover>
          {dueDate && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setDueDate(undefined)}
              className="text-xs"
            >
              Clear date
            </Button>
          )}
        </div>

        <div className="space-y-2">
          <Label>Link to Channels (Optional)</Label>
          <div className="space-y-2">
            <Select
              value=""
              onValueChange={(channelId) => {
                if (channelId && !selectedChannels.includes(channelId)) {
                  setSelectedChannels(prev => [...prev, channelId])
                }
              }}
              disabled={isLoading || isLoadingChannels}
            >
              <SelectTrigger>
                <SelectValue placeholder={isLoadingChannels ? "Loading channels..." : "Select channels to link this ticket to"} />
              </SelectTrigger>
              <SelectContent>
                {channels.map((channel) => (
                  <SelectItem 
                    key={channel.id} 
                    value={channel.id}
                    disabled={selectedChannels.includes(channel.id)}
                  >
                    <div className="flex items-center space-x-2">
                      <Hash className="h-3 w-3" />
                      <span>{channel.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({channel.channel_type})
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            
            {selectedChannels.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {selectedChannels.map(channelId => {
                  const channel = channels.find(c => c.id === channelId)
                  return channel ? (
                    <div key={channelId} className="flex items-center space-x-1 bg-muted px-2 py-1 rounded-md text-sm">
                      <Hash className="h-3 w-3" />
                      <span>{channel.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-4 w-4 p-0 hover:bg-destructive hover:text-destructive-foreground"
                        onClick={() => {
                          setSelectedChannels(prev => prev.filter(id => id !== channelId))
                        }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : null
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button
          type="button"
          variant="outline"
          onClick={onCancel}
          disabled={isLoading}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          onClick={handleSubmit(onSubmit)}
          disabled={isLoading}
        >
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Update Ticket
        </Button>
      </div>
    </div>
  )
}
