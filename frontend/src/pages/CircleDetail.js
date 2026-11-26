import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext, API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { toast } from 'sonner';
import { ArrowLeft, Plus, Send, CheckCircle2, Circle, Users, MessageCircle, Calendar, UserPlus, Settings, Trash2, Edit, Plug, Stethoscope, AlertTriangle } from 'lucide-react';

const CircleDetail = () => {
  const { circleId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [circle, setCircle] = useState(null);
  const [members, setMembers] = useState([]);
  const [posts, setPosts] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('feed');

  // Form states
  const [newPost, setNewPost] = useState({ content: '', post_type: 'update' });
  const [newTask, setNewTask] = useState({ title: '', description: '', assigned_to: '', due_date: '' });
  const [newMember, setNewMember] = useState({ user_email: '', ring_level: 'middle' });
  const [addMemberDialogOpen, setAddMemberDialogOpen] = useState(false);
  const [addTaskDialogOpen, setAddTaskDialogOpen] = useState(false);
  const [editCircleDialogOpen, setEditCircleDialogOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [editCircleData, setEditCircleData] = useState({ name: '', description: '' });
  const [currentUserRingLevel, setCurrentUserRingLevel] = useState(null);

  useEffect(() => {
    fetchCircleData();
  }, [circleId]);

  useEffect(() => {
    if (circle) {
      setEditCircleData({
        name: circle.name,
        description: circle.description || ''
      });
    }
  }, [circle]);

  const fetchCircleData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [circleRes, membersRes, postsRes, tasksRes] = await Promise.all([
        axios.get(`${API}/circles/${circleId}`, { headers }),
        axios.get(`${API}/circles/${circleId}/members`, { headers }),
        axios.get(`${API}/circles/${circleId}/posts`, { headers }),
        axios.get(`${API}/circles/${circleId}/tasks`, { headers })
      ]);

      setCircle(circleRes.data);
      setMembers(membersRes.data);
      setPosts(postsRes.data);
      setTasks(tasksRes.data);
      
      // Find current user's ring level
      const currentMember = membersRes.data.find(m => m.user_id === user.id);
      if (currentMember) {
        setCurrentUserRingLevel(currentMember.ring_level);
      }
    } catch (error) {
      toast.error('Failed to fetch circle data');
      navigate('/circles');
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!newPost.content.trim()) return;

    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/posts`,
        { ...newPost, circle_id: circleId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setPosts([response.data, ...posts]);
      setNewPost({ content: '', post_type: 'update' });
      toast.success('Post created!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create post');
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/tasks`,
        { ...newTask, circle_id: circleId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTasks([...tasks, response.data]);
      setNewTask({ title: '', description: '', assigned_to: '', due_date: '' });
      setAddTaskDialogOpen(false);
      toast.success('Task created!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to create task');
    }
  };

  const handleAddMember = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      
      // Send invitation instead of directly adding
      await axios.post(
        `${API}/invitations`,
        { 
          circle_id: circleId,
          invited_email: newMember.user_email,
          ring_level: newMember.ring_level
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setNewMember({ user_email: '', ring_level: 'middle' });
      setAddMemberDialogOpen(false);
      toast.success('Invitation sent! They will be notified to join the circle.');
      
      // Refresh members list
      fetchCircleData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to send invitation');
    }
  };

  const handleToggleTask = async (taskId, currentStatus) => {
    try {
      const token = localStorage.getItem('token');
      const newStatus = currentStatus === 'pending' ? 'completed' : 'pending';
      await axios.put(
        `${API}/tasks/${taskId}`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setTasks(tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t));
      toast.success(`Task ${newStatus}!`);
    } catch (error) {
      toast.error('Failed to update task');
    }
  };

  const handleEditCircle = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API}/circles/${circleId}`,
        editCircleData,
        { 
          headers: { Authorization: `Bearer ${token}` },
          params: editCircleData
        }
      );
      setCircle({ ...circle, ...editCircleData });
      setEditCircleDialogOpen(false);
      toast.success('Circle updated successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update circle');
    }
  };

  const handleDeleteCircle = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/circles/${circleId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Circle deleted successfully');
      navigate('/circles');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete circle');
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/members/${memberId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setMembers(members.filter(m => m.id !== memberId));
      toast.success('Member removed successfully');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to remove member');
    }
  };

  const getRingBadgeColor = (ringLevel) => {
    switch (ringLevel) {
      case 'inner':
        return 'bg-gradient-to-r from-red-500 to-pink-500';
      case 'middle':
        return 'bg-gradient-to-r from-cyan-500 to-blue-500';
      case 'outer':
        return 'bg-gradient-to-r from-emerald-500 to-green-500';
      default:
        return 'bg-gray-500';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="circle-detail">
      {/* Header */}
      <div className="glass-dark border-b border-cyan-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate('/circles')}
                data-testid="back-to-circles-btn"
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{circle?.name}</h1>
                {circle?.description && (
                  <p className="text-sm text-gray-600">{circle.description}</p>
                )}
              </div>
            </div>
            
            {/* Circle Actions */}
            {circle?.created_by === user.id && (
              <div className="flex items-center gap-2">
                <Dialog open={editCircleDialogOpen} onOpenChange={setEditCircleDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" data-testid="edit-circle-btn">
                      <Edit className="w-4 h-4 mr-2" />
                      Edit
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="glass">
                    <DialogHeader>
                      <DialogTitle>Edit Circle</DialogTitle>
                      <DialogDescription>
                        Update your circle's name and description
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleEditCircle} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="edit-circle-name">Circle Name</Label>
                        <Input
                          id="edit-circle-name"
                          data-testid="edit-circle-name-input"
                          value={editCircleData.name}
                          onChange={(e) => setEditCircleData({ ...editCircleData, name: e.target.value })}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="edit-circle-description">Description</Label>
                        <Textarea
                          id="edit-circle-description"
                          data-testid="edit-circle-description-input"
                          value={editCircleData.description}
                          onChange={(e) => setEditCircleData({ ...editCircleData, description: e.target.value })}
                          className="resize-none"
                        />
                      </div>
                      <Button type="submit" className="w-full btn-primary" data-testid="submit-edit-circle-btn">
                        Save Changes
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>

                <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700" data-testid="delete-circle-btn">
                      <Trash2 className="w-4 h-4 mr-2" />
                      Delete
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="glass">
                    <DialogHeader>
                      <DialogTitle>Delete Circle</DialogTitle>
                      <DialogDescription>
                        Are you sure you want to delete this circle? This will remove all members, posts, tasks, and data. This action cannot be undone.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="flex gap-3 mt-4">
                      <Button
                        variant="outline"
                        onClick={() => setDeleteConfirmOpen(false)}
                        className="flex-1"
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleDeleteCircle}
                        className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                        data-testid="confirm-delete-circle-btn"
                      >
                        Delete Circle
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex items-center justify-between mb-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1">
            <TabsList className="grid w-full grid-cols-3 max-w-md">
              <TabsTrigger value="feed" data-testid="feed-tab">
                <MessageCircle className="w-4 h-4 mr-2" />
                Feed
              </TabsTrigger>
              <TabsTrigger value="tasks" data-testid="tasks-tab">
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Tasks
              </TabsTrigger>
              <TabsTrigger value="members" data-testid="members-tab">
                <Users className="w-4 h-4 mr-2" />
                Members
              </TabsTrigger>
            </TabsList>
          </Tabs>
          
          <div className="flex gap-2 ml-4">
            {/* Emergency Plan - Only for inner and middle circle */}
            {currentUserRingLevel && ['inner', 'middle'].includes(currentUserRingLevel) && (
              <Button
                variant="outline"
                onClick={() => navigate(`/circles/${circleId}/emergency-plan`)}
                className="text-red-600 hover:text-red-700 border-red-200 hover:border-red-300"
                data-testid="emergency-plan-btn"
              >
                <AlertTriangle className="w-4 h-4 mr-2" />
                Emergency
              </Button>
            )}
            <Button
              variant="outline"
              onClick={() => navigate(`/circles/${circleId}/calendar`)}
              data-testid="calendar-btn"
            >
              <Calendar className="w-4 h-4 mr-2" />
              Calendar
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate(`/circles/${circleId}/medical-providers`)}
              data-testid="medical-providers-btn"
            >
              <Stethoscope className="w-4 h-4 mr-2" />
              Providers
            </Button>
            <Button
              variant="outline"
              onClick={() => navigate(`/circles/${circleId}/integrations`)}
              data-testid="integrations-btn"
            >
              <Plug className="w-4 h-4 mr-2" />
              Integrations
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <div className="hidden">
            <TabsList />
          </div>

          {/* Feed Tab */}
          <TabsContent value="feed" className="space-y-6">
            {/* Create Post */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle>Share an Update</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreatePost} className="space-y-4">
                  <Textarea
                    placeholder="What's on your mind?"
                    value={newPost.content}
                    onChange={(e) => setNewPost({ ...newPost, content: e.target.value })}
                    data-testid="post-content-input"
                    className="resize-none"
                    rows={3}
                  />
                  <div className="flex items-center justify-between">
                    <Select
                      value={newPost.post_type}
                      onValueChange={(value) => setNewPost({ ...newPost, post_type: value })}
                    >
                      <SelectTrigger className="w-40" data-testid="post-type-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="need">Need</SelectItem>
                        <SelectItem value="support">Support</SelectItem>
                        <SelectItem value="update">Update</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button type="submit" className="btn-primary" data-testid="submit-post-btn">
                      <Send className="w-4 h-4 mr-2" />
                      Post
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Posts Feed */}
            <div className="space-y-4">
              {posts.length > 0 ? (
                posts.map((post) => (
                  <Card key={post.id} className="glass border-none shadow-lg" data-testid={`post-${post.id}`}>
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4">
                        <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                          {post.user?.name?.charAt(0)}
                        </div>
                        <div className="flex-1 space-y-2">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="font-semibold text-gray-900">{post.user?.name}</p>
                              <p className="text-sm text-gray-500">
                                {new Date(post.created_at).toLocaleString()}
                              </p>
                            </div>
                            <span className="px-3 py-1 bg-cyan-100 text-cyan-700 text-xs font-medium rounded-full">
                              {post.post_type}
                            </span>
                          </div>
                          <p className="text-gray-700">{post.content}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="text-center py-12">
                  <MessageCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No posts yet. Be the first to share!</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Tasks Tab */}
          <TabsContent value="tasks" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">Circle Tasks</h3>
              <Dialog open={addTaskDialogOpen} onOpenChange={setAddTaskDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="btn-primary" data-testid="add-task-btn">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Task
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass">
                  <DialogHeader>
                    <DialogTitle>Create New Task</DialogTitle>
                    <DialogDescription>
                      Add a task to coordinate care
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleCreateTask} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="task-title">Task Title</Label>
                      <Input
                        id="task-title"
                        data-testid="task-title-input"
                        placeholder="e.g., Pick up medication"
                        value={newTask.title}
                        onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="task-description">Description</Label>
                      <Textarea
                        id="task-description"
                        data-testid="task-description-input"
                        placeholder="Additional details..."
                        value={newTask.description}
                        onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                        className="resize-none"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="task-assigned">Assign To</Label>
                      <Select
                        value={newTask.assigned_to}
                        onValueChange={(value) => setNewTask({ ...newTask, assigned_to: value })}
                      >
                        <SelectTrigger data-testid="task-assign-select">
                          <SelectValue placeholder="Select member" />
                        </SelectTrigger>
                        <SelectContent>
                          {members.map((member) => (
                            <SelectItem key={member.user_id} value={member.user_id}>
                              {member.user?.name || member.user?.email}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="task-due-date">Due Date</Label>
                      <Input
                        id="task-due-date"
                        type="date"
                        data-testid="task-due-date-input"
                        value={newTask.due_date}
                        onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
                      />
                    </div>
                    <Button type="submit" className="w-full btn-primary" data-testid="submit-task-btn">
                      Create Task
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="space-y-4">
              {tasks.length > 0 ? (
                tasks.map((task) => (
                  <Card key={task.id} className="glass border-none shadow-lg" data-testid={`task-${task.id}`}>
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4">
                        <button
                          onClick={() => handleToggleTask(task.id, task.status)}
                          className="mt-1"
                          data-testid={`toggle-task-${task.id}`}
                        >
                          {task.status === 'completed' ? (
                            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
                          ) : (
                            <Circle className="w-6 h-6 text-gray-400" />
                          )}
                        </button>
                        <div className="flex-1">
                          <h4 className={`font-semibold text-gray-900 ${task.status === 'completed' ? 'line-through opacity-60' : ''}`}>
                            {task.title}
                          </h4>
                          {task.description && (
                            <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                            {task.due_date && (
                              <span className="flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                Due: {new Date(task.due_date).toLocaleDateString()}
                              </span>
                            )}
                            <span className={`px-2 py-1 rounded-full ${task.status === 'completed' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              {task.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="text-center py-12">
                  <CheckCircle2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No tasks yet. Add one to get started!</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* Members Tab */}
          <TabsContent value="members" className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">Circle Members</h3>
              <Dialog open={addMemberDialogOpen} onOpenChange={setAddMemberDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="btn-primary" data-testid="add-member-btn">
                    <UserPlus className="w-4 h-4 mr-2" />
                    Add Member
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass">
                  <DialogHeader>
                    <DialogTitle>Invite Circle Member</DialogTitle>
                    <DialogDescription>
                      Send an invitation to join this care circle. They'll receive a notification if they have an account.
                    </DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAddMember} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="member-email">Email Address</Label>
                      <Input
                        id="member-email"
                        type="email"
                        data-testid="member-email-input"
                        placeholder="Enter their email"
                        value={newMember.user_email}
                        onChange={(e) => setNewMember({ ...newMember, user_email: e.target.value })}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ring-level">Circle Level</Label>
                      <Select
                        value={newMember.ring_level}
                        onValueChange={(value) => setNewMember({ ...newMember, ring_level: value })}
                      >
                        <SelectTrigger data-testid="ring-level-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="inner">Inner Circle (Patient)</SelectItem>
                          <SelectItem value="middle">Middle Circle (Primary Caregiver)</SelectItem>
                          <SelectItem value="outer">Outer Circle (Extended Support)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="bg-cyan-50 rounded-lg p-4 text-sm text-gray-700">
                      <p className="font-medium mb-2">Ring Theory Guide:</p>
                      <ul className="space-y-1 text-xs">
                        <li>• <strong>Inner Circle:</strong> Full access, private reflection</li>
                        <li>• <strong>Middle Circle:</strong> Support coordination, task management</li>
                        <li>• <strong>Outer Circle:</strong> View updates, complete tasks</li>
                      </ul>
                    </div>
                    <Button type="submit" className="w-full btn-primary" data-testid="submit-member-btn">
                      Send Invitation
                    </Button>
                  </form>
                </DialogContent>
              </Dialog>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {members.map((member) => (
                <Card key={member.id} className="glass border-none shadow-lg" data-testid={`member-${member.id}`}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full flex items-center justify-center text-white font-bold flex-shrink-0">
                        {member.user?.name?.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">{member.user?.name}</h4>
                            <p className="text-sm text-gray-600">{member.user?.email}</p>
                            <div className="mt-2">
                              <span className={`inline-block px-3 py-1 text-xs font-medium text-white rounded-full ${getRingBadgeColor(member.ring_level)}`}>
                                {member.ring_level.charAt(0).toUpperCase() + member.ring_level.slice(1)} Circle
                              </span>
                            </div>
                            <p className="text-xs text-gray-500 mt-2">
                              Joined {new Date(member.joined_at).toLocaleDateString()}
                            </p>
                          </div>
                          {/* Remove button - only show if not the creator and user has permission */}
                          {member.user_id !== circle?.created_by && (circle?.created_by === user.id || members.find(m => m.user_id === user.id)?.ring_level === 'inner') && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleRemoveMember(member.id)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              data-testid={`remove-member-${member.id}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default CircleDetail;
