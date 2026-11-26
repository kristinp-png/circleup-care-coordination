import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API } from '../App';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Calendar } from '../components/ui/calendar';
import { Switch } from '../components/ui/switch';
import { toast } from 'sonner';
import { ArrowLeft, Plus, CalendarDays, Clock, MapPin, Users, Pill, Stethoscope, AlertCircle, Edit, Trash2 } from 'lucide-react';

const CalendarPage = () => {
  const { circleId } = useParams();
  const navigate = useNavigate();
  const [events, setEvents] = useState([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [addEventDialogOpen, setAddEventDialogOpen] = useState(false);
  const [editEvent, setEditEvent] = useState(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    event_type: 'appointment',
    start_time: '',
    end_time: '',
    location: '',
    attendees: [],
    all_day: false,
    recurrence: null
  });

  const eventTypes = [
    { value: 'appointment', label: 'Appointment', icon: <Stethoscope className="w-4 h-4" />, color: 'bg-blue-500' },
    { value: 'medication', label: 'Medication', icon: <Pill className="w-4 h-4" />, color: 'bg-emerald-500' },
    { value: 'task', label: 'Task', icon: <CalendarDays className="w-4 h-4" />, color: 'bg-purple-500' },
    { value: 'reminder', label: 'Reminder', icon: <AlertCircle className="w-4 h-4" />, color: 'bg-amber-500' },
    { value: 'other', label: 'Other', icon: <CalendarDays className="w-4 h-4" />, color: 'bg-gray-500' }
  ];

  useEffect(() => {
    fetchData();
  }, [circleId, selectedDate]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [eventsRes, membersRes] = await Promise.all([
        axios.get(`${API}/circles/${circleId}/calendar-events`, { headers }),
        axios.get(`${API}/circles/${circleId}/members`, { headers })
      ]);

      setEvents(eventsRes.data);
      setMembers(membersRes.data);
    } catch (error) {
      toast.error('Failed to fetch calendar data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddEvent = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/calendar-events`,
        { ...newEvent, circle_id: circleId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Event added to calendar!');
      setAddEventDialogOpen(false);
      setNewEvent({
        title: '',
        description: '',
        event_type: 'appointment',
        start_time: '',
        end_time: '',
        location: '',
        attendees: [],
        all_day: false,
        recurrence: null
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add event');
    }
  };

  const handleEditEvent = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const updateData = {
        title: editEvent.title,
        description: editEvent.description,
        start_time: editEvent.start_time,
        end_time: editEvent.end_time,
        location: editEvent.location,
        attendees: editEvent.attendees,
        all_day: editEvent.all_day
      };
      
      await axios.put(
        `${API}/calendar-events/${editEvent.id}`,
        updateData,
        { 
          headers: { Authorization: `Bearer ${token}` },
          params: updateData
        }
      );
      toast.success('Event updated!');
      setEditDialogOpen(false);
      setEditEvent(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update event');
    }
  };

  const handleDeleteEvent = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/calendar-events/${eventId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Event deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete event');
    }
  };

  const getEventTypeInfo = (type) => {
    return eventTypes.find(t => t.value === type) || eventTypes[4];
  };

  const getEventsForDate = (date) => {
    return events.filter(event => {
      const eventDate = new Date(event.start_time);
      return (
        eventDate.getDate() === date.getDate() &&
        eventDate.getMonth() === date.getMonth() &&
        eventDate.getFullYear() === date.getFullYear()
      );
    });
  };

  const selectedDayEvents = getEventsForDate(selectedDate);

  const getDateWithEvents = () => {
    const datesWithEvents = events.map(event => new Date(event.start_time).toDateString());
    return datesWithEvents;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="calendar-page">
      {/* Header */}
      <div className="glass-dark border-b border-cyan-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => navigate(`/circles/${circleId}`)}
              >
                <ArrowLeft className="w-5 h-5" />
              </Button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">Shared Calendar</h1>
                <p className="text-sm text-gray-600">Coordinate appointments, medications, and important dates</p>
              </div>
            </div>

            <Dialog open={addEventDialogOpen} onOpenChange={setAddEventDialogOpen}>
              <DialogTrigger asChild>
                <Button className="btn-primary" data-testid="add-event-btn">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Event
                </Button>
              </DialogTrigger>
              <DialogContent className="glass max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add Calendar Event</DialogTitle>
                  <DialogDescription>
                    Schedule an appointment, medication, or important date
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddEvent} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="event-type">Event Type</Label>
                      <Select
                        value={newEvent.event_type}
                        onValueChange={(value) => setNewEvent({ ...newEvent, event_type: value })}
                      >
                        <SelectTrigger data-testid="event-type-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {eventTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              <div className="flex items-center gap-2">
                                {type.icon}
                                {type.label}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="event-title">Title *</Label>
                      <Input
                        id="event-title"
                        data-testid="event-title-input"
                        placeholder="e.g., Doctor Appointment"
                        value={newEvent.title}
                        onChange={(e) => setNewEvent({ ...newEvent, title: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      data-testid="description-input"
                      placeholder="Additional details..."
                      value={newEvent.description}
                      onChange={(e) => setNewEvent({ ...newEvent, description: e.target.value })}
                      className="resize-none"
                      rows={2}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="start-time">Start Date & Time *</Label>
                      <Input
                        id="start-time"
                        type="datetime-local"
                        data-testid="start-time-input"
                        value={newEvent.start_time}
                        onChange={(e) => setNewEvent({ ...newEvent, start_time: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="end-time">End Date & Time</Label>
                      <Input
                        id="end-time"
                        type="datetime-local"
                        data-testid="end-time-input"
                        value={newEvent.end_time}
                        onChange={(e) => setNewEvent({ ...newEvent, end_time: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Switch
                      checked={newEvent.all_day}
                      onCheckedChange={(checked) => setNewEvent({ ...newEvent, all_day: checked })}
                      data-testid="all-day-switch"
                    />
                    <Label>All Day Event</Label>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="location">Location</Label>
                    <Input
                      id="location"
                      data-testid="location-input"
                      placeholder="Address or virtual meeting link"
                      value={newEvent.location}
                      onChange={(e) => setNewEvent({ ...newEvent, location: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="attendees">Attendees</Label>
                    <Select
                      value={newEvent.attendees}
                      onValueChange={(value) => {
                        const currentAttendees = newEvent.attendees || [];
                        if (!currentAttendees.includes(value)) {
                          setNewEvent({ ...newEvent, attendees: [...currentAttendees, value] });
                        }
                      }}
                    >
                      <SelectTrigger data-testid="attendees-select">
                        <SelectValue placeholder="Select circle members" />
                      </SelectTrigger>
                      <SelectContent>
                        {members.map((member) => (
                          <SelectItem key={member.user_id} value={member.user_id}>
                            {member.user?.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {newEvent.attendees && newEvent.attendees.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {newEvent.attendees.map((attendeeId) => {
                          const member = members.find(m => m.user_id === attendeeId);
                          return member ? (
                            <span key={attendeeId} className="bg-cyan-100 text-cyan-700 px-2 py-1 rounded-full text-xs flex items-center gap-1">
                              {member.user?.name}
                              <button
                                type="button"
                                onClick={() => setNewEvent({
                                  ...newEvent,
                                  attendees: newEvent.attendees.filter(id => id !== attendeeId)
                                })}
                                className="hover:text-cyan-900"
                              >
                                ×
                              </button>
                            </span>
                          ) : null;
                        })}
                      </div>
                    )}
                  </div>

                  <Button type="submit" className="w-full btn-primary" data-testid="submit-event-btn">
                    Add to Calendar
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Calendar View */}
          <div className="lg:col-span-1">
            <Card className="glass border-none shadow-lg">
              <CardContent className="pt-6">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={setSelectedDate}
                  className="rounded-md border"
                />
              </CardContent>
            </Card>
          </div>

          {/* Events List */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-xl font-bold text-gray-900">
              Events for {selectedDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
            </h2>
            
            {selectedDayEvents.length > 0 ? (
              <div className="space-y-3">
                {selectedDayEvents.map((event) => {
                  const eventType = getEventTypeInfo(event.event_type);
                  return (
                    <Card key={event.id} className="glass border-none shadow-lg" data-testid={`event-${event.id}`}>
                      <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                          <div className={`w-12 h-12 ${eventType.color} rounded-full flex items-center justify-center text-white flex-shrink-0`}>
                            {eventType.icon}
                          </div>
                          <div className="flex-1">
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className="font-semibold text-gray-900 text-lg">{event.title}</h3>
                                <p className="text-sm text-gray-600">{eventType.label}</p>
                              </div>
                              <div className="flex gap-2">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => {
                                    setEditEvent(event);
                                    setEditDialogOpen(true);
                                  }}
                                  data-testid={`edit-event-${event.id}`}
                                >
                                  <Edit className="w-4 h-4 text-gray-600" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteEvent(event.id)}
                                  data-testid={`delete-event-${event.id}`}
                                >
                                  <Trash2 className="w-4 h-4 text-red-600" />
                                </Button>
                              </div>
                            </div>
                            
                            <div className="mt-3 space-y-2 text-sm">
                              <div className="flex items-center gap-2 text-gray-700">
                                <Clock className="w-4 h-4 text-cyan-600 flex-shrink-0" />
                                {event.all_day ? (
                                  <span>All Day</span>
                                ) : (
                                  <span>
                                    {new Date(event.start_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                                    {event.end_time && ` - ${new Date(event.end_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`}
                                  </span>
                                )}
                              </div>
                              
                              {event.location && (
                                <div className="flex items-start gap-2 text-gray-700">
                                  <MapPin className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                                  <span>{event.location}</span>
                                </div>
                              )}
                              
                              {event.attendees && event.attendees.length > 0 && (
                                <div className="flex items-start gap-2 text-gray-700">
                                  <Users className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                                  <span>{event.attendees.length} attendee(s)</span>
                                </div>
                              )}
                              
                              {event.description && (
                                <p className="text-gray-600 mt-2">{event.description}</p>
                              )}
                              
                              <p className="text-xs text-gray-500 mt-2">
                                Created by {event.creator?.name}
                              </p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <Card className="glass border-none shadow-lg">
                <CardContent className="py-12 text-center">
                  <CalendarDays className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No events scheduled for this day</p>
                  <Button
                    size="sm"
                    onClick={() => setAddEventDialogOpen(true)}
                    className="btn-primary mt-4"
                  >
                    Add Event
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </div>

      {/* Edit Event Dialog */}
      {editEvent && (
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="glass max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Event</DialogTitle>
              <DialogDescription>Update event details</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditEvent} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Title</Label>
                <Input
                  id="edit-title"
                  value={editEvent.title}
                  onChange={(e) => setEditEvent({ ...editEvent, title: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-description">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editEvent.description || ''}
                  onChange={(e) => setEditEvent({ ...editEvent, description: e.target.value })}
                  className="resize-none"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-start-time">Start Date & Time</Label>
                  <Input
                    id="edit-start-time"
                    type="datetime-local"
                    value={editEvent.start_time?.slice(0, 16)}
                    onChange={(e) => setEditEvent({ ...editEvent, start_time: e.target.value })}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-end-time">End Date & Time</Label>
                  <Input
                    id="edit-end-time"
                    type="datetime-local"
                    value={editEvent.end_time?.slice(0, 16) || ''}
                    onChange={(e) => setEditEvent({ ...editEvent, end_time: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-location">Location</Label>
                <Input
                  id="edit-location"
                  value={editEvent.location || ''}
                  onChange={(e) => setEditEvent({ ...editEvent, location: e.target.value })}
                />
              </div>

              <Button type="submit" className="w-full btn-primary">
                Save Changes
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default CalendarPage;
