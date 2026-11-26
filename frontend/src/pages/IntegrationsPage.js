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
import { Switch } from '../components/ui/switch';
import { toast } from 'sonner';
import { ArrowLeft, Plus, UtensilsCrossed, Truck, Pill, Calendar, MapPin } from 'lucide-react';

const IntegrationsPage = () => {
  const { circleId } = useParams();
  const navigate = useNavigate();
  const [integrations, setIntegrations] = useState([]);
  const [mealOrders, setMealOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addIntegrationDialogOpen, setAddIntegrationDialogOpen] = useState(false);
  const [orderMealDialogOpen, setOrderMealDialogOpen] = useState(false);
  const [newIntegration, setNewIntegration] = useState({
    integration_type: 'meal_delivery',
    service_name: 'ubereats',
    config: { api_key: '', preferences: '' }
  });
  const [newMealOrder, setNewMealOrder] = useState({
    integration_id: '',
    delivery_address: '',
    delivery_time: '',
    notes: ''
  });

  const mealDeliveryServices = [
    { value: 'ubereats', label: 'Uber Eats', icon: '🍔' },
    { value: 'doordash', label: 'DoorDash', icon: '🚗' },
    { value: 'grubhub', label: 'Grubhub', icon: '🍕' },
    { value: 'seamless', label: 'Seamless', icon: '🥡' },
    { value: 'postmates', label: 'Postmates', icon: '📦' },
    { value: 'instacart', label: 'Instacart (Groceries)', icon: '🛒' }
  ];

  useEffect(() => {
    fetchData();
  }, [circleId]);

  const fetchData = async () => {
    try {
      const token = localStorage.getItem('token');
      const headers = { Authorization: `Bearer ${token}` };

      const [integrationsRes, ordersRes] = await Promise.all([
        axios.get(`${API}/circles/${circleId}/integrations`, { headers }),
        axios.get(`${API}/circles/${circleId}/meal-orders`, { headers })
      ]);

      setIntegrations(integrationsRes.data);
      setMealOrders(ordersRes.data);
    } catch (error) {
      toast.error('Failed to fetch integrations');
    } finally {
      setLoading(false);
    }
  };

  const handleAddIntegration = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/integrations`,
        { ...newIntegration, circle_id: circleId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Integration added!');
      setAddIntegrationDialogOpen(false);
      setNewIntegration({
        integration_type: 'meal_delivery',
        service_name: 'ubereats',
        config: { api_key: '', preferences: '' }
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add integration');
    }
  };

  const handleToggleIntegration = async (integrationId, currentState) => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(
        `${API}/integrations/${integrationId}`,
        { is_enabled: !currentState },
        { 
          headers: { Authorization: `Bearer ${token}` },
          params: { is_enabled: !currentState }
        }
      );
      setIntegrations(integrations.map(i => 
        i.id === integrationId ? { ...i, is_enabled: !currentState } : i
      ));
      toast.success(`Integration ${!currentState ? 'enabled' : 'disabled'}`);
    } catch (error) {
      toast.error('Failed to update integration');
    }
  };

  const handleOrderMeal = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/meal-orders`,
        { ...newMealOrder, circle_id: circleId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Meal order scheduled!');
      setOrderMealDialogOpen(false);
      setNewMealOrder({
        integration_id: '',
        delivery_address: '',
        delivery_time: '',
        notes: ''
      });
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to schedule meal');
    }
  };

  const getServiceIcon = (serviceName) => {
    const service = mealDeliveryServices.find(s => s.value === serviceName);
    return service ? service.icon : '🍽️';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-600"></div>
      </div>
    );
  }

  const enabledMealIntegrations = integrations.filter(i => i.integration_type === 'meal_delivery' && i.is_enabled);

  return (
    <div className="min-h-screen" data-testid="integrations-page">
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
                <h1 className="text-2xl font-bold text-gray-900">Circle Integrations</h1>
                <p className="text-sm text-gray-600">Optional plugins to coordinate care support</p>
              </div>
            </div>

            <Dialog open={addIntegrationDialogOpen} onOpenChange={setAddIntegrationDialogOpen}>
              <DialogTrigger asChild>
                <Button className="btn-primary" data-testid="add-integration-btn">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Integration
                </Button>
              </DialogTrigger>
              <DialogContent className="glass">
                <DialogHeader>
                  <DialogTitle>Add Integration</DialogTitle>
                  <DialogDescription>
                    Connect meal delivery or other services to help coordinate support
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddIntegration} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="integration-type">Integration Type</Label>
                    <Select
                      value={newIntegration.integration_type}
                      onValueChange={(value) => setNewIntegration({ ...newIntegration, integration_type: value })}
                    >
                      <SelectTrigger data-testid="integration-type-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="meal_delivery">Meal Delivery</SelectItem>
                        <SelectItem value="transportation" disabled>Transportation (Coming Soon)</SelectItem>
                        <SelectItem value="pharmacy" disabled>Pharmacy (Coming Soon)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="service-name">Service</Label>
                    <Select
                      value={newIntegration.service_name}
                      onValueChange={(value) => setNewIntegration({ ...newIntegration, service_name: value })}
                    >
                      <SelectTrigger data-testid="service-name-select">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {mealDeliveryServices.map((service) => (
                          <SelectItem key={service.value} value={service.value}>
                            {service.icon} {service.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="api-key">API Key / Account Info (Optional)</Label>
                    <Input
                      id="api-key"
                      type="password"
                      placeholder="Enter API key or leave blank"
                      value={newIntegration.config.api_key}
                      onChange={(e) => setNewIntegration({
                        ...newIntegration,
                        config: { ...newIntegration.config, api_key: e.target.value }
                      })}
                    />
                    <p className="text-xs text-gray-500">
                      Leave blank to manually coordinate orders. Add API key for automated features (future).
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="preferences">Preferences / Notes</Label>
                    <Textarea
                      id="preferences"
                      placeholder="Dietary restrictions, favorite restaurants, etc."
                      value={newIntegration.config.preferences}
                      onChange={(e) => setNewIntegration({
                        ...newIntegration,
                        config: { ...newIntegration.config, preferences: e.target.value }
                      })}
                      className="resize-none"
                    />
                  </div>

                  <Button type="submit" className="w-full btn-primary" data-testid="submit-integration-btn">
                    Add Integration
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Active Integrations */}
          <div className="lg:col-span-2 space-y-6">
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UtensilsCrossed className="w-5 h-5 text-cyan-600" />
                  Active Integrations
                </CardTitle>
                <CardDescription>Manage your circle's integrations</CardDescription>
              </CardHeader>
              <CardContent>
                {integrations.length > 0 ? (
                  <div className="space-y-3">
                    {integrations.map((integration) => (
                      <div key={integration.id} className="bg-white/60 rounded-lg p-4" data-testid={`integration-${integration.id}`}>
                        <div className="flex items-start justify-between">
                          <div className="flex items-start gap-3 flex-1">
                            <span className="text-3xl">{getServiceIcon(integration.service_name)}</span>
                            <div className="flex-1">
                              <h4 className="font-semibold text-gray-900 capitalize">
                                {mealDeliveryServices.find(s => s.value === integration.service_name)?.label || integration.service_name}
                              </h4>
                              <p className="text-sm text-gray-600 capitalize">{integration.integration_type.replace('_', ' ')}</p>
                              {integration.config.preferences && (
                                <p className="text-xs text-gray-500 mt-1">{integration.config.preferences}</p>
                              )}
                            </div>
                          </div>
                          <Switch
                            checked={integration.is_enabled}
                            onCheckedChange={() => handleToggleIntegration(integration.id, integration.is_enabled)}
                            data-testid={`toggle-integration-${integration.id}`}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <UtensilsCrossed className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 mb-4">No integrations added yet</p>
                    <Button
                      size="sm"
                      onClick={() => setAddIntegrationDialogOpen(true)}
                      className="btn-primary"
                    >
                      Add Your First Integration
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Meal Orders */}
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="flex items-center gap-2">
                      <Calendar className="w-5 h-5 text-emerald-600" />
                      Scheduled Meals
                    </CardTitle>
                    <CardDescription>Coordinate meal deliveries for your circle</CardDescription>
                  </div>
                  {enabledMealIntegrations.length > 0 && (
                    <Dialog open={orderMealDialogOpen} onOpenChange={setOrderMealDialogOpen}>
                      <DialogTrigger asChild>
                        <Button size="sm" className="btn-secondary" data-testid="schedule-meal-btn">
                          <Plus className="w-4 h-4 mr-2" />
                          Schedule Meal
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="glass">
                        <DialogHeader>
                          <DialogTitle>Schedule Meal Delivery</DialogTitle>
                          <DialogDescription>
                            Coordinate a meal for your circle member
                          </DialogDescription>
                        </DialogHeader>
                        <form onSubmit={handleOrderMeal} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="meal-service">Service</Label>
                            <Select
                              value={newMealOrder.integration_id}
                              onValueChange={(value) => setNewMealOrder({ ...newMealOrder, integration_id: value })}
                            >
                              <SelectTrigger data-testid="meal-service-select">
                                <SelectValue placeholder="Select service" />
                              </SelectTrigger>
                              <SelectContent>
                                {enabledMealIntegrations.map((integration) => (
                                  <SelectItem key={integration.id} value={integration.id}>
                                    {getServiceIcon(integration.service_name)} {mealDeliveryServices.find(s => s.value === integration.service_name)?.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="delivery-address">Delivery Address</Label>
                            <Textarea
                              id="delivery-address"
                              data-testid="delivery-address-input"
                              placeholder="Enter full delivery address"
                              value={newMealOrder.delivery_address}
                              onChange={(e) => setNewMealOrder({ ...newMealOrder, delivery_address: e.target.value })}
                              required
                              className="resize-none"
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="delivery-time">Preferred Delivery Time</Label>
                            <Input
                              id="delivery-time"
                              type="datetime-local"
                              data-testid="delivery-time-input"
                              value={newMealOrder.delivery_time}
                              onChange={(e) => setNewMealOrder({ ...newMealOrder, delivery_time: e.target.value })}
                            />
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor="meal-notes">Notes</Label>
                            <Textarea
                              id="meal-notes"
                              data-testid="meal-notes-input"
                              placeholder="Special instructions, dietary needs, etc."
                              value={newMealOrder.notes}
                              onChange={(e) => setNewMealOrder({ ...newMealOrder, notes: e.target.value })}
                              className="resize-none"
                            />
                          </div>

                          <Button type="submit" className="w-full btn-primary" data-testid="submit-meal-order-btn">
                            Schedule Meal
                          </Button>
                        </form>
                      </DialogContent>
                    </Dialog>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                {mealOrders.length > 0 ? (
                  <div className="space-y-3">
                    {mealOrders.map((order) => (
                      <div key={order.id} className="bg-white/60 rounded-lg p-4" data-testid={`meal-order-${order.id}`}>
                        <div className="flex items-start gap-3">
                          <span className="text-2xl">{getServiceIcon(order.integration.service_name)}</span>
                          <div className="flex-1">
                            <div className="flex items-start justify-between">
                              <div>
                                <h4 className="font-semibold text-gray-900">
                                  {mealDeliveryServices.find(s => s.value === order.integration.service_name)?.label} Delivery
                                </h4>
                                <p className="text-sm text-gray-600 mt-1">Scheduled by {order.user.name}</p>
                              </div>
                              <span className={`px-3 py-1 text-xs font-medium rounded-full ${
                                order.status === 'delivered' ? 'bg-emerald-100 text-emerald-700' :
                                order.status === 'confirmed' ? 'bg-cyan-100 text-cyan-700' :
                                'bg-amber-100 text-amber-700'
                              }`}>
                                {order.status}
                              </span>
                            </div>
                            <div className="mt-3 space-y-1 text-sm">
                              <div className="flex items-start gap-2 text-gray-600">
                                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                <span>{order.delivery_address}</span>
                              </div>
                              {order.delivery_time && (
                                <div className="flex items-center gap-2 text-gray-600">
                                  <Calendar className="w-4 h-4 flex-shrink-0" />
                                  <span>{new Date(order.delivery_time).toLocaleString()}</span>
                                </div>
                              )}
                              {order.notes && (
                                <p className="text-gray-500 text-xs mt-2">{order.notes}</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No meals scheduled yet</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar - Info */}
          <div className="space-y-6">
            <Card className="glass border-none shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg">About Integrations</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-gray-700">
                <p>
                  Optional plugins help coordinate practical support for your circle members.
                </p>
                <div className="space-y-2">
                  <h4 className="font-semibold text-gray-900">Meal Delivery</h4>
                  <p className="text-xs text-gray-600">
                    Connect popular meal delivery services to schedule and coordinate meals. Circle members can see scheduled deliveries and add their own.
                  </p>
                </div>
                <div className="space-y-2">
                  <h4 className="font-semibold text-gray-900">Coming Soon</h4>
                  <ul className="text-xs text-gray-600 space-y-1">
                    <li>• Transportation (Uber, Lyft)</li>
                    <li>• Pharmacy deliveries</li>
                    <li>• Grocery delivery</li>
                  </ul>
                </div>
                <div className="bg-cyan-50 rounded-lg p-3 mt-4">
                  <p className="text-xs text-gray-700">
                    <strong>Note:</strong> Currently for coordination only. Manual ordering required. Full automation coming soon!
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntegrationsPage;
