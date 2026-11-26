import React, { useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { AuthContext, API } from '../App';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Slider } from '../components/ui/slider';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';
import { Heart, Users, Calendar, BookOpen, Bell, LogOut, Plus, MessageCircle, CheckCircle2, Sparkles, Mail, X } from 'lucide-react';
import NotificationSettings from '../components/NotificationSettings';

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [circles, setCircles] = useState([]);
  const [recentPosts, setRecentPosts] = useState([]);
  const [recentTasks, setRecentTasks] = useState([]);
  const [carePulse, setCarePulse] = useState({ mood: 3, note: '' });
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [aiSuggestions, setAiSuggestions] = useState(null);
  const [pendingInvitations, setPendingInvitations] = useState([]);
  const [userRingLevel, setUserRingLevel] = useState(null);
  const [supportiveNotes, setSupportiveNotes] = useState([]);
  const [newNote, setNewNote] = useState({ content: '', is_anonymous: false });
  const [showNoteDialog, setShowNoteDialog] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [circlesRes, notificationsRes, invitationsRes] = await Promise.all([
        axios.get(`${API}/circles`, { headers }),
        axios.get(`${API}/notifications`, { headers }),
        axios.get(`${API}/invitations/pending`, { headers })
      ]);

      setCircles(circlesRes.data);
      setNotifications(notificationsRes.data.filter(n => !n.is_read).slice(0, 5));
      setPendingInvitations(invitationsRes.data);

      // Fetch recent posts and tasks from first circle
      if (circlesRes.data.length > 0) {
        const firstCircle = circlesRes.data[0];
        const [postsRes, tasksRes, membersRes] = await Promise.all([
          axios.get(`${API}/circles/${firstCircle.id}/posts`, { headers }),
          axios.get(`${API}/circles/${firstCircle.id}/tasks`, { headers }),
          axios.get(`${API}/circles/${firstCircle.id}/members`, { headers })
        ]);
        setRecentPosts(postsRes.data.slice(0, 3));
        setRecentTasks(tasksRes.data.filter(t => t.status === 'pending').slice(0, 3));
        
        // Find current user's ring level
        const currentMember = membersRes.data.find(m => m.user_id === user.id);
        if (currentMember) {
          setUserRingLevel(currentMember.ring_level);
        }
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCarePulseSubmit = async () => {
    if (!circles[0]) {
      toast.error('Please create a circle first');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/care-pulse`,
        {
          circle_id: circles[0].id,
          mood: carePulse.mood,
          note: carePulse.note
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Care Pulse recorded!');
      setCarePulse({ mood: 3, note: '' });
    } catch (error) {
      toast.error('Failed to record Care Pulse');
    }
  };

  const getAISuggestions = async () => {
    if (!circles[0]) {
      toast.error('Please create a circle first');
      return;
    }

    setLoadingSuggestions(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(
        `${API}/ai/suggestions`,
        {
          context: `User is a ${user.role}. Recent mood: ${carePulse.mood}/5. Recent activity: ${recentPosts.length} posts, ${recentTasks.length} pending tasks.`,
          ring_level: user.role === 'patient' ? 'inner' : 'middle',
          type: 'care_suggestion'
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAiSuggestions(response.data.suggestions);
      toast.success('AI suggestions generated!');
    } catch (error) {
      const errorDetail = error.response?.data?.detail || 'Failed to get AI suggestions';
      if (error.response?.status === 429) {
        toast.error('AI quota exceeded. Please check your OpenAI API billing or try again later.');
      } else {
        toast.error(errorDetail);
      }
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleAcceptInvitation = async (invitationId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API}/invitations/${invitationId}/accept`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Invitation accepted! Welcome to the circle.');
      fetchDashboardData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to accept invitation');
    }
  };

  const handleDeclineInvitation = async (invitationId) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API}/invitations/${invitationId}/decline`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Invitation declined');
      fetchDashboardData();
    } catch (error) {
      toast.error('Failed to decline invitation');
    }
  };

  const moodEmojis = ['😢', '😕', '😐', '🙂', '😊'];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="dashboard">
      {/* Header */}
      <div className="glass-dark border-b border-cyan-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full p-2">
                <Heart className="w-6 h-6 text-white" fill="currentColor" />
              </div>
              <h1 className="text-2xl font-bold text-gray-900">CircleUpSquad</h1>
            </div>

            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                data-testid="notifications-btn"
                onClick={() => navigate('/notifications')}
                className="relative"
              >
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>
                )}
              </Button>
              <Button variant="ghost" size="icon" onClick={logout}>
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8 fade-in">
          <h2 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">
            Welcome back, {user.name}
          </h2>
          <p className="text-gray-600">
            {user.role === 'patient' ? 'Your support circle is here for you' : 'Ready to provide support'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Pending Invitations */}
            {pendingInvitations.length > 0 && (
              <Card className="glass border-cyan-200 shadow-lg" data-testid="invitations-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Mail className="w-5 h-5 text-cyan-600" />
                    Circle Invitations
                  </CardTitle>
                  <CardDescription>You've been invited to join care circles</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {pendingInvitations.map((invitation) => (
                    <div key={invitation.id} className="bg-white/60 rounded-lg p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h4 className="font-semibold text-gray-900">{invitation.circle.name}</h4>
                          <p className="text-sm text-gray-600 mt-1">
                            Invited by {invitation.inviter.name} as{' '}
                            <span className="font-medium text-cyan-600">
                              {invitation.ring_level.charAt(0).toUpperCase() + invitation.ring_level.slice(1)} Circle
                            </span>
                          </p>
                          {invitation.circle.description && (
                            <p className="text-xs text-gray-500 mt-1">{invitation.circle.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleAcceptInvitation(invitation.id)}
                          className="btn-primary flex-1"
                          data-testid={`accept-invitation-${invitation.id}`}
                        >
                          Accept
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDeclineInvitation(invitation.id)}
                          className="flex-1"
                          data-testid={`decline-invitation-${invitation.id}`}
                        >
                          Decline
                        </Button>
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Care Pulse */}
            {user.role === 'patient' && (
              <Card className="glass border-none shadow-lg" data-testid="care-pulse-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Heart className="w-5 h-5 text-cyan-600" />
                    Care Pulse
                  </CardTitle>
                  <CardDescription>How are you feeling today?</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-center gap-4 text-4xl">
                    {moodEmojis.map((emoji, idx) => (
                      <button
                        key={idx}
                        data-testid={`mood-${idx + 1}`}
                        onClick={() => setCarePulse({ ...carePulse, mood: idx + 1 })}
                        className={`transition-all hover:scale-110 ${
                          carePulse.mood === idx + 1 ? 'scale-125' : 'opacity-40'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                  <Textarea
                    placeholder="Any notes about how you're feeling? (optional)"
                    value={carePulse.note}
                    onChange={(e) => setCarePulse({ ...carePulse, note: e.target.value })}
                    data-testid="care-pulse-note"
                    className="resize-none"
                  />
                  <Button onClick={handleCarePulseSubmit} className="w-full btn-primary" data-testid="submit-care-pulse">
                    Record Care Pulse
                  </Button>
                </CardContent>
              </Card>
            )}

            {/* AI Suggestions */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-emerald-600" />
                  AI Care Suggestions
                </CardTitle>
                <CardDescription>Ring Theory-trained guidance</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {aiSuggestions ? (
                  <div className="space-y-3">
                    <div className="bg-gradient-to-r from-cyan-50 to-emerald-50 rounded-lg p-4">
                      <p className="text-gray-700 whitespace-pre-line">{aiSuggestions}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAiSuggestions(null)}
                    >
                      Clear
                    </Button>
                  </div>
                ) : (
                  <Button
                    onClick={getAISuggestions}
                    disabled={loadingSuggestions}
                    className="w-full btn-secondary"
                    data-testid="get-ai-suggestions"
                  >
                    {loadingSuggestions ? 'Generating...' : 'Get AI Suggestions'}
                  </Button>
                )}
              </CardContent>
            </Card>

            {/* Recent Feed Posts */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    <MessageCircle className="w-5 h-5 text-cyan-600" />
                    Recent Updates
                  </CardTitle>
                  {circles[0] && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => navigate(`/circles/${circles[0].id}`)}
                    >
                      View All
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {recentPosts.length > 0 ? (
                  <div className="space-y-4">
                    {recentPosts.map((post) => (
                      <div key={post.id} className="bg-white/60 rounded-lg p-4 space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full flex items-center justify-center text-white text-sm font-bold">
                            {post.user?.name?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-sm text-gray-900">{post.user?.name}</p>
                            <p className="text-xs text-gray-500">{new Date(post.created_at).toLocaleDateString()}</p>
                          </div>
                        </div>
                        <p className="text-gray-700 text-sm">{post.content}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8">No recent updates</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Sidebar */}
          <div className="space-y-6">
            {/* Push Notifications for Middle Circle */}
            {userRingLevel === 'middle' && circles[0] && (
              <NotificationSettings circleId={circles[0].id} userRingLevel={userRingLevel} />
            )}

            {/* Quick Actions */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  data-testid="create-circle-btn"
                  onClick={() => navigate('/circles')}
                  className="w-full justify-start"
                  variant="outline"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create Circle
                </Button>
                <Button
                  onClick={() => navigate('/resources')}
                  className="w-full justify-start"
                  variant="outline"
                >
                  <BookOpen className="w-4 h-4 mr-2" />
                  Resource Library
                </Button>
              </CardContent>
            </Card>

            {/* My Circles */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Users className="w-5 h-5 text-cyan-600" />
                  My Circles
                </CardTitle>
              </CardHeader>
              <CardContent>
                {circles.length > 0 ? (
                  <div className="space-y-2">
                    {circles.map((circle) => (
                      <button
                        key={circle.id}
                        onClick={() => navigate(`/circles/${circle.id}`)}
                        className="w-full text-left bg-white/60 hover:bg-white/80 rounded-lg p-3 transition-all"
                      >
                        <p className="font-medium text-gray-900">{circle.name}</p>
                        {circle.description && (
                          <p className="text-xs text-gray-500 mt-1">{circle.description}</p>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <p className="text-gray-500 mb-3">No circles yet</p>
                    <Button
                      size="sm"
                      onClick={() => navigate('/circles')}
                      className="btn-primary"
                    >
                      Create Your First Circle
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Pending Tasks */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  Pending Tasks
                </CardTitle>
              </CardHeader>
              <CardContent>
                {recentTasks.length > 0 ? (
                  <div className="space-y-2">
                    {recentTasks.map((task) => (
                      <div key={task.id} className="bg-white/60 rounded-lg p-3">
                        <p className="font-medium text-sm text-gray-900">{task.title}</p>
                        {task.due_date && (
                          <p className="text-xs text-gray-500 mt-1">
                            Due: {new Date(task.due_date).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-4 text-sm">No pending tasks</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;