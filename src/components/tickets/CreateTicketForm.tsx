"use client"

import { useState, useEffect, useCallback } from "react"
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
import { CalendarIcon, Loader2, Hash, X } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { useApiClient, type Ticket, type TicketCreate, type User, type Channel } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"
import { useAutoSave } from "@/hooks/use-auto-save"

const createTicketSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title must be less than 200 characters"),
  priority: z.enum(['low', 'medium', 'high', 'urgent']),
  category: z.string().optional(),
  tags: z.string().optional(),
  due_date: z.date().optional(),
  assigned_to: z.array(z.string()).optional(),
})

type CreateTicketFormData = z.infer<typeof createTicketSchema>

interface CreateTicketFormProps {
  workspaceId: string;
  onSuccess: (ticket: Ticket) => void;
  onCancel: () => void;
}

export function CreateTicketForm({ workspaceId, onSuccess, onCancel }: CreateTicketFormProps) {
  const [isLoading, setIsLoading] = useState(false)
  const [dueDate, setDueDate] = useState<Date | undefined>(undefined)
  const [users, setUsers] = useState<User[]>([])
  const [isLoadingUsers, setIsLoadingUsers] = useState(false)
  const [description, setDescription] = useState("")
  const [mentions, setMentions] = useState<Array<{ userId: string; username: string; start: number; end: number }>>([])
  const [channels, setChannels] = useState<Channel[]>([])
  const [selectedChannels, setSelectedChannels] = useState<string[]>([])
  const [isLoadingChannels, setIsLoadingChannels] = useState(false)
  const { toast } = useToast()
  const apiClient = useApiClient()

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<CreateTicketFormData>({
    resolver: zodResolver(createTicketSchema),
    defaultValues: {
      priority: 'medium',
    },
  })

  // Use auto-save hook for create form
  const formData = watch()
  const { clear: clearDraft, hasUnsavedChanges, lastSaved } = useAutoSave({
    key: `ticket-form-draft-${workspaceId}`,
    data: {
      title: formData.title,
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
      if (data.priority) setValue('priority', data.priority)
      if (data.category) setValue('category', data.category)
      if (data.tags) setValue('tags', data.tags)
      if (data.assigned_to) setValue('assigned_to', data.assigned_to)
      if (data.description) setDescription(data.description)
      if (data.mentions) setMentions(data.mentions)
      if (data.due_date) setDueDate(new Date(data.due_date))
    }
  })

  // Load users for assignment
  const loadUsers = useCallback(async () => {
    if (isLoadingUsers) return
    
    try {
      setIsLoadingUsers(true)
      const usersData = await apiClient.getUsers()
      setUsers(usersData)
      console.log('👥 Loaded users for assignment:', usersData.length)
    } catch (error) {
      console.error('Failed to load users:', error)
      toast({
        title: "Error",
        description: "Failed to load users for assignment",
        variant: "destructive"
      })
    } finally {
      setIsLoadingUsers(false)
    }
  }, [apiClient, toast]) // ✅ Removed isLoadingUsers from dependencies to prevent infinite loop

  const loadChannels = useCallback(async () => {
    if (isLoadingChannels) return
    
    try {
      setIsLoadingChannels(true)
      const channelsData = await apiClient.getChannels(workspaceId)
      setChannels(channelsData)
      console.log('📺 Loaded channels for linking:', channelsData.length)
    } catch (error) {
      console.error('Failed to load channels:', error)
      toast({
        title: "Error",
        description: "Failed to load channels for linking",
        variant: "destructive"
      })
    } finally {
      setIsLoadingChannels(false)
    }
  }, [apiClient, workspaceId, toast])

  // Load users and channels on component mount
  useEffect(() => {
    loadUsers()
    loadChannels()
  }, []) // ✅ Empty dependency array to run only once on mount


  // Handle description changes from MessageInputWithMentions
  const handleDescriptionChange = useCallback((content: string, newMentions?: Array<{ userId: string; username: string; start: number; end: number }>) => {
    setDescription(content)
    if (newMentions) {
      setMentions(newMentions)
    }
  }, [])

  const onSubmit = async (data: CreateTicketFormData) => {
    // Validate description
    if (!description.trim()) {
      toast({
        title: "Description required",
        description: "Please provide a description for the ticket",
        variant: "destructive"
      })
      return
    }

    try {
      setIsLoading(true)
      
      const ticketData: TicketCreate = {
        title: data.title,
        description: description.trim(),
        priority: data.priority,
        category: data.category || undefined,
        tags: data.tags || undefined,
        due_date: dueDate ? dueDate.toISOString() : undefined,
        workspace_id: workspaceId,
        assigned_to: data.assigned_to && data.assigned_to.length > 0 ? data.assigned_to : undefined,
        linked_channels: selectedChannels.length > 0 ? selectedChannels : undefined,
      }

      const newTicket = await apiClient.createTicket(ticketData)
      
      // Clear draft on successful submission
      clearDraft()
      
      onSuccess(newTicket)
      
      toast({
        title: "Ticket created successfully",
        description: `Ticket "${newTicket.title}" has been created`,
      })
    } catch (error) {
      console.error('Failed to create ticket:', error)
      toast({
        title: "Failed to create ticket",
        description: error instanceof Error ? error.message : "An error occurred while creating the ticket",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {/* Auto-save status indicator */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <div className="flex items-center space-x-2">
          {hasUnsavedChanges ? (
            <span className="text-amber-600">● Unsaved changes</span>
          ) : lastSaved ? (
            <span className="text-green-600">✓ Saved {lastSaved.toLocaleTimeString()}</span>
          ) : null}
        </div>
        <div className="text-xs">
          Auto-saves every 30 seconds
        </div>
      </div>
      
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            placeholder="Enter ticket title"
            {...register("title")}
            onChange={(e) => {
              register("title").onChange(e)
            }}
            disabled={isLoading}
          />
          {errors.title && (
            <p className="text-sm text-red-500">{errors.title.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description *</Label>
          <MessageInputWithMentions
            onSendMessage={handleDescriptionChange}
            placeholder="Describe the ticket details... (use @username to mention someone)"
            disabled={isLoading}
            autoSaveKey={`ticket-description-draft-${workspaceId}`}
            onDraftChange={handleDescriptionChange}
            showSendButton={false}
          />
          {!description.trim() && (
            <p className="text-sm text-red-500">Description is required</p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="priority">Priority *</Label>
            <Select
              value={watch("priority")}
              onValueChange={(value) => {
                setValue("priority", value as any)
              }}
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

          <div className="space-y-2">
            <Label htmlFor="category">Category</Label>
            <Input
              id="category"
              placeholder="e.g., Bug, Feature, Task"
              {...register("category")}
              onChange={(e) => {
                register("category").onChange(e)
              }}
              disabled={isLoading}
            />
            {errors.category && (
              <p className="text-sm text-red-500">{errors.category.message}</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="tags">Tags</Label>
          <Input
            id="tags"
            placeholder="e.g., frontend, backend, urgent"
            {...register("tags")}
            onChange={(e) => {
              register("tags").onChange(e)
            }}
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
                onSelect={(date) => {
                  setDueDate(date)
                }}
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
              onClick={() => {
                setDueDate(undefined)
              }}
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

      <div className="flex justify-between items-center">
        <div className="flex space-x-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              if (confirm('Are you sure you want to clear the draft? This action cannot be undone.')) {
                clearDraft()
                setDueDate(undefined)
                setValue('title', '')
                setValue('category', '')
                setValue('tags', '')
                setValue('priority', 'medium')
                setDescription('')
                setMentions([])
                toast({
                  title: "Draft cleared",
                  description: "All form data has been cleared",
                })
              }
            }}
            disabled={isLoading}
            className="text-xs text-red-600 hover:text-red-700"
          >
            🗑️ Clear Draft
          </Button>
        </div>
        
        <div className="flex space-x-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isLoading}>
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Ticket
          </Button>
        </div>
      </div>
    </form>
  )
}
