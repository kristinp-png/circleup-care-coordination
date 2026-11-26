import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext, API } from '../App';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Switch } from './ui/switch';
import { Label } from './ui/label';
import { toast } from 'sonner';
import { Bell, BellOff, CheckCircle2 } from 'lucide-react';
import {
  requestNotificationPermission,
  registerServiceWorker,
  subscribeToPushNotifications,
  checkNotificationSupport,
  showBrowserNotification
} from '../utils/notifications';

const NotificationSettings = ({ circleId, userRingLevel }) => {
  const { user } = useContext(AuthContext);
  const [preferences, setPreferences] = useState({
    push_enabled: true,
    post_notifications: true,
    task_notifications: true,
    member_notifications: true
  });
  const [notificationPermission, setNotificationPermission] = useState('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPreferences();
    checkPermission();
  }, []);

  const checkPermission = () => {
    const support = checkNotificationSupport();
    if (support.supported) {
      setNotificationPermission(support.permission);
    }
  };

  const fetchPreferences = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/notifications/preferences`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setPreferences(response.data);
    } catch (error) {
      console.error('Failed to fetch preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEnablePushNotifications = async () => {
    try {
      // Request permission
      const permission = await requestNotificationPermission();
      setNotificationPermission(permission);

      if (permission !== 'granted') {
        toast.error('Notification permission denied. Please enable in browser settings.');
        return;
      }

      // Register service worker
      const registration = await registerServiceWorker();
      if (!registration) {
        toast.error('Failed to register service worker');
        return;
      }

      // Subscribe to push
      const subscription = await subscribeToPushNotifications(registration);
      if (subscription) {
        // Save subscription to backend
        const token = localStorage.getItem('token');
        await axios.post(
          `${API}/push-subscriptions`,
          {
            subscription_data: subscription.toJSON(),
            device_info: navigator.userAgent
          },
          { headers: { Authorization: `Bearer ${token}` } }
        );

        setIsSubscribed(true);
        
        // Update preferences
        await updatePreference('push_enabled', true);
        
        toast.success('Push notifications enabled!');
        
        // Show test notification
        showBrowserNotification('CircleUpSquad', {
          body: 'You will now receive notifications for circle updates',
          icon: '/logo192.png'
        });
      }
    } catch (error) {
      console.error('Error enabling push notifications:', error);
      toast.error('Failed to enable push notifications');
    }
  };

  const updatePreference = async (key, value) => {
    try {
      const token = localStorage.getItem('token');
      const updatedPrefs = { ...preferences, [key]: value };
      
      await axios.put(
        `${API}/notifications/preferences`,
        updatedPrefs,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setPreferences(updatedPrefs);
      toast.success('Preferences updated');
    } catch (error) {
      toast.error('Failed to update preferences');
    }
  };

  const handleTestNotification = () => {
    if (notificationPermission === 'granted') {
      showBrowserNotification('CircleUpSquad Test', {
        body: 'This is what your notifications will look like!',
        icon: '/logo192.png'
      });
    } else {
      toast.error('Please enable notifications first');
    }
  };

  // Only show to middle circle members
  if (userRingLevel !== 'middle') {
    return null;
  }

  if (loading) {
    return <div>Loading...</div>;
  }

  return (
    <Card className="glass border-none shadow-lg" data-testid="notification-settings">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="w-5 h-5 text-cyan-600" />
          Push Notifications
        </CardTitle>
        <CardDescription>
          Stay updated with real-time notifications for circle activities
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {notificationPermission === 'granted' ? (
          <div className="space-y-4">
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-emerald-900">Notifications Enabled</p>
                <p className="text-sm text-emerald-700 mt-1">
                  You'll receive push notifications for important circle updates
                </p>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="post-notifications">Post Updates</Label>
                <Switch
                  id="post-notifications"
                  checked={preferences.post_notifications}
                  onCheckedChange={(checked) => updatePreference('post_notifications', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="task-notifications">Task Assignments</Label>
                <Switch
                  id="task-notifications"
                  checked={preferences.task_notifications}
                  onCheckedChange={(checked) => updatePreference('task_notifications', checked)}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="member-notifications">Member Activity</Label>
                <Switch
                  id="member-notifications"
                  checked={preferences.member_notifications}
                  onCheckedChange={(checked) => updatePreference('member_notifications', checked)}
                />
              </div>
            </div>

            <Button
              variant="outline"
              onClick={handleTestNotification}
              className="w-full"
              data-testid="test-notification-btn"
            >
              Send Test Notification
            </Button>
          </div>
        ) : notificationPermission === 'denied' ? (
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <BellOff className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-red-900">Notifications Blocked</p>
                <p className="text-sm text-red-700 mt-1">
                  Please enable notifications in your browser settings to receive updates
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-gray-700">
              Enable push notifications to stay informed about:
            </p>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start gap-2">
                <span className="text-cyan-600">•</span>
                New posts from inner circle members needing support
              </li>
              <li className="flex items-start gap-2">
                <span className="text-cyan-600">•</span>
                Task assignments and updates
              </li>
              <li className="flex items-start gap-2">
                <span className="text-cyan-600">•</span>
                Calendar event reminders
              </li>
              <li className="flex items-start gap-2">
                <span className="text-cyan-600">•</span>
                New members joining the circle
              </li>
            </ul>

            <Button
              onClick={handleEnablePushNotifications}
              className="w-full btn-primary"
              data-testid="enable-notifications-btn"
            >
              <Bell className="w-4 h-4 mr-2" />
              Enable Push Notifications
            </Button>

            <p className="text-xs text-gray-500 text-center">
              You can change these settings anytime
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default NotificationSettings;
