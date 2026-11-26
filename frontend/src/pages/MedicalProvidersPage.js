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
import { toast } from 'sonner';
import { ArrowLeft, Plus, Stethoscope, Phone, Mail, MapPin, Edit, Trash2 } from 'lucide-react';

const MedicalProvidersPage = () => {
  const { circleId } = useParams();
  const navigate = useNavigate();
  const [providers, setProviders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addProviderDialogOpen, setAddProviderDialogOpen] = useState(false);
  const [editProvider, setEditProvider] = useState(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [newProvider, setNewProvider] = useState({
    provider_type: 'primary_care',
    name: '',
    specialty: '',
    phone: '',
    email: '',
    address: '',
    notes: ''
  });

  const providerTypes = [
    { value: 'primary_care', label: 'Primary Care Physician', icon: '👨‍⚕️' },
    { value: 'specialist', label: 'Specialist', icon: '🩺' },
    { value: 'pharmacy', label: 'Pharmacy', icon: '💊' },
    { value: 'hospital', label: 'Hospital/Facility', icon: '🏥' },
    { value: 'therapist', label: 'Therapist/Counselor', icon: '🧠' },
    { value: 'dentist', label: 'Dentist', icon: '🦷' },
    { value: 'other', label: 'Other', icon: '⚕️' }
  ];

  useEffect(() => {
    fetchProviders();
  }, [circleId]);

  const fetchProviders = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API}/circles/${circleId}/medical-providers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setProviders(response.data);
    } catch (error) {
      toast.error('Failed to fetch medical providers');
    } finally {
      setLoading(false);
    }
  };

  const handleAddProvider = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      await axios.post(
        `${API}/medical-providers`,
        { ...newProvider, circle_id: circleId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success('Provider added successfully!');
      setAddProviderDialogOpen(false);
      setNewProvider({
        provider_type: 'primary_care',
        name: '',
        specialty: '',
        phone: '',
        email: '',
        address: '',
        notes: ''
      });
      fetchProviders();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to add provider');
    }
  };

  const handleEditProvider = async (e) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const updateData = {
        name: editProvider.name,
        specialty: editProvider.specialty,
        phone: editProvider.phone,
        email: editProvider.email,
        address: editProvider.address,
        notes: editProvider.notes
      };
      
      await axios.put(
        `${API}/medical-providers/${editProvider.id}`,
        updateData,
        { 
          headers: { Authorization: `Bearer ${token}` },
          params: updateData
        }
      );
      toast.success('Provider updated successfully!');
      setEditDialogOpen(false);
      setEditProvider(null);
      fetchProviders();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update provider');
    }
  };

  const handleDeleteProvider = async (providerId) => {
    if (!window.confirm('Are you sure you want to delete this provider?')) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API}/medical-providers/${providerId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      toast.success('Provider deleted successfully');
      fetchProviders();
    } catch (error) {
      toast.error('Failed to delete provider');
    }
  };

  const getProviderIcon = (type) => {
    const provider = providerTypes.find(p => p.value === type);
    return provider ? provider.icon : '⚕️';
  };

  const getProviderLabel = (type) => {
    const provider = providerTypes.find(p => p.value === type);
    return provider ? provider.label : type;
  };

  const groupedProviders = providers.reduce((acc, provider) => {
    if (!acc[provider.provider_type]) {
      acc[provider.provider_type] = [];
    }
    acc[provider.provider_type].push(provider);
    return acc;
  }, {});

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-cyan-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen" data-testid="medical-providers-page">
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
                <h1 className="text-2xl font-bold text-gray-900">Medical Providers</h1>
                <p className="text-sm text-gray-600">Healthcare team and contact information</p>
              </div>
            </div>

            <Dialog open={addProviderDialogOpen} onOpenChange={setAddProviderDialogOpen}>
              <DialogTrigger asChild>
                <Button className="btn-primary" data-testid="add-provider-btn">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Provider
                </Button>
              </DialogTrigger>
              <DialogContent className="glass max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Add Medical Provider</DialogTitle>
                  <DialogDescription>
                    Add a doctor, specialist, pharmacy, or healthcare facility
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddProvider} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="provider-type">Provider Type</Label>
                      <Select
                        value={newProvider.provider_type}
                        onValueChange={(value) => setNewProvider({ ...newProvider, provider_type: value })}
                      >
                        <SelectTrigger data-testid="provider-type-select">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {providerTypes.map((type) => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.icon} {type.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="provider-name">Name *</Label>
                      <Input
                        id="provider-name"
                        data-testid="provider-name-input"
                        placeholder="Dr. Smith / ABC Pharmacy"
                        value={newProvider.name}
                        onChange={(e) => setNewProvider({ ...newProvider, name: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="specialty">Specialty / Department</Label>
                    <Input
                      id="specialty"
                      data-testid="specialty-input"
                      placeholder="e.g., Cardiology, Internal Medicine"
                      value={newProvider.specialty}
                      onChange={(e) => setNewProvider({ ...newProvider, specialty: e.target.value })}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        data-testid="phone-input"
                        placeholder="(555) 123-4567"
                        value={newProvider.phone}
                        onChange={(e) => setNewProvider({ ...newProvider, phone: e.target.value })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        data-testid="email-input"
                        placeholder="contact@provider.com"
                        value={newProvider.email}
                        onChange={(e) => setNewProvider({ ...newProvider, email: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Textarea
                      id="address"
                      data-testid="address-input"
                      placeholder="Street address, city, state, zip"
                      value={newProvider.address}
                      onChange={(e) => setNewProvider({ ...newProvider, address: e.target.value })}
                      className="resize-none"
                      rows={2}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes</Label>
                    <Textarea
                      id="notes"
                      data-testid="notes-input"
                      placeholder="Additional information, office hours, etc."
                      value={newProvider.notes}
                      onChange={(e) => setNewProvider({ ...newProvider, notes: e.target.value })}
                      className="resize-none"
                      rows={2}
                    />
                  </div>

                  <Button type="submit" className="w-full btn-primary" data-testid="submit-provider-btn">
                    Add Provider
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {providers.length > 0 ? (
          <div className="space-y-8">
            {Object.keys(groupedProviders).map((type) => (
              <div key={type}>
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <span className="text-2xl">{getProviderIcon(type)}</span>
                  {getProviderLabel(type)}
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {groupedProviders[type].map((provider) => (
                    <Card key={provider.id} className="glass border-none shadow-lg" data-testid={`provider-${provider.id}`}>
                      <CardContent className="pt-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-start gap-3 flex-1">
                            <div className="w-12 h-12 bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full flex items-center justify-center text-white text-2xl flex-shrink-0">
                              {getProviderIcon(provider.provider_type)}
                            </div>
                            <div className="flex-1">
                              <h3 className="font-semibold text-gray-900 text-lg">{provider.name}</h3>
                              {provider.specialty && (
                                <p className="text-sm text-gray-600">{provider.specialty}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditProvider(provider);
                                setEditDialogOpen(true);
                              }}
                              data-testid={`edit-provider-${provider.id}`}
                            >
                              <Edit className="w-4 h-4 text-gray-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDeleteProvider(provider.id)}
                              data-testid={`delete-provider-${provider.id}`}
                            >
                              <Trash2 className="w-4 h-4 text-red-600" />
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-2 text-sm">
                          {provider.phone && (
                            <div className="flex items-center gap-2 text-gray-700">
                              <Phone className="w-4 h-4 text-cyan-600 flex-shrink-0" />
                              <a href={`tel:${provider.phone}`} className="hover:text-cyan-600">
                                {provider.phone}
                              </a>
                            </div>
                          )}
                          {provider.email && (
                            <div className="flex items-center gap-2 text-gray-700">
                              <Mail className="w-4 h-4 text-cyan-600 flex-shrink-0" />
                              <a href={`mailto:${provider.email}`} className="hover:text-cyan-600">
                                {provider.email}
                              </a>
                            </div>
                          )}
                          {provider.address && (
                            <div className="flex items-start gap-2 text-gray-700">
                              <MapPin className="w-4 h-4 text-cyan-600 flex-shrink-0 mt-0.5" />
                              <span>{provider.address}</span>
                            </div>
                          )}
                          {provider.notes && (
                            <div className="mt-3 pt-3 border-t border-gray-200">
                              <p className="text-xs text-gray-600">{provider.notes}</p>
                            </div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <div className="bg-gradient-to-r from-cyan-500 to-emerald-500 rounded-full p-6 w-24 h-24 mx-auto mb-6 flex items-center justify-center">
              <Stethoscope className="w-12 h-12 text-white" />
            </div>
            <h3 className="text-2xl font-bold text-gray-900 mb-2">No Medical Providers Yet</h3>
            <p className="text-gray-600 mb-6 max-w-md mx-auto">
              Add your healthcare team so circle members know who to contact
            </p>
            <Button
              onClick={() => setAddProviderDialogOpen(true)}
              className="btn-primary"
              data-testid="add-first-provider-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Your First Provider
            </Button>
          </div>
        )}
      </div>

      {/* Edit Provider Dialog */}
      {editProvider && (
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="glass max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Medical Provider</DialogTitle>
              <DialogDescription>
                Update provider information
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditProvider} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-provider-name">Name</Label>
                <Input
                  id="edit-provider-name"
                  value={editProvider.name}
                  onChange={(e) => setEditProvider({ ...editProvider, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-specialty">Specialty / Department</Label>
                <Input
                  id="edit-specialty"
                  value={editProvider.specialty || ''}
                  onChange={(e) => setEditProvider({ ...editProvider, specialty: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-phone">Phone</Label>
                  <Input
                    id="edit-phone"
                    type="tel"
                    value={editProvider.phone || ''}
                    onChange={(e) => setEditProvider({ ...editProvider, phone: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-email">Email</Label>
                  <Input
                    id="edit-email"
                    type="email"
                    value={editProvider.email || ''}
                    onChange={(e) => setEditProvider({ ...editProvider, email: e.target.value })}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-address">Address</Label>
                <Textarea
                  id="edit-address"
                  value={editProvider.address || ''}
                  onChange={(e) => setEditProvider({ ...editProvider, address: e.target.value })}
                  className="resize-none"
                  rows={2}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-notes">Notes</Label>
                <Textarea
                  id="edit-notes"
                  value={editProvider.notes || ''}
                  onChange={(e) => setEditProvider({ ...editProvider, notes: e.target.value })}
                  className="resize-none"
                  rows={2}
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

export default MedicalProvidersPage;
