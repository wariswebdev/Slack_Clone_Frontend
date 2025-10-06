"use client"

import { useState, useEffect } from "react"
import { 
  Users, 
  UserPlus, 
  UserMinus, 
  Search,
  Crown,
  Shield
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useApiClient, type User } from "@/lib/api"
import { useToast } from "@/hooks/use-toast"

interface ChannelMember {
  id: string;
  userId: string;
  isAdmin: boolean;
  joinedAt: string;
  user: User;
}

interface ChannelMemberManagementProps {
  channelId: string;
  workspaceId: string;
  onMemberChange?: () => void;
}

export function ChannelMemberManagement({ 
  channelId, 
  workspaceId, 
  onMemberChange 
}: ChannelMemberManagementProps) {
  const [members, setMembers] = useState<ChannelMember[]>([])
  const [availableUsers, setAvailableUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [isAdding, setIsAdding] = useState(false)
  
  const apiClient = useApiClient()
  const { toast } = useToast()

  const loadMembers = async () => {
    try {
      setIsLoading(true)
      // This would need to be implemented in the backend
      // const response = await apiClient.getChannelMembers(channelId)
      // setMembers(response.members)
      
      // For now, mock data
      setMembers([])
    } catch (error) {
      console.error('Failed to load channel members:', error)
      toast({
        title: "Error",
        description: "Failed to load channel members",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const loadAvailableUsers = async () => {
    try {
      const users = await apiClient.getUsers()
      setAvailableUsers(users)
    } catch (error) {
      console.error('Failed to load users:', error)
      toast({
        title: "Error",
        description: "Failed to load users",
        variant: "destructive"
      })
    }
  }

  useEffect(() => {
    if (channelId) {
      loadMembers()
    }
  }, [channelId])

  const handleAddMember = async (userId: string) => {
    try {
      setIsAdding(true)
      // This would need to be implemented in the backend
      // await apiClient.addChannelMember(channelId, userId)
      
      toast({
        title: "Success",
        description: "Member added to channel"
      })
      setIsAddDialogOpen(false)
      loadMembers()
      onMemberChange?.()
    } catch (error) {
      console.error('Failed to add member:', error)
      toast({
        title: "Error",
        description: "Failed to add member to channel",
        variant: "destructive"
      })
    } finally {
      setIsAdding(false)
    }
  }

  const handleRemoveMember = async (userId: string) => {
    try {
      // This would need to be implemented in the backend
      // await apiClient.removeChannelMember(channelId, userId)
      
      toast({
        title: "Success",
        description: "Member removed from channel"
      })
      loadMembers()
      onMemberChange?.()
    } catch (error) {
      console.error('Failed to remove member:', error)
      toast({
        title: "Error",
        description: "Failed to remove member from channel",
        variant: "destructive"
      })
    }
  }

  const filteredUsers = availableUsers.filter(user => 
    !members.some(member => member.userId === user.id) &&
    (user.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
     user.email.toLowerCase().includes(searchQuery.toLowerCase()))
  )

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Channel Members
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-12 bg-muted rounded animate-pulse"></div>
            ))}
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Channel Members ({members.length})
          </CardTitle>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="sm" onClick={loadAvailableUsers}>
                <UserPlus className="h-4 w-4 mr-2" />
                Add Member
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Member to Channel</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Search Users</label>
                  <Input
                    placeholder="Search by name or email..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="mt-1"
                  />
                </div>
                <div className="max-h-64 overflow-y-auto">
                  {filteredUsers.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">
                      No users found
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {filteredUsers.map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-2 border rounded">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={user.avatar_url} />
                              <AvatarFallback>
                                {user.full_name?.[0] || user.email[0]}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">{user.full_name || user.email}</p>
                              <p className="text-xs text-muted-foreground">{user.email}</p>
                            </div>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => handleAddMember(user.id)}
                            disabled={isAdding}
                          >
                            Add
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {members.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              No members in this channel
            </p>
          ) : (
            members.map((member) => (
              <div key={member.id} className="flex items-center justify-between p-2 border rounded">
                <div className="flex items-center gap-3">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={member.user.avatar_url} />
                    <AvatarFallback>
                      {member.user.full_name?.[0] || member.user.email[0]}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{member.user.full_name || member.user.email}</p>
                      {member.isAdmin && (
                        <Badge variant="secondary" className="text-xs">
                          <Crown className="h-3 w-3 mr-1" />
                          Admin
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">{member.user.email}</p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => handleRemoveMember(member.userId)}
                  className="text-destructive hover:text-destructive"
                >
                  <UserMinus className="h-4 w-4" />
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}
